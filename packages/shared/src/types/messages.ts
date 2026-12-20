/**
 * Shared message contracts between extension contexts.
 * Keep this small and stable; evolve via additive changes.
 */

export type DomainMode = 'allow' | 'block';

export type TriggerMode = 'space' | 'tab' | 'enter' | 'ctrlSpace' | 'immediate';

export interface ExtensionConfig {
  modules?: {
    textExpansion?: {
      enabled?: boolean;
      triggerMode?: TriggerMode;
      caseSensitive?: boolean;
      preserveCase?: boolean;
    };
    analytics?: {
      enabled?: boolean;
    };
  };
  domains?: {
    mode?: DomainMode;
    list?: string[];
  };
  createdAt?: number;
}

export interface StoredSnippet {
  id: string;
  shortcut: string;
  content: string;
  description?: string;
  tags?: string[];
  folder?: string;
  favorite?: boolean;
  usageCount?: number;
  lastUsed?: number;
  createdAt?: number;
  updatedAt?: number;
}

export type BackgroundRequest =
  | { type: 'PING' }
  | { type: 'GET_SNIPPETS' }
  | { type: 'GET_CONFIG' }
  | { type: 'UPDATE_CONFIG'; payload: ExtensionConfig }
  | { type: 'GET_STATS' }
  | { type: 'CREATE_SNIPPET'; payload: { shortcut: string; content: string; description?: string; tags?: string[]; folder?: string; favorite?: boolean } }
  | { type: 'UPDATE_SNIPPET'; payload: { id: string; updates: Partial<{ shortcut: string; content: string; description?: string; tags?: string[]; folder?: string; favorite?: boolean }> } }
  | { type: 'DELETE_SNIPPET'; payload: { id: string } }
  | { type: 'UPDATE_USAGE'; payload?: { snippetId?: string }; snippetId?: string }
  | { type: 'EXPORT_SNIPPETS' }
  | { type: 'IMPORT_SNIPPETS'; payload: Array<Partial<StoredSnippet> & { shortcut?: any; content?: any }> }
  | { type: 'RESOLVE_CONTENT'; payload: { content: string; page?: { title?: string; url?: string } } }
  | { type: 'SYNC_NOW' }
  | { type: 'GET_VARIABLES' }
  | { type: 'UPSERT_VARIABLE'; payload: { name: string; value?: string } }
  | { type: 'DELETE_VARIABLE'; payload: { name: string } }
  | { type: 'GET_SITE_PERMISSIONS' }
  | { type: 'SYNC_SITE_PERMISSIONS'; payload?: { origins?: string[] } }
  | { type: 'GET_PRIVACY_SUMMARY' }
  | { type: 'RECORD_BACKUP' }
  | { type: 'DELETE_ALL_DATA' };

export type BackgroundResponse<T = any> =
  | { success: true; data?: T }
  | { success: false; error: string; code?: string };

export type RuntimeBroadcast =
  | { type: 'SNIPPETS_UPDATED' }
  | { type: 'CONFIG_UPDATED' }
  | { type: 'VARIABLES_UPDATED' };

export type TabMessage =
  | { type: 'DIRECT_INSERT_TEXT'; payload: { text: string } }
  | { type: 'INSERT_SNIPPET'; payload: { snippet: StoredSnippet } }
  | { type: 'OPEN_PALETTE' };
