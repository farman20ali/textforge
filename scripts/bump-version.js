#!/usr/bin/env node

/**
 * Bump/sync versions in one place.
 *
 * Usage:
 *   node scripts/bump-version.js 1.0.1
 *   node scripts/bump-version.js patch|minor|major
 *
 * Updates:
 * - package.json (root)
 * - packages/shared/package.json
 * - packages/extension/package.json (+ dependency on @textforge/shared)
 * - packages/extension/public/manifest.json
 * - packages/shared/src/constants/defaults.ts (APP_VERSION)
 * - packages/shared/src/constants/branding.ts (VERSION)
 * - packages/shared/src/types/config.ts (default config version)
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function writeJson(p, obj) {
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

function parseVersion(v) {
  const m = String(v).trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) throw new Error(`Invalid version: ${v} (expected x.y.z)`);
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

function formatVersion({ major, minor, patch }) {
  return `${major}.${minor}.${patch}`;
}

function bump(current, kind) {
  const v = parseVersion(current);
  if (kind === 'major') return formatVersion({ major: v.major + 1, minor: 0, patch: 0 });
  if (kind === 'minor') return formatVersion({ major: v.major, minor: v.minor + 1, patch: 0 });
  if (kind === 'patch') return formatVersion({ major: v.major, minor: v.minor, patch: v.patch + 1 });
  throw new Error(`Unknown bump kind: ${kind}`);
}

function replaceInFile(filePath, replacer) {
  const before = fs.readFileSync(filePath, 'utf8');
  const after = replacer(before);
  if (after !== before) fs.writeFileSync(filePath, after, 'utf8');
}

function setVersionInPackageJson(filePath, version, alsoUpdateDeps = []) {
  const pkg = readJson(filePath);
  pkg.version = version;
  for (const depName of alsoUpdateDeps) {
    if (pkg.dependencies && pkg.dependencies[depName]) {
      pkg.dependencies[depName] = `^${version}`;
    }
    if (pkg.devDependencies && pkg.devDependencies[depName]) {
      pkg.devDependencies[depName] = `^${version}`;
    }
    if (pkg.peerDependencies && pkg.peerDependencies[depName]) {
      pkg.peerDependencies[depName] = `^${version}`;
    }
  }
  writeJson(filePath, pkg);
}

function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error('Usage: node scripts/bump-version.js 1.0.1 | patch|minor|major');
    process.exit(1);
  }

  const rootPkgPath = path.join(root, 'package.json');
  const rootPkg = readJson(rootPkgPath);
  const current = rootPkg.version;

  const next = ['patch', 'minor', 'major'].includes(arg) ? bump(current, arg) : String(arg).trim();
  parseVersion(next);

  // package.json versions
  setVersionInPackageJson(rootPkgPath, next);
  setVersionInPackageJson(path.join(root, 'packages', 'shared', 'package.json'), next);
  setVersionInPackageJson(
    path.join(root, 'packages', 'extension', 'package.json'),
    next,
    ['@textforge/shared']
  );

  // manifest version
  const manifestPath = path.join(root, 'packages', 'extension', 'public', 'manifest.json');
  const manifest = readJson(manifestPath);
  manifest.version = next;
  writeJson(manifestPath, manifest);

  // shared constants
  replaceInFile(
    path.join(root, 'packages', 'shared', 'src', 'constants', 'defaults.ts'),
    (txt) => txt.replace(/export const APP_VERSION = '([^']+)'\s*;/, `export const APP_VERSION = '${next}';`)
  );

  replaceInFile(
    path.join(root, 'packages', 'shared', 'src', 'constants', 'branding.ts'),
    (txt) => txt.replace(/\bVERSION:\s*'([^']+)'/, `VERSION: '${next}'`)
  );

  replaceInFile(
    path.join(root, 'packages', 'shared', 'src', 'types', 'config.ts'),
    (txt) => txt.replace(/\bversion:\s*"(\d+\.\d+\.\d+)"/, `version: "${next}"`)
  );

  console.log(`✅ Version updated: ${current} → ${next}`);
  console.log('Next steps: npm run build && npm run validate && npm run package:extension');
}

main();
