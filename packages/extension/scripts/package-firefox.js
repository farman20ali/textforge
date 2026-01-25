#!/usr/bin/env node

/**
 * Firefox Add-ons packaging script (cross-platform).
 * Creates a production-ready zip from packages/extension/dist.
 * Note: Firefox uses the same Manifest V3 format as Chrome for this extension.
 */

const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const releasesDir = path.join(root, 'releases');

console.log('📦 Packaging TextBlaze Pro for Firefox Add-ons...\n');

if (!fs.existsSync(distDir)) {
  console.error('❌ dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

let version = 'unknown';
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.json'), 'utf8'));
  version = manifest.version || version;
  console.log(`📌 Version: ${version}`);
} catch (err) {
  console.error('⚠️ Could not read manifest version:', err.message);
}

if (!fs.existsSync(releasesDir)) {
  fs.mkdirSync(releasesDir, { recursive: true });
}

const outFile = path.join(releasesDir, `textblaze-pro-firefox-v${version}.zip`);

const output = fs.createWriteStream(outFile);
const archive = archiver('zip', { zlib: { level: 9 } });

output.on('close', () => {
  const sizeKB = (archive.pointer() / 1024).toFixed(2);
  console.log(`\n✅ Package created: ${path.basename(outFile)}`);
  console.log(`📊 Size: ${sizeKB} KB`);
  console.log(`📁 Location: ${outFile}`);
  console.log('\n🚀 Ready to upload to Firefox Add-ons!');
  console.log('   See PUBLISHING.md for upload instructions.');
});

archive.on('error', (err) => {
  console.error('❌ Packaging failed:', err);
  process.exit(1);
});

archive.pipe(output);
archive.directory(distDir, false);
archive.finalize();
