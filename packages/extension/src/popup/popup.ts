/// <reference types="chrome"/>
/**
 * Popup Script
 * Quick snippet search, keyboard navigation, copy, insert, Quick Palette, and per-site permission grant.
 */

import { SitePermissionsModule } from '../modules/permissions/SitePermissionsModule';
import { searchSnippets } from '../modules/search/FuzzySearch';
import { hasFormFields } from '../modules/placeholders/FormSchema';
import { hasClipboardPlaceholder } from '../modules/placeholders/PlaceholderResolver';
import { readClipboardTextSafe } from '../modules/placeholders/ClipboardHelper';

class PopupManager {
  private snippets: any[] = [];
  private visibleSnippets: any[] = [];
  private selectedIndex = 0;
  private config: any = {};
  private stats: any = {};
  private isEnabled = true;
  private isInserting = false;
  private sitePermissions = new SitePermissionsModule();
  private activeOriginPattern: string | null = null;
  private activeHostname = '';
  private activeTabInfo: { id?: number; title?: string; url?: string } = {};

  constructor() {
    this.initialize();
  }

  private async initialize() {
    await Promise.all([this.loadData(), this.refreshSitePermissionBanner()]);
    this.setupEventListeners();
    this.renderSnippets();
    this.updateStats();
    this.updateStatus();
    (document.getElementById('searchBox') as HTMLInputElement | null)?.focus();
  }

  private async refreshSitePermissionBanner() {
    const banner = document.getElementById('siteBanner');
    const textEl = document.getElementById('siteStatusText');
    const btn = document.getElementById('enableSiteBtn') as HTMLButtonElement | null;
    if (!banner || !textEl || !btn) return;

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      this.activeTabInfo = { id: tab?.id, title: tab?.title, url: tab?.url };
      const origin = SitePermissionsModule.originPatternFromUrl(tab?.url);
      if (!origin) {
        banner.className = 'site-banner unsupported';
        textEl.textContent = 'Auto-expansion unavailable on browser pages';
        btn.classList.add('hidden');
        return;
      }

      this.activeOriginPattern = origin;
      this.activeHostname = new URL(tab.url!).hostname;
      const granted = await this.sitePermissions.hasOriginPermission(origin);

      if (granted) {
        banner.className = 'site-banner granted';
        textEl.textContent = `Enabled on ${this.activeHostname}`;
        btn.classList.add('hidden');
      } else {
        banner.className = 'site-banner';
        textEl.textContent = `Site access not granted for ${this.activeHostname}`;
        btn.classList.remove('hidden');
      }
    } catch {
      banner.className = 'site-banner unsupported';
      textEl.textContent = 'Manage site permissions in Settings';
      btn.classList.add('hidden');
    }
  }

  private async enableCurrentSite() {
    if (!this.activeOriginPattern) return;
    const granted = await this.sitePermissions.requestOrigins([this.activeOriginPattern]);
    if (granted) {
      await this.sendMessage({
        type: 'SYNC_SITE_PERMISSIONS',
        payload: { origins: [this.activeOriginPattern] },
      });
    }
    await this.refreshSitePermissionBanner();
  }

  private async loadData() {
    try {
      const [snippetsResponse, configResponse, statsResponse] = await Promise.all([
        this.sendMessage({ type: 'GET_SNIPPETS' }),
        this.sendMessage({ type: 'GET_CONFIG' }),
        this.sendMessage({ type: 'GET_STATS' }),
      ]);

      this.snippets = snippetsResponse?.success ? snippetsResponse.data || [] : [];

      if (configResponse?.success) {
        this.config = configResponse.data || {};
        this.isEnabled = this.config?.modules?.textExpansion?.enabled !== false;
      } else {
        this.config = {};
        this.isEnabled = true;
      }

      this.stats = statsResponse?.success ? statsResponse.data || {} : {};
    } catch (error) {
      console.error('Failed to load popup data:', error);
      this.snippets = [];
      this.config = {};
      this.stats = {};
      this.isEnabled = true;
    }
  }

  private setupEventListeners() {
    document.getElementById('statusToggle')?.addEventListener('click', this.toggleStatus.bind(this));
    document.getElementById('enableSiteBtn')?.addEventListener('click', this.enableCurrentSite.bind(this));
    const searchBox = document.getElementById('searchBox') as HTMLInputElement | null;
    searchBox?.addEventListener('input', this.handleSearch.bind(this));
    searchBox?.addEventListener('keydown', this.handleSearchKeydown.bind(this));

    document.getElementById('createBtn')?.addEventListener('click', () => this.openManager({ create: '1' }));
    document.getElementById('paletteBtn')?.addEventListener('click', this.openInPagePalette.bind(this));
    document.getElementById('manageBtn')?.addEventListener('click', () => this.openManager());
    document.getElementById('settingsBtn')?.addEventListener('click', this.openSettings.bind(this));
  }

  private handleSearchKeydown(event: KeyboardEvent) {
    if (this.visibleSnippets.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.selectedIndex = (this.selectedIndex + 1) % this.visibleSnippets.length;
      this.highlightSelected();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.selectedIndex =
        (this.selectedIndex - 1 + this.visibleSnippets.length) % this.visibleSnippets.length;
      this.highlightSelected();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = this.visibleSnippets[this.selectedIndex];
      if (target) void this.insertSnippet(target);
    }
  }

  private highlightSelected() {
    const container = document.getElementById('snippetsList');
    if (!container) return;
    container.querySelectorAll('.snippet-item').forEach((el, idx) => {
      el.classList.toggle('selected', idx === this.selectedIndex);
    });
  }

  private async openInPagePalette() {
    const tabId = this.activeTabInfo.id;
    if (!tabId || !this.activeOriginPattern) {
      await this.openManager({ search: '1' });
      return;
    }

    const sendOpen = () =>
      new Promise<boolean>((resolve) => {
        try {
          chrome.tabs.sendMessage(tabId, { type: 'OPEN_PALETTE' }, () => {
            if (chrome.runtime.lastError) return resolve(false);
            resolve(true);
          });
        } catch {
          resolve(false);
        }
      });

    let ok = await sendOpen();
    if (!ok) {
      try {
        await chrome.scripting.insertCSS({ target: { tabId }, files: ['content.css'] });
        await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
        ok = await sendOpen();
      } catch {
        ok = false;
      }
    }

    if (ok) {
      window.close();
    } else {
      await this.openManager({ search: '1' });
    }
  }

  private async toggleStatus() {
    this.isEnabled = !this.isEnabled;

    const updatedConfig = {
      ...this.config,
      modules: {
        ...(this.config.modules || {}),
        textExpansion: {
          ...((this.config.modules && this.config.modules.textExpansion) || {}),
          enabled: this.isEnabled,
        },
      },
    };

    await this.sendMessage({
      type: 'UPDATE_CONFIG',
      payload: updatedConfig,
    });

    this.config = updatedConfig;
    this.updateStatus();
  }

  private updateStatus() {
    const toggle = document.getElementById('statusToggle');
    const label = document.getElementById('statusLabel');
    if (toggle) {
      toggle.classList.toggle('active', this.isEnabled);
      toggle.setAttribute('aria-checked', String(this.isEnabled));
    }
    if (label) {
      label.textContent = this.isEnabled ? 'Expansion active' : 'Expansion paused';
    }
  }

  private handleSearch(event: Event) {
    const searchTerm = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.selectedIndex = 0;
    this.renderSnippets(searchTerm);
  }

  private renderSnippets(searchTerm = '') {
    const container = document.getElementById('snippetsList');
    if (!container) return;

    const filteredSnippets = searchSnippets(this.snippets, searchTerm);

    if (filteredSnippets.length === 0) {
      this.visibleSnippets = [];
      container.replaceChildren(this.createEmptyStateElement(searchTerm));
      return;
    }

    this.visibleSnippets = filteredSnippets.slice(0, 12);
    if (this.selectedIndex >= this.visibleSnippets.length) {
      this.selectedIndex = 0;
    }

    const fragment = document.createDocumentFragment();
    this.visibleSnippets.forEach((snippet, index) => {
      fragment.appendChild(this.createSnippetItemElement(snippet, index === this.selectedIndex));
    });
    container.replaceChildren(fragment);

    container.querySelectorAll('.snippet-item').forEach((item, index) => {
      item.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('.snippet-actions')) return;
        void this.insertSnippet(this.visibleSnippets[index]);
      });
      item.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Enter' && e.target === item) {
          e.preventDefault();
          void this.insertSnippet(this.visibleSnippets[index]);
        }
      });
    });

    container.querySelectorAll('.copy-resolved').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const el = e.currentTarget as HTMLElement;
        const id = el.getAttribute('data-id');
        const sn = this.visibleSnippets.find((s) => s.id === id);
        if (!sn) return;
        const clipboard = hasClipboardPlaceholder(sn.content)
          ? await readClipboardTextSafe()
          : '';
        const resolved = await this.sendMessage({
          type: 'RESOLVE_CONTENT',
          payload: {
            content: sn.content,
            clipboard,
            page: { title: this.activeTabInfo.title, url: this.activeTabInfo.url },
          },
        });
        if (resolved?.success) {
          try {
            await navigator.clipboard.writeText(resolved.data.text);
            const original = el.textContent || '📋';
            el.textContent = '✔';
            el.classList.add('btn-success');
            setTimeout(() => {
              if (el.isConnected) {
                el.textContent = original;
                el.classList.remove('btn-success');
              }
            }, 1200);
          } catch {
            el.textContent = 'Err';
            el.classList.add('btn-error');
          }
        }
      });
    });

    container.querySelectorAll('.insert-resolved').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (this.isInserting) return;
        const el = e.currentTarget as HTMLButtonElement;
        const id = el.getAttribute('data-id');
        const sn = this.visibleSnippets.find((s) => s.id === id);
        if (!sn) return;

        this.isInserting = true;
        el.disabled = true;
        const original = el.textContent || '⚡';
        el.textContent = '…';

        try {
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (!activeTab?.id) return;

          if (hasFormFields(sn.content)) {
            const dispatched = await this.sendInsertSnippetWithActiveTabFallback(activeTab.id, sn);
            if (dispatched) {
              window.close();
              return;
            }
          }

          const clipboard = hasClipboardPlaceholder(sn.content)
            ? await readClipboardTextSafe()
            : '';
          const resolved = await this.sendMessage({
            type: 'RESOLVE_CONTENT',
            payload: {
              content: sn.content,
              clipboard,
              page: { title: this.activeTabInfo.title, url: this.activeTabInfo.url },
            },
          });
          if (!resolved?.success) return;

          const text = resolved.data.text;
          const ok = await this.sendDirectInsertWithActiveTabFallback(activeTab.id, text);

          if (ok) {
            await this.sendMessage({ type: 'UPDATE_USAGE', snippetId: sn.id });
            if (el.isConnected) {
              el.textContent = '✔';
              el.classList.add('btn-success');
            }
            setTimeout(() => {
              try {
                window.close();
              } catch {}
            }, 350);
          } else if (el.isConnected) {
            el.textContent = 'Err';
            el.classList.add('btn-error');
            setTimeout(() => {
              if (el.isConnected) {
                el.textContent = original;
                el.classList.remove('btn-error');
                el.disabled = false;
              }
            }, 1500);
          }
        } finally {
          this.isInserting = false;
          if (el.isConnected && !el.classList.contains('btn-error')) {
            el.disabled = false;
          }
        }
      });
    });

    container.querySelectorAll('.edit-snippet').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = (e.currentTarget as HTMLElement).getAttribute('data-id');
        if (!id) return;
        await this.openManager({ edit: id });
      });
    });
  }

  private async sendInsertSnippetWithActiveTabFallback(tabId: number, snippet: any): Promise<boolean> {
    const attempt = () =>
      new Promise<boolean>((resolve) => {
        try {
          chrome.tabs.sendMessage(
            tabId,
            { type: 'INSERT_SNIPPET', payload: { snippet } },
            () => {
              if (chrome.runtime.lastError) return resolve(false);
              resolve(true);
            }
          );
        } catch {
          resolve(false);
        }
      });

    if (await attempt()) return true;

    try {
      await chrome.scripting.insertCSS({ target: { tabId, allFrames: true }, files: ['content.css'] });
      await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: ['content.js'] });
      return await attempt();
    } catch {
      return false;
    }
  }

  private async sendDirectInsertWithActiveTabFallback(tabId: number, text: string): Promise<boolean> {
    const attempt = () =>
      new Promise<boolean>((resolve) => {
        try {
          chrome.tabs.sendMessage(
            tabId,
            { type: 'DIRECT_INSERT_TEXT', payload: { text } },
            (response) => {
              if (chrome.runtime.lastError) return resolve(false);
              resolve(response?.success === true);
            }
          );
        } catch {
          resolve(false);
        }
      });

    if (await attempt()) return true;

    try {
      await chrome.scripting.insertCSS({ target: { tabId, allFrames: true }, files: ['content.css'] });
      await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: ['content.js'] });
      return await attempt();
    } catch {
      return false;
    }
  }

  private createSnippetItemElement(snippet: any, isSelected: boolean): HTMLElement {
    const rawContent = String(snippet.content || '');
    const truncated = rawContent.length > 100 ? rawContent.substring(0, 100) + '...' : rawContent;
    const id = String(snippet.id ?? '');

    const item = document.createElement('div');
    item.className = `snippet-item${isSelected ? ' selected' : ''}`;
    item.setAttribute('data-id', id);
    item.tabIndex = 0;

    const header = document.createElement('div');
    header.className = 'snippet-header';

    const shortcut = document.createElement('div');
    shortcut.className = 'snippet-shortcut';
    shortcut.textContent = String(snippet.shortcut ?? '');

    const actions = document.createElement('div');
    actions.className = 'snippet-actions';

    const makeActionBtn = (cls: string, label: string, icon: string) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = cls;
      btn.setAttribute('data-id', id);
      btn.title = label;
      btn.setAttribute('aria-label', label);
      btn.textContent = icon;
      return btn;
    };

    actions.append(
      makeActionBtn('copy-resolved', 'Copy resolved', '📋'),
      makeActionBtn('insert-resolved', 'Insert into active tab', '⚡'),
      makeActionBtn('edit-snippet', 'Edit snippet', '✏️')
    );

    header.append(shortcut, actions);

    const contentEl = document.createElement('div');
    contentEl.className = 'snippet-content';
    contentEl.textContent = truncated;

    item.append(header, contentEl);

    const tags = Array.isArray(snippet.tags) ? snippet.tags.slice(0, 3) : [];
    if (tags.length > 0) {
      const tagsWrap = document.createElement('div');
      tagsWrap.className = 'snippet-tags';
      tags.forEach((tag: string) => {
        const span = document.createElement('span');
        span.className = 'tag';
        span.textContent = String(tag);
        tagsWrap.appendChild(span);
      });
      item.appendChild(tagsWrap);
    }

    return item;
  }

  private createEmptyStateElement(searchTerm: string): HTMLElement {
    const wrap = document.createElement('div');
    wrap.className = 'empty-state';

    const icon = document.createElement('div');
    icon.className = 'empty-icon';

    const msg = document.createElement('div');

    if (searchTerm) {
      icon.textContent = '🔍';
      msg.textContent = `No snippets found for "${searchTerm}"`;
      wrap.append(icon, msg);
      return wrap;
    }

    icon.textContent = '✨';
    msg.textContent = 'No snippets yet';
    const sub = document.createElement('div');
    sub.className = 'empty-sub';
    sub.textContent = 'Create your first snippet to get started';
    wrap.append(icon, msg, sub);
    return wrap;
  }

  private async insertSnippet(snippet: any) {
    if (!snippet || this.isInserting) return;
    this.isInserting = true;
    try {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!activeTab?.id) return;

      if (hasFormFields(snippet.content)) {
        const dispatched = await this.sendInsertSnippetWithActiveTabFallback(activeTab.id, snippet);
        if (dispatched) window.close();
        return;
      }

      const clipboard = hasClipboardPlaceholder(snippet.content)
        ? await readClipboardTextSafe()
        : '';
      const resolved = await this.sendMessage({
        type: 'RESOLVE_CONTENT',
        payload: {
          content: snippet.content,
          clipboard,
          page: { title: this.activeTabInfo.title, url: this.activeTabInfo.url },
        },
      });
      if (!resolved?.success) return;

      const ok = await this.sendDirectInsertWithActiveTabFallback(activeTab.id, resolved.data.text);
      if (ok) {
        if (snippet.id) {
          await this.sendMessage({ type: 'UPDATE_USAGE', snippetId: snippet.id });
        }
        window.close();
      }
    } finally {
      this.isInserting = false;
    }
  }

  private async openManager(params?: { search?: string; q?: string; edit?: string; create?: string }) {
    const baseUrl = chrome.runtime.getURL('manager.html');
    const url = new URL(baseUrl);
    if (params?.search) url.searchParams.set('search', params.search);
    if (params?.q) url.searchParams.set('q', params.q);
    if (params?.edit) url.searchParams.set('edit', params.edit);
    if (params?.create) url.searchParams.set('create', params.create);

    try {
      const existingTabs = await chrome.tabs.query({ url: `${baseUrl}*` });
      const existing = existingTabs.find((tab) => typeof tab.id === 'number');
      if (existing?.id !== undefined) {
        if (typeof existing.windowId === 'number') {
          await chrome.windows.update(existing.windowId, { focused: true }).catch(() => {});
        }
        await chrome.tabs.update(existing.id, { active: true });
        try {
          const ack = await chrome.tabs.sendMessage(existing.id, {
            type: 'MANAGER_OPEN_ACTION',
            payload: params || {},
          });
          if (ack?.success) {
            window.close();
            return;
          }
        } catch {}
        await chrome.tabs.update(existing.id, { url: url.toString(), active: true });
        window.close();
        return;
      }
    } catch {}

    await chrome.tabs.create({ url: url.toString() });
    window.close();
  }

  private async openSettings() {
    await chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
    window.close();
  }

  private updateStats() {
    const totalEl = document.getElementById('totalSnippets');
    const snippetsUsedElement = document.getElementById('snippetsUsed');
    const timeSavedElement = document.getElementById('timeSaved');

    if (totalEl) {
      totalEl.textContent = String(this.stats.totalSnippets ?? this.snippets.length ?? 0);
    }

    if (snippetsUsedElement) {
      snippetsUsedElement.textContent = String(this.stats.totalUsage ?? 0);
    }

    if (timeSavedElement) {
      const timeSaved = Number(this.stats.timesSaved ?? 0);
      timeSavedElement.textContent =
        timeSaved >= 60 ? `${Math.round(timeSaved / 60)}m` : `${timeSaved}s`;
    }
  }

  private sendMessage(message: any): Promise<any> {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (response) => {
          if (chrome.runtime.lastError) {
            resolve({ success: false, error: chrome.runtime.lastError.message });
            return;
          }
          if (!response) {
            resolve({ success: false, error: 'No response from background script' });
            return;
          }
          resolve(response);
        });
      } catch (err: any) {
        resolve({ success: false, error: err?.message || 'Failed to send message' });
      }
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new PopupManager());
} else {
  new PopupManager();
}
