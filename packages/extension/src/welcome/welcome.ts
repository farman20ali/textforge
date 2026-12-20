/// <reference types="chrome"/>
/**
 * Welcome Page Script
 */

import { SitePermissionsModule } from '../modules/permissions/SitePermissionsModule';
import { TextExpansionEngine } from '../modules/expansion/TextExpansionEngine';

document.addEventListener('DOMContentLoaded', () => {
  const sitePermissions = new SitePermissionsModule();

  const getStartedBtn = document.getElementById('getStartedBtn');
  const openSettingsBtn = document.getElementById('openSettingsBtn');
  const enableStarterSitesBtn = document.getElementById('enableStarterSitesBtn');
  const statusEl = document.getElementById('starterStatus');
  const playground = document.getElementById('welcomePlayground') as HTMLTextAreaElement | null;
  const playgroundHint = document.getElementById('playgroundHint');

  if (playground) {
    const engine = new TextExpansionEngine();
    engine.load([
      {
        id: 'demo-hello',
        shortcut: 'hello',
        content: 'Hello, World! This is your first TextForge snippet.',
      },
      {
        id: 'demo-sig',
        shortcut: 'sig',
        content: 'Best regards,\nTextForge User\nSent on {{date}} at {{time}}',
      },
    ]);

    playground.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && engine.canUndo(playground)) {
        e.preventDefault();
        engine.undoLastExpansion(playground);
        if (playgroundHint) playgroundHint.textContent = 'Expansion undone!';
        return;
      }
      const match = engine.processKeyEvent(e, playground);
      if (match && playgroundHint) {
        playgroundHint.textContent = `Expanded "${match.shortcut}"! Press Ctrl+Z to undo or keep typing.`;
      }
    });
  }

  getStartedBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: chrome.runtime.getURL('manager.html') });
  });

  openSettingsBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
  });

  enableStarterSitesBtn?.addEventListener('click', async () => {
    const origins = SitePermissionsModule.getAllStarterOrigins();
    const granted = await sitePermissions.requestOrigins(origins);
    if (granted) {
      await chrome.runtime.sendMessage({ type: 'SYNC_SITE_PERMISSIONS', payload: { origins } });
      if (statusEl) {
        statusEl.textContent = `Enabled TextForge on ${origins.length} starter site patterns.`;
      }
    } else if (statusEl) {
      statusEl.textContent = 'Permission request was cancelled. You can enable individual sites anytime.';
    }
  });
});
