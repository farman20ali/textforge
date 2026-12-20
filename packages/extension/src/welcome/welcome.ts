/// <reference types="chrome"/>
/**
 * Welcome Page Script
 */

import { SitePermissionsModule } from '../modules/permissions/SitePermissionsModule';

document.addEventListener('DOMContentLoaded', () => {
  const sitePermissions = new SitePermissionsModule();

  const getStartedBtn = document.getElementById('getStartedBtn');
  const openSettingsBtn = document.getElementById('openSettingsBtn');
  const enableStarterSitesBtn = document.getElementById('enableStarterSitesBtn');
  const statusEl = document.getElementById('starterStatus');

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
