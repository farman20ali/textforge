/// <reference types="chrome"/>
/**
 * Popup Script
 * Quick snippet search, copy, insert, global toggle, and per-site permission grant.
 */

import { SitePermissionsModule } from '../modules/permissions/SitePermissionsModule';

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

class PopupManager {
  private snippets: any[] = [];
  private config: any = {};
  private stats: any = {};
  private isEnabled = true;
  private sitePermissions = new SitePermissionsModule();
  private activeOriginPattern: string | null = null;
  private activeHostname = '';

  constructor() {
    this.initialize();
  }

  private async initialize() {
    await Promise.all([this.loadData(), this.refreshSitePermissionBanner()]);
    this.setupEventListeners();
    this.renderSnippets();
    this.updateStats();
    this.updateStatus();
  }

  private async refreshSitePermissionBanner() {
    const banner = document.getElementById('siteBanner');
    const textEl = document.getElementById('siteStatusText');
    const btn = document.getElementById('enableSiteBtn') as HTMLButtonElement | null;
    if (!banner || !textEl || !btn) return;

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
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
    document.getElementById('searchBox')?.addEventListener('input', this.handleSearch.bind(this));
    document.getElementById('createBtn')?.addEventListener('click', () => this.openManager({ create: '1' }));
    document.getElementById('manageBtn')?.addEventListener('click', () => this.openManager());
    document.getElementById('settingsBtn')?.addEventListener('click', this.openSettings.bind(this));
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
    this.renderSnippets(searchTerm);
  }

  private renderSnippets(searchTerm = '') {
    const container = document.getElementById('snippetsList');
    if (!container) return;

    const filteredSnippets = this.snippets.filter((snippet) => {
      const shortcut = String(snippet.shortcut || '').toLowerCase();
      const content = String(snippet.content || '').toLowerCase();
      const tags = Array.isArray(snippet.tags) ? snippet.tags : [];
      return (
        shortcut.includes(searchTerm) ||
        content.includes(searchTerm) ||
        tags.some((tag: string) => String(tag).toLowerCase().includes(searchTerm))
      );
    });

    if (filteredSnippets.length === 0) {
      container.innerHTML = this.renderEmptyState(searchTerm);
      return;
    }

    const visible = filteredSnippets.slice(0, 10);
    container.innerHTML = visible.map((snippet) => this.renderSnippetItem(snippet)).join('');

    container.querySelectorAll('.snippet-item').forEach((item, index) => {
      item.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('.snippet-actions')) return;
        void this.insertSnippet(visible[index]);
      });
      item.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Enter' && e.target === item) {
          e.preventDefault();
          void this.insertSnippet(visible[index]);
        }
      });
    });

    container.querySelectorAll('.copy-resolved').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const el = e.currentTarget as HTMLElement;
        const id = el.getAttribute('data-id');
        const sn = visible.find((s) => s.id === id);
        if (!sn) return;
        const resolved = await this.sendMessage({
          type: 'RESOLVE_CONTENT',
          payload: { content: sn.content },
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
        const el = e.currentTarget as HTMLElement;
        const id = el.getAttribute('data-id');
        const sn = visible.find((s) => s.id === id);
        if (!sn) return;
        const resolved = await this.sendMessage({
          type: 'RESOLVE_CONTENT',
          payload: { content: sn.content },
        });
        if (!resolved?.success) return;

        const text = resolved.data.text;
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab?.id) return;

        const original = el.textContent || '✏️';
        el.textContent = '…';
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
            }
          }, 1500);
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

  private async sendDirectInsertWithActiveTabFallback(tabId: number, text: string): Promise<boolean> {
    const attempt = () =>
      new Promise<boolean>((resolve) => {
        try {
          chrome.tabs.sendMessage(
            tabId,
            { type: 'DIRECT_INSERT_TEXT', payload: { text } },
            (response) => {
              if (chrome.runtime.lastError) return resolve(false);
              resolve(response?.success !== false);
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

  private renderSnippetItem(snippet: any): string {
    const rawContent = String(snippet.content || '');
    const truncated = rawContent.length > 100 ? rawContent.substring(0, 100) + '...' : rawContent;
    const safeId = escapeHtml(snippet.id);
    const safeShortcut = escapeHtml(snippet.shortcut);
    const safeContent = escapeHtml(truncated);

    const tags = Array.isArray(snippet.tags) ? snippet.tags : [];
    const tagsHtml = tags
      .slice(0, 3)
      .map((tag: string) => `<span class="tag">${escapeHtml(tag)}</span>`)
      .join('');

    return `
      <div class="snippet-item" data-id="${safeId}" tabindex="0">
        <div class="snippet-header">
          <div class="snippet-shortcut">${safeShortcut}</div>
          <div class="snippet-actions">
             <button type="button" class="copy-resolved" data-id="${safeId}" title="Copy resolved">📋</button>
             <button type="button" class="insert-resolved" data-id="${safeId}" title="Insert into active tab">✏️</button>
             <button type="button" class="edit-snippet" data-id="${safeId}" title="Edit snippet">⚙️</button>
          </div>
        </div>
        <div class="snippet-content">${safeContent}</div>
        ${tagsHtml ? `<div class="snippet-tags">${tagsHtml}</div>` : ''}
      </div>
    `;
  }

  private renderEmptyState(searchTerm: string): string {
    if (searchTerm) {
      return `
        <div class="empty-state">
          <div class="empty-icon">🔍</div>
          <div>No snippets found for "${escapeHtml(searchTerm)}"</div>
        </div>
      `;
    }

    return `
      <div class="empty-state">
        <div class="empty-icon">✨</div>
        <div>No snippets yet</div>
        <div class="empty-sub">Create your first snippet to get started</div>
      </div>
    `;
  }

  private async insertSnippet(snippet: any) {
    const resolved = await this.sendMessage({
      type: 'RESOLVE_CONTENT',
      payload: { content: snippet.content },
    });
    if (!resolved?.success) return;

    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (activeTab?.id) {
      const ok = await this.sendDirectInsertWithActiveTabFallback(activeTab.id, resolved.data.text);
      if (ok && snippet.id) {
        await this.sendMessage({ type: 'UPDATE_USAGE', snippetId: snippet.id });
      }
      window.close();
    }
  }

  private async openManager(params?: { search?: string; q?: string; edit?: string; create?: string }) {
    const baseUrl = chrome.runtime.getURL('manager.html');
    const url = new URL(baseUrl);
    if (params?.search) url.searchParams.set('search', params.search);
    if (params?.q) url.searchParams.set('q', params.q);
    if (params?.edit) url.searchParams.set('edit', params.edit);
    if (params?.create) url.searchParams.set('create', params.create);
    await chrome.tabs.create({ url: url.toString() });
    window.close();
  }

  private async openSettings() {
    await chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
    window.close();
  }

  private updateStats() {
    const snippetsUsedElement = document.getElementById('snippetsUsed');
    const timeSavedElement = document.getElementById('timeSaved');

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
