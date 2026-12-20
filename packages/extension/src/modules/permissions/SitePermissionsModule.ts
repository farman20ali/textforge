/// <reference types="chrome"/>

export interface StarterSite {
  id: string;
  label: string;
  origins: string[];
}

export const STARTER_SITES: StarterSite[] = [
  { id: 'gmail', label: 'Gmail', origins: ['https://mail.google.com/*'] },
  {
    id: 'outlook',
    label: 'Outlook',
    origins: ['https://outlook.live.com/*', 'https://outlook.office.com/*'],
  },
  { id: 'slack', label: 'Slack', origins: ['https://app.slack.com/*'] },
  { id: 'linkedin', label: 'LinkedIn', origins: ['https://www.linkedin.com/*'] },
  { id: 'whatsapp', label: 'WhatsApp Web', origins: ['https://web.whatsapp.com/*'] },
  { id: 'notion', label: 'Notion', origins: ['https://www.notion.so/*'] },
  { id: 'github', label: 'GitHub', origins: ['https://github.com/*'] },
  { id: 'jira', label: 'Jira & Confluence', origins: ['https://*.atlassian.net/*'] },
];

export const DYNAMIC_SCRIPT_ID = 'textforge-expander';

export class SitePermissionsModule {
  private static syncQueue: Promise<string[]> = Promise.resolve([]);

  static originPatternFromUrl(rawUrl?: string): string | null {
    if (!rawUrl) return null;
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      return `${parsed.protocol}//${parsed.hostname}/*`;
    } catch {
      return null;
    }
  }

  static getAllStarterOrigins(): string[] {
    return Array.from(new Set(STARTER_SITES.flatMap((s) => s.origins)));
  }

  async getGrantedOrigins(): Promise<string[]> {
    try {
      const perms = await chrome.permissions.getAll();
      return (perms.origins || []).filter(
        (origin) => origin.startsWith('http://') || origin.startsWith('https://')
      );
    } catch {
      return [];
    }
  }

  async hasOriginPermission(originPattern: string): Promise<boolean> {
    if (!originPattern) return false;
    try {
      return await chrome.permissions.contains({ origins: [originPattern] });
    } catch {
      return false;
    }
  }

  async requestOrigins(origins: string[]): Promise<boolean> {
    const clean = Array.from(new Set(origins.filter(Boolean)));
    if (clean.length === 0) return false;
    try {
      return await chrome.permissions.request({ origins: clean });
    } catch {
      return false;
    }
  }

  async removeOrigins(origins: string[]): Promise<boolean> {
    const clean = Array.from(new Set(origins.filter(Boolean)));
    if (clean.length === 0) return false;
    try {
      return await chrome.permissions.remove({ origins: clean });
    } catch {
      return false;
    }
  }

  async syncRegisteredContentScripts(): Promise<string[]> {
    const next = SitePermissionsModule.syncQueue.then(() =>
      this.syncRegisteredContentScriptsInternal()
    );
    SitePermissionsModule.syncQueue = next.catch(() => []);
    return next;
  }

  private async syncRegisteredContentScriptsInternal(): Promise<string[]> {
    if (!chrome?.scripting) return [];
    const origins = await this.getGrantedOrigins();

    try {
      const existing = await chrome.scripting.getRegisteredContentScripts({
        ids: [DYNAMIC_SCRIPT_ID],
      });

      if (origins.length === 0) {
        if (existing.length > 0) {
          await chrome.scripting.unregisterContentScripts({ ids: [DYNAMIC_SCRIPT_ID] });
        }
        return [];
      }

      const scriptDef: chrome.scripting.RegisteredContentScript = {
        id: DYNAMIC_SCRIPT_ID,
        matches: origins,
        js: ['content.js'],
        css: ['content.css'],
        runAt: 'document_end',
        allFrames: true,
        persistAcrossSessions: true,
      };

      if (existing.length > 0) {
        await chrome.scripting.updateContentScripts([scriptDef]);
      } else {
        try {
          await chrome.scripting.registerContentScripts([scriptDef]);
        } catch (regErr: any) {
          const msg = regErr?.message ? String(regErr.message) : String(regErr || '');
          if (msg.includes('Duplicate script ID')) {
            await chrome.scripting.updateContentScripts([scriptDef]);
          } else {
            throw regErr;
          }
        }
      }
    } catch (error) {
      console.warn('[TextForge] Failed to sync dynamic content scripts:', error);
    }

    return origins;
  }

  async injectIntoMatchingTabs(origins: string[]): Promise<number> {
    if (!chrome?.tabs || !chrome?.scripting || origins.length === 0) return 0;
    let injected = 0;

    try {
      const tabs = await chrome.tabs.query({ url: origins });
      for (const tab of tabs) {
        if (!tab.id) continue;
        try {
          await chrome.scripting.insertCSS({
            target: { tabId: tab.id, allFrames: true },
            files: ['content.css'],
          });
          await chrome.scripting.executeScript({
            target: { tabId: tab.id, allFrames: true },
            files: ['content.js'],
          });
          injected++;
        } catch {
          // Ignore tabs that disallow scripting (e.g., restricted frames)
        }
      }
    } catch {
      // Ignore query failures
    }

    return injected;
  }
}
