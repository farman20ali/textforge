/**
 * Content Script - TextBlaze Pro
 * Simple text expansion functionality
 */

// REFACTORED: Modular implementation using TextExpansionEngine & StorageModule
import { TextExpansionEngine } from './modules/expansion/TextExpansionEngine';
import { StorageModule } from './modules/storage/StorageModule';
import { VariablesModule } from './modules/variables/VariablesModule';

class TextExpansionModular {
  private engine = new TextExpansionEngine();
  private storage = new StorageModule();
  private variables = new VariablesModule();
  private config: any = null;
  private extensionContextValid = true;
  private keyListener?: (e: KeyboardEvent) => void;
  private triggerMode: string = 'space';

  constructor() {
    this.init();
  }

  private async init() {
    try {
      await this.loadConfig();
      const [snippets, vars] = await Promise.all([
        this.storage.getSnippets(),
        this.variables.getAll()
      ]);
      this.engine.load(snippets);
      this.engine.setPersistentVariables(vars);
      this.applyDomainGate();
      this.bindEvents();
      console.log('✅ Modular content script ready with', snippets.length, 'snippets');
    } catch (e) {
      console.error('Failed to initialize modular content script', e);
    }
  }

  private async loadConfig() {
    try {
      if (!chrome?.runtime?.id) return;
      const resp = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
      if (resp?.success) {
        this.config = resp.data;
        this.triggerMode = this.config?.modules?.textExpansion?.triggerMode || 'space';
        const enabled = this.config?.modules?.textExpansion?.enabled;
        this.engine.setEnabled(enabled !== false);
        const caseSensitive = !!this.config?.modules?.textExpansion?.caseSensitive;
        this.engine.setCaseSensitive(caseSensitive);
      }
    } catch {}
  }

  private applyDomainGate() {
    try {
      if (!this.config?.domains) { this.engine.setDomainAllowed(true); return; }
      const { mode, list } = this.config.domains;
      const host = location.hostname.toLowerCase();
      if (!Array.isArray(list) || list.length === 0) { this.engine.setDomainAllowed(true); return; }
      const match = list.some((d: string) => host === d.toLowerCase() || host.endsWith('.' + d.toLowerCase()));
      this.engine.setDomainAllowed(mode === 'allow' ? match : !match);
    } catch { this.engine.setDomainAllowed(true); }
  }

  private bindEvents() {
    this.keyListener = (e: KeyboardEvent) => {
      if (!this.extensionContextValid) return; // stop processing if context lost
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (!this.isTextField(target)) return;
      if (!this.shouldTrigger(e)) return;
      let match: any = null;
      try {
        match = this.engine.processKeyEvent(e, target as any);
      } catch (err) {
        // Fail silently; engine already defensive
        return;
      }
      if (match) {
        // Prevent default focus/submit behavior only when an expansion actually occurs.
        // This avoids Tab moving focus to buttons/links and Enter submitting forms.
        if (e.key === 'Tab' || e.key === 'Enter') {
          try {
            e.preventDefault();
            e.stopPropagation();
          } catch {}
        }
        this.safeSendMessage({ type: 'UPDATE_USAGE', snippetId: match.id });
        this.showFeedback(target, match.shortcut);
      }
    };
    document.addEventListener('keydown', this.keyListener, { passive: false, capture: true });
    try {
      if (typeof chrome !== 'undefined' && chrome?.runtime?.onMessage) {
        chrome.runtime.onMessage.addListener((msg) => {
          if (msg.type === 'SNIPPETS_UPDATED') {
            this.debouncedReloadSnippets();
          } else if (msg.type === 'CONFIG_UPDATED') {
            this.loadConfig().then(()=> this.applyDomainGate());
          } else if (msg.type === 'DIRECT_INSERT_TEXT') {
            this.insertResolvedText(msg.payload?.text || '');
          } else if (msg.type === 'INSERT_SNIPPET') {
            const sn = msg.payload?.snippet;
            if (sn?.content) {
              try {
                chrome.runtime.sendMessage({ type: 'RESOLVE_CONTENT', payload: { content: sn.content } }, (resp) => {
                  if (resp?.success) this.insertResolvedText(resp.data.text);
                });
              } catch {}
            }
          }
        });
      } else {
        console.warn('[TextForge] chrome.runtime.onMessage unavailable – messaging disabled in this context');
      }
    } catch (err) {
      console.warn('[TextForge] Failed to attach runtime message listener', err);
    }

    // Attempt silent periodic re-validation if context was invalidated
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !this.extensionContextValid) {
        this.tryRecoverContext();
      }
    });
  }

  private insertResolvedText(text: string) {
    if (!text) return;
    const active = document.activeElement as HTMLElement | null;
    if (!active) { try { console.warn('[TextBlaze] No active element to insert text'); } catch {} return; }
    if (this.isTextField(active)) {
      if ((active as any).isContentEditable && typeof (active as any).value !== 'string') {
        // contentEditable
        const selection = document.getSelection();
        if (!selection) return;
        selection.deleteFromDocument();
        const node = document.createTextNode(text);
        const range = selection.getRangeAt(0);
        range.insertNode(node);
        range.setStartAfter(node);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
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

      // Lightweight toast for omnibox/direct inserts
      try {
        this.showToast('Inserted!');
      } catch {}
    }
  }

  private showToast(message: string) {
    const div = document.createElement('div');
    div.textContent = message;
    div.style.cssText = 'position:fixed; top:12px; right:12px; background:#111827; color:#fff; padding:8px 10px; border-radius:8px; font-size:12px; z-index:2147483647; opacity:0.95; box-shadow:0 8px 20px rgba(0,0,0,.25);';
    document.body.appendChild(div);
    setTimeout(() => {
      div.style.transition = 'opacity .25s';
      div.style.opacity = '0';
      setTimeout(() => div.remove(), 250);
    }, 900);
  }

  private shouldTrigger(e: KeyboardEvent): boolean {
    switch (this.triggerMode) {
      case 'immediate':
        return true; // engine will internally filter keys
      case 'tab':
        return e.key === 'Tab';
      case 'enter':
        return e.key === 'Enter';
      case 'ctrlSpace':
        return (e.code === 'Space' && (e.ctrlKey || e.metaKey));
      case 'space':
      default:
        return e.key === ' ';
    }
  }

  // Simple debounce for snippet reloads
  private reloadTimer: any = null;
  private debouncedReloadSnippets() {
    clearTimeout(this.reloadTimer);
    this.reloadTimer = setTimeout(async () => {
      const [snips, vars] = await Promise.all([
        this.storage.getSnippets(),
        this.variables.getAll()
      ]);
      this.engine.load(snips);
      this.engine.setPersistentVariables(vars);
    }, 150);
  }

  private async safeSendMessage(message: any) {
    if (!this.extensionContextValid) return;
    try {
      // chrome.runtime.id is undefined when context invalidated
      if (!chrome?.runtime?.id) throw new Error('Extension context invalidated (no runtime id)');
      await chrome.runtime.sendMessage(message);
    } catch (err: any) {
      const msg = (err && err.message) ? err.message : String(err);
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
    // Provide a minimal console notice (not throwing)
    try {
      if (!(window as any).__textForgeInvalidatedWarned) {
        (window as any).__textForgeInvalidatedWarned = true;
        console.warn('[TextForge] Extension context invalidated – will attempt silent recovery.');
      }
    } catch {}
  }

  private async tryRecoverContext() {
    if (this.extensionContextValid) return;
    if (!chrome?.runtime?.id) return; // still invalid
    try {
      // Ping background
      const resp = await chrome.runtime.sendMessage({ type: 'GET_SNIPPETS' });
      if (resp?.success) {
        this.engine.load(resp.data || []);
        this.extensionContextValid = true;
        if (this.keyListener) {
          document.addEventListener('keydown', this.keyListener, { passive: false, capture: true });
        }
        console.info('[TextForge] Recovered extension context.');
      }
    } catch {
      // Keep silent until next visibility change
    }
  }

  private isTextField(el: HTMLElement): boolean {
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === 'textarea') return true;
    if (tag === 'input') {
      const type = (el as HTMLInputElement).type.toLowerCase();
      return ['text','search','email','url','tel','password'].includes(type);
    }
    if (el.isContentEditable) return true;
    return false;
  }

  private showFeedback(target: HTMLElement, shortcut: string) {
    const div = document.createElement('div');
    div.textContent = `"${shortcut}" expanded`; 
    div.style.cssText = 'position:fixed; background:#222; color:#fff; padding:4px 8px; border-radius:4px; font-size:12px; z-index:2147483647; opacity:0.9;';
    const r = target.getBoundingClientRect();
    div.style.top = (r.top + window.scrollY - 24) + 'px';
    div.style.left = (r.left + window.scrollX) + 'px';
    document.body.appendChild(div);
    setTimeout(()=>{ div.style.transition='opacity .3s'; div.style.opacity='0'; setTimeout(()=>div.remove(),300); }, 1000);
  }
}

// Prevent multiple instances
if (!(window as any).__textForgeInitialized) {
  (window as any).__textForgeInitialized = true;
  // Initialize modular version (keeping legacy initializer minimal)
  new TextExpansionModular();
  console.log('🎯 TextForge content script loaded');
}