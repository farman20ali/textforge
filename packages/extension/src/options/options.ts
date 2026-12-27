/// <reference types="chrome"/>
/**
 * Options page script for extension settings, site permissions, and privacy audit.
 */

import { SitePermissionsModule, STARTER_SITES } from '../modules/permissions/SitePermissionsModule';
import {
  hasClipboardPermission,
  requestClipboardPermission,
} from '../modules/placeholders/ClipboardHelper';

const DEFAULT_EXTENSION_CONFIG = {
  modules: {
    textExpansion: {
      enabled: true,
      triggerMode: 'space',
      caseSensitive: false,
      preserveCase: false,
    },
    analytics: { enabled: true },
  },
  domains: { mode: 'allow', list: [] as string[] },
};

function normalizeOriginInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return SitePermissionsModule.originPatternFromUrl(trimmed);
  }
  const cleanHost = trimmed.replace(/\/.*$/, '');
  if (!cleanHost) return null;
  return `https://${cleanHost}/*`;
}

class OptionsManager {
  private config: any = {};
  private sitePermissions = new SitePermissionsModule();
  private statusTimer: any = null;

  constructor() {
    this.init();
  }

  private async init() {
    await this.loadConfig();
    this.setupEventListeners();
    this.populateSettings();
    await Promise.all([
      this.refreshGrantedSites(),
      this.refreshPrivacySummary(),
      this.refreshClipboardPermission(),
    ]);
  }

  private async loadConfig() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
      this.config = response?.success ? response.data || {} : {};
    } catch (error) {
      console.error('Failed to load config:', error);
      this.config = {};
    }
  }

  private setupEventListeners() {
    document.getElementById('save-settings')?.addEventListener('click', this.saveSettings.bind(this));
    document.getElementById('reset-settings')?.addEventListener('click', this.resetSettings.bind(this));
    document.getElementById('export-backup')?.addEventListener('click', this.exportBackup.bind(this));
    document.getElementById('delete-all-data')?.addEventListener('click', this.deleteAllData.bind(this));

    document
      .getElementById('enable-starter-sites')
      ?.addEventListener('click', this.enableStarterSites.bind(this));
    document
      .getElementById('enable-all-sites')
      ?.addEventListener('click', this.enableAllSites.bind(this));
    document
      .getElementById('revoke-all-sites')
      ?.addEventListener('click', this.revokeAllSites.bind(this));
    document
      .getElementById('add-site-btn')
      ?.addEventListener('click', this.grantCustomSite.bind(this));
    document
      .getElementById('toggle-clipboard-perm')
      ?.addEventListener('click', this.toggleClipboardPermission.bind(this));

    document.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
      checkbox.addEventListener('change', this.handleCheckboxChange.bind(this));
    });
  }

  private renderStarterSites(grantedOrigins: string[]) {
    const grid = document.getElementById('starter-sites-grid');
    if (!grid) return;

    const grantedSet = new Set(grantedOrigins);
    grid.replaceChildren();

    STARTER_SITES.forEach((site) => {
      const label = document.createElement('label');
      label.className = 'starter-chip';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      const allGranted = site.origins.every((o) => grantedSet.has(o));
      cb.checked = allGranted;

      cb.addEventListener('change', async () => {
        if (cb.checked) {
          const ok = await this.sitePermissions.requestOrigins(site.origins);
          if (ok) {
            await chrome.runtime.sendMessage({
              type: 'SYNC_SITE_PERMISSIONS',
              payload: { origins: site.origins },
            });
            this.showStatus(`Enabled ${site.label}`, 'success');
          }
        } else {
          await this.sitePermissions.removeOrigins(site.origins);
          await chrome.runtime.sendMessage({ type: 'SYNC_SITE_PERMISSIONS', payload: { origins: [] } });
          this.showStatus(`Revoked ${site.label}`, 'info');
        }
        await Promise.all([
      this.refreshGrantedSites(),
      this.refreshPrivacySummary(),
      this.refreshClipboardPermission(),
    ]);
      });

      const text = document.createElement('span');
      text.textContent = site.label;

      label.append(cb, text);
      grid.appendChild(label);
    });
  }

  private async refreshGrantedSites() {
    const container = document.getElementById('granted-sites-list');
    const origins = await this.sitePermissions.getGrantedOrigins();
    this.renderStarterSites(origins);
    if (!container) return;

    container.replaceChildren();

    if (origins.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'hint';
      empty.textContent =
        'No websites granted yet. Select starter sites above, click "Enable Starter Sites", or grant a site from the popup.';
      container.appendChild(empty);
      return;
    }

    origins.forEach((origin) => {
      const row = document.createElement('div');
      row.className = 'granted-item';

      const label = document.createElement('span');
      label.className = 'granted-origin';
      label.textContent = origin;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-danger btn-small';
      btn.textContent = 'Revoke';
      btn.addEventListener('click', async () => {
        await this.sitePermissions.removeOrigins([origin]);
        await chrome.runtime.sendMessage({ type: 'SYNC_SITE_PERMISSIONS', payload: { origins: [] } });
        await Promise.all([
      this.refreshGrantedSites(),
      this.refreshPrivacySummary(),
      this.refreshClipboardPermission(),
    ]);
        this.showStatus(`Revoked permission for ${origin}`, 'info');
      });

      row.append(label, btn);
      container.appendChild(row);
    });
  }

  private async enableStarterSites() {
    const origins = SitePermissionsModule.getAllStarterOrigins();
    const granted = await this.sitePermissions.requestOrigins(origins);
    if (granted) {
      await chrome.runtime.sendMessage({ type: 'SYNC_SITE_PERMISSIONS', payload: { origins } });
      await Promise.all([
      this.refreshGrantedSites(),
      this.refreshPrivacySummary(),
      this.refreshClipboardPermission(),
    ]);
      this.showStatus('Starter sites enabled!', 'success');
    } else {
      this.showStatus('Site permission request was cancelled', 'info');
    }
  }

  private async enableAllSites() {
    const origins = ['https://*/*', 'http://*/*'];
    const granted = await this.sitePermissions.requestOrigins(origins);
    if (granted) {
      await chrome.runtime.sendMessage({ type: 'SYNC_SITE_PERMISSIONS', payload: { origins } });
      await Promise.all([
      this.refreshGrantedSites(),
      this.refreshPrivacySummary(),
      this.refreshClipboardPermission(),
    ]);
      this.showStatus('Enabled on all HTTP/HTTPS websites', 'success');
    } else {
      this.showStatus('All-sites permission request was cancelled', 'info');
    }
  }

  private async revokeAllSites() {
    const origins = await this.sitePermissions.getGrantedOrigins();
    if (origins.length === 0) {
      this.showStatus('No site permissions to revoke', 'info');
      return;
    }
    await this.sitePermissions.removeOrigins(origins);
    await chrome.runtime.sendMessage({ type: 'SYNC_SITE_PERMISSIONS', payload: { origins: [] } });
    await Promise.all([
      this.refreshGrantedSites(),
      this.refreshPrivacySummary(),
      this.refreshClipboardPermission(),
    ]);
    this.showStatus('Revoked all website permissions', 'success');
  }

  private async grantCustomSite() {
    const input = document.getElementById('custom-site-input') as HTMLInputElement | null;
    if (!input) return;
    const origin = normalizeOriginInput(input.value);
    if (!origin) {
      this.showStatus('Enter a valid domain or https:// origin', 'error');
      return;
    }

    const granted = await this.sitePermissions.requestOrigins([origin]);
    if (granted) {
      input.value = '';
      await chrome.runtime.sendMessage({
        type: 'SYNC_SITE_PERMISSIONS',
        payload: { origins: [origin] },
      });
      await Promise.all([
      this.refreshGrantedSites(),
      this.refreshPrivacySummary(),
      this.refreshClipboardPermission(),
    ]);
      this.showStatus(`Enabled on ${origin}`, 'success');
    } else {
      this.showStatus('Permission request was cancelled', 'info');
    }
  }

  private async refreshClipboardPermission() {
    const btn = document.getElementById('toggle-clipboard-perm') as HTMLButtonElement | null;
    const status = document.getElementById('clipboard-perm-status');
    if (!btn || !status) return;
    const granted = await hasClipboardPermission();
    btn.textContent = granted
      ? 'Revoke Clipboard Access ({{clipboard}})'
      : 'Grant Clipboard Access ({{clipboard}})';
    status.textContent = granted
      ? 'Granted — {{clipboard}} can read copied text locally'
      : 'Not granted — optional permission requested only for {{clipboard}}';
  }

  private async toggleClipboardPermission() {
    const granted = await hasClipboardPermission();
    if (granted) {
      try {
        await chrome.permissions.remove({ permissions: ['clipboardRead'] });
        this.showStatus('Revoked clipboard permission', 'info');
      } catch {
        this.showStatus('Could not revoke clipboard permission', 'error');
      }
    } else {
      const ok = await requestClipboardPermission();
      this.showStatus(
        ok ? 'Clipboard access granted for {{clipboard}}' : 'Clipboard permission request cancelled',
        ok ? 'success' : 'info'
      );
    }
    await this.refreshClipboardPermission();
  }

  private async refreshPrivacySummary() {
    try {
      const res = await chrome.runtime.sendMessage({ type: 'GET_PRIVACY_SUMMARY' });
      if (!res?.success || !res.data) return;

      const reqEl = document.getElementById('privacy-requests');
      const cspEl = document.getElementById('privacy-csp');
      const storageEl = document.getElementById('privacy-storage');
      const backupEl = document.getElementById('last-backup');

      if (reqEl) reqEl.textContent = `${res.data.outboundRequests ?? 0} (Offline)`;
      if (cspEl) cspEl.textContent = res.data.networkPolicy || "connect-src 'none'";
      if (storageEl) {
        const bytes = Number(res.data.storageBytes || 0);
        storageEl.textContent =
          bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`;
      }
      if (backupEl) {
        const ts = res.data.backupMeta?.lastBackupAt;
        backupEl.textContent = ts ? new Date(ts).toLocaleDateString() : 'Not exported';
      }
    } catch {}
  }

  private populateSettings() {
    const expansionEnabled = document.getElementById('expansion-enabled') as HTMLInputElement | null;
    if (expansionEnabled) {
      expansionEnabled.checked = this.config.modules?.textExpansion?.enabled ?? true;
    }

    const triggerMode = document.getElementById('trigger-mode') as HTMLSelectElement | null;
    if (triggerMode) {
      triggerMode.value = this.config.modules?.textExpansion?.triggerMode ?? 'space';
    }

    const caseMode = document.getElementById('case-mode') as HTMLSelectElement | null;
    if (caseMode) {
      const te = this.config.modules?.textExpansion;
      if (te?.caseSensitive) {
        caseMode.value = 'strict';
      } else if (te?.preserveCase) {
        caseMode.value = 'propagate';
      } else {
        caseMode.value = 'ignore';
      }
    }

    const analyticsEnabled = document.getElementById('analytics-enabled') as HTMLInputElement | null;
    if (analyticsEnabled) {
      analyticsEnabled.checked = this.config.modules?.analytics?.enabled ?? true;
    }

    const domainMode = document.getElementById('domain-mode') as HTMLSelectElement | null;
    if (domainMode) domainMode.value = this.config.domains?.mode || 'allow';

    const domainList = document.getElementById('domain-list') as HTMLTextAreaElement | null;
    if (domainList) domainList.value = (this.config.domains?.list || []).join('\n');
  }

  private async saveSettings() {
    try {
      const settings = this.collectSettings();
      const updatedConfig = {
        ...this.config,
        modules: {
          ...(this.config.modules || {}),
          textExpansion: {
            ...(this.config.modules?.textExpansion || {}),
            enabled: settings.expansionEnabled,
            triggerMode: settings.triggerMode,
            caseSensitive: settings.caseSensitive,
            preserveCase: settings.preserveCase,
          },
          analytics: {
            ...(this.config.modules?.analytics || {}),
            enabled: settings.analyticsEnabled,
          },
        },
        domains: {
          mode: settings.domainMode,
          list: settings.domainList,
        },
      };

      const response = await chrome.runtime.sendMessage({
        type: 'UPDATE_CONFIG',
        payload: updatedConfig,
      });

      if (response?.success) {
        this.config = updatedConfig;
        this.showStatus('Settings saved successfully!', 'success');
      } else {
        throw new Error(response?.error || 'Failed to save settings');
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      this.showStatus('Failed to save settings', 'error');
    }
  }

  private collectSettings() {
    const caseMode =
      (document.getElementById('case-mode') as HTMLSelectElement | null)?.value || 'ignore';
    return {
      expansionEnabled:
        (document.getElementById('expansion-enabled') as HTMLInputElement | null)?.checked ?? true,
      triggerMode:
        (document.getElementById('trigger-mode') as HTMLSelectElement | null)?.value ?? 'space',
      caseSensitive: caseMode === 'strict',
      preserveCase: caseMode === 'propagate',
      analyticsEnabled:
        (document.getElementById('analytics-enabled') as HTMLInputElement | null)?.checked ?? true,
      domainMode:
        (document.getElementById('domain-mode') as HTMLSelectElement | null)?.value || 'allow',
      domainList: ((document.getElementById('domain-list') as HTMLTextAreaElement | null)?.value || '')
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean),
    };
  }

  private async resetSettings() {
    if (!confirm('Reset all settings to defaults? This cannot be undone.')) return;

    try {
      const updatedConfig = {
        ...DEFAULT_EXTENSION_CONFIG,
        createdAt: this.config?.createdAt || Date.now(),
      };
      const response = await chrome.runtime.sendMessage({
        type: 'UPDATE_CONFIG',
        payload: updatedConfig,
      });

      if (response?.success) {
        this.config = updatedConfig;
        this.populateSettings();
        this.showStatus('Settings reset to defaults', 'success');
      } else {
        throw new Error(response?.error || 'Failed to reset settings');
      }
    } catch (error) {
      console.error('Failed to reset settings:', error);
      this.showStatus('Failed to reset settings', 'error');
    }
  }

  private async exportBackup() {
    const btn = document.getElementById('export-backup') as HTMLButtonElement | null;
    if (!btn) return;
    btn.disabled = true;

    try {
      const response = await chrome.runtime.sendMessage({ type: 'EXPORT_SNIPPETS' });
      if (!response?.success) {
        throw new Error(response?.error || 'Export failed');
      }

      const blob = new Blob([JSON.stringify(response.data || [], null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `textforge-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      await chrome.runtime.sendMessage({ type: 'RECORD_BACKUP' });
      await this.refreshPrivacySummary();
      this.showStatus('Local backup exported!', 'success');
    } catch (error) {
      console.error('Backup export failed:', error);
      this.showStatus('Failed to export backup', 'error');
    } finally {
      btn.disabled = false;
    }
  }

  private async deleteAllData() {
    if (
      !confirm(
        'Delete all local snippets, variables, and settings? Export a backup first if you want to keep them.'
      )
    ) {
      return;
    }

    try {
      const res = await chrome.runtime.sendMessage({ type: 'DELETE_ALL_DATA' });
      if (res?.success) {
        await this.loadConfig();
        this.populateSettings();
        await this.refreshPrivacySummary();
        this.showStatus('All local data cleared', 'success');
      } else {
        throw new Error(res?.error || 'Delete failed');
      }
    } catch {
      this.showStatus('Failed to delete local data', 'error');
    }
  }

  private handleCheckboxChange(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.id === 'expansion-enabled') {
      this.showStatus(
        target.checked
          ? 'Text expansion enabled (click Save Settings to persist)'
          : 'Text expansion paused (click Save Settings to persist)',
        'info'
      );
    }
  }

  private showStatus(message: string, type: 'success' | 'error' | 'info' = 'success') {
    const statusElement = document.getElementById('status');
    if (!statusElement) return;

    clearTimeout(this.statusTimer);
    statusElement.textContent = message;
    statusElement.className = `status ${type}`;

    this.statusTimer = setTimeout(() => {
      statusElement.classList.add('hidden');
    }, 3000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new OptionsManager();
});
