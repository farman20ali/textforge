# TextForge

[![CI](https://github.com/farman20ali/textforge/actions/workflows/ci.yml/badge.svg)](https://github.com/farman20ali/textforge/actions/workflows/ci.yml)
[![Pages](https://github.com/farman20ali/textforge/actions/workflows/pages.yml/badge.svg)](https://github.com/farman20ali/textforge/actions/workflows/pages.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-indigo.svg)](LICENSE)

![TextForge by alienhub](docs/store-assets/marquee_promo_1400_560.jpg)

By **alienhub** · **The open-source, local-first text expander you can audit.**

Create unlimited text shortcuts with dynamic placeholders and reusable variables—stored locally in your browser with zero tracking, zero network requests (`connect-src 'none'`), and strict per-site permissions.

🧩 **[Install on Chrome Web Store](https://chromewebstore.google.com/detail/textforge-text-expansion/ojajgfhbjflihoecfogeheppmndaimmm)** · 🌐 **[Project Site & Privacy Policy](https://farman20ali.github.io/textforge/)** · 🔒 **[Security & Reproducible Builds](https://farman20ali.github.io/textforge/security.html)**

## Current Features

- **Unlimited Local Snippets**: Create, edit, favorite, duplicate, search, tag, and export unlimited snippets locally via `chrome.storage.local`.
- **Zero-Network Guarantee**: Enforces `connect-src 'none'` in the extension Content Security Policy and includes a built-in Privacy & Data Audit panel in Settings.
- **Minimal Per-Site Permissions**: No `<all_urls>` access at install. Approve starter sites in one click or enable individual sites from the popup via `optional_host_permissions`.
- **Sensitive-Field & IME Protection**: Automatically skips password, credit-card, and one-time-code inputs, ignores untrusted synthetic events, and respects active IME composition.
- **Dynamic Placeholders & Variables**: Supports `{{date}}`, `{{date:YYYY/MM/DD}}`, `{{time}}`, `{{time:HH:mm:ss}}`, `{{datetime}}`, `{{uuid}}`, `{{cursor}}`, `{{var:name|default}}`, and `{{config:path}}`.
- **Trigger Modes & Domain Rules**: Expand on `Space`, `Tab`, `Enter`, `Ctrl+Space`, or `Immediate`, with allowlist/blocklist domain rules.
- **Keyboard Shortcuts & Omnibox**:
  - `Ctrl+Shift+E` — Toggle expansion on/off
  - `Ctrl+Shift+M` — Open Snippet Manager
  - `Ctrl+Shift+F` — Search snippets in Manager
  - Type `tf <query>` in the address bar to search and insert snippets

## Quick Start

### Prerequisites
- Node.js 18+ and npm 8+

### Install & Build
```bash
npm install
npm run build
```

### Load in Chrome / Edge
1. Open `chrome://extensions/` (or `edge://extensions/`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `packages/extension/dist`.
4. Open [examples/test-extension.html](examples/test-extension.html) or [examples/test-page.html](examples/test-page.html) in your browser and grant site permission from the popup.

### Useful Commands
```bash
npm run dev          # Watch and rebuild extension on changes
npm test             # Run unit tests across workspaces
npm run lint         # Run ESLint across packages
npm run validate     # Verify built extension files, CSP, and manifest permissions
npm run release      # Build, validate, and package Chrome + Firefox zips
```

## Project Structure

```text
textforge/
├── .github/                  # Unified CI/Security, Pages & Release workflows, Dependabot, templates
├── docs/
│   ├── architecture/         # ADRs and schema specifications
│   ├── guides/               # Setup, commands, and store publishing guides
│   ├── release/              # Versioned release notes & checksum docs (release_doc_v*.md)
│   ├── site/                 # GitHub Pages site (home, privacy policy, verification)
│   ├── strategy/             # Product strategy and phased roadmap
│   ├── archive/              # Historical planning and rebrand notes
│   └── store-assets/         # Store screenshots and promotional images
├── examples/                 # Sample HTML pages for manual extension testing
├── packages/
│   ├── extension/            # Manifest V3 browser extension (@textforge/extension)
│   └── shared/               # Shared types, validation, constants (@textforge/shared)
├── scripts/                  # Setup, version bump, and extension validation scripts
├── CONTRIBUTING.md
├── LICENSE                   # Apache-2.0
├── PRIVACY.md
└── SECURITY.md
```

## Documentation

- [Product Strategy & Roadmap](docs/strategy/product-strategy-and-roadmap.md)
- [Architecture & Schema ADR](docs/architecture/adr-001-build-and-schema.md)
- [Setup Guide](docs/guides/setup.md)
- [Command Reference](docs/guides/commands.md)
- [Publishing & Store Listing Guide](docs/guides/publishing.md) & [Store Metadata](docs/guides/store-listing.md)
- [Release Notes (`docs/release/`)](docs/release/release_doc_v1.0.2.md)
- [Privacy Policy](PRIVACY.md)
- [Security Policy](SECURITY.md)

## Contributing & License

Contributions are welcome—please read [CONTRIBUTING.md](CONTRIBUTING.md) first (note the Developer Certificate of Origin sign-off).

Licensed under the [Apache License 2.0](LICENSE).
