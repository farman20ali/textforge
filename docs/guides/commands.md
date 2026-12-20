# Quick Reference — Development Commands

## Setup & Installation

```bash
# Windows
scripts\setup-windows.bat

# Linux / macOS
chmod +x scripts/setup-linux.sh && ./scripts/setup-linux.sh

# Manual (CI / reproducible)
npm ci
```

## Development & Verification

```bash
npm run dev            # Watch mode (rebuilds extension on changes)
npm run build          # Build @textforge/shared and @textforge/extension
npm run lint           # Run ESLint across all workspaces
npm run lint:fix       # Auto-fix ESLint issues
npm run format         # Format files with Prettier
npm test               # Run Jest unit tests across all workspaces
npm run validate       # Verify dist/ files, connect-src 'none' CSP, and zero <all_urls>
```

## Versioning & Releases

```bash
npm run version:patch          # Bump patch version across manifests & shared constants
npm run version:set -- 1.0.2   # Set an explicit semver version
npm run release                # Build + validate + package Chrome & Firefox zips
npm run release:doc            # Generate/update docs/release/release_doc_v<version>.md
npm run release:get            # Interactive: pull verified GitHub tag zips or build locally
node scripts/get-release.js --mode github --tag v1.0.1 --verify-attestation
node scripts/get-release.js --mode local

# Target-specific zip packaging
npm run package:chrome
npm run package:firefox
```

### Automated Tag Release (GitHub Actions)

Pushing a semver tag (`v*.*.*`) triggers [`.github/workflows/release.yml`](../../.github/workflows/release.yml):

```bash
git tag v1.0.1
git push origin v1.0.1
```

This automatically runs `lint`, `test`, `release`, generates `SHA256SUMS.txt` and `docs/release/release_doc_v1.0.1.md`, commits the release doc back to the default branch, attests build provenance, and publishes the GitHub Release.

## Output Locations

```text
packages/extension/dist/       → Unpacked extension (load in chrome://extensions/)
packages/extension/releases/   → Store upload zips (Chrome/Edge & Firefox)
docs/release/                  → Release documents (release_doc_vX.Y.Z.md)
```

## See Also

- [README](../../README.md)
- [Setup Guide](setup.md)
- [Publishing Guide](publishing.md)
- [Product Strategy & Roadmap](../strategy/product-strategy-and-roadmap.md)
