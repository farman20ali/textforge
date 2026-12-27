/**
 * Top-10 Site Adapters for reliable insertion across plain inputs and modern rich editors (Phase 1 B3).
 */

import {
  deleteCharsBeforeCaret,
  insertMultilineTextAtRange,
} from './contentEditableHelper';

export type SiteAdapterId =
  | 'plain'
  | 'gmail'
  | 'outlook'
  | 'slack'
  | 'linkedin'
  | 'whatsapp'
  | 'notion'
  | 'jira'
  | 'github'
  | 'helpdesk';

export interface SiteAdapterInfo {
  id: SiteAdapterId;
  name: string;
  hostPatterns: string[];
  editorEngine: string;
  preferExecCommand: boolean;
}

export const TOP_SITE_ADAPTERS: SiteAdapterInfo[] = [
  {
    id: 'plain',
    name: 'Plain Inputs & Textareas',
    hostPatterns: ['*'],
    editorEngine: 'HTMLInputElement / HTMLTextAreaElement',
    preferExecCommand: false,
  },
  {
    id: 'gmail',
    name: 'Gmail',
    hostPatterns: ['mail.google.com'],
    editorEngine: 'Google Closure contentEditable',
    preferExecCommand: false,
  },
  {
    id: 'outlook',
    name: 'Outlook Web',
    hostPatterns: ['outlook.live.com', 'outlook.office.com', 'outlook.office365.com'],
    editorEngine: 'RoosterJS contentEditable',
    preferExecCommand: true,
  },
  {
    id: 'slack',
    name: 'Slack',
    hostPatterns: ['app.slack.com'],
    editorEngine: 'Quill (.ql-editor)',
    preferExecCommand: true,
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    hostPatterns: ['www.linkedin.com', 'linkedin.com'],
    editorEngine: 'Quill / ProseMirror',
    preferExecCommand: true,
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Web',
    hostPatterns: ['web.whatsapp.com'],
    editorEngine: 'Lexical (data-lexical-editor)',
    preferExecCommand: true,
  },
  {
    id: 'notion',
    name: 'Notion',
    hostPatterns: ['www.notion.so', 'notion.so'],
    editorEngine: 'Notion Block contentEditable',
    preferExecCommand: true,
  },
  {
    id: 'jira',
    name: 'Jira & Confluence',
    hostPatterns: ['*.atlassian.net'],
    editorEngine: 'ProseMirror (.ProseMirror)',
    preferExecCommand: true,
  },
  {
    id: 'github',
    name: 'GitHub',
    hostPatterns: ['github.com'],
    editorEngine: 'Textarea / Markdown composer',
    preferExecCommand: false,
  },
  {
    id: 'helpdesk',
    name: 'Helpdesks (Zendesk / Intercom / Freshdesk)',
    hostPatterns: ['*.zendesk.com', 'app.intercom.com', '*.freshdesk.com'],
    editorEngine: 'CKEditor / Froala / ProseMirror',
    preferExecCommand: true,
  },
];

function hostMatches(hostname: string, pattern: string): boolean {
  const host = (hostname || '').toLowerCase();
  const pat = pattern.toLowerCase();
  if (pat === '*') return true;
  if (pat.startsWith('*.')) {
    const suffix = pat.slice(1); // ".atlassian.net"
    return host.endsWith(suffix) && host.length > suffix.length;
  }
  return host === pat || host.endsWith('.' + pat);
}

export function detectSiteAdapter(
  hostname: string,
  target?: HTMLElement | null
): SiteAdapterInfo {
  const isPlain =
    target &&
    (target.tagName?.toLowerCase() === 'textarea' || target.tagName?.toLowerCase() === 'input');
  if (isPlain) {
    if (hostMatches(hostname, 'github.com')) {
      return TOP_SITE_ADAPTERS.find((a) => a.id === 'github')!;
    }
    return TOP_SITE_ADAPTERS[0];
  }

  for (const adapter of TOP_SITE_ADAPTERS) {
    if (adapter.id === 'plain') continue;
    if (adapter.hostPatterns.some((p) => hostMatches(hostname, p))) {
      return adapter;
    }
  }

  // Fallback detection via editor attributes/classes on any site
  if (target) {
    if (target.getAttribute?.('data-lexical-editor') === 'true') {
      return TOP_SITE_ADAPTERS.find((a) => a.id === 'whatsapp')!;
    }
    if (target.classList?.contains('ProseMirror')) {
      return TOP_SITE_ADAPTERS.find((a) => a.id === 'jira')!;
    }
    if (target.classList?.contains('ql-editor')) {
      return TOP_SITE_ADAPTERS.find((a) => a.id === 'slack')!;
    }
  }

  return TOP_SITE_ADAPTERS[0];
}

export function insertTextInContentEditableWithAdapter(
  root: HTMLElement,
  caretRange: Range,
  charsToDelete: number,
  text: string,
  adapter: SiteAdapterInfo,
  cursorIndex?: number
): boolean {
  const selection = document.getSelection();
  if (!selection) return false;

  const insertionRange =
    charsToDelete > 0
      ? deleteCharsBeforeCaret(root, caretRange, charsToDelete)
      : caretRange.cloneRange();

  if (adapter.preferExecCommand && typeof document.execCommand === 'function') {
    try {
      selection.removeAllRanges();
      selection.addRange(insertionRange);
      const inserted = document.execCommand('insertText', false, text);
      if (inserted) {
        if (typeof cursorIndex === 'number' && cursorIndex < text.length) {
          // Adjust caret backward if {{cursor}} was specified inside text
          try {
            const delta = text.length - cursorIndex;
            const sel = document.getSelection();
            if (sel && sel.rangeCount > 0) {
              const r = sel.getRangeAt(0);
              if (r.endContainer.nodeType === Node.TEXT_NODE && r.endOffset >= delta) {
                r.setStart(r.endContainer, r.endOffset - delta);
                r.collapse(true);
                sel.removeAllRanges();
                sel.addRange(r);
              }
            }
          } catch {}
        }
        return true;
      }
    } catch {
      // Fall through to DOM Range insertion
    }
  }

  insertMultilineTextAtRange(selection, insertionRange, text, cursorIndex);
  try {
    root.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertText',
        data: text,
      })
    );
  } catch {
    root.dispatchEvent(new Event('input', { bubbles: true }));
  }
  return true;
}
