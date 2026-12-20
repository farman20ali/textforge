export interface StoredVariable {
  name: string; // case-insensitive key displayed as entered
  value: string;
  updatedAt: number;
  createdAt: number;
}

const VAR_STORAGE_KEY = 'textforge_variables';

function safeLocal(): chrome.storage.LocalStorageArea | null {
  try { if (typeof chrome !== 'undefined' && chrome?.storage?.local) return chrome.storage.local; } catch { return null; }
  return null;
}

export class VariablesModule {
  async getAll(): Promise<StoredVariable[]> {
    const area = safeLocal();
    if (!area) return [];
    const res = await area.get(VAR_STORAGE_KEY);
    const list = res[VAR_STORAGE_KEY];
    return Array.isArray(list) ? (list as StoredVariable[]) : [];
  }

  async upsert(name: string, value: string): Promise<StoredVariable> {
    const vars = await this.getAll();
    const now = Date.now();
    const existing = vars.find(v => v.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      existing.value = value;
      existing.updatedAt = now;
    } else {
      vars.push({ name, value, createdAt: now, updatedAt: now });
    }
    const area = safeLocal();
    if (area) await area.set({ [VAR_STORAGE_KEY]: vars });
    return vars.find(v => v.name.toLowerCase() === name.toLowerCase())!;
  }

  async delete(name: string): Promise<boolean> {
    const vars = await this.getAll();
    const filtered = vars.filter(v => v.name.toLowerCase() !== name.toLowerCase());
    const area = safeLocal();
    if (area) await area.set({ [VAR_STORAGE_KEY]: filtered });
    return filtered.length !== vars.length;
  }
}
