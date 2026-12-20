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

  async getSnippets(): Promise<StoredSnippet[]> {
    await this.migrateIfNeeded();
    const area = safeChromeStorageLocal();
    if (!area) return [];
    const result = await area.get(SNIPPETS_STORAGE_KEY);
    const list = result[SNIPPETS_STORAGE_KEY];
    return Array.isArray(list) ? (list as StoredSnippet[]) : [];
  }

  async createSnippet(input: CreateSnippetInput): Promise<StoredSnippet> {
    const snippets = await this.getSnippets();
    const normalized = input.shortcut.trim().toLowerCase();
    if (!normalized) {
      throw new Error('Shortcut cannot be empty');
    }
    if (snippets.some((s) => s.shortcut.toLowerCase() === normalized)) {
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
    snippets.push(snippet);
    const area = safeChromeStorageLocal();
    if (area) {
      await area.set({
        [SNIPPETS_STORAGE_KEY]: snippets,
        [SCHEMA_VERSION_KEY]: CURRENT_SCHEMA_VERSION,
      });
    }
    return snippet;
  }

  async updateSnippet(
    id: string,
    updates: Partial<CreateSnippetInput>
  ): Promise<StoredSnippet | null> {
    const snippets = await this.getSnippets();
    const snippet = snippets.find((s) => s.id === id);
    if (!snippet) return null;
    if (updates.shortcut) {
      const newShortcut = updates.shortcut.trim();
      if (!newShortcut) throw new Error('Shortcut cannot be empty');
      const normalized = newShortcut.toLowerCase();
      if (snippets.some((s) => s.id !== id && s.shortcut.toLowerCase() === normalized)) {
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
    const area = safeChromeStorageLocal();
    if (area) await area.set({ [SNIPPETS_STORAGE_KEY]: snippets });
    return snippet;
  }

  async incrementUsage(id: string): Promise<void> {
    const snippets = await this.getSnippets();
    const snippet = snippets.find((s) => s.id === id);
    if (snippet) {
      snippet.usageCount += 1;
      snippet.lastUsed = Date.now();
      snippet.updatedAt = Date.now();
      const area = safeChromeStorageLocal();
      if (area) await area.set({ [SNIPPETS_STORAGE_KEY]: snippets });
    }
  }

  async deleteSnippet(id: string): Promise<void> {
    const snippets = await this.getSnippets();
    const filtered = snippets.filter((s) => s.id !== id);
    const area = safeChromeStorageLocal();
    if (area) await area.set({ [SNIPPETS_STORAGE_KEY]: filtered });
  }
}
