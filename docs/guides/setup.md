# 🎯 Complete Setup & Publishing Guide

## Table of Contents
1. [First-Time Setup](#first-time-setup)
2. [Development Workflow](#development-workflow)
3. [Building for Production](#building-for-production)
4. [Publishing to Chrome Web Store](#publishing-to-chrome-web-store)
5. [Common Issues](#common-issues)

---

## First-Time Setup

### Prerequisites
- **Node.js 18+** ([Download](https://nodejs.org/))
- **npm 8+** (comes with Node.js)
- **Git** (optional, for version control)
- **Chrome browser** (for testing)

### Quick Setup

#### Windows
1. Open Command Prompt or PowerShell
2. Navigate to project folder
3. Run:
   ```batch
   scripts\setup-windows.bat
   ```
4. Wait for installation and build to complete
5. Follow on-screen instructions

#### Linux/macOS
1. Open Terminal
2. Navigate to project folder
3. Run:
   ```bash
   chmod +x scripts/setup-linux.sh
   ./scripts/setup-linux.sh
   ```
4. Wait for installation and build to complete
5. Follow on-screen instructions

### Manual Setup (All Platforms)
```bash
# 1. Install dependencies
npm install

# 2. Build shared package
cd packages/shared
npm install
npm run build
cd ../..

# 3. Build extension
cd packages/extension
npm install
npm run build
cd ../..

# 4. Validate
npm run validate
```

---

## Development Workflow

### Load Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable **"Developer mode"** (top-right toggle)
3. Click **"Load unpacked"**
4. Navigate to and select: `packages/extension/dist`
5. Extension is now loaded! Click the icon to test

> Note: The files in `packages/extension/releases/*.zip` are **for uploading to extension stores** (Chrome Web Store / Firefox Add-ons). Most Chromium browsers will **not** let end-users install an extension by opening a `.zip` directly.

### Load Extension in Microsoft Edge

1. Open Edge and go to `edge://extensions/`
2. Enable **"Developer mode"**
3. Click **"Load unpacked"**
4. Select: `packages/extension/dist`
5. Extension is now loaded

### Making Changes

```bash
# Start development mode (auto-rebuild on file changes)
npm run dev

# Make your changes to files in packages/extension/src/

# After changes, reload extension:
# - Go to chrome://extensions/
# - Click the reload icon on your extension
```

### Testing

```bash
# Run validation
npm run validate

# Check for linting issues
npm run lint

# Auto-fix linting issues
npm run lint:fix
```

### Project Structure
```
packages/extension/
├── src/                    # Source code
│   ├── background.ts       # Background service worker
│   ├── content.ts          # Content script (text expansion)
│   ├── popup/              # Extension popup UI
│   ├── options/            # Settings page
│   ├── manager/            # Snippet manager
│   └── modules/            # Core modules
│       ├── expansion/      # Text expansion engine
│       ├── storage/        # Storage module
│       ├── placeholders/   # Placeholder resolver
│       └── variables/      # Variables module
├── public/                 # Static files
│   ├── manifest.json       # Extension manifest
│   ├── content.css         # Content script styles
│   └── icons/              # Extension icons
├── dist/                   # Built extension (generated)
└── releases/               # Packaged zips (generated)
```

---

## Building for Production

### One-Command Build & Package
```bash
npm run release
```

This will:
1. Build shared package
2. Build extension
3. Validate extension
4. Create Chrome Web Store zip
5. Create Firefox Add-ons zip

### Step-by-Step Build

```bash
# 1. Clean build
npm run build

# 2. Validate
npm run validate

# 3. Package
npm run package:extension
```

### Output Files

After successful build:
```
packages/extension/dist/
├── manifest.json
├── background.js
├── content.js
├── popup.html
├── popup.js
├── options.html
├── options.js
├── manager.html
├── manager.js
└── ...

packages/extension/releases/
├── textforge-chrome-v1.0.0.zip    ← Upload to Chrome Web Store
└── textforge-firefox-v1.0.0.zip   ← Upload to Firefox Add-ons
```

> Important: The `.zip` files above are **not** meant for direct installation by end users. For local testing, always load `packages/extension/dist` as an unpacked extension.

---

## Publishing to Chrome Web Store

### Pre-Publishing Checklist

- [ ] Test extension locally (load unpacked, test all features)
- [ ] Update version in `packages/extension/public/manifest.json`
- [ ] Build and validate: `npm run release`
- [ ] Prepare screenshots (5 recommended)
- [ ] Write privacy policy (see PUBLISHING.md for template)
- [ ] Prepare store description (see PUBLISHING.md for template)

### Chrome Web Store Account Setup

1. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/)
2. Sign in with Google account
3. Pay **$5 one-time registration fee**
4. Complete developer profile

### Upload Extension

1. Click **"New Item"** in dashboard
2. Upload zip: `packages/extension/releases/textforge-chrome-v1.0.0.zip`
3. Fill in store listing:
   - **Name**: TextForge
   - **Summary**: Brief description (max 132 chars)
   - **Description**: Full description (see PUBLISHING.md)
   - **Category**: Productivity
   - **Screenshots**: Upload 5 screenshots
   - **Icon**: Use 128×128 icon from packages/extension/public/icons/
   - **Privacy policy**: URL to your hosted privacy policy

4. Click **"Submit for Review"**
5. Wait 1-3 business days for review

---
### Updating Published Extension

1. Update version in `packages/extension/public/manifest.json`
   ```json
   "version": "1.0.1"
   ```

2. Build and package:
   ```bash
   npm run release
   ```

3. Go to Chrome Web Store Dashboard
4. Click on your extension
5. Click **"Package"** tab
6. Click **"Upload new package"**
7. Upload new zip file
8. Update **"What's new"** section with changelog
9. Click **"Submit for review"**

---

## Common Issues

### “Proceed with caution… not trusted by Enhanced Safe Browsing” (Chrome)

This warning is expected when installing extensions from outside the Chrome Web Store (for example: loading unpacked for development, or installing from a file). Chrome is warning because **Enhanced Safe Browsing** only fully trusts extensions installed via official sources.

Fix:
- For real users: publish and install via the **Chrome Web Store**
- For local development: load `packages/extension/dist` using **Developer mode → Load unpacked** (you can usually proceed/keep the install)
- If Chrome blocks it due to your security settings: temporarily switch Safe Browsing from **Enhanced** to **Standard** at `chrome://settings/security` (dev machines only)

### “Not enhanced web browser extension” (during installation)

This typically appears when someone tries to install the extension from a `.zip` file (or another unsupported distribution method) instead of installing from an official store.

Fix:
- For local testing: use **Developer mode → Load unpacked** and select `packages/extension/dist`
- For real users: publish and install via the **Chrome Web Store** (or the target browser’s official add-ons store)

### "Cannot load extension" error

**Cause**: Invalid manifest or missing files

**Solution**:
```bash
npm run validate
npm run build
```
Check console output for specific errors.

### Extension doesn't update after changes

**Cause**: Chrome cached old version

**Solution**:
1. Go to `chrome://extensions/`
2. Click reload icon on your extension
3. Or remove and re-add unpacked extension

### Build fails with module errors

**Cause**: Missing dependencies

**Solution**:
```bash
# Clean install
rm -rf node_modules packages/*/node_modules
npm install
cd packages/shared && npm install && cd ../..
cd packages/extension && npm install && cd ../..
npm run build
```

### "archiver not found" error

**Cause**: Missing archiver package

**Solution**:
```bash
cd packages/extension
npm install archiver
cd ../..
```

### Text expansion not working

**Check**:
1. Extension is enabled on `chrome://extensions/`
2. Check console in Chrome DevTools (F12) for errors
3. Verify trigger mode in extension settings (popup → settings)
4. Test on a simple page (not Chrome internal pages)

### Packaging fails on Windows

**Cause**: Missing PowerShell or permissions

**Solution**: Use the Node.js packager (already configured):
```bash
cd packages/extension
npm run package
```

### Linux/macOS setup script not executable

**Solution**:
```bash
chmod +x setup-linux.sh
./setup-linux.sh
```

---

## Quick Command Reference

```bash
# Setup
setup-windows.bat              # Windows setup
./setup-linux.sh              # Linux/macOS setup

# Development
npm run dev                    # Watch mode
npm run build                  # Production build
npm run validate               # Check extension

# Release
npm run release                # Build + validate + package

# Packaging
npm run package:extension      # Package both stores
npm run package:chrome         # Chrome only
npm run package:firefox        # Firefox only

# Code Quality
npm run lint                   # Check code
npm run lint:fix               # Auto-fix issues
npm run format                 # Format code
```

---

## Getting Help

- **Documentation**: See [README.md](README.md), [DEVELOPMENT-PLAN.md](DEVELOPMENT-PLAN.md), [PUBLISHING.md](PUBLISHING.md)
- **Commands**: See [COMMANDS.md](COMMANDS.md)
- **Chrome Web Store**: [Developer Support](https://support.google.com/chrome_webstore/)
- **GitHub Issues**: Report bugs or request features

---

## Next Steps After Publishing

1. ✅ Monitor reviews and respond promptly
2. ✅ Collect user feedback
3. ✅ Plan regular updates (every 2-4 weeks)
4. ✅ Promote on social media
5. ✅ Create demo video for YouTube
6. ✅ Write blog post about features
7. ✅ Consider Product Hunt launch

---

**Good luck with your extension! 🚀**
