# Contributing to TextBlaze Pro

Thank you for your interest in contributing to TextBlaze Pro! This guide will help you understand how to contribute effectively to our modular architecture.

## 🏗️ Architecture Overview

Our project uses a **modular architecture** where each feature is an independent module. This allows multiple developers to work on different parts simultaneously without conflicts.

### Module Structure
```
packages/
├── shared/          # Common utilities, types, validation
├── extension/       # Browser extension (Chrome/Firefox/Edge)
├── web-app/        # React web application
├── api/            # Backend API services
└── core/           # Core business logic
```

## 🤝 How to Contribute

### 1. Choose Your Module

Pick a module based on your expertise:

- **Frontend Developers**: `web-app` package
- **Extension Developers**: `extension` package  
- **Backend Developers**: `api` package
- **DevOps Engineers**: Build scripts, deployment
- **Designers**: UI/UX improvements across packages

### 2. Module Independence

Each module has:
- Own `package.json` with dependencies
- Independent build process
- Separate testing suite
- Clear API boundaries

### 3. Shared Dependencies

Use the `shared` package for:
- Common TypeScript types
- Utility functions
- Validation schemas
- Constants and defaults

## 🔧 Development Setup

### Prerequisites
- Node.js 18+
- npm 8+
- Git

### Quick Start
```bash
# Clone the repository
git clone <repository-url>
cd text-blaze-clone

# Run quick setup
node scripts/quick-start.js

# Or manual setup
npm install
npm run setup
```

### Development Workflow
```bash
# Start all services
npm run dev

# Or work on specific package
cd packages/extension
npm run dev
```

## 📝 Contribution Guidelines

### 1. Code Style
- Use TypeScript for type safety
- Follow ESLint configuration
- Use Prettier for formatting
- Add JSDoc comments for public APIs

### 2. Configuration-Driven Development
**Never hardcode values!** Everything must be configurable:

```typescript
// ❌ Don't do this
const maxSnippets = 10;

// ✅ Do this
const config = await getConfig();
const maxSnippets = config.limits.snippets;
```

### 3. Module Communication
Use standardized interfaces:

```typescript
// Shared event interface
interface ModuleEvent {
  type: string;
  payload: any;
  source: string;
}

// Shared API response
interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: APIError;
}
```

### 4. Feature Flags
Make features toggleable:

```typescript
const config = await getConfig();
if (config.modules.dynamicFields.enabled) {
  // Feature implementation
}
```

## 🎯 Module Responsibilities

### Shared Package (`packages/shared`)
**Maintainer**: Core team  
**Purpose**: Common utilities and types

**Contribute if you're working on**:
- TypeScript type definitions
- Validation schemas (Zod)
- Utility functions
- Constants and defaults

**Key Files**:
- `src/types/` - TypeScript interfaces
- `src/utils/` - Helper functions
- `src/constants/` - Default values

### Extension Package (`packages/extension`)
**Maintainer**: Extension team  
**Purpose**: Browser extension functionality

**Contribute if you're working on**:
- Text expansion engine
- Content script injection
- Browser API integration
- Extension UI (popup, options)

**Key Modules**:
- `TextExpansionEngine` - Core expansion logic
- `StorageModule` - Chrome storage management
- `UIModule` - Extension interface
- `AnalyticsModule` - Usage tracking

### Web App Package (`packages/web-app`) - Coming Soon
**Maintainer**: Frontend team  
**Purpose**: React-based snippet manager

**Contribute if you're working on**:
- React components
- Snippet management interface
- User dashboard
- Team collaboration features

### API Package (`packages/api`) - Coming Soon
**Maintainer**: Backend team  
**Purpose**: REST API and services

**Contribute if you're working on**:
- Authentication system
- Database models
- API endpoints
- Cloud sync logic

## 💰 Monetization-Aware Development

### Premium Features
When adding features, consider monetization:

```typescript
// Check subscription tier
const subscription = await getUserSubscription();
const limits = config.pricing.tiers[subscription.tierId].limits;

if (snippetCount >= limits.snippets) {
  showUpgradePrompt();
  return;
}
```

### Feature Gating
Use configuration to gate premium features:

```json
{
  "features": {
    "free": ["basic_expansion", "10_snippets"],
    "premium": ["unlimited_snippets", "cloud_sync", "analytics"]
  }
}
```

## 🧪 Testing Strategy

### Unit Tests
Each module has its own test suite:
```bash
cd packages/extension
npm test
```

### Integration Tests
Test module communication:
```bash
npm run test:integration
```

### E2E Tests
Test complete user flows:
```bash
npm run test:e2e
```

## 📦 Adding New Features

### 1. Plan the Feature
- Which package(s) will it affect?
- What configuration is needed?
- How will it integrate with existing modules?

### 2. Update Shared Types
If adding new data structures:
```typescript
// packages/shared/src/types/models.ts
export interface NewFeature {
  id: string;
  enabled: boolean;
  config: NewFeatureConfig;
}
```

### 3. Add Configuration Schema
```typescript
// packages/shared/src/types/config.ts
export interface NewFeatureConfig {
  enabled: boolean;
  option1: string;
  option2: number;
}
```

### 4. Implement Feature Module
```typescript
// packages/extension/src/modules/new-feature/NewFeatureModule.ts
export class NewFeatureModule extends BaseModule {
  // Implementation
}
```

### 5. Update Default Config
```json
// config/default.config.json
{
  "modules": {
    "newFeature": {
      "enabled": true,
      "option1": "default",
      "option2": 42
    }
  }
}
```

## 🔄 Pull Request Process

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/my-feature`
3. **Make changes** in relevant package(s)
4. **Add tests** for new functionality
5. **Update documentation**
6. **Ensure configuration-driven**: No hardcoded values
7. **Test across modules**: Verify integration
8. **Submit PR** with clear description

### PR Template
```markdown
## What does this PR do?
Brief description of changes

## Which packages are affected?
- [ ] shared
- [ ] extension  
- [ ] web-app
- [ ] api

## Configuration changes?
- [ ] New config options added
- [ ] Default config updated
- [ ] Breaking config changes

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests pass
- [ ] Manual testing completed

## Monetization impact?
- [ ] Free tier functionality
- [ ] Premium feature
- [ ] No monetization impact
```

## 🏷️ Versioning & Releases

We use **semantic versioning**:
- **Major**: Breaking changes
- **Minor**: New features
- **Patch**: Bug fixes

### Package Versioning
Each package maintains its own version:
```json
{
  "name": "@textblaze/extension",
  "version": "1.2.3"
}
```

## 🛠️ Common Development Tasks

### Adding a New Snippet Field Type
1. Update `DynamicField` type in `shared/types`
2. Add validation in `shared/utils`
3. Implement UI in `extension/modules/fields`
4. Add backend support in `api/models`

### Adding a New Integration
1. Define integration config in `shared/types`
2. Implement integration module in `extension/modules/integrations`
3. Add UI controls in `web-app/components/integrations`
4. Add API endpoints in `api/routes/integrations`

### Adding Analytics Event
1. Add event constant in `shared/constants`
2. Track event in relevant modules
3. Process in `analytics` module
4. Display in dashboard

## 🔍 Code Review Guidelines

### Reviewers should check:
- [ ] No hardcoded values
- [ ] Proper error handling
- [ ] TypeScript types used
- [ ] Configuration schema updated
- [ ] Tests included
- [ ] Documentation updated
- [ ] Monetization considered

## 📚 Resources

- **Architecture Decision Records**: `docs/adr/`
- **API Documentation**: `docs/api/`
- **Development Setup**: `DEVELOPMENT-PLAN.md`
- **Configuration Reference**: `config/README.md`

## 🆘 Getting Help

- **GitHub Issues**: Bug reports and feature requests
- **Discord**: Real-time development discussion
- **Documentation**: In-depth guides and references
- **Code Review**: PR feedback and suggestions

## 🎉 Recognition

Contributors will be:
- Listed in `CONTRIBUTORS.md`
- Mentioned in release notes
- Invited to contributor Discord
- Eligible for swag and rewards

---

**Happy Contributing! Let's build the future of text automation together! 🚀**