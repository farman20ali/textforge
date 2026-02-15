# TextForge - Professional Text Expansion & Automation Platform

Publisher: alienhub

## Status (January 2026)

This repo contains a **working browser extension MVP** with offline-first text expansion, dynamic placeholders, variables, keyboard shortcuts, and omnibox integration.

**Current Phase:** Phase 1 (Platform Wiring) - 90% Complete  
**Next Phase:** Phase 2 (Advanced Expansion & UI Overhaul)

See [DEVELOPMENT-PLAN.md](DEVELOPMENT-PLAN.md) for the complete competitive roadmap.

## 🎯 Project Overview

**TextForge** is a next-generation text expansion and automation platform that addresses key limitations in existing tools:

- ✅ **Offline-First** - Full functionality without cloud dependency
- ✅ **Generous Free Tier** - Core features free forever
- 🚧 **Modern UI** - Clean, fast interface (Phase 2)
- 🚧 **Template Marketplace** - Community-driven snippets (Phase 4)
- 🚧 **Plugin System** - Extensible architecture (Phase 5)
- 🚧 **AI Automation** - Smart suggestions and workflows (Phase 5)

### ✨ Current Features (Phase 0-1)
- **Text Expansion Engine**: Custom shortcuts for frequently used text
- **Dynamic Placeholders**: `{date}`, `{time}`, `{clipboard}`, variables
- **Keyboard Shortcuts**: 
  - `Ctrl+Shift+E` - Toggle expansion on/off
  - `Ctrl+Shift+M` - Open snippet manager
  - `Ctrl+Shift+F` - Search snippets
- **Omnibox Integration**: Type `tf` in address bar to search/insert snippets
- **Variables System**: User-defined variables with import/export
- **Storage**: Local-first with chrome.storage.local
- **UI Pages**: Popup, Manager, Options, Welcome

## 🏗️ Architecture Principles

### 1. **Modular Design**
- Each feature is a separate, interchangeable module
- Independent development and testing
- Plugin system ready (Phase 5)

### 2. **Configurable Branding**
- All branding controlled via `packages/shared/src/constants/branding.ts`
- Everything parameterized through config files
- Market-specific customization

### 3. **Monetization-Ready**
- Built-in premium features
- Subscription management
- Enterprise licensing
- White-label capabilities

### 4. **Cross-Platform**
- Browser extension (Chrome, Firefox, Edge)
- Web application
- Desktop app (future)
- Mobile app (future)

## 💰 Revenue Streams

### Freemium Model
- **Free Tier**: 10 snippets, basic expansion
- **Pro Tier**: Unlimited snippets, advanced fields, analytics
- **Enterprise**: Team features, admin controls, priority support

### Additional Revenue
- Custom template marketplace
- Integration partnerships
- White-label licensing
- API usage fees

## 🚀 Quick Start

### Automated Setup (Recommended)

**Windows:**
```bash
setup-windows.bat
```

**Linux/macOS:**
```bash
chmod +x setup-linux.sh
./setup-linux.sh
```

These scripts will:
- Check Node.js/npm installation
- Install all dependencies
- Build the extension
- Show next steps

### Manual Setup

1. **Clone and Install**
   ```bash
   git clone <repository>
   cd extension-vocab
   npm install
   ```

2. **Build**
   ```bash
   npm run build    # Build shared + extension
   ```

3. **Load in Chrome**
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select `packages/extension/dist`

4. **Development Mode**
   ```bash
   npm run dev      # Watch mode for development
   ```

### Production Release

```bash
# Build, validate, and package in one command
npm run release

# Or step by step:
npm run build              # Build production bundle
npm run validate           # Check for issues
npm run package:extension  # Create Chrome + Firefox zips
```

Output files:
- `packages/extension/releases/textforge-chrome-v1.0.0.zip`
- `packages/extension/releases/textforge-firefox-v1.0.0.zip`

Note: These `.zip` files are **for uploading to extension stores** (Chrome Web Store / Firefox Add-ons). For local testing, load `packages/extension/dist` via Developer mode (Chrome: `chrome://extensions/`, Edge: `edge://extensions/`).

See [PUBLISHING.md](PUBLISHING.md) for Chrome Web Store upload instructions.

## � Documentation

- **[SETUP-GUIDE.md](SETUP-GUIDE.md)** - Complete setup and publishing walkthrough
- **[COMMANDS.md](COMMANDS.md)** - Quick command reference  
- **[DEVELOPMENT-PLAN.md](DEVELOPMENT-PLAN.md)** - Development roadmap and architecture
- **[PUBLISHING.md](PUBLISHING.md)** - Chrome Web Store & Firefox Add-ons publishing guide
- **[CONTRIBUTING.md](CONTRIBUTING.md)** - Contribution guidelines

## �📦 Packaging & Publishing

See [PUBLISHING.md](PUBLISHING.md) for a step-by-step Chrome Web Store upload guide.

## 📁 Project Structure

```
text-blaze-clone/
├── packages/
│   ├── extension/      # Browser extension (current MVP)
│   └── shared/         # Shared utilities and types
├── config/             # Configuration files
├── docs/               # Documentation
├── scripts/            # Build and deployment scripts
└── tools/              # Development tools
```

## 🤝 Contributing

Each module has its own development team and can be developed independently:

- **Core Team**: Engine, configuration, storage
- **Extension Team**: Browser extension, content scripts
- **UI Team**: Web app, popup interface
- **Backend Team**: API, authentication, sync
- **Analytics Team**: Usage tracking, insights
- **Premium Team**: Monetization features

## 📊 Business Model

### Target Markets
- **Students**: Academic writing, research
- **Professionals**: Email templates, reports
- **Developers**: Code snippets, documentation
- **Enterprises**: Standardized communications
- **Content Creators**: Social media, blogs

### Competitive Advantages
- **Modular Architecture**: Faster feature development
- **Configuration-Driven**: Easy market customization
- **Premium Integration**: Built-in monetization
- **Open Contribution**: Community-driven growth

## 🔧 Technology Stack

- **Frontend**: React, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, PostgreSQL
- **Extension**: Manifest V3, WebExtensions API
- **Storage**: PostgreSQL, Chrome Storage API
- **Auth**: OAuth 2.0, JWT
- **Payment**: Stripe, PayPal
- **Analytics**: Mixpanel, Google Analytics
- **Deployment**: Docker, AWS/GCP/Azure

## 📈 Roadmap

### Phase 1: MVP (Weeks 1-4)
- [x] Basic text expansion
- [x] Simple snippet management (manager + popup)
- [x] Browser extension
- [x] Local storage

### Phase 2: Premium Features (Weeks 5-8)
- [~] Dynamic fields (placeholders + variables; advanced fields TBD)
- [ ] Cloud sync
- [ ] User authentication
- [ ] Payment integration

### Phase 3: Advanced Features (Weeks 9-12)
- [ ] Rich text support
- [ ] App integrations
- [ ] Analytics dashboard
- [ ] Team features

### Phase 4: Scale & Monetize (Weeks 13+)
- [ ] Enterprise features
- [ ] API access
- [ ] White-label solutions
- [ ] Mobile apps

---

**Ready to build the future of text automation? Let's get started! 🚀**