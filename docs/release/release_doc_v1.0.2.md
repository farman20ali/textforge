# TextForge Release v1.0.2

- **Tag:** `v1.0.2`
- **Version:** `1.0.2`
- **Date:** 2026-12-20
- **Commit:** `b617f71`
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
| `textforge-chrome-v1.0.2.zip` | Chrome Web Store / Edge Add-ons | 89.33 KB (91476 bytes) | `554cc13e5c750edf44be04ee6b1759e86908d32e6da940d16b4e958c2749c506` |
| `textforge-firefox-v1.0.2.zip` | Firefox Add-ons (AMO) | 89.39 KB (91531 bytes) | `87ca0c2f7f41efb91d775a5793d3afe0e8eb15a9b0b0224d896b30bb2fa95ec3` |

## Commits Included

- docs: add project site, release documentation, store listing guide, and extension icons (b617f71)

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
