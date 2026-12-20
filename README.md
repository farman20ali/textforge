# TextForge

By **alienhub** · **The open-source, local-first text expander you can audit.**

Create unlimited text shortcuts with dynamic placeholders and variables—stored locally in your browser with zero tracking and zero network requests.

## Current Features

- **Unlimited Local Snippets**: Create, edit, duplicate, search, tag, and export snippets locally via `chrome.storage.local`.
- **Dynamic Placeholders**: Supports `{{date}}`, `{{date:YYYY/MM/DD}}`, `{{time}}`, `{{time:HH:mm:ss}}`, `{{datetime}}`, `{{uuid}}`, `{{cursor}}`, `{{var:name|default}}`, and `{{config:path}}`.
- **Persistent Variables**: Manage reusable variables and import/export them as JSON.
- **Trigger Modes & Domain Rules**: Expand on `Space`, `Tab`, `Enter`, `Ctrl+Space`, or `Immediate`, with allowlist/blocklist domain controls.
- **Sensitive-Field Protection**: Never expands inside password, credit-card, or one-time-code fields.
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
4. Open [examples/test-extension.html](examples/test-extension.html) in your browser to try expanding snippets.

### Useful Commands
```bash
npm run dev          # Watch and rebuild extension on changes
npm test             # Run unit tests across workspaces
npm run lint         # Run ESLint across packages
npm run validate     # Verify built extension files and manifest
npm run release      # Build, validate, and package Chrome + Firefox zips
```

## Project Structure

```text
textforge/
├── .github/                  # CI workflows, Dependabot, issue & PR templates
├── docs/
│   ├── strategy/             # Product strategy and phased roadmap
│   ├── guides/               # Setup, commands, and store publishing guides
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
- [Setup Guide](docs/guides/setup.md)
- [Command Reference](docs/guides/commands.md)
- [Publishing Guide](docs/guides/publishing.md)
- [Privacy Policy](PRIVACY.md)
- [Security Policy](SECURITY.md)

## Contributing & License

Contributions are welcome—please read [CONTRIBUTING.md](CONTRIBUTING.md) first (note the Developer Certificate of Origin sign-off).

Licensed under the [Apache License 2.0](LICENSE).
