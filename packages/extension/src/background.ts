/// <reference types="chrome"/>
/**
 * Background Service Worker - TextForge
 */
import { StorageModule, CURRENT_SCHEMA_VERSION } from './modules/storage/StorageModule';
import { VariablesModule } from './modules/variables/VariablesModule';
import { PlaceholderResolver } from './modules/placeholders/PlaceholderResolver';
import { SitePermissionsModule } from './modules/permissions/SitePermissionsModule';
import type {
  BackgroundRequest,
  BackgroundResponse,
  ExtensionConfig,
  StoredSnippet,
  TabMessage,
} from '@textforge/shared';

const BACKUP_ALARM_NAME = 'textforge-monthly-backup-reminder';
const BACKUP_REMINDER_MINUTES = 60 * 24 * 30; // 30 days

class BackgroundService {
  private storage = new StorageModule();
  private variables = new VariablesModule();
  private resolver = new PlaceholderResolver();
  private sitePermissions = new SitePermissionsModule();

  private CONFIG_KEY = 'textforge_config';
  private STATS_KEY = 'textforge_stats';
  private BACKUP_META_KEY = 'textforge_backup_meta';

  constructor() {
    this.initialize();
  }

  private async initialize(): Promise<void> {
    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
    chrome.runtime.onInstalled.addListener(this.handleInstalled.bind(this));
    chrome.runtime.onStartup?.addListener(() => {
      void this.sitePermissions.syncRegisteredContentScripts();
    });
    chrome.commands?.onCommand?.addListener(this.handleCommand.bind(this));

    chrome.permissions?.onAdded?.addListener((perms) => {
      const origins = (perms.origins || []).filter(
        (o) => o.startsWith('http://') || o.startsWith('https://')
      );
      void this.sitePermissions.syncRegisteredContentScripts();
      if (origins.length > 0) {
        void this.sitePermissions.injectIntoMatchingTabs(origins);
      }
    });

    chrome.permissions?.onRemoved?.addListener(() => {
      void this.sitePermissions.syncRegisteredContentScripts();
    });

    chrome.alarms?.onAlarm?.addListener(this.handleAlarm.bind(this));

    if (chrome.omnibox) {
      chrome.omnibox.setDefaultSuggestion({
        description: 'Search TextForge snippets: type to filter, Enter to insert',
      });
      chrome.omnibox.onInputChanged.addListener(this.handleOmniboxInputChanged.bind(this));
      chrome.omnibox.onInputEntered.addListener(this.handleOmniboxInputEntered.bind(this));
    }

    await this.storage.migrateIfNeeded();
    await this.sitePermissions.syncRegisteredContentScripts();
    await this.refreshBadgeFromConfig();
  }

  private handleMessage(
    message: BackgroundRequest | any,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ): boolean {
    if (!message?.type) {
      sendResponse({ success: false, error: 'Invalid message' });
      return true;
    }

    this.processMessage(message as BackgroundRequest)
      .then((response) => sendResponse(response))
      .catch((error) => sendResponse({ success: false, error: error.message }));

    return true;
  }

  private async processMessage(message: BackgroundRequest): Promise<BackgroundResponse<any>> {
    const { type } = message;
    const payload: any = (message as any).payload;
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
        await this.refreshBadgeFromConfig(payload);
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
        } catch (err: any) {
          if (err?.message && err.message.includes('Shortcut already exists')) {
            return { success: false, error: 'Duplicate shortcut', code: 'DUPLICATE_SHORTCUT' };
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
      case 'GET_TRASH': {
        const data = await this.storage.getTrashedSnippets();
        return { success: true, data };
      }
      case 'RESTORE_SNIPPET': {
        if (!payload?.id) throw new Error('Missing snippet ID');
        const restored = await this.storage.restoreSnippet(payload.id);
        this.notifySnippetsUpdated();
        return { success: true, data: restored };
      }
      case 'PERMANENT_DELETE_SNIPPET': {
        if (!payload?.id) throw new Error('Missing snippet ID');
        await this.storage.permanentlyDeleteSnippet(payload.id);
        this.notifySnippetsUpdated();
        return { success: true };
      }
      case 'EMPTY_TRASH': {
        const removed = await this.storage.emptyTrash();
        this.notifySnippetsUpdated();
        return { success: true, data: { removed } };
      }
      case 'BULK_UPDATE_SNIPPETS': {
        if (!Array.isArray(payload?.ids)) throw new Error('Missing snippet IDs');
        const count = await this.storage.bulkUpdateSnippets(payload.ids, payload.updates || {});
        this.notifySnippetsUpdated();
        return { success: true, data: { updated: count } };
      }
      case 'BULK_DELETE_SNIPPETS': {
        if (!Array.isArray(payload?.ids)) throw new Error('Missing snippet IDs');
        const count = await this.storage.bulkTrashSnippets(payload.ids);
        this.notifySnippetsUpdated();
        return { success: true, data: { deleted: count } };
      }
      case 'BULK_RESTORE_SNIPPETS': {
        if (!Array.isArray(payload?.ids)) throw new Error('Missing snippet IDs');
        const count = await this.storage.bulkRestoreSnippets(payload.ids);
        this.notifySnippetsUpdated();
        return { success: true, data: { restored: count } };
      }
      case 'UPDATE_SNIPPET': {
        if (!payload?.id) throw new Error('Missing snippet ID');
        try {
          const updated = await this.storage.updateSnippet(payload.id, payload.updates || {});
          if (!updated) throw new Error('Snippet not found');
          this.notifySnippetsUpdated();
          return { success: true, data: updated };
        } catch (err: any) {
          if (err?.message && err.message.includes('Shortcut already exists')) {
            return { success: false, error: 'Duplicate shortcut', code: 'DUPLICATE_SHORTCUT' };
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
                favorite: Boolean(sn.favorite),
              });
              imported++;
            } catch (e: any) {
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
        if (typeof payload?.content !== 'string') throw new Error('Missing content');
        const resolved = await this.resolveContent(payload.content, {
          page: payload.page,
          clipboard: payload.clipboard,
          selection: payload.selection,
          formValues: payload.formValues,
        });
        return { success: true, data: resolved };
      }
      case 'GET_VARIABLES': {
        const data = await this.variables.getAll();
        return { success: true, data };
      }
      case 'UPSERT_VARIABLE': {
        if (!payload?.name) throw new Error('Missing variable name');
        const v = await this.variables.upsert(payload.name, payload.value || '');
        this.broadcastUpdate('VARIABLES_UPDATED');
        return { success: true, data: v };
      }
      case 'DELETE_VARIABLE': {
        if (!payload?.name) throw new Error('Missing variable name');
        const removed = await this.variables.delete(payload.name);
        this.broadcastUpdate('VARIABLES_UPDATED');
        return { success: true, data: { removed } };
      }
      case 'SYNC_NOW': {
        const now = Date.now();
        await chrome.storage.local.set({ [this.STATS_KEY]: { lastSyncAt: now } });
        return { success: true, data: { lastSyncAt: now, mode: 'local' } };
      }
      case 'GET_SITE_PERMISSIONS': {
        const origins = await this.sitePermissions.getGrantedOrigins();
        return { success: true, data: { origins } };
      }
      case 'SYNC_SITE_PERMISSIONS': {
        const origins = await this.sitePermissions.syncRegisteredContentScripts();
        const injectOrigins = Array.isArray(payload?.origins) ? payload.origins : origins;
        if (injectOrigins.length > 0) {
          await this.sitePermissions.injectIntoMatchingTabs(injectOrigins);
        }
        return { success: true, data: { origins } };
      }
      case 'GET_PRIVACY_SUMMARY': {
        const [snippets, vars, origins, bytesInUse, backupRes] = await Promise.all([
          this.storage.getSnippets(),
          this.variables.getAll(),
          this.sitePermissions.getGrantedOrigins(),
          chrome.storage.local.getBytesInUse?.().catch(() => 0) ?? Promise.resolve(0),
          chrome.storage.local.get(this.BACKUP_META_KEY),
        ]);
        return {
          success: true,
          data: {
            outboundRequests: 0,
            networkPolicy: "connect-src 'none'",
            schemaVersion: CURRENT_SCHEMA_VERSION,
            snippetCount: snippets.length,
            variableCount: vars.length,
            grantedOrigins: origins,
            storageBytes: bytesInUse,
            backupMeta: backupRes[this.BACKUP_META_KEY] || {},
          },
        };
      }
      case 'RECORD_BACKUP': {
        const now = Date.now();
        await chrome.storage.local.set({
          [this.BACKUP_META_KEY]: { lastBackupAt: now, reminderDue: false },
        });
        await this.refreshBadgeFromConfig();
        return { success: true, data: { lastBackupAt: now } };
      }
      case 'DELETE_ALL_DATA': {
        await chrome.storage.local.clear();
        await this.ensureDefaultSnippets();
        this.notifySnippetsUpdated();
        this.broadcastUpdate('VARIABLES_UPDATED');
        this.broadcastUpdate('CONFIG_UPDATED');
        await this.refreshBadgeFromConfig();
        return { success: true };
      }
      default:
        throw new Error(`Unknown message type: ${type}`);
    }
  }

  private broadcastUpdate(type: 'SNIPPETS_UPDATED' | 'CONFIG_UPDATED' | 'VARIABLES_UPDATED') {
    chrome.runtime.sendMessage({ type }).catch(() => {});
    chrome.tabs?.query({}, (tabs) => {
      for (const tab of tabs || []) {
        if (tab.id != null) {
          chrome.tabs.sendMessage(tab.id, { type }).catch(() => {});
        }
      }
    });
  }

  private notifySnippetsUpdated() {
    this.broadcastUpdate('SNIPPETS_UPDATED');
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
          await this.openCommandPaletteOrManager();
          break;
        default:
          break;
      }
    } catch (e) {
      console.warn('Command failed:', command, e);
    }
  }

  private async handleOmniboxInputChanged(
    text: string,
    suggest: (suggestions: chrome.omnibox.SuggestResult[]) => void
  ) {
    try {
      const query = (text || '').trim().toLowerCase();
      const snippets = (await this.storage.getSnippets()) as StoredSnippet[];

      const scored = snippets
        .map((s) => {
          const hay = [s.shortcut, s.description, s.content, ...(s.tags || [])]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          const score = query
            ? (hay.includes(query) ? 10 : 0) +
              (s.shortcut?.toLowerCase().startsWith(query) ? 5 : 0) +
              (s.usageCount || 0) / 100
            : (s.usageCount || 0) / 10;
          return { s, score };
        })
        .filter((x) => (query ? x.score > 0 : true))
        .sort((a, b) => b.score - a.score)
        .slice(0, 6);

      const escape = (v: string) =>
        String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const suggestions: chrome.omnibox.SuggestResult[] = scored.map(({ s }) => ({
        content: `id:${s.id}`,
        description: `<match>${escape(s.shortcut)}</match> — ${escape(s.description || this.preview(s.content))}`,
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
        snippet = snippets.find((s) => s.id === id);
      }
      if (!snippet) {
        const q = raw.toLowerCase();
        snippet =
          snippets.find((s) => s.shortcut?.toLowerCase() === q) ||
          snippets.find((s) => s.shortcut?.toLowerCase().includes(q));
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

  private async openCommandPaletteOrManager(): Promise<void> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (tab?.id && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
        try {
          await chrome.tabs.sendMessage(tab.id, { type: 'OPEN_PALETTE' });
          return;
        } catch {
          // If content script is not injected yet on this tab, attempt activeTab injection
          try {
            await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ['content.css'] });
            await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
            await chrome.tabs.sendMessage(tab.id, { type: 'OPEN_PALETTE' });
            return;
          } catch {}
        }
      }
    } catch {}
    await this.openManager({ search: true });
  }

  private async getConfig(): Promise<ExtensionConfig> {
    const result = await chrome.storage.local.get(this.CONFIG_KEY);
    if (result[this.CONFIG_KEY]) return result[this.CONFIG_KEY] as ExtensionConfig;
    return {
      modules: {
        textExpansion: {
          enabled: true,
          triggerMode: 'space',
          caseSensitive: false,
          preserveCase: false,
        },
        analytics: { enabled: true },
      },
      domains: { mode: 'allow', list: [] },
      createdAt: Date.now(),
    };
  }

  private async saveConfig(config: ExtensionConfig): Promise<void> {
    await chrome.storage.local.set({ [this.CONFIG_KEY]: config });
    this.broadcastUpdate('CONFIG_UPDATED');
  }

  private async toggleExpansion(): Promise<void> {
    const config = await this.getConfig();
    const current = config?.modules?.textExpansion?.enabled !== false;
    const next = !current;
    const updated: ExtensionConfig = {
      ...config,
      modules: {
        ...(config.modules || {}),
        textExpansion: {
          ...((config.modules || {}).textExpansion || {}),
          enabled: next,
        },
      },
    };
    await this.saveConfig(updated);
    await this.refreshBadgeFromConfig(updated);
  }

  private async openManager(opts?: { search?: boolean }) {
    const url = chrome.runtime.getURL(opts?.search ? 'manager.html?search=1' : 'manager.html');
    await chrome.tabs.create({ url });
  }

  private async resolveContent(
    content: string,
    opts?: {
      page?: { title?: string; url?: string };
      clipboard?: string;
      selection?: string;
      formValues?: Record<string, string>;
    }
  ): Promise<{ text: string; cursorIndex?: number }> {
    const [config, vars, snippets] = await Promise.all([
      this.getConfig(),
      this.variables.getAll(),
      this.storage.getSnippets(),
    ]);
    this.resolver.setPersistentVariables(vars);
    this.resolver.setSnippets(snippets);
    return this.resolver.resolve(String(content || ''), {
      config,
      page: opts?.page,
      clipboard: opts?.clipboard,
      selection: opts?.selection,
      formValues: opts?.formValues,
      snippets,
    });
  }

  private async resolveContentText(
    content: string,
    page?: { title?: string; url?: string }
  ): Promise<string> {
    const resolved = await this.resolveContent(content, { page });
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
      lastUpdated: Date.now(),
    };
  }

  private async handleInstalled(details: chrome.runtime.InstalledDetails): Promise<void> {
    try {
      await this.storage.migrateIfNeeded();
      await this.ensureDefaultSnippets();
      await this.sitePermissions.syncRegisteredContentScripts();
      await this.ensureBackupAlarm();

      if (details.reason === 'install') {
        await chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
      }
    } catch (e: any) {
      if (e?.message?.includes('Shortcut already exists')) return;
      throw e;
    }
  }

  private async ensureBackupAlarm(): Promise<void> {
    if (!chrome?.alarms) return;
    try {
      const existing = await chrome.alarms.get(BACKUP_ALARM_NAME);
      if (!existing) {
        chrome.alarms.create(BACKUP_ALARM_NAME, {
          delayInMinutes: BACKUP_REMINDER_MINUTES,
          periodInMinutes: BACKUP_REMINDER_MINUTES,
        });
      }
    } catch {}
  }

  private async handleAlarm(alarm: chrome.alarms.Alarm): Promise<void> {
    if (alarm.name !== BACKUP_ALARM_NAME) return;
    try {
      const res = await chrome.storage.local.get(this.BACKUP_META_KEY);
      const meta = res[this.BACKUP_META_KEY] || {};
      await chrome.storage.local.set({
        [this.BACKUP_META_KEY]: { ...meta, reminderDue: true },
      });
    } catch {}
  }

  private async ensureDefaultSnippets(): Promise<void> {
    const existing = await this.storage.getSnippets();
    if (existing.length === 0) {
      try {
        await this.storage.createSnippet({
          shortcut: 'hello',
          content: 'Hello, World! This is your first TextForge snippet.',
          description: 'Sample greeting snippet',
          tags: ['demo'],
        });
      } catch (e: any) {
        if (!e?.message?.includes('Shortcut already exists')) throw e;
      }
    }
  }
}

new BackgroundService();
