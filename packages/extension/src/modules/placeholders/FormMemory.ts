/**
 * Stores and retrieves last-used interactive form values per snippet in chrome.storage.local.
 */

export const FORM_MEMORY_STORAGE_KEY = 'textforge_form_memory';
const MAX_STORED_SNIPPETS = 100;

export type FormMemoryMap = Record<string, Record<string, string>>;

function getStorageArea(): chrome.storage.LocalStorageArea | null {
  try {
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      return chrome.storage.local;
    }
  } catch {
    return null;
  }
  return null;
}

export async function getRememberedFormValues(
  snippetKey: string
): Promise<Record<string, string>> {
  const area = getStorageArea();
  if (!area || !snippetKey) return {};
  try {
    const res = await area.get(FORM_MEMORY_STORAGE_KEY);
    const map = (res[FORM_MEMORY_STORAGE_KEY] || {}) as FormMemoryMap;
    return map[snippetKey] && typeof map[snippetKey] === 'object' ? { ...map[snippetKey] } : {};
  } catch {
    return {};
  }
}

export async function saveRememberedFormValues(
  snippetKey: string,
  values: Record<string, string>
): Promise<void> {
  const area = getStorageArea();
  if (!area || !snippetKey) return;
  try {
    const res = await area.get(FORM_MEMORY_STORAGE_KEY);
    const map: FormMemoryMap =
      res[FORM_MEMORY_STORAGE_KEY] && typeof res[FORM_MEMORY_STORAGE_KEY] === 'object'
        ? { ...(res[FORM_MEMORY_STORAGE_KEY] as FormMemoryMap) }
        : {};
    delete map[snippetKey];
    map[snippetKey] = { ...values };

    const keys = Object.keys(map);
    if (keys.length > MAX_STORED_SNIPPETS) {
      for (const oldKey of keys.slice(0, keys.length - MAX_STORED_SNIPPETS)) {
        delete map[oldKey];
      }
    }
    await area.set({ [FORM_MEMORY_STORAGE_KEY]: map });
  } catch {
    // Non-fatal if storage is unavailable
  }
}
