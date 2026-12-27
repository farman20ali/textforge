# TextForge

[![CI](https://github.com/farman20ali/textforge/actions/workflows/ci.yml/badge.svg)](https://github.com/farman20ali/textforge/actions/workflows/ci.yml)
[![Pages](https://github.com/farman20ali/textforge/actions/workflows/pages.yml/badge.svg)](https://github.com/farman20ali/textforge/actions/workflows/pages.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-indigo.svg)](LICENSE)

![TextForge by alienhub](docs/store-assets/marquee_promo_1400_560.jpg)

By **alienhub** · **The open-source, local-first text expander you can audit.**

Create unlimited text shortcuts with dynamic placeholders and reusable variables—stored locally in your browser with zero tracking, zero network requests (`connect-src 'none'`), and strict per-site permissions.

🧩 **[Chrome Web Store](https://chromewebstore.google.com/detail/textforge-text-expansion/ojajgfhbjflihoecfogeheppmndaimmm)** · 🦊 **[Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/textforge-local-text-expander/)** · 📖 **[Learning Portal & Docs](https://farman20ali.github.io/textforge/guide.html)** · 🌐 **[Project Site & Privacy](https://farman20ali.github.io/textforge/)** · 🔒 **[Security](https://farman20ali.github.io/textforge/security.html)**

## Current Features

- **Unlimited Local Snippets**: Create, edit, favorite, duplicate, search, tag, and export unlimited snippets locally via `chrome.storage.local`.
- **Zero-Network Guarantee**: Enforces `connect-src 'none'` in the extension Content Security Policy and includes a built-in Privacy & Data Audit panel in Settings.
- **Minimal Per-Site Permissions**: No `<all_urls>` access at install. Approve starter sites in one click or enable individual sites from the popup via `optional_host_permissions`.
- **Sensitive-Field & IME Protection**: Automatically skips password, credit-card, and one-time-code inputs, ignores untrusted synthetic events, and respects active IME composition.
- **Dynamic Placeholders, Forms & Safe Logic**: Supports `{{date}}`, `{{date:YYYY/MM/DD}}`, `{{time}}`, `{{time:HH:mm:ss}}`, `{{datetime}}`, `{{uuid}}`, `{{cursor}}`, `{{clipboard}}`, `{{selection}}`, `{{form:...}}` interactive Shadow-DOM modals, `{{if:...}}`/`{{repeat:...}}`/`{{calc:...}}` (zero `eval`), `{{var:name|default}}`, and `{{config:path}}`.
- **Library Management & Multi-Format Import/Export**: Fuzzy search, bulk edit, duplicate detection, soft-delete Trash/Restore, plus JSON, Text Blaze JSON, CSV, and Espanso YAML import/export.
- **Top-10 Site Adapters**: Built-in editor adapters and [Compatibility Matrix](docs/compatibility/matrix.md) covering plain inputs, Gmail, Outlook Web, Slack, LinkedIn, WhatsApp Web, Notion, Jira, GitHub, and helpdesks.
- **Trigger Modes & Domain Rules**: Expand on `Space`, `Tab`, `Enter`, `Ctrl+Space`, or `Immediate`, with allowlist/blocklist domain rules.
- **Keyboard Shortcuts & Omnibox**:
  - `Ctrl+Shift+E` — Toggle expansion on/off
  - `Ctrl+Shift+M` — Open Snippet Manager
  - `Ctrl+Shift+F` — Search snippets in Manager
  - Type `tf <query>` in the address bar to search and insert snippets

## Quick Usage & Dynamic Syntax

1. **Create a snippet:** Press `Ctrl+Shift+M` (or open Popup → **Manage**), click **+ New Snippet**, enter a shortcut (e.g., `sig`) and content, and save.
2. **Enable a site:** Click the TextForge toolbar icon on any website and click **Enable on this site** (or enable Starter Sites in Settings).
3. **Expand anywhere:** Type your shortcut + `Space` (or your configured trigger), press `Ctrl+Shift+F` for the Quick Palette, or type `tf <query>` in the address bar. Press `Ctrl+Z` immediately to undo a plain-field expansion.

### Common Snippet Building Blocks

| What you want | Example you put in a snippet |
| --- | --- |
| Dates, offsets & cursor | `Follow up on {{date:+7d:MMM D, YYYY}} — {{cursor}}` |
| Current tab info | `Ref: {{page:title}} ({{page:url}})` |
| Clipboard & highlighted text | `> {{clipboard}}` · `**{{selection}}**` *(enable `clipboardRead` in Settings for `{{clipboard}}`)* |
| Interactive popup form | `Hi {{form:name\|label=Customer\|required}}, tier: {{form:tier\|select:Free,Pro,Team\|default=Pro}}` |
| Conditional block (`if/else`) | `{{if: {{form:urgent\|checkbox\|label=Urgent}}}}[URGENT] {{endif}}Ticket update` |
| Repeat loop | `{{repeat: 3}}#{{index1}} {{endrepeat}}` *(multi-line loops supported)* |
| Math (`calc`, `round`, `floor`, `ceil`) | `Total: ${{calc: round(price * qty * 1.08, 2)}}` · `{{calc: floor(mins / 60)}}h {{calc: mins % 60}}m` |

👉 **Read the full guide with step-by-step examples:** [Snippets, Forms & Dynamic Placeholders Guide](docs/guides/snippets-and-placeholders.md)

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

- [Snippets, Forms & Dynamic Placeholders Guide](docs/guides/snippets-and-placeholders.md)
- [Product Strategy & Roadmap](docs/strategy/product-strategy-and-roadmap.md)
- [Architecture & Schema ADR](docs/architecture/adr-001-build-and-schema.md)
- [Setup Guide](docs/guides/setup.md)
- [Command Reference](docs/guides/commands.md)
- [Compatibility Matrix](docs/compatibility/matrix.md)
- [Publishing & Store Listing Guide](docs/guides/publishing.md) & [Store Metadata](docs/guides/store-listing.md)
- [Release Notes (`docs/release/`)](docs/release/release_doc_v1.0.2.md)
- [Privacy Policy](PRIVACY.md)
- [Security Policy](SECURITY.md)

## Contributing & License

Contributions are welcome—please read [CONTRIBUTING.md](CONTRIBUTING.md) first (note the Developer Certificate of Origin sign-off).

Licensed under the [Apache License 2.0](LICENSE).
