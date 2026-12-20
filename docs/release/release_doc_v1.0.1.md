# TextForge Release v1.0.1

- **Tag:** `v1.0.1`
- **Version:** `1.0.1`
- **Date:** 2026-12-20
- **Commit:** `774c126`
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
| `textforge-chrome-v1.0.1.zip` | Chrome Web Store / Edge Add-ons | 43.34 KB (44378 bytes) | `ec9e443e0d9e4f9b8d2d39fc34553651ac118967f876515b6039d8474a5f68ce` |
| `textforge-firefox-v1.0.1.zip` | Firefox Add-ons (AMO) | 43.38 KB (44425 bytes) | `bf88ba886de18a6c5f60d45b0dc5ca681768dd0e343c1be090335f75457d9331` |

## Commits Included

- Merge pull request #7 from farman20ali/dependabot/github_actions/gitleaks/gitleaks-action-3 (9c5509d)
- Merge pull request #8 from farman20ali/dependabot/npm_and_yarn/types/node-26.6.12 (1db7fe8)
- Merge pull request #11 from farman20ali/dependabot/npm_and_yarn/archiver-8.0.0 (be82b6e)
- Merge pull request #4 from farman20ali/dependabot/github_actions/github/codeql-action-4 (d47cbdd)
- Merge pull request #2 from farman20ali/dependabot/github_actions/actions/deploy-pages-5 (33896bd)
- Merge pull request #9 from farman20ali/dependabot/npm_and_yarn/webpack-cli-7.3.3 (8904099)
- Merge pull request #3 from farman20ali/dependabot/github_actions/actions/configure-pages-6 (e8e7637)
- Merge pull request #5 from farman20ali/dependabot/github_actions/actions/attest-build-provenance-4 (a37068f)
- chore(deps-dev): bump archiver from 7.0.1 to 8.0.0 (02f14e1)
- chore(deps-dev): bump webpack-cli from 5.1.4 to 7.3.3 (17de23c)
- chore(deps-dev): bump @types/node from 20.19.43 to 26.6.12 (389109f)
- chore(deps): bump gitleaks/gitleaks-action from 2 to 3 (38a12bf)
- chore(deps): bump actions/attest-build-provenance from 2 to 4 (2f157d8)
- chore(deps): bump github/codeql-action from 3 to 4 (993a7cb)
- chore(deps): bump actions/configure-pages from 5 to 6 (89d98a7)
- chore(deps): bump actions/deploy-pages from 4 to 5 (6db9699)
- Merge pull request #1 from farman20ali/refactor (abf883c)
- ci: add unified GitHub Actions CI workflow and update README badges (90534f6)
- feat(release): add automated release workflow, documentation, and guides (aa486a4)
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
