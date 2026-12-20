# Changelog

## 1.0.1 (2026-12-20)
- Reorganized repository into standard open-source layout (`docs/`, `examples/`, `scripts/`, `.github/`, `LICENSE`, `SECURITY.md`).
- Fixed sensitive-field protection (disabled expansion in password, card, and OTP fields), IME composition guards, and `event.isTrusted` verification.
- Fixed XSS risks in Popup and Manager snippet rendering by escaping/using DOM text nodes.
- Fixed variable deletion payload in Manager, save-button lock on invalid form submission, `immediate` trigger mode, stats reporting (`timesSaved` / `dailyUsage`), `options.ts` reset & cloud-sync UI honesty, and `scripts/setup.ps1` repo-root resolution.
- Unified UI styling and accessibility across Popup, Manager, Options, and Welcome pages.
- Removed default `<all_urls>` host permissions in favor of `optional_host_permissions`, `activeTab`, `scripting`, and per-site/Starter Sites onboarding.
- Enforced zero-network CSP (`connect-src 'none'`), added schema v1 storage migrations, 30-day backup reminder alarms, and the Privacy & Data Audit panel in Settings.
- Added GitHub Pages site (`docs/site/`), automated release documentation (`docs/release/release_doc_v*.md`), CodeQL, gitleaks, and release build-provenance CI workflows.
- Added Jest unit tests, ESLint/Prettier config, and GitHub Actions CI workflow.

## 1.0.0 (2026-01-25)
- Initial public release of TextForge.
- Snippet manager (create/edit/delete, tags, import/export).
- Popup quick actions (copy resolved, insert, open manager).
- Text expansion content script with placeholder resolution.
- Omnibox keyword `tf` to search/insert snippets.
