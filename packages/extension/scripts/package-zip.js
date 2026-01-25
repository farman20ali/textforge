#!/usr/bin/env node

/**
 * Cross-platform packager.
 * Creates a ZIP from packages/extension/dist suitable for store upload.
 *
 * Usage:
 *   node scripts/package-zip.js chrome
 *   node scripts/package-zip.js firefox
 */

const fs = require('fs');
const path = require('path');

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

const target = (process.argv[2] || 'chrome').toLowerCase();
if (!['chrome', 'firefox'].includes(target)) {
  fail('Unknown target. Use: chrome | firefox');
}

let archiver;
try {
  archiver = require('archiver');
} catch {
  fail('Missing dev dependency "archiver". Run: npm install');
}

const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const releasesDir = path.join(root, 'releases');

if (!fs.existsSync(distDir)) {
  fail('dist/ not found. Run `npm run build` first.');
}

let version = 'unknown';
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.json'), 'utf8'));
  version = manifest.version || version;
} catch {
  // ignore
}

fs.mkdirSync(releasesDir, { recursive: true });

const outFile = path.join(releasesDir, `textblaze-pro-${target}-v${version}.zip`);

const output = fs.createWriteStream(outFile);
const archive = archiver('zip', { zlib: { level: 9 } });

output.on('close', () => {
  console.log(`✅ Created ${path.relative(root, outFile)} (${archive.pointer()} bytes)`);
});

archive.on('warning', (err) => {
  if (err.code === 'ENOENT') {
    console.warn('⚠️', err.message);
  } else {
    throw err;
  }
});

archive.on('error', (err) => {
  throw err;
});

archive.pipe(output);
archive.directory(distDir + path.sep, false);
archive.finalize();
