# TextForge Release v1.0.1

- **Tag:** `v1.0.1`
- **Version:** `1.0.1`
- **Date:** 2026-12-20
- **Commit:** `920aaba`
- **Publisher:** alienhub
- **License:** Apache-2.0

## Summary & Highlights

- Reorganized repository into standard open-source layout (`docs/`, `examples/`, `scripts/`, `.github/`, `LICENSE`, `SECURITY.md`).
- Fixed sensitive-field protection (disabled expansion in password, card, and OTP fields), IME composition guards, and `event.isTrusted` verification.
- Fixed XSS risks in Popup and Manager snippet rendering by escaping/using DOM text nodes.
- Fixed variable deletion payload in Manager, save-button lock on invalid form submission, `immediate` trigger mode, stats reporting (`timesSaved` / `dailyUsage`), `options.ts` reset & cloud-sync UI honesty, and `scripts/setup.ps1` repo-root resolution.
- Unified UI styling and accessibility across Popup, Manager, Options, and Welcome pages.
- Removed default `<all_urls>` host permissions in favor of `optional_host_permissions`, `activeTab`, `scripting`, and per-site/Starter Sites onboarding.
- Enforced zero-network CSP (`connect-src 'none'`), added schema v1 storage migrations, 30-day backup reminder alarms, and the Privacy & Data Audit panel in Settings.
- Added GitHub Pages site (`docs/site/`), automated release documentation (`docs/release/release_doc_v*.md`), CodeQL, gitleaks, and release build-provenance CI workflows.
- Added Jest unit tests, ESLint/Prettier config, and GitHub Actions CI workflow.

## Security & Permission Posture

- **Network Policy:** Zero outbound requests (`connect-src 'none'` in extension CSP).
- **Host Permissions:** No `<all_urls>` access at install; uses `optional_host_permissions`, `activeTab`, and `scripting`.
- **Input Safeguards:** Skips `password`, `cc-*`, and `one-time-code` fields; ignores untrusted synthetic events and active IME composition.

## Build Artifacts & SHA-256 Checksums

| Artifact | Target | Size | SHA-256 |
| --- | --- | --- | --- |
| `textforge-chrome-v1.0.1.zip` | Chrome Web Store / Edge Add-ons | 43.29 KB (44334 bytes) | `fd0a580017b24158524ed77024574bf61cc31b1c8a5841845560357e4d822945` |
| `textforge-firefox-v1.0.1.zip` | Firefox Add-ons (AMO) | 43.35 KB (44388 bytes) | `eeb49b01b5ace41774160c35cd575c99d3bede3345401d94e81e357025fe6516` |

## Commits Included

- chore(deps): bump the npm-minor-and-patch group with 3 updates (#18) (920aaba)

## Verify Locally from Source

```bash
git clone https://github.com/farman20ali/textforge.git
cd textforge
git checkout v1.0.1
npm ci
npm run lint
npm test
npm run release
```
