/**
 * Content Script - TextForge
 * Handles automatic text expansion and direct snippet insertion.
 */

import { TextExpansionEngine, TriggerMode } from './modules/expansion/TextExpansionEngine';
import { insertMultilineTextAtRange } from './modules/expansion/contentEditableHelper';
import { StorageModule } from './modules/storage/StorageModule';
import { VariablesModule } from './modules/variables/VariablesModule';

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
  private config: any = null;
  private extensionContextValid = true;
  private keyListener?: (e: KeyboardEvent) => void;
  private inputListener?: (e: Event) => void;
  private isComposing = false;
  private triggerMode: TriggerMode = 'space';
  private reloadTimer: any = null;

  constructor() {
    this.attachMessageListener();
    this.init();
  }

  private attachMessageListener() {
    try {
      if (typeof chrome !== 'undefined' && chrome?.runtime?.onMessage) {
        chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
          if (msg.type === 'SNIPPETS_UPDATED' || msg.type === 'VARIABLES_UPDATED') {
            this.debouncedReloadSnippets();
          } else if (msg.type === 'CONFIG_UPDATED') {
            this.loadConfig().then(() => this.applyDomainGate());
          } else if (msg.type === 'DIRECT_INSERT_TEXT') {
            const ok = this.insertResolvedText(msg.payload?.text || '');
            sendResponse?.({ success: ok });
          } else if (msg.type === 'INSERT_SNIPPET') {
            const sn = msg.payload?.snippet;
            if (sn?.content) {
              try {
                chrome.runtime.sendMessage(
                  { type: 'RESOLVE_CONTENT', payload: { content: sn.content } },
                  (resp) => {
                    if (resp?.success) {
                      const ok = this.insertResolvedText(resp.data.text);
                      if (ok && sn.id) {
                        this.safeSendMessage({ type: 'UPDATE_USAGE', snippetId: sn.id });
                      }
                    }
                  }
                );
              } catch {}
            }
          }
        });
      }
    } catch (err) {
      console.warn('[TextForge] Failed to attach runtime message listener', err);
    }
  }

  private async init() {
    try {
      await this.loadConfig();
      const [snippets, vars] = await Promise.all([
        this.storage.getSnippets(),
        this.variables.getAll(),
      ]);
      this.engine.load(snippets);
      this.engine.setPersistentVariables(vars);
      this.applyDomainGate();
      this.bindEvents();
    } catch (e) {
      console.error('Failed to initialize TextForge content script', e);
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

  private bindEvents() {
    document.addEventListener(
      'compositionstart',
      () => {
        this.isComposing = true;
      },
      true
    );
    document.addEventListener(
      'compositionend',
      () => {
        this.isComposing = false;
      },
      true
    );

    this.keyListener = (e: KeyboardEvent) => {
      if (!this.extensionContextValid || !e.isTrusted || this.isComposing) return;
      const target = e.target as HTMLElement | null;
      if (!target || !this.isTextField(target) || this.isSensitiveField(target)) return;

      let match: any = null;
      try {
        match = this.engine.processKeyEvent(e, target);
      } catch {
        return;
      }

      if (match) {
        if (e.key === 'Tab' || e.key === 'Enter') {
          try {
            e.preventDefault();
            e.stopPropagation();
          } catch {}
        }
        this.safeSendMessage({ type: 'UPDATE_USAGE', snippetId: match.id });
        this.showFeedback(match.shortcut);
      }
    };

    this.inputListener = (e: Event) => {
      if (!this.extensionContextValid || !e.isTrusted || this.isComposing) return;
      if (this.triggerMode !== 'immediate') return;
      const target = e.target as HTMLElement | null;
      if (!target || !this.isTextField(target) || this.isSensitiveField(target)) return;

      let match: any = null;
      try {
        match = this.engine.processInputEvent(e, target);
      } catch {
        return;
      }

      if (match) {
        this.safeSendMessage({ type: 'UPDATE_USAGE', snippetId: match.id });
        this.showFeedback(match.shortcut);
      }
    };

    document.addEventListener('keydown', this.keyListener, { passive: false, capture: true });
    document.addEventListener('input', this.inputListener, { capture: true });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !this.extensionContextValid) {
        this.tryRecoverContext();
      }
    });
  }

  private resolveDeepActiveElement(): HTMLElement | null {
    let active = document.activeElement as HTMLElement | null;
    while (active?.shadowRoot?.activeElement) {
      active = active.shadowRoot.activeElement as HTMLElement;
    }
    return active;
  }

  private insertResolvedText(text: string): boolean {
    if (!text) return false;
    const active = this.resolveDeepActiveElement();
    if (!active || !this.isTextField(active) || this.isSensitiveField(active)) return false;

    if ((active as any).isContentEditable && typeof (active as any).value !== 'string') {
      const selection = document.getSelection();
      if (!selection || selection.rangeCount === 0) return false;
      const range = selection.getRangeAt(0);
      insertMultilineTextAtRange(selection, range, text);
      active.dispatchEvent(new InputEvent('input', { bubbles: true }));
    } else {
      const el = active as HTMLInputElement | HTMLTextAreaElement;
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const before = el.value.slice(0, start);
      const after = el.value.slice(end);
      el.value = before + text + after;
      const pos = before.length + text.length;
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
      const [snips, vars] = await Promise.all([
        this.storage.getSnippets(),
        this.variables.getAll(),
      ]);
      this.engine.load(snips);
      this.engine.setPersistentVariables(vars);
    }, 150);
  }

  private async safeSendMessage(message: any) {
    if (!this.extensionContextValid) return;
    try {
      if (!chrome?.runtime?.id) throw new Error('Extension context invalidated');
      await chrome.runtime.sendMessage(message);
    } catch (err: any) {
      const msg = err?.message ? err.message : String(err);
      if (msg.includes('context invalidated') || msg.includes('Extension context invalidated')) {
        this.handleContextInvalidated();
      }
    }
  }

  private handleContextInvalidated() {
    if (!this.extensionContextValid) return;
    this.extensionContextValid = false;
    if (this.keyListener) {
      document.removeEventListener('keydown', this.keyListener, { capture: true } as any);
    }
    if (this.inputListener) {
      document.removeEventListener('input', this.inputListener, { capture: true } as any);
    }
    try {
      if (!(window as any).__textForgeInvalidatedWarned) {
        (window as any).__textForgeInvalidatedWarned = true;
        console.warn('[TextForge] Extension context invalidated – will attempt silent recovery.');
      }
    } catch {}
  }

  private async tryRecoverContext() {
    if (this.extensionContextValid || !chrome?.runtime?.id) return;
    try {
      const resp = await chrome.runtime.sendMessage({ type: 'GET_SNIPPETS' });
      if (resp?.success) {
        this.engine.load(resp.data || []);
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

if (!(window as any).__textForgeInitialized) {
  (window as any).__textForgeInitialized = true;
  new TextExpansionModular();
}
