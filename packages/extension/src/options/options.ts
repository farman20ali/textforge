/**
 * Options page script for extension settings.
 */

const DEFAULT_EXTENSION_CONFIG = {
  modules: {
    textExpansion: { enabled: true, triggerMode: 'space', caseSensitive: false },
    analytics: { enabled: true },
  },
  domains: { mode: 'allow', list: [] as string[] },
};

class OptionsManager {
  private config: any = {};

  constructor() {
    this.init();
  }

  private async init() {
    await this.loadConfig();
    this.setupEventListeners();
    this.populateSettings();
  }

  private async loadConfig() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
      if (response?.success) {
        this.config = response.data || {};
      } else {
        this.config = {};
      }
    } catch (error) {
      console.error('Failed to load config:', error);
      this.config = {};
    }
  }

  private setupEventListeners() {
    document.getElementById('save-settings')?.addEventListener('click', this.saveSettings.bind(this));
    document.getElementById('reset-settings')?.addEventListener('click', this.resetSettings.bind(this));
    document.getElementById('export-backup')?.addEventListener('click', this.exportBackup.bind(this));

    document.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
      checkbox.addEventListener('change', this.handleCheckboxChange.bind(this));
    });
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

    const caseSensitive = document.getElementById('case-sensitive') as HTMLInputElement | null;
    if (caseSensitive) {
      caseSensitive.checked = this.config.modules?.textExpansion?.caseSensitive ?? false;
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
    return {
      expansionEnabled:
        (document.getElementById('expansion-enabled') as HTMLInputElement | null)?.checked ?? true,
      triggerMode:
        (document.getElementById('trigger-mode') as HTMLSelectElement | null)?.value ?? 'space',
      caseSensitive:
        (document.getElementById('case-sensitive') as HTMLInputElement | null)?.checked ?? false,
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

      const lastBackupEl = document.getElementById('last-backup');
      if (lastBackupEl) {
        lastBackupEl.textContent = new Date().toLocaleTimeString();
      }
      this.showStatus('Local backup exported!', 'success');
    } catch (error) {
      console.error('Backup export failed:', error);
      this.showStatus('Failed to export backup', 'error');
    } finally {
      btn.disabled = false;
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

    statusElement.textContent = message;
    statusElement.className = `status ${type}`;
    statusElement.style.display = 'block';

    setTimeout(() => {
      statusElement.style.display = 'none';
    }, 3000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new OptionsManager();
});
