/**
 * Content Script - TextForge
 * Handles automatic text expansion, 1-key Ctrl+Z undo, Command Palette, and direct insertion.
 */

import {
  PendingSnippetMatch,
  TextExpansionEngine,
  TriggerMode,
} from './modules/expansion/TextExpansionEngine';
import {
  detectSiteAdapter,
  insertTextInContentEditableWithAdapter,
} from './modules/expansion/SiteAdapters';
import { StorageModule } from './modules/storage/StorageModule';
import { VariablesModule } from './modules/variables/VariablesModule';
import { CommandPalette } from './modules/palette/CommandPalette';
import { FormModal } from './modules/palette/FormModal';
import { extractFormFields, hasFormFields } from './modules/placeholders/FormSchema';
import {
  getRememberedFormValues,
  saveRememberedFormValues,
} from './modules/placeholders/FormMemory';
import {
  hasClipboardPlaceholder,
} from './modules/placeholders/PlaceholderResolver';
import { readClipboardTextSafe } from './modules/placeholders/ClipboardHelper';

const SENSITIVE_AUTOCOMPLETE = new Set([
  'current-password',
  'new-password',
  'one-time-code',
  'cc-name',
  'cc-given-name',
  'cc-additional-name',
  'cc-family-name',
  'cc-number',
  'cc-exp',
  'cc-exp-month',
  'cc-exp-year',
  'cc-csc',
  'cc-type',
]);

class TextExpansionModular {
  private engine = new TextExpansionEngine();
  private storage = new StorageModule();
  private variables = new VariablesModule();
  private palette = new CommandPalette();
  private formModal = new FormModal();
  private config: any = null;
  private extensionContextValid = true;
  private destroyed = false;
  private keyListener?: (e: KeyboardEvent) => void;
  private inputListener?: (e: Event) => void;
  private compositionStartListener?: () => void;
  private compositionEndListener?: () => void;
  private visibilityListener?: () => void;
  private blurListener?: () => void;
  private messageListener?: (
    msg: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ) => void;
  private isComposing = false;
  private triggerMode: TriggerMode = 'space';
  private reloadTimer: any = null;
  private cachedSnippets: any[] = [];

  constructor() {
    if (!this.isRuntimeAvailable()) {
      this.extensionContextValid = false;
      return;
    }
    this.attachMessageListener();
    this.bindEvents();
    void this.init();
  }

  private isRuntimeAvailable(): boolean {
    try {
      return typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.id);
    } catch {
      return false;
    }
  }

  private isContextInvalidatedError(err: any): boolean {
    if (!this.isRuntimeAvailable()) return true;
    const msg = err?.message ? String(err.message) : String(err || '');
    return (
      msg.includes('Extension context invalidated') ||
      msg.includes('context invalidated')
    );
  }

  private attachMessageListener() {
    try {
      if (this.isRuntimeAvailable() && chrome?.runtime?.onMessage) {
        this.messageListener = (msg, _sender, sendResponse) => {
          if (this.destroyed || !this.extensionContextValid || !this.isRuntimeAvailable()) {
            return;
          }
          if (msg.type === 'SNIPPETS_UPDATED' || msg.type === 'VARIABLES_UPDATED') {
            this.debouncedReloadSnippets();
          } else if (msg.type === 'CONFIG_UPDATED') {
            this.loadConfig()
              .then(() => this.applyDomainGate())
              .catch(() => {});
          } else if (msg.type === 'DIRECT_INSERT_TEXT') {
            const ok = this.insertResolvedText(msg.payload?.text || '');
            // Only the frame that actually inserted into an active text field responds;
            // unfocused iframes stay silent so they don't race and falsely fail the tab message.
            if (ok) {
              sendResponse?.({ success: true });
            }
          } else if (msg.type === 'INSERT_SNIPPET') {
            const sn = msg.payload?.snippet;
            if (sn?.content && this.isRuntimeAvailable()) {
              const activeTarget = this.resolveDeepActiveElement();
              const captured = this.captureSelectionState(activeTarget);
              void this.resolveAndInsertSnippet(sn, activeTarget, captured);
            }
          } else if (msg.type === 'OPEN_PALETTE') {
            void this.openCommandPalette();
            sendResponse?.({ success: true });
          }
        };
        chrome.runtime.onMessage.addListener(this.messageListener);
      }
    } catch (err) {
      if (this.isContextInvalidatedError(err)) {
        this.handleContextInvalidated();
      } else {
        console.warn('[TextForge] Failed to attach runtime message listener', err);
      }
    }
  }

  private async openCommandPalette() {
    if (this.destroyed || !this.isRuntimeAvailable()) return;
    const previousTarget = this.resolveDeepActiveElement();
    const captured = this.captureSelectionState(previousTarget);
    if (this.cachedSnippets.length === 0) {
      try {
        this.cachedSnippets = await this.storage.getSnippets();
        this.engine.load(this.cachedSnippets);
      } catch (err) {
        if (this.isContextInvalidatedError(err)) {
          this.handleContextInvalidated();
        }
        return;
      }
    }

    this.palette.open(
      this.cachedSnippets,
      (snippet) => {
        void this.resolveAndInsertSnippet(snippet, previousTarget, captured);
      },
      () => {
        previousTarget?.focus();
      }
    );
  }

  private captureSelectionState(target: HTMLElement | null): {
    selectionText: string;
    start?: number;
    end?: number;
    range?: Range;
  } {
    if (target && typeof (target as any).value === 'string') {
      const el = target as HTMLInputElement | HTMLTextAreaElement;
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      return {
        selectionText: el.value.slice(start, end),
        start,
        end,
      };
    }
    const sel = document.getSelection();
    const range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : undefined;
    return {
      selectionText: sel ? sel.toString() : '',
      range,
    };
  }

  private async resolveAndInsertSnippet(
    snippet: any,
    target: HTMLElement | null,
    captured: { selectionText: string; start?: number; end?: number; range?: Range }
  ) {
    if (!snippet?.content || !this.isRuntimeAvailable()) return;

    const clipboard = hasClipboardPlaceholder(snippet.content)
      ? await readClipboardTextSafe()
      : '';

    const runResolveAndInsert = async (formValues?: Record<string, string>) => {
      target?.focus();
      if (captured.range) {
        try {
          const sel = document.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(captured.range);
        } catch {}
      } else if (
        target &&
        typeof (target as any).value === 'string' &&
        typeof captured.start === 'number' &&
        typeof captured.end === 'number'
      ) {
        try {
          (target as HTMLInputElement | HTMLTextAreaElement).setSelectionRange(
            captured.start,
            captured.end
          );
        } catch {}
      }

      try {
        chrome.runtime.sendMessage(
          {
            type: 'RESOLVE_CONTENT',
            payload: {
              content: snippet.content,
              clipboard,
              selection: captured.selectionText,
              formValues,
              page: { title: document.title, url: location.href },
            },
          },
          (resp) => {
            if (chrome.runtime.lastError) {
              if (this.isContextInvalidatedError(chrome.runtime.lastError)) {
                this.handleContextInvalidated();
              }
              return;
            }
            if (resp?.success) {
              const ok = this.insertResolvedText(resp.data.text, target, resp.data.cursorIndex);
              if (ok && snippet.id) {
                void this.safeSendMessage({ type: 'UPDATE_USAGE', snippetId: snippet.id });
              }
            }
          }
        );
      } catch (err) {
        if (this.isContextInvalidatedError(err)) {
          this.handleContextInvalidated();
        }
      }
    };

    const fields = extractFormFields(snippet.content);
    if (fields.length > 0) {
      const memKey = snippet.id || snippet.shortcut;
      const remembered = await getRememberedFormValues(memKey);
      this.formModal.open({
        shortcut: snippet.shortcut || 'snippet',
        fields,
        rememberedValues: remembered,
        onSubmit: (values) => {
          void saveRememberedFormValues(memKey, values);
          void runResolveAndInsert(values);
        },
        onCancel: () => {
          target?.focus();
        },
      });
      return;
    }

    await runResolveAndInsert();
  }

  private async init() {
    try {
      if (!this.isRuntimeAvailable()) {
        this.handleContextInvalidated();
        return;
      }
      await this.loadConfig();
      if (this.destroyed || !this.isRuntimeAvailable()) return;

      let snippets: any[] = [];
      let vars: any[] = [];
      try {
        [snippets, vars] = await Promise.all([
          this.storage.getSnippets(),
          this.variables.getAll(),
        ]);
      } catch (storageErr) {
        if (this.isContextInvalidatedError(storageErr)) throw storageErr;
      }

      if (snippets.length === 0 && !this.destroyed && this.isRuntimeAvailable()) {
        try {
          const resp = await chrome.runtime.sendMessage({ type: 'GET_SNIPPETS' });
          if (resp?.success && Array.isArray(resp.data)) {
            snippets = resp.data;
          }
        } catch (msgErr) {
          if (this.isContextInvalidatedError(msgErr)) throw msgErr;
        }
      }

      if (this.destroyed) return;
      this.cachedSnippets = snippets;
      this.engine.load(snippets);
      this.engine.setPersistentVariables(vars);
      this.applyDomainGate();
    } catch (e) {
      if (this.isContextInvalidatedError(e)) {
        this.handleContextInvalidated();
      } else {
        console.warn('[TextForge] Failed to initialize content script', e);
      }
    }
  }

  private async loadConfig() {
    try {
      if (!chrome?.runtime?.id) return;
      const resp = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
      if (resp?.success) {
        this.config = resp.data;
        this.engine.setConfig(this.config);
        this.triggerMode = (this.config?.modules?.textExpansion?.triggerMode || 'space') as TriggerMode;
        this.engine.setTriggerMode(this.triggerMode);
        const enabled = this.config?.modules?.textExpansion?.enabled;
        this.engine.setEnabled(enabled !== false);
        const caseSensitive = !!this.config?.modules?.textExpansion?.caseSensitive;
        this.engine.setCaseSensitive(caseSensitive);
        const preserveCase = !!this.config?.modules?.textExpansion?.preserveCase;
        this.engine.setPreserveCase(preserveCase);
      }
    } catch {}
  }

  private applyDomainGate() {
    try {
      if (!this.config?.domains) {
        this.engine.setDomainAllowed(true);
        return;
      }
      const { mode, list } = this.config.domains;
      const host = location.hostname.toLowerCase();
      if (!Array.isArray(list) || list.length === 0) {
        this.engine.setDomainAllowed(true);
        return;
      }
      const match = list.some(
        (d: string) => host === d.toLowerCase() || host.endsWith('.' + d.toLowerCase())
      );
      this.engine.setDomainAllowed(mode === 'allow' ? match : !match);
    } catch {
      this.engine.setDomainAllowed(true);
    }
  }

  private resolveEventTarget(e: Event): HTMLElement | null {
    const pathTarget =
      typeof e.composedPath === 'function'
        ? (e.composedPath()[0] as HTMLElement | undefined)
        : undefined;
    const raw = pathTarget || (e.target as HTMLElement | null);
    if (!raw || raw.nodeType !== Node.ELEMENT_NODE) return null;
    if (raw.isContentEditable) {
      let host: HTMLElement = raw;
      while (host.parentElement && host.parentElement.isContentEditable) {
        host = host.parentElement;
      }
      return host;
    }
    return raw;
  }

  private bindEvents() {
    this.compositionStartListener = () => {
      this.isComposing = true;
    };
    this.compositionEndListener = () => {
      this.isComposing = false;
    };
    this.blurListener = () => {
      this.isComposing = false;
    };

    document.addEventListener('compositionstart', this.compositionStartListener, true);
    document.addEventListener('compositionend', this.compositionEndListener, true);
    window.addEventListener('blur', this.blurListener);

    this.keyListener = (e: KeyboardEvent) => {
      if (!this.extensionContextValid || !e.isTrusted || this.isComposing) return;
      const target = this.resolveEventTarget(e);
      if (!target || !this.isTextField(target) || this.isSensitiveField(target)) return;

      // 1-key Ctrl+Z / Cmd+Z undo immediately after an expansion
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.shiftKey &&
        !e.altKey &&
        e.key.toLowerCase() === 'z' &&
        this.engine.canUndo(target)
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (this.engine.undoLastExpansion(target)) {
          this.showToast('Expansion undone');
        }
        return;
      }

      if (this.formModal.isOpen()) return;

      let pending: PendingSnippetMatch | null = null;
      try {
        pending = this.engine.peekKeyMatch(e, target);
      } catch {
        return;
      }

      if (pending) {
        try {
          e.preventDefault();
          if (e.key === 'Tab' || e.key === 'Enter') {
            e.stopPropagation();
          }
        } catch {}

        const content = pending.snippet.content || '';
        const selectionText = this.captureSelectionState(target).selectionText;
        const page = { title: document.title, url: location.href };

        if (hasFormFields(content) || hasClipboardPlaceholder(content)) {
          void this.handleAsyncPendingMatch(target, pending, selectionText, page);
          return;
        }

        if (this.engine.expandMatch(target, pending, { selection: selectionText, page })) {
          this.safeSendMessage({ type: 'UPDATE_USAGE', snippetId: pending.snippet.id });
          this.showFeedback(pending.snippet.shortcut);
        }
      }
    };

    this.inputListener = (e: Event) => {
      if (!this.extensionContextValid || !e.isTrusted || this.isComposing) return;
      if (this.triggerMode !== 'immediate' || this.formModal.isOpen()) return;
      const target = this.resolveEventTarget(e);
      if (!target || !this.isTextField(target) || this.isSensitiveField(target)) return;

      let pending: PendingSnippetMatch | null = null;
      try {
        pending = this.engine.peekInputMatch(e, target);
      } catch {
        return;
      }

      if (pending) {
        const content = pending.snippet.content || '';
        const selectionText = this.captureSelectionState(target).selectionText;
        const page = { title: document.title, url: location.href };

        if (hasFormFields(content) || hasClipboardPlaceholder(content)) {
          void this.handleAsyncPendingMatch(target, pending, selectionText, page);
          return;
        }

        if (this.engine.expandMatch(target, pending, { selection: selectionText, page })) {
          this.safeSendMessage({ type: 'UPDATE_USAGE', snippetId: pending.snippet.id });
          this.showFeedback(pending.snippet.shortcut);
        }
      }
    };

    this.visibilityListener = () => {
      this.isComposing = false;
      if (document.visibilityState === 'visible' && !this.extensionContextValid && !this.destroyed) {
        this.tryRecoverContext();
      }
    };

    document.addEventListener('keydown', this.keyListener, { passive: false, capture: true });
    document.addEventListener('input', this.inputListener, { capture: true });
    document.addEventListener('visibilitychange', this.visibilityListener);
  }

  private resolveDeepActiveElement(): HTMLElement | null {
    let active = document.activeElement as HTMLElement | null;
    while (active?.shadowRoot?.activeElement) {
      active = active.shadowRoot.activeElement as HTMLElement;
    }
    return active;
  }

  private async handleAsyncPendingMatch(
    target: HTMLElement,
    pending: PendingSnippetMatch,
    selectionText: string,
    page: { title: string; url: string }
  ) {
    const content = pending.snippet.content || '';
    const clipboard = hasClipboardPlaceholder(content) ? await readClipboardTextSafe() : '';
    const fields = extractFormFields(content);

    const finalize = (formValues?: Record<string, string>) => {
      target.focus();
      if (pending.caretRange) {
        try {
          const sel = document.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(pending.caretRange);
        } catch {}
      }
      if (
        this.engine.expandMatch(target, pending, {
          clipboard,
          selection: selectionText,
          formValues,
          page,
        })
      ) {
        this.safeSendMessage({ type: 'UPDATE_USAGE', snippetId: pending.snippet.id });
        this.showFeedback(pending.snippet.shortcut);
      }
    };

    if (fields.length > 0) {
      const memKey = pending.snippet.id || pending.snippet.shortcut;
      const remembered = await getRememberedFormValues(memKey);
      this.formModal.open({
        shortcut: pending.snippet.shortcut,
        fields,
        rememberedValues: remembered,
        onSubmit: (values) => {
          void saveRememberedFormValues(memKey, values);
          finalize(values);
        },
        onCancel: () => {
          target.focus();
        },
      });
      return;
    }

    finalize();
  }

  private insertResolvedText(
    text: string,
    targetOverride?: HTMLElement | null,
    cursorIndex?: number
  ): boolean {
    if (!text) return false;
    const active = targetOverride || this.resolveDeepActiveElement();
    if (!active || !this.isTextField(active) || this.isSensitiveField(active)) return false;

    if ((active as any).isContentEditable && typeof (active as any).value !== 'string') {
      const selection = document.getSelection();
      if (!selection || selection.rangeCount === 0) return false;
      const range = selection.getRangeAt(0);
      const adapter = detectSiteAdapter(location.hostname, active);
      insertTextInContentEditableWithAdapter(active, range, 0, text, adapter, cursorIndex);
    } else {
      const el = active as HTMLInputElement | HTMLTextAreaElement;
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const before = el.value.slice(0, start);
      const after = el.value.slice(end);
      el.value = before + text + after;
      const pos =
        typeof cursorIndex === 'number'
          ? before.length + cursorIndex
          : before.length + text.length;
      el.setSelectionRange(pos, pos);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }

    try {
      this.showToast('Inserted!');
    } catch {}
    return true;
  }

  private showToast(message: string) {
    const div = document.createElement('div');
    div.className = 'tf-toast';
    div.textContent = message;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 1200);
  }

  private debouncedReloadSnippets() {
    clearTimeout(this.reloadTimer);
    this.reloadTimer = setTimeout(async () => {
      if (this.destroyed || !this.extensionContextValid || !this.isRuntimeAvailable()) {
        return;
      }
      try {
        const [snips, vars] = await Promise.all([
          this.storage.getSnippets(),
          this.variables.getAll(),
        ]);
        if (this.destroyed) return;
        this.cachedSnippets = snips;
        this.engine.load(snips);
        this.engine.setPersistentVariables(vars);
      } catch (err) {
        if (this.isContextInvalidatedError(err)) {
          this.handleContextInvalidated();
        }
      }
    }, 150);
  }

  private async safeSendMessage(message: any) {
    if (this.destroyed || !this.extensionContextValid) return;
    try {
      if (!this.isRuntimeAvailable()) throw new Error('Extension context invalidated');
      await chrome.runtime.sendMessage(message);
    } catch (err: any) {
      if (this.isContextInvalidatedError(err)) {
        this.handleContextInvalidated();
      }
    }
  }

  private removeDomListeners() {
    if (this.keyListener) {
      document.removeEventListener('keydown', this.keyListener, { capture: true } as any);
    }
    if (this.inputListener) {
      document.removeEventListener('input', this.inputListener, { capture: true } as any);
    }
    if (this.compositionStartListener) {
      document.removeEventListener('compositionstart', this.compositionStartListener, true);
    }
    if (this.compositionEndListener) {
      document.removeEventListener('compositionend', this.compositionEndListener, true);
    }
    if (this.visibilityListener) {
      document.removeEventListener('visibilitychange', this.visibilityListener);
    }
    if (this.blurListener) {
      window.removeEventListener('blur', this.blurListener);
    }
  }

  public destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.extensionContextValid = false;
    clearTimeout(this.reloadTimer);
    this.removeDomListeners();
    try {
      this.palette.close(false);
    } catch {}
    try {
      this.formModal.close(false);
    } catch {}
    try {
      if (this.messageListener && this.isRuntimeAvailable() && chrome?.runtime?.onMessage) {
        chrome.runtime.onMessage.removeListener(this.messageListener);
      }
    } catch {}
  }

  private handleContextInvalidated() {
    if (!this.extensionContextValid) return;
    this.extensionContextValid = false;
    clearTimeout(this.reloadTimer);
    if (this.keyListener) {
      document.removeEventListener('keydown', this.keyListener, { capture: true } as any);
    }
    if (this.inputListener) {
      document.removeEventListener('input', this.inputListener, { capture: true } as any);
    }
    try {
      if (!(window as any).__textForgeInvalidatedWarned) {
        (window as any).__textForgeInvalidatedWarned = true;
        console.warn('[TextForge] Extension context invalidated – listeners paused.');
      }
    } catch {}
  }

  private async tryRecoverContext() {
    if (this.extensionContextValid || !chrome?.runtime?.id) return;
    try {
      const resp = await chrome.runtime.sendMessage({ type: 'GET_SNIPPETS' });
      if (resp?.success) {
        this.cachedSnippets = resp.data || [];
        this.engine.load(this.cachedSnippets);
        this.extensionContextValid = true;
        if (this.keyListener) {
          document.addEventListener('keydown', this.keyListener, { passive: false, capture: true });
        }
        if (this.inputListener) {
          document.addEventListener('input', this.inputListener, { capture: true });
        }
      }
    } catch {}
  }

  private isTextField(el: HTMLElement): boolean {
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === 'textarea') return true;
    if (tag === 'input') {
      const type = (el as HTMLInputElement).type.toLowerCase();
      return ['text', 'search', 'email', 'url', 'tel'].includes(type);
    }
    return !!el.isContentEditable;
  }

  private isSensitiveField(el: HTMLElement): boolean {
    if (!el) return true;
    if (el.getAttribute('data-textforge-ignore') === 'true') return true;
    if (el.tagName.toLowerCase() === 'input') {
      const input = el as HTMLInputElement;
      if (input.type.toLowerCase() === 'password') return true;
      const ac = (input.getAttribute('autocomplete') || '').toLowerCase();
      const tokens = ac.split(/\s+/).filter(Boolean);
      if (tokens.some((t) => SENSITIVE_AUTOCOMPLETE.has(t))) return true;
    }
    return false;
  }

  private showFeedback(shortcut: string) {
    const div = document.createElement('div');
    div.className = 'tf-expansion-feedback';
    div.textContent = `"${shortcut}" expanded`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 1250);
  }
}

if (typeof (window as any).__textForgeDestroy === 'function') {
  try {
    (window as any).__textForgeDestroy();
  } catch {}
}

const __textForgeInstance = new TextExpansionModular();
(window as any).__textForgeDestroy = () => __textForgeInstance.destroy();
