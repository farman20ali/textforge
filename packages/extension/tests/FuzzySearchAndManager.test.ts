import { searchSnippets } from '../src/modules/search/FuzzySearch';
import {
  detectSnippetDuplicates,
  parseEspansoYaml,
  serializeSnippetsToEspansoYaml,
} from '../src/modules/importExport/ImportExportModule';
import {
  SCHEMA_VERSION_KEY,
  SNIPPETS_STORAGE_KEY,
  StorageModule,
} from '../src/modules/storage/StorageModule';

describe('FuzzySearch', () => {
  const sample = [
    { id: '1', shortcut: 'sig', content: 'Best regards', tags: ['email'], usageCount: 10 },
    { id: '2', shortcut: 'thanks_msg', content: 'Thank you for reaching out', tags: ['support'], usageCount: 5 },
    { id: '3', shortcut: 'standup', content: 'Yesterday / Today / Blockers', tags: ['dev'], usageCount: 2 },
  ];

  test('ranks exact/prefix matches above fuzzy subsequence matches', () => {
    const res = searchSnippets(sample, 'sig');
    expect(res[0].id).toBe('1');
  });

  test('finds fuzzy subsequence matches across shortcut and content', () => {
    const res = searchSnippets(sample, 'tmg');
    expect(res.map((s) => s.id)).toContain('2');
  });
});

describe('Duplicate detection and Espanso YAML round-trip', () => {
  test('detects duplicate content across different shortcuts', () => {
    const { duplicateIds, groups } = detectSnippetDuplicates([
      { id: 'a', shortcut: 'hi1', content: 'Hello there!' },
      { id: 'b', shortcut: 'hi2', content: 'Hello   there!' },
      { id: 'c', shortcut: 'bye', content: 'Goodbye!' },
    ]);
    expect(duplicateIds.has('a')).toBe(true);
    expect(duplicateIds.has('b')).toBe(true);
    expect(duplicateIds.has('c')).toBe(false);
    expect(groups).toHaveLength(1);
  });

  test('serializes and re-parses Espanso YAML cleanly', () => {
    const yaml = serializeSnippetsToEspansoYaml([
      { shortcut: ':sig', content: 'Line 1\nLine 2', description: 'My sig' },
      { shortcut: ':ty', content: 'Thank you!' },
    ]);
    const parsed = parseEspansoYaml(yaml);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({ shortcut: ':sig', content: 'Line 1\nLine 2', description: 'My sig' });
    expect(parsed[1]).toMatchObject({ shortcut: ':ty', content: 'Thank you!' });
  });
});

describe('StorageModule Trash, Restore, and Bulk Operations', () => {
  let store: Record<string, any>;

  beforeEach(() => {
    store = { [SCHEMA_VERSION_KEY]: 1, [SNIPPETS_STORAGE_KEY]: [] };
    (globalThis as any).chrome = {
      storage: {
        local: {
          async get(keys: string | string[]) {
            if (typeof keys === 'string') return { [keys]: store[keys] };
            const out: Record<string, any> = {};
            for (const k of keys) out[k] = store[k];
            return out;
          },
          async set(obj: Record<string, any>) {
            Object.assign(store, obj);
          },
        },
      },
    };
  });

  afterEach(() => {
    delete (globalThis as any).chrome;
  });

  test('soft-deletes to trash, resolves shortcut collision on restore, and supports bulk updates', async () => {
    const storage = new StorageModule();
    const s1 = await storage.createSnippet({ shortcut: 'hi', content: 'Hello v1', folder: 'default' });
    const s2 = await storage.createSnippet({ shortcut: 'bye', content: 'Goodbye', folder: 'default' });

    await storage.deleteSnippet(s1.id);
    expect((await storage.getSnippets()).map((s) => s.id)).toEqual([s2.id]);
    expect((await storage.getTrashedSnippets()).map((s) => s.id)).toEqual([s1.id]);

    // Recreate 'hi' while s1 is in Trash, then restore s1 -> should auto-rename to avoid collision
    const s3 = await storage.createSnippet({ shortcut: 'hi', content: 'Hello v2' });
    const restored = await storage.restoreSnippet(s1.id);
    expect(restored?.shortcut).toBe('hi_restored');

    const bulkUpdated = await storage.bulkUpdateSnippets([s2.id, s3.id], {
      folder: 'work',
      addTags: ['team'],
      favorite: true,
    });
    expect(bulkUpdated).toBe(2);

    const active = await storage.getSnippets();
    const updatedS2 = active.find((s) => s.id === s2.id);
    expect(updatedS2?.folder).toBe('work');
    expect(updatedS2?.tags).toContain('team');
    expect(updatedS2?.favorite).toBe(true);

    await storage.bulkTrashSnippets([s2.id]);
    expect(await storage.emptyTrash()).toBe(1);
    expect(await storage.getTrashedSnippets()).toEqual([]);
  });
});
