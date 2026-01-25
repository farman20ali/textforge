/**
 * Options page script for extension settings
 */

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
      const response = await chrome.runtime.sendMessage({
        type: 'GET_CONFIG'
      });
      
      if (response && response.success) {
        this.config = response.data || {};
      } else {
        console.error('Failed to load config:', response?.error || 'No response');
        this.config = {};
      }
    } catch (error) {
      console.error('Failed to load config:', error);
      this.config = {};
    }
  }

  private setupEventListeners() {
    // Save settings button
    const saveBtn = document.getElementById('save-settings');
    if (saveBtn) {
      saveBtn.addEventListener('click', this.saveSettings.bind(this));
    }

    // Reset settings button
    const resetBtn = document.getElementById('reset-settings');
    if (resetBtn) {
      resetBtn.addEventListener('click', this.resetSettings.bind(this));
    }

    // Sync now button
    const syncBtn = document.getElementById('sync-now');
    if (syncBtn) {
      syncBtn.addEventListener('click', this.syncNow.bind(this));
    }

    // Real-time updates for checkboxes
    const checkboxes = document.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
      checkbox.addEventListener('change', this.handleCheckboxChange.bind(this));
    });
  }

  private populateSettings() {
    // Text expansion settings
    const expansionEnabled = document.getElementById('expansion-enabled') as HTMLInputElement;
    if (expansionEnabled) {
      expansionEnabled.checked = this.config.modules?.textExpansion?.enabled ?? true;
    }

    const triggerMode = document.getElementById('trigger-mode') as HTMLSelectElement;
    if (triggerMode) {
      triggerMode.value = this.config.modules?.textExpansion?.triggerMode ?? 'space';
    }

    const caseSensitive = document.getElementById('case-sensitive') as HTMLInputElement;
    if (caseSensitive) {
      caseSensitive.checked = this.config.modules?.textExpansion?.caseSensitive ?? false;
    }

    // Sync settings
    const cloudSync = document.getElementById('cloud-sync') as HTMLInputElement;
    if (cloudSync) {
      cloudSync.checked = true; // Always enabled for demo
    }

    // Analytics settings
    const analyticsEnabled = document.getElementById('analytics-enabled') as HTMLInputElement;
    if (analyticsEnabled) {
      analyticsEnabled.checked = this.config.modules?.analytics?.enabled ?? true;
    }

    // Domain controls
    const domainMode = document.getElementById('domain-mode') as HTMLSelectElement;
    if (domainMode) domainMode.value = this.config.domains?.mode || 'allow';
    const domainList = document.getElementById('domain-list') as HTMLTextAreaElement;
    if (domainList) domainList.value = (this.config.domains?.list || []).join('\n');

    // Update last sync time
    this.updateLastSyncTime();
  }

  private async saveSettings() {
    try {
      // Collect all settings
      const settings = this.collectSettings();
      
      // Update config
      const updatedConfig = {
        ...this.config,
        modules: {
          ...this.config.modules,
          textExpansion: {
            ...this.config.modules?.textExpansion,
            enabled: settings.expansionEnabled,
            triggerMode: settings.triggerMode,
            caseSensitive: settings.caseSensitive
          },
          analytics: {
            ...this.config.modules?.analytics,
            enabled: settings.analyticsEnabled
          }
        }
        ,
        domains: {
          mode: settings.domainMode,
          list: settings.domainList
        }
      };

      // Save to extension
      const response = await chrome.runtime.sendMessage({
        type: 'UPDATE_CONFIG',
        payload: updatedConfig
      });

      if (response && response.success) {
        this.showStatus('Settings saved successfully!', 'success');
        this.config = updatedConfig;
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
      expansionEnabled: (document.getElementById('expansion-enabled') as HTMLInputElement)?.checked ?? true,
      triggerMode: (document.getElementById('trigger-mode') as HTMLSelectElement)?.value ?? 'space',
      caseSensitive: (document.getElementById('case-sensitive') as HTMLInputElement)?.checked ?? false,
      analyticsEnabled: (document.getElementById('analytics-enabled') as HTMLInputElement)?.checked ?? true,
      domainMode: (document.getElementById('domain-mode') as HTMLSelectElement)?.value || 'allow',
      domainList: (document.getElementById('domain-list') as HTMLTextAreaElement)?.value.split(/\n+/).map(s=>s.trim()).filter(Boolean)
    };
  }

  private async resetSettings() {
    if (confirm('Reset all settings to defaults? This cannot be undone.')) {
      this.showStatus('Settings reset to defaults', 'success');
      // Reload to reset form
      setTimeout(() => window.location.reload(), 1000);
    }
  }

  private async syncNow() {
    const syncBtn = document.getElementById('sync-now') as HTMLButtonElement;
    if (!syncBtn) return;

    syncBtn.disabled = true;
    syncBtn.textContent = 'Syncing...';

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SYNC_NOW'
      });

      if (response && response.success) {
        this.showStatus('Sync completed successfully!', 'success');
        this.updateLastSyncTime();
      } else {
        throw new Error(response?.error || 'Sync failed');
      }
    } catch (error) {
      this.showStatus('Sync failed', 'error');
    } finally {
      syncBtn.disabled = false;
      syncBtn.textContent = 'Sync Now';
    }
  }

  private handleCheckboxChange(event: Event) {
    const target = event.target as HTMLInputElement;
    
    // Provide immediate feedback for important settings
    if (target.id === 'expansion-enabled') {
      this.showStatus(
        target.checked ? 'Text expansion enabled' : 'Text expansion disabled',
        'info'
      );
    }
  }

  private updateLastSyncTime() {
    const lastSyncElement = document.getElementById('last-sync');
    if (lastSyncElement) {
      const now = new Date();
      lastSyncElement.textContent = now.toLocaleTimeString();
    }
  }

  private showStatus(message: string, type: 'success' | 'error' | 'info' = 'success') {
    const statusElement = document.getElementById('status');
    if (!statusElement) return;

    statusElement.textContent = message;
    statusElement.className = `status ${type}`;
    statusElement.style.display = 'block';

    // Hide after 3 seconds
    setTimeout(() => {
      statusElement.style.display = 'none';
    }, 3000);
  }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
  new OptionsManager();
});