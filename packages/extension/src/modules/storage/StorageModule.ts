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

const STORAGE_KEY = 'textforge_snippets';

function safeChromeStorageLocal(): chrome.storage.LocalStorageArea | null {
  try { if (typeof chrome !== 'undefined' && chrome?.storage?.local) return chrome.storage.local; } catch { return null; }
  return null;
}

export class StorageModule {
  async getSnippets(): Promise<StoredSnippet[]> {
    const area = safeChromeStorageLocal();
    if (!area) return [];
    const result = await area.get(STORAGE_KEY);
    return result[STORAGE_KEY] || [];
  }

  async createSnippet(input: CreateSnippetInput): Promise<StoredSnippet> {
    const snippets = await this.getSnippets();
    // Enforce unique shortcut (case-insensitive)
    const normalized = input.shortcut.trim().toLowerCase();
    if (!normalized) {
      throw new Error('Shortcut cannot be empty');
    }
    if (snippets.some(s => s.shortcut.toLowerCase() === normalized)) {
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
      usageCount: 0
    };
    snippets.push(snippet);
    const area = safeChromeStorageLocal();
    if (area) await area.set({ [STORAGE_KEY]: snippets });
    return snippet;
  }

  async updateSnippet(id: string, updates: Partial<CreateSnippetInput>): Promise<StoredSnippet | null> {
    const snippets = await this.getSnippets();
    const snippet = snippets.find(s => s.id === id);
    if (!snippet) return null;
    if (updates.shortcut) {
      const newShortcut = updates.shortcut.trim();
      if (!newShortcut) throw new Error('Shortcut cannot be empty');
      const normalized = newShortcut.toLowerCase();
      if (snippets.some(s => s.id !== id && s.shortcut.toLowerCase() === normalized)) {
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
    if (area) await area.set({ [STORAGE_KEY]: snippets });
    return snippet;
  }

  async incrementUsage(id: string): Promise<void> {
    const snippets = await this.getSnippets();
    const snippet = snippets.find(s => s.id === id);
    if (snippet) {
      snippet.usageCount += 1;
      snippet.lastUsed = Date.now();
      snippet.updatedAt = Date.now();
      const area = safeChromeStorageLocal();
      if (area) await area.set({ [STORAGE_KEY]: snippets });
    }
  }

  async deleteSnippet(id: string): Promise<void> {
    const snippets = await this.getSnippets();
    const filtered = snippets.filter(s => s.id !== id);
    const area = safeChromeStorageLocal();
    if (area) await area.set({ [STORAGE_KEY]: filtered });
  }
}
