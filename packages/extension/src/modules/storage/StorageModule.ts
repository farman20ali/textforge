export interface CreateSnippetInput {
  shortcut: string;
  content: string;
  description?: string;
  tags?: string[];
  folder?: string;
  favorite?: boolean;
}

export interface StoredSnippet extends CreateSnippetInput {
  id: string;
  createdAt: number;
  updatedAt: number;
  usageCount: number;
  lastUsed?: number;
  deletedAt?: number;
}

export interface BulkSnippetUpdates {
  folder?: string;
  favorite?: boolean;
  addTags?: string[];
  removeTags?: string[];
}

export const SNIPPETS_STORAGE_KEY = 'textforge_snippets';
export const SCHEMA_VERSION_KEY = 'textforge_schema_version';
export const CURRENT_SCHEMA_VERSION = 1;

function safeChromeStorageLocal(): chrome.storage.LocalStorageArea | null {
  try {
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) return chrome.storage.local;
  } catch {
    return null;
  }
  return null;
}

export function normalizeSnippetRecord(raw: any, now = Date.now()): StoredSnippet {
  return {
    id: String(raw?.id || `snippet_${now}_${Math.random().toString(36).slice(2, 8)}`),
    shortcut: String(raw?.shortcut || '').trim(),
    content: String(raw?.content || ''),
    description: typeof raw?.description === 'string' ? raw.description : '',
    tags: Array.isArray(raw?.tags) ? raw.tags.map((t: any) => String(t)) : [],
    folder: typeof raw?.folder === 'string' && raw.folder ? raw.folder : 'default',
    favorite: Boolean(raw?.favorite),
    createdAt: typeof raw?.createdAt === 'number' ? raw.createdAt : now,
    updatedAt: typeof raw?.updatedAt === 'number' ? raw.updatedAt : now,
    usageCount: typeof raw?.usageCount === 'number' ? raw.usageCount : 0,
    ...(typeof raw?.lastUsed === 'number' ? { lastUsed: raw.lastUsed } : {}),
    ...(typeof raw?.deletedAt === 'number' ? { deletedAt: raw.deletedAt } : {}),
  };
}

export class StorageModule {
  private migrationPromise: Promise<void> | null = null;

  async migrateIfNeeded(): Promise<void> {
    if (this.migrationPromise) return this.migrationPromise;
    this.migrationPromise = (async () => {
      const area = safeChromeStorageLocal();
      if (!area) return;
      const res = await area.get([SCHEMA_VERSION_KEY, SNIPPETS_STORAGE_KEY]);
      const version = Number(res[SCHEMA_VERSION_KEY] || 0);
      if (version >= CURRENT_SCHEMA_VERSION) return;

      const rawSnippets = Array.isArray(res[SNIPPETS_STORAGE_KEY]) ? res[SNIPPETS_STORAGE_KEY] : [];
      const now = Date.now();
      const normalized = rawSnippets
        .filter((s: any) => s && s.shortcut && s.content)
        .map((s: any) => normalizeSnippetRecord(s, now));

      await area.set({
        [SNIPPETS_STORAGE_KEY]: normalized,
        [SCHEMA_VERSION_KEY]: CURRENT_SCHEMA_VERSION,
      });
    })();

    try {
      await this.migrationPromise;
    } finally {
      this.migrationPromise = null;
    }
  }

  private async getAllRawSnippets(): Promise<StoredSnippet[]> {
    await this.migrateIfNeeded();
    const area = safeChromeStorageLocal();
    if (!area) return [];
    const result = await area.get(SNIPPETS_STORAGE_KEY);
    const list = result[SNIPPETS_STORAGE_KEY];
    return Array.isArray(list) ? (list as StoredSnippet[]) : [];
  }

  private async saveAllRawSnippets(snippets: StoredSnippet[]): Promise<void> {
    const area = safeChromeStorageLocal();
    if (area) {
      await area.set({
        [SNIPPETS_STORAGE_KEY]: snippets,
        [SCHEMA_VERSION_KEY]: CURRENT_SCHEMA_VERSION,
      });
    }
  }

  async getSnippets(): Promise<StoredSnippet[]> {
    const all = await this.getAllRawSnippets();
    return all.filter((s) => typeof s.deletedAt !== 'number');
  }

  async getTrashedSnippets(): Promise<StoredSnippet[]> {
    const all = await this.getAllRawSnippets();
    return all
      .filter((s) => typeof s.deletedAt === 'number')
      .sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0));
  }

  async createSnippet(input: CreateSnippetInput): Promise<StoredSnippet> {
    const all = await this.getAllRawSnippets();
    const active = all.filter((s) => typeof s.deletedAt !== 'number');
    const normalized = input.shortcut.trim().toLowerCase();
    if (!normalized) {
      throw new Error('Shortcut cannot be empty');
    }
    if (active.some((s) => s.shortcut.toLowerCase() === normalized)) {
      throw new Error('Shortcut already exists');
    }
    const now = Date.now();
    const snippet: StoredSnippet = {
      id: 'snippet_' + now + '_' + Math.random().toString(36).slice(2, 8),
      shortcut: input.shortcut.trim(),
      content: input.content,
      description: input.description || '',
      tags: input.tags || [],
      folder: input.folder || 'default',
      favorite: Boolean(input.favorite),
      createdAt: now,
      updatedAt: now,
      usageCount: 0,
    };
    all.push(snippet);
    await this.saveAllRawSnippets(all);
    return snippet;
  }

  async updateSnippet(
    id: string,
    updates: Partial<CreateSnippetInput>
  ): Promise<StoredSnippet | null> {
    const all = await this.getAllRawSnippets();
    const snippet = all.find((s) => s.id === id && typeof s.deletedAt !== 'number');
    if (!snippet) return null;
    if (updates.shortcut) {
      const newShortcut = updates.shortcut.trim();
      if (!newShortcut) throw new Error('Shortcut cannot be empty');
      const normalized = newShortcut.toLowerCase();
      if (
        all.some(
          (s) =>
            s.id !== id &&
            typeof s.deletedAt !== 'number' &&
            s.shortcut.toLowerCase() === normalized
        )
      ) {
        throw new Error('Shortcut already exists');
      }
      snippet.shortcut = newShortcut;
    }
    if (typeof updates.content === 'string') snippet.content = updates.content;
    if (typeof updates.description === 'string') snippet.description = updates.description;
    if (updates.tags) snippet.tags = updates.tags;
    if (typeof updates.folder === 'string') snippet.folder = updates.folder || 'default';
    if (typeof updates.favorite === 'boolean') snippet.favorite = updates.favorite;
    snippet.updatedAt = Date.now();
    await this.saveAllRawSnippets(all);
    return snippet;
  }

  async incrementUsage(id: string): Promise<void> {
    const all = await this.getAllRawSnippets();
    const snippet = all.find((s) => s.id === id && typeof s.deletedAt !== 'number');
    if (snippet) {
      snippet.usageCount += 1;
      snippet.lastUsed = Date.now();
      snippet.updatedAt = Date.now();
      await this.saveAllRawSnippets(all);
    }
  }

  /**
   * Soft-deletes a snippet by moving it to Trash (sets deletedAt).
   */
  async deleteSnippet(id: string): Promise<void> {
    const all = await this.getAllRawSnippets();
    const snippet = all.find((s) => s.id === id);
    if (!snippet) return;
    snippet.deletedAt = Date.now();
    snippet.updatedAt = Date.now();
    await this.saveAllRawSnippets(all);
  }

  async restoreSnippet(id: string): Promise<StoredSnippet | null> {
    const all = await this.getAllRawSnippets();
    const snippet = all.find((s) => s.id === id && typeof s.deletedAt === 'number');
    if (!snippet) return null;

    const activeShortcuts = new Set(
      all
        .filter((s) => s.id !== id && typeof s.deletedAt !== 'number')
        .map((s) => s.shortcut.toLowerCase())
    );

    if (activeShortcuts.has(snippet.shortcut.toLowerCase())) {
      const base = `${snippet.shortcut}_restored`;
      let candidate = base;
      let counter = 1;
      while (activeShortcuts.has(candidate.toLowerCase())) {
        candidate = `${base}${counter++}`;
      }
      snippet.shortcut = candidate;
    }

    delete snippet.deletedAt;
    snippet.updatedAt = Date.now();
    await this.saveAllRawSnippets(all);
    return snippet;
  }

  async permanentlyDeleteSnippet(id: string): Promise<void> {
    const all = await this.getAllRawSnippets();
    const filtered = all.filter((s) => s.id !== id);
    await this.saveAllRawSnippets(filtered);
  }

  async emptyTrash(): Promise<number> {
    const all = await this.getAllRawSnippets();
    const active = all.filter((s) => typeof s.deletedAt !== 'number');
    const removed = all.length - active.length;
    await this.saveAllRawSnippets(active);
    return removed;
  }

  async bulkUpdateSnippets(ids: string[], updates: BulkSnippetUpdates): Promise<number> {
    const idSet = new Set(ids || []);
    if (idSet.size === 0) return 0;
    const all = await this.getAllRawSnippets();
    const now = Date.now();
    let updatedCount = 0;

    for (const s of all) {
      if (!idSet.has(s.id) || typeof s.deletedAt === 'number') continue;
      if (typeof updates.folder === 'string') {
        s.folder = updates.folder || 'default';
      }
      if (typeof updates.favorite === 'boolean') {
        s.favorite = updates.favorite;
      }
      if (Array.isArray(updates.addTags) && updates.addTags.length > 0) {
        const existing = new Set(s.tags || []);
        for (const t of updates.addTags) {
          const clean = String(t).trim();
          if (clean) existing.add(clean);
        }
        s.tags = Array.from(existing);
      }
      if (Array.isArray(updates.removeTags) && updates.removeTags.length > 0) {
        const toRemove = new Set(updates.removeTags.map((t) => t.trim().toLowerCase()));
        s.tags = (s.tags || []).filter((t) => !toRemove.has(t.toLowerCase()));
      }
      s.updatedAt = now;
      updatedCount++;
    }

    if (updatedCount > 0) {
      await this.saveAllRawSnippets(all);
    }
    return updatedCount;
  }

  async bulkTrashSnippets(ids: string[]): Promise<number> {
    const idSet = new Set(ids || []);
    if (idSet.size === 0) return 0;
    const all = await this.getAllRawSnippets();
    const now = Date.now();
    let count = 0;
    for (const s of all) {
      if (idSet.has(s.id) && typeof s.deletedAt !== 'number') {
        s.deletedAt = now;
        s.updatedAt = now;
        count++;
      }
    }
    if (count > 0) {
      await this.saveAllRawSnippets(all);
    }
    return count;
  }

  async bulkRestoreSnippets(ids: string[]): Promise<number> {
    const idSet = new Set(ids || []);
    if (idSet.size === 0) return 0;
    let count = 0;
    for (const id of idSet) {
      const restored = await this.restoreSnippet(id);
      if (restored) count++;
    }
    return count;
  }
}
