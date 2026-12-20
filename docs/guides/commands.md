# 🛠️ Quick Reference - Development Commands

## Setup & Installation

```bash
# Windows
scripts\setup-windows.bat

# Linux/macOS
chmod +x scripts/setup-linux.sh && ./scripts/setup-linux.sh

# Manual
npm install
```

## Development

```bash
# Start development (watch mode)
npm run dev

# Build for production
npm run build

# Validate extension
npm run validate

# Complete release (build + validate + package)
npm run release
```

## Packaging

```bash
# Package both Chrome & Firefox
npm run package:extension

# Package Chrome only
cd packages/extension && npm run package:chrome

# Package Firefox only
cd packages/extension && npm run package:firefox
```

## Testing

```bash
# Lint code
npm run lint

# Fix lint issues
npm run lint:fix

# Format code
npm run format
```

## Local Development

```bash
# Load extension in Chrome:
1. Open chrome://extensions/
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select packages/extension/dist

# Load extension in Microsoft Edge:
1. Open edge://extensions/
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select packages/extension/dist

# Reload after changes:
- Click reload icon on chrome://extensions/
- Or run: npm run build
```

## File Locations

```
packages/extension/dist/          → Unpacked extension (for testing)
packages/extension/releases/      → Packaged zips (for store upload; not direct install)
packages/extension/public/        → Static files (manifest, icons, CSS)
packages/extension/src/           → Source code (TypeScript)
```

## Common Workflows

### Make a Quick Change
```bash
npm run dev              # Start watch mode
# Edit files
# Extension auto-rebuilds
# Reload extension in Chrome
```

### Prepare for Publishing
```bash
# 1. Update version in manifest.json
# 2. Build and package
npm run release

# 3. Test the packaged extension
# Load packages/extension/dist in Chrome

# 4. Upload to Chrome Web Store
# Use packages/extension/releases/*.zip
```

### Debug Issues
```bash
# Check for build errors
npm run build

# Validate extension structure
npm run validate

# Check console for runtime errors
# Open Chrome DevTools on extension pages
```

## Troubleshooting

**Extension not updating after changes?**
- Reload extension on chrome://extensions/
- Hard refresh: remove and re-add unpacked extension

**Build errors?**
```bash
# Clean and rebuild
rm -rf packages/*/node_modules
rm -rf packages/*/dist
npm install
npm run build
```

**Package script not working?**
- Ensure archiver is installed: `cd packages/extension && npm install archiver`
- Check Node.js version: `node -v` (need 18+)

**Cannot load unpacked extension?**
- Check manifest.json syntax
- Run validation: `npm run validate`
- Check Chrome console for specific errors

**Seeing “Not enhanced web browser extension” while installing?**
- End users generally cannot install from `releases/*.zip` directly.
- For local testing, use Developer mode → Load unpacked and pick `packages/extension/dist`.

**Seeing “Proceed with caution… not trusted by Enhanced Safe Browsing” (Chrome)?**
- This is expected for extensions installed outside the Chrome Web Store (including unpacked/dev installs).
- For end users, publish via the Chrome Web Store to avoid this warning.
- If Chrome blocks install on a dev machine, switch Safe Browsing to Standard at `chrome://settings/security`.

## See Also

- [README](../../README.md) - Project overview
- [Product Strategy & Roadmap](../strategy/product-strategy-and-roadmap.md) - Strategy and phased roadmap
- [Publishing Guide](publishing.md) - Chrome Web Store publishing guide
