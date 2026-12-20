import {
  SitePermissionsModule,
  STARTER_SITES,
} from '../src/modules/permissions/SitePermissionsModule';
import { normalizeSnippetRecord } from '../src/modules/storage/StorageModule';

describe('SitePermissionsModule', () => {
  test('converts http and https URLs into origin patterns', () => {
    expect(SitePermissionsModule.originPatternFromUrl('https://mail.google.com/mail/u/0/')).toBe(
      'https://mail.google.com/*'
    );
    expect(SitePermissionsModule.originPatternFromUrl('http://localhost:3000/test')).toBe(
      'http://localhost/*'
    );
  });

  test('rejects privileged and non-web URLs', () => {
    expect(SitePermissionsModule.originPatternFromUrl('chrome://extensions/')).toBeNull();
    expect(SitePermissionsModule.originPatternFromUrl('about:blank')).toBeNull();
    expect(SitePermissionsModule.originPatternFromUrl('file:///tmp/test.html')).toBeNull();
    expect(SitePermissionsModule.originPatternFromUrl(undefined)).toBeNull();
  });

  test('exposes unique starter site origins', () => {
    const origins = SitePermissionsModule.getAllStarterOrigins();
    expect(STARTER_SITES.length).toBeGreaterThanOrEqual(5);
    expect(origins).toContain('https://mail.google.com/*');
    expect(new Set(origins).size).toBe(origins.length);
  });
});

describe('StorageModule normalization', () => {
  test('normalizes legacy snippet records for schema v1', () => {
    const normalized = normalizeSnippetRecord({ shortcut: ' hi ', content: 'Hello!' }, 1000);
    expect(normalized.shortcut).toBe('hi');
    expect(normalized.folder).toBe('default');
    expect(normalized.favorite).toBe(false);
    expect(normalized.tags).toEqual([]);
    expect(normalized.usageCount).toBe(0);
    expect(normalized.createdAt).toBe(1000);
  });
});
