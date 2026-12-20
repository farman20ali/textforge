# TextForge Release v1.0.2

- **Tag:** `v1.0.2`
- **Version:** `1.0.2`
- **Date:** 2026-12-20
- **Commit:** `5e74fd7`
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
| `textforge-chrome-v1.0.2.zip` | Chrome Web Store / Edge Add-ons | 56.91 KB (58279 bytes) | `efa74ea0469e5c0109b1f92e515b9576df82a44c3ea8dff8ed3e0bc8d70de4b1` |
| `textforge-firefox-v1.0.2.zip` | Firefox Add-ons (AMO) | 56.97 KB (58334 bytes) | `97d4f0ba90b1db62a6371595431a7ba35e92ffab30207c1da88426e23703d03c` |

## Commits Included (since `v1.0.1`)

- feat: implement extension core with background service, content scripts, and UI modules (3543b8b)
- feat: implement extension core with background service, content scripts, and UI modules (3961151)
- feat: add release management guides and multi-platform retrieval scripts (0d3a007)
- docs(release): add release_doc_v1.0.1 [skip ci] (8feff54)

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
