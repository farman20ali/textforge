# TextForge Release v1.0.1

- **Tag:** `v1.0.1`
- **Version:** `1.0.1`
- **Date:** 2026-12-20
- **Commit:** `2a58928`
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
| `textforge-chrome-v1.0.1.zip` | Chrome Web Store / Edge Add-ons | 43.26 KB (44303 bytes) | `5e3ca5d8db46d2dd7a4b53e406b19464d2ac2dcd04d25135e30f25c35a52df1d` |
| `textforge-firefox-v1.0.1.zip` | Firefox Add-ons (AMO) | 43.32 KB (44357 bytes) | `0e92bacc3c21ea292a5c6c5e2356e910c990c03fe97d9b2faf9f0e66435a5f6e` |

## Commits Included

- chore(deps-dev): bump copy-webpack-plugin from 11.0.0 to 14.0.0 (#6) (2a58928)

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
