# Setup & Development Guide

## Prerequisites

- **Node.js 18+** (Node 20 LTS recommended)
- **npm 8+** (with committed `package-lock.json`)
- **Chrome, Edge, or Firefox** for local extension testing

## Quick Setup

### Windows (PowerShell or CMD)
```powershell
scripts\setup-windows.bat
# or
.\scripts\setup.ps1
```

### Linux / macOS
```bash
chmod +x scripts/setup-linux.sh
./scripts/setup-linux.sh
```

### Manual Setup (All Platforms)
```bash
npm ci                 # or npm install
npm run build          # builds @textforge/shared and @textforge/extension
npm run validate       # checks dist/ files, zero-network CSP, and minimal permissions
```

## Load Unpacked Extension Locally

1. Open `chrome://extensions/` (or `edge://extensions/`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `packages/extension/dist`.
4. **Grant site access for testing:** TextForge uses `optional_host_permissions` and does not request `<all_urls>` at install.
   - Open [examples/test-extension.html](../../examples/test-extension.html) or [examples/test-page.html](../../examples/test-page.html), or visit a starter site (e.g., Gmail, GitHub).
   - Click **Enable Starter Sites** on the Welcome page, **Enable on this site** in the popup, or manage origins in **Settings**.
   - Note: For `file://` URLs, Chrome requires toggling **"Allow access to file URLs"** in `chrome://extensions/` → TextForge → Details.

> The `.zip` files in `packages/extension/releases/` are for **store uploads** only (Chrome Web Store, Edge Add-ons, Firefox Add-ons). Always use `packages/extension/dist` for unpacked local testing.

## Development Workflow

```bash
npm run dev            # Watch & rebuild extension on source changes
npm run lint           # Run ESLint across workspaces
npm run lint:fix       # Auto-fix ESLint issues
npm run format         # Format source files with Prettier
npm test               # Run Jest unit tests across @textforge/shared and @textforge/extension
npm run validate       # Verify dist/ files, CSP (connect-src 'none'), and no <all_urls>
npm run release        # Full production build + validate + Chrome & Firefox zips
npm run release:doc    # Generate docs/release/release_doc_v<version>.md
```

## Architecture Overview

```text
packages/
├── shared/                     # @textforge/shared — types, Zod schemas, constants, helpers
└── extension/                  # @textforge/extension — MV3 extension
    ├── public/                 # manifest.json, content.css, icons/
    ├── scripts/package-zip.js  # Chrome/Edge & Firefox zip packager
    └── src/
        ├── background.ts       # Service worker: storage, alarms, omnibox, commands, dynamic script sync
        ├── content.ts          # Content script: trusted key/input listeners, sensitive-field & IME guards
        ├── modules/
        │   ├── expansion/      # TextExpansionEngine
        │   ├── permissions/    # SitePermissionsModule (optional_host_permissions + scripting)
        │   ├── placeholders/   # PlaceholderResolver
        │   ├── storage/        # StorageModule (schema v1 migrations)
        │   └── variables/      # VariablesModule
        ├── popup/              # Popup UI + per-site permission banner
        ├── manager/            # Snippet & Variables Manager UI
        ├── options/            # Settings, Site Permissions & Privacy Audit UI
        └── welcome/            # Onboarding & Starter Sites permission flow
```

## Troubleshooting

- **Expansion doesn't fire on a website:** Check the popup banner to verify site access is granted for that origin and expansion is toggled ON (`Ctrl+Shift+E`).
- **Enhanced Safe Browsing warning:** Expected for local unpacked installs and newly published Chrome Web Store accounts. See [Security & Verification](../site/security.html) and [Store Listing Guide](store-listing.md).
- **Extension didn't update after rebuild:** Click the reload icon on `chrome://extensions/` and refresh the target tab.

## See Also

- [README](../../README.md)
- [Command Reference](commands.md)
- [Publishing Guide](publishing.md)
- [Store Listing Metadata](store-listing.md)
- [Product Strategy & Roadmap](../strategy/product-strategy-and-roadmap.md)
