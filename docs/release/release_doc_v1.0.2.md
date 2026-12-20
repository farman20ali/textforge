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
| `textforge-chrome-v1.0.2.zip` | Chrome Web Store / Edge Add-ons | 89.36 KB (91502 bytes) | `81717cfe5956724d8dbe19b105c988c5d7684f8314db66aaf03fa82a1d0aeff3` |
| `textforge-firefox-v1.0.2.zip` | Firefox Add-ons (AMO) | 89.41 KB (91557 bytes) | `3d10e6c93d93f24990493aa1193b470ad37e7f888782145201f1c1f74bdc35aa` |

## Commits Included (since `v1.0.1`)

- feat: implement shadow-DOM quick command palette and update release documentation (cacfcf5)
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
