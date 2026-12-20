/// <reference types="chrome"/>
/**
 * Background Service Worker - TextForge
 * Simple, clean implementation
 */
import { StorageModule } from './modules/storage/StorageModule';
import { VariablesModule } from './modules/variables/VariablesModule';
import { PlaceholderResolver } from './modules/placeholders/PlaceholderResolver';
import type {
  BackgroundRequest,
  BackgroundResponse,
  ExtensionConfig,
  StoredSnippet,
  TabMessage
} from '@textforge/shared';

// Storage types are defined inside the StorageModule; local interfaces not required here.

class BackgroundService {
  private storage = new StorageModule();
  private variables = new VariablesModule();
  private resolver = new PlaceholderResolver();
  
  constructor() {
    this.initialize();
  }
  
  private async initialize(): Promise<void> {
    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
    chrome.runtime.onInstalled.addListener(this.handleInstalled.bind(this));
    chrome.commands?.onCommand?.addListener(this.handleCommand.bind(this));

    // Omnibox: type `tf <query>` to search snippets
    if (chrome.omnibox) {
      chrome.omnibox.setDefaultSuggestion({ description: 'Search TextForge snippets: type to filter, Enter to insert' });
      chrome.omnibox.onInputChanged.addListener(this.handleOmniboxInputChanged.bind(this));
      chrome.omnibox.onInputEntered.addListener(this.handleOmniboxInputEntered.bind(this));
    }
    
  }
  
  private handleMessage(
    message: BackgroundRequest | any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ): boolean {
    if (!message?.type) {
      sendResponse({ success: false, error: 'Invalid message' });
      return true;
    }

    this.processMessage(message as BackgroundRequest)
      .then(response => sendResponse(response))
      .catch(error => sendResponse({ success: false, error: error.message }));
    
    return true;
  }
  
  private async processMessage(message: BackgroundRequest): Promise<BackgroundResponse<any>> {
    const { type } = message;
    const payload: any = (message as any).payload;
    // Fast-path trivial getters to reduce handler latency
    if (type === 'PING') return { success: true }; 
    switch (type) {
      case 'GET_SNIPPETS': {
        const data = await this.storage.getSnippets();
        return { success: true, data };
      }
      case 'GET_CONFIG': {
        const config = await this.getConfig();
        return { success: true, data: config };
      }
      case 'UPDATE_CONFIG': {
        if (!payload) throw new Error('Missing config payload');
        await this.saveConfig(payload);
        return { success: true };
      }
      case 'GET_STATS': {
        const stats = await this.getStats();
        return { success: true, data: stats };
      }
      case 'CREATE_SNIPPET': {
        if (!payload?.shortcut || !payload?.content) throw new Error('Missing shortcut or content');
        try {
          const created = await this.storage.createSnippet(payload);
          this.notifySnippetsUpdated();
          return { success: true, data: created };
        } catch (err:any) {
          if (err?.message && err.message.includes('Shortcut already exists')) {
            return { success:false, error: 'Duplicate shortcut', code: 'DUPLICATE_SHORTCUT' };
          }
          throw err;
        }
      }
      case 'DELETE_SNIPPET': {
        if (!payload?.id) throw new Error('Missing snippet ID');
        await this.storage.deleteSnippet(payload.id);
        this.notifySnippetsUpdated();
        return { success: true };
      }
      case 'UPDATE_SNIPPET': {
        if (!payload?.id) throw new Error('Missing snippet ID');
        try {
          const updated = await this.storage.updateSnippet(payload.id, payload.updates || {});
          if (!updated) throw new Error('Snippet not found');
          this.notifySnippetsUpdated();
          return { success: true, data: updated };
        } catch (err:any) {
          if (err?.message && err.message.includes('Shortcut already exists')) {
            return { success:false, error: 'Duplicate shortcut', code: 'DUPLICATE_SHORTCUT' };
          }
          throw err;
        }
      }
      case 'UPDATE_USAGE': {
        const snippetId = (message as any).snippetId || payload?.snippetId;
        if (!snippetId) throw new Error('Missing snippetId');
        await this.storage.incrementUsage(snippetId);
        return { success: true };
      }
      case 'EXPORT_SNIPPETS': {
        const data = await this.storage.getSnippets();
        return { success: true, data };
      }
      case 'IMPORT_SNIPPETS': {
        if (!Array.isArray(payload)) throw new Error('Payload must be array');
        let imported = 0;
        let duplicates = 0;
        for (const sn of payload) {
          if (sn?.shortcut && sn?.content) {
            try {
              await this.storage.createSnippet({
                shortcut: String(sn.shortcut),
                content: String(sn.content),
                description: sn.description || '',
                tags: Array.isArray(sn.tags) ? sn.tags : [],
                folder: sn.folder || 'default',
                favorite: Boolean(sn.favorite)
              });
              imported++;
            } catch (e:any) {
              if (e?.message?.includes('Shortcut already exists')) {
                duplicates++;
              } else {
                throw e;
              }
            }
          }
        }
        this.notifySnippetsUpdated();
        return { success: true, data: { imported, duplicates } };
      }
      case 'RESOLVE_CONTENT': {
        if (!payload?.content) throw new Error('Missing content');
        const resolvedText = await this.resolveContentText(String(payload.content));
        return { success: true, data: { text: resolvedText } };
      }
      case 'GET_VARIABLES': {
        const data = await this.variables.getAll();
        return { success: true, data };
      }
      case 'SYNC_NOW': {
        // Local-only prototype: no backend yet.
        // Still return success so UI doesn't feel broken.
        const now = Date.now();
        await chrome.storage.local.set({ [this.STATS_KEY]: { lastSyncAt: now } });
        return { success: true, data: { lastSyncAt: now, mode: 'local' } };
      }
      case 'UPSERT_VARIABLE': {
        if (!payload?.name) throw new Error('Missing variable name');
        const v = await this.variables.upsert(payload.name, payload.value || '');
        chrome.runtime.sendMessage({ type: 'VARIABLES_UPDATED' }).catch(()=>{});
        return { success: true, data: v };
      }
      case 'DELETE_VARIABLE': {
        if (!payload?.name) throw new Error('Missing variable name');
        const removed = await this.variables.delete(payload.name);
        chrome.runtime.sendMessage({ type: 'VARIABLES_UPDATED' }).catch(()=>{});
        return { success: true, data: { removed } };
      }
      default:
        throw new Error(`Unknown message type: ${type}`);
    }
  }

  private notifySnippetsUpdated() {
    chrome.runtime.sendMessage({ type: 'SNIPPETS_UPDATED' }).catch(() => {});
  }

  private async handleCommand(command: string): Promise<void> {
    try {
      switch (command) {
        case 'toggle_expansion':
          await this.toggleExpansion();
          break;
        case 'open_manager':
          await this.openManager();
          break;
        case 'search_snippets':
          await this.openManager({ search: true });
          break;
        default:
          break;
      }
    } catch (e) {
      console.warn('Command failed:', command, e);
    }
  }

  private async handleOmniboxInputChanged(text: string, suggest: (suggestions: chrome.omnibox.SuggestResult[]) => void) {
    try {
      const query = (text || '').trim().toLowerCase();
      const snippets = (await this.storage.getSnippets()) as StoredSnippet[];

      const scored = snippets
        .map(s => {
          const hay = [s.shortcut, s.description, s.content, ...(s.tags || [])]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          const score = query
            ? (hay.includes(query) ? 10 : 0) + (s.shortcut?.toLowerCase().startsWith(query) ? 5 : 0) + (s.usageCount || 0) / 100
            : (s.usageCount || 0) / 10;
          return { s, score };
        })
        .filter(x => (query ? x.score > 0 : true))
        .sort((a, b) => b.score - a.score)
        .slice(0, 6);

      const escape = (v: string) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const suggestions: chrome.omnibox.SuggestResult[] = scored.map(({ s }) => ({
        content: `id:${s.id}`,
        description: `<match>${escape(s.shortcut)}</match> — ${escape(s.description || this.preview(s.content))}`
      }));
      suggest(suggestions);
    } catch (e) {
      console.warn('omnibox inputChanged failed', e);
      suggest([]);
    }
  }

  private async handleOmniboxInputEntered(text: string): Promise<void> {
    try {
      const raw = (text || '').trim();
      const snippets = (await this.storage.getSnippets()) as StoredSnippet[];

      let snippet: StoredSnippet | undefined;
      if (raw.startsWith('id:')) {
        const id = raw.slice(3);
        snippet = snippets.find(s => s.id === id);
      }
      if (!snippet) {
        const q = raw.toLowerCase();
        snippet = snippets.find(s => s.shortcut?.toLowerCase() === q) || snippets.find(s => s.shortcut?.toLowerCase().includes(q));
      }
      if (!snippet) return;

      const resolvedText = await this.resolveContentText(String(snippet.content));

      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (!tab?.id) return;

      const msg: TabMessage = { type: 'DIRECT_INSERT_TEXT', payload: { text: resolvedText } };
      try {
        await chrome.tabs.sendMessage(tab.id, msg);
        await this.storage.incrementUsage(snippet.id);
        this.flashBadge('OK', '#16a34a', 900);
      } catch {
        // Likely unsupported URL (chrome://) or content script not injected.
        this.flashBadge('!', '#b91c1c', 1600);
      }
    } catch (e) {
      console.warn('omnibox inputEntered failed', e);
    }
  }

  private flashBadge(text: string, color: string, ms: number) {
    try {
      chrome.action?.setBadgeText({ text });
      chrome.action?.setBadgeBackgroundColor({ color });
      setTimeout(() => {
        void this.refreshBadgeFromConfig();
      }, ms);
    } catch {}
  }

  private async refreshBadgeFromConfig(config?: ExtensionConfig) {
    try {
      const cfg = config || (await this.getConfig());
      const enabled = cfg?.modules?.textExpansion?.enabled !== false;
      if (enabled) {
        chrome.action?.setBadgeText({ text: '' });
      } else {
        chrome.action?.setBadgeText({ text: 'OFF' });
        chrome.action?.setBadgeBackgroundColor({ color: '#b91c1c' });
      }
    } catch {}
  }

  private preview(content: string): string {
    const v = String(content || '').replace(/\s+/g, ' ').trim();
    return v.length > 60 ? v.slice(0, 60) + '…' : v;
  }

  // Simple config + stats (local only prototype)
  private CONFIG_KEY = 'textforge_config';
  private STATS_KEY = 'textforge_stats';

  private async getConfig(): Promise<ExtensionConfig> {
    const result = await chrome.storage.local.get(this.CONFIG_KEY);
    if (result[this.CONFIG_KEY]) return result[this.CONFIG_KEY];
    const defaults: ExtensionConfig = {
      modules: { textExpansion: { enabled: true, triggerMode: 'space', caseSensitive: false } },
      domains: { mode: 'allow', list: [] },
      createdAt: Date.now()
    };
    return defaults;
  }

  private async saveConfig(config: ExtensionConfig): Promise<void> {
    await chrome.storage.local.set({ [this.CONFIG_KEY]: config });
    chrome.runtime.sendMessage({ type: 'CONFIG_UPDATED' }).catch(()=>{});
  }

  private async toggleExpansion(): Promise<void> {
    const config = await this.getConfig();
    const current = !!config?.modules?.textExpansion?.enabled;
    const next = !current;
    const updated: ExtensionConfig = {
      ...config,
      modules: {
        ...(config.modules || {}),
        textExpansion: {
          ...((config.modules || {}).textExpansion || {}),
          enabled: next
        }
      }
    };
    await this.saveConfig(updated);
    await this.refreshBadgeFromConfig(updated);
  }

  private async openManager(opts?: { search?: boolean }) {
    const url = chrome.runtime.getURL(opts?.search ? 'manager.html?search=1' : 'manager.html');
    await chrome.tabs.create({ url });
  }

  private async resolveContentText(content: string): Promise<string> {
    const [config, vars] = await Promise.all([
      this.getConfig(),
      this.variables.getAll()
    ]);
    this.resolver.setPersistentVariables(vars);
    const resolved = this.resolver.resolve(String(content || ''), { config });
    return resolved.text;
  }

  private async getStats(): Promise<any> {
    const snippets = await this.storage.getSnippets();
    const totalUsage = snippets.reduce((a, s: any) => a + (s.usageCount || 0), 0);
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const dayStartMs = startOfDay.getTime();
    const dailySnippetsUsed = snippets.filter(
      (s: any) => typeof s.lastUsed === 'number' && s.lastUsed >= dayStartMs
    ).length;
    const estimatedSecondsPerExpansion = 15;
    const timesSaved = totalUsage * estimatedSecondsPerExpansion;
    return {
      totalSnippets: snippets.length,
      totalUsage,
      timesSaved,
      dailyUsage: dailySnippetsUsed,
      dailyTimeSaved: dailySnippetsUsed * estimatedSecondsPerExpansion,
      averageUsage: snippets.length ? +(totalUsage / snippets.length).toFixed(2) : 0,
      lastUpdated: Date.now()
    };
  }

  private async handleInstalled(): Promise<void> {
    try {
      await this.ensureDefaultSnippets();
    } catch (e: any) {
      // Can happen if initialization races on fresh installs.
      if (e?.message?.includes('Shortcut already exists')) return;
      throw e;
    }
  }

  private async ensureDefaultSnippets(): Promise<void> {
    const existing = await this.storage.getSnippets();
    if (existing.length === 0) {
      try {
        await this.storage.createSnippet({
          shortcut: 'hello',
          content: 'Hello, World! This is your first TextForge snippet.',
          description: 'Sample greeting snippet',
          tags: ['demo']
        });
      } catch (e: any) {
        if (!e?.message?.includes('Shortcut already exists')) throw e;
      }
      console.log('🌱 Default snippets created');
    }
  }
}

// Initialize
new BackgroundService();