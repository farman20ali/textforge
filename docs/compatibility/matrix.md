# TextForge Top-10 Site Compatibility Matrix

Last updated: 2026-12-26 · Version: `v1.0.2+` (Phase 1 `B3` & `B14`)

TextForge runs with **minimal per-site permissions** (`optional_host_permissions` + `activeTab` + `scripting`) and routes insertions through [`SiteAdapters.ts`](../../packages/extension/src/modules/expansion/SiteAdapters.ts) and [`contentEditableHelper.ts`](../../packages/extension/src/modules/expansion/contentEditableHelper.ts).

| # | Target | Host Pattern | Editor Engine | Adapter Strategy | Status | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Plain Inputs & Textareas** | `*` | `HTMLInputElement` / `HTMLTextAreaElement` | Direct value splice + `setSelectionRange` + `input` event | Supported | Full 1-key `Ctrl+Z` undo, `{{cursor}}` placement, sensitive-field skip |
| 2 | **Gmail** | `https://mail.google.com/*` | Google Closure `contentEditable` | Range deletion + `<br>` multi-line fragment + `input` event | Supported | Starter Site; tested in `ContentEditableHelper.test.ts` |
| 3 | **Outlook Web** | `https://outlook.live.com/*`, `https://outlook.office.com/*` | RoosterJS `contentEditable` | `execCommand('insertText')` + DOM Range fallback | Supported | Starter Site; preserves editor state |
| 4 | **Slack** | `https://app.slack.com/*` | Quill (`.ql-editor`) | `execCommand('insertText')` + DOM Range fallback | Supported | Starter Site; works with Space/Tab/Palette |
| 5 | **LinkedIn** | `https://www.linkedin.com/*` | Quill / ProseMirror | `execCommand('insertText')` + DOM Range fallback | Supported | Starter Site; message & post composers |
| 6 | **WhatsApp Web** | `https://web.whatsapp.com/*` | Lexical (`data-lexical-editor`) | `execCommand('insertText')` + DOM Range fallback | Supported | Starter Site; also matched via `data-lexical-editor` attribute |
| 7 | **Notion** | `https://www.notion.so/*` | Notion Block `contentEditable` | `execCommand('insertText')` + DOM Range fallback | Supported | Starter Site; block leaf editors |
| 8 | **Jira & Confluence** | `https://*.atlassian.net/*` | ProseMirror (`.ProseMirror`) | `execCommand('insertText')` + DOM Range fallback | Supported | Starter Site; also matched via `.ProseMirror` class |
| 9 | **GitHub** | `https://github.com/*` | `textarea` / Markdown composer | Plain textarea splice + `input` event | Supported | Starter Site; issue/PR comments & descriptions |
| 10 | **Helpdesks (Zendesk / Intercom / Freshdesk)** | `*.zendesk.com`, `app.intercom.com`, `*.freshdesk.com` | CKEditor / Froala / ProseMirror | `execCommand('insertText')` + DOM Range fallback | Supported | Grant per-site via popup or Settings |

## Verification & Accessibility (`B14`)

- **Automated Unit & Adapter Tests:** `npm test` verifies `SiteAdapters` host & framework detection, `execCommand` + DOM Range fallback paths, `ContentEditableHelper` multi-line `<br>` insertion & caret placement, `TextExpansionEngine` IME/sensitive-field/case/undo rules, `SafeTemplateEvaluator` zero-`eval` parser, and `FormSchema`.
- **CSP & DOM Safety:** `AccessibilityAndCsp.test.ts` + `scripts/validate-extension.js` verify zero `innerHTML` usage, zero inline `style=` attributes, `connect-src 'none'`, `style-src 'self'`, and ARIA dialog/label attributes across extension pages and Shadow-DOM overlays.
- **Manual Fixture Page:** Open `examples/compatibility-fixtures.html` in Chrome, Edge, or Firefox (with site access granted) to smoke-test all editor types, interactive forms, sensitive-field guards, and RTL inputs side-by-side.
