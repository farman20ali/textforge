# TextForge Release v1.0.2

- **Tag:** `v1.0.2`
- **Version:** `1.0.2`
- **Date:** 2026-12-20
- **Commit:** `cacfcf5`
- **Publisher:** alienhub
- **License:** Apache-2.0

## Summary & Highlights

- Fixed strict Content Security Policy (`style-src 'self'`) inline-style violations across Manager, Popup, and Options pages, plus host-page CSP-safe content toasts.
- Fixed multi-line snippet expansion and insertion in `contentEditable` editors by converting newlines into `<br>` elements while preserving `{{cursor}}` placement.
- Fixed background-to-tab state sync (`SNIPPETS_UPDATED`, `CONFIG_UPDATED`, `VARIABLES_UPDATED` now broadcast to all open tabs) and first-time `activeTab` message listener timing.
- Added Phase 1 core capabilities: Shadow-DOM Quick Command Palette (`Ctrl+Shift+F` / Popup button), 1-key `Ctrl+Z` expansion undo, typed case propagation (`preserveCase`), relative date offsets (`{{date:+7d}}`, `{{date:-2w:DD/MM/YYYY}}`), text transforms (`{{uppercase:...}}`, `{{lowercase:...}}`, `{{capitalize:...}}`), `{{random:...}}`, `{{page:title}}`/`{{page:url}}`, and nested `{{snippet:...}}` placeholders.
- Added multi-format snippet import (TextForge JSON, Text Blaze JSON, CSV, Espanso YAML) and CSV export.
- Overhauled Popup, Manager, Options, and Welcome UI (including interactive Welcome sandbox, Starter Sites checklist, sorting, and keyboard navigation).

## Security & Permission Posture

- **Network Policy:** Zero outbound requests (`connect-src 'none'` in extension CSP).
- **Host Permissions:** No `<all_urls>` access at install; uses `optional_host_permissions`, `activeTab`, and `scripting`.
- **Input Safeguards:** Skips `password`, `cc-*`, and `one-time-code` fields; ignores untrusted synthetic events and active IME composition.

## Build Artifacts & SHA-256 Checksums

| Artifact | Target | Size | SHA-256 |
| --- | --- | --- | --- |
| `textforge-chrome-v1.0.2.zip` | Chrome Web Store / Edge Add-ons | 56.89 KB (58253 bytes) | `269c5c412b2e00038d67309a0fefb740759136adbaef506f07d7fa8620d76e73` |
| `textforge-firefox-v1.0.2.zip` | Firefox Add-ons (AMO) | 56.94 KB (58308 bytes) | `026c56573c1d7efa6177b5e10d0b211f9b981af84c5dbbf6e44ea533707096ec` |

## Commits Included

- feat: implement shadow-DOM quick command palette and update release documentation (cacfcf5)

## Verify Locally from Source

```bash
git clone https://github.com/farman20ali/textforge.git
cd textforge
git checkout v1.0.2
npm ci
npm run lint
npm test
npm run release
```
