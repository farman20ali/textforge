# TextForge Release v1.0.1

- **Tag:** `v1.0.1`
- **Version:** `1.0.1`
- **Date:** 2026-12-20
- **Commit:** `3137d44`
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
| `textforge-chrome-v1.0.1.zip` | Chrome Web Store / Edge Add-ons | 43.26 KB (44303 bytes) | `84a6964cbae1a2f5b2ffe47e87e66a8e4b5a5deccbf14d9df1eae55ad06f7e3b` |
| `textforge-firefox-v1.0.1.zip` | Firefox Add-ons (AMO) | 43.32 KB (44357 bytes) | `17c998423764e2d5ab681d871ed659731a63edc7c29bf9c9aa6fda6c64efa4be` |

## Commits Included

- feat: add GitHub Actions workflows for CI, security checks, and releases (3137d44)
- feat: add extension boilerplate, modules, CI/CD workflows, and documentation (9357cf9)
- chore: reorganize repository structure, add CI workflow, and update documentation (aa57641)
- fixes: version upgradation files, also removing pro upgrade (1c9925c)
- updated contacts (143f790)
- screenshots and images added (f5215c4)
- fix : manifest file (abe8c00)
- release updates (e44fa49)
- textforge extension : for automation of text and expansion (8abcf77)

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
