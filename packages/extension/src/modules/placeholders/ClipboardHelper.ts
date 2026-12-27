/**
 * Helpers for optional clipboardRead permission and safe clipboard reading.
 */

export async function hasClipboardPermission(): Promise<boolean> {
  try {
    if (typeof chrome !== 'undefined' && chrome?.permissions?.contains) {
      return await chrome.permissions.contains({ permissions: ['clipboardRead'] });
    }
  } catch {
    return false;
  }
  return false;
}

export async function requestClipboardPermission(): Promise<boolean> {
  try {
    if (typeof chrome !== 'undefined' && chrome?.permissions?.request) {
      return await chrome.permissions.request({ permissions: ['clipboardRead'] });
    }
  } catch {
    return false;
  }
  return false;
}

export async function readClipboardTextSafe(): Promise<string> {
  try {
    if (typeof navigator !== 'undefined' && navigator?.clipboard?.readText) {
      return await navigator.clipboard.readText();
    }
  } catch {
    // Fall back to empty string if page denies or permission not granted
  }
  return '';
}
