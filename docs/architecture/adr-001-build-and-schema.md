# ADR-001: Build Tooling, Versioned Schema, and Open Library Format

Date: 2026-12-20  
Status: Accepted (Phase 0)

## 1. Build System Decision (Webpack 5 vs WXT)
- **Decision:** Keep the existing TypeScript + Webpack 5 monorepo pipeline (`@textforge/shared` + `@textforge/extension`) through Phase 0 and Phase 1, with target-specific packaging (`chrome` / `firefox`) handled by `packages/extension/scripts/package-zip.js`.
- **Why:** The current Webpack 5 build already compiles clean MV3 bundles in ~6 seconds, generates Chrome and Firefox zips (with `browser_specific_settings.gecko` injected for Firefox), and avoids a risky toolchain rewrite while stabilizing permissions, tests, and compatibility adapters. Re-evaluate WXT only if Phase 2 cross-browser features require automated HMR across Safari/Firefox/Chrome.

## 2. Versioned Storage Schema (`schemaVersion: 1`)
- **Storage key:** `textforge_schema_version` in `chrome.storage.local`.
- **Migration runner:** `StorageModule.migrateIfNeeded()` runs idempotently before reads/writes.
- **v1 Snippet Record:**
  - `id`: `string`
  - `shortcut`: `string`
  - `content`: `string`
  - `description`: `string`
  - `tags`: `string[]`
  - `folder`: `string` (default `'default'`)
  - `favorite`: `boolean` (default `false`)
  - `createdAt`: `number` (epoch ms)
  - `updatedAt`: `number` (epoch ms)
  - `usageCount`: `number`
  - `lastUsed?`: `number` (epoch ms)

## 3. Open Library Format (Draft for Phase 1–2 Import/Export & Git Sync)
Snippets stored or synced outside Chrome storage use plain UTF-8 Markdown files with YAML front matter so users have zero lock-in:

```markdown
---
schema: 1
id: snippet_1766200000000_ab12cd
shortcut: sig
description: Standard email signature
folder: work
tags:
  - email
  - signature
favorite: false
---
Best regards,
{{var:name|Alex}}
{{cursor}}
```
