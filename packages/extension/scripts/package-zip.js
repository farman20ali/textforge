#!/usr/bin/env node

/**
 * Cross-platform packager.
 * Creates a ZIP from packages/extension/dist suitable for Chrome, Edge, or Firefox store upload.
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

async function createZipArchive() {
  const archiverMod = await import('archiver').catch(() => null);
  if (!archiverMod) {
    fail('Missing dev dependency "archiver". Run: npm install');
  }

  // Supports archiver v8 (ZipArchive class) and v7 (callable function)
  if (typeof archiverMod.ZipArchive === 'function') {
    return new archiverMod.ZipArchive({ zlib: { level: 9 } });
  }
  const factory = typeof archiverMod.default === 'function' ? archiverMod.default : archiverMod;
  if (typeof factory === 'function') {
    return factory('zip', { zlib: { level: 9 } });
  }
  fail('Unsupported archiver export shape.');
}

async function main() {
  const target = (process.argv[2] || 'chrome').toLowerCase();
  if (!['chrome', 'firefox'].includes(target)) {
    fail('Unknown target. Use: chrome | firefox');
  }

  const root = path.resolve(__dirname, '..');
  const distDir = path.join(root, 'dist');
  const releasesDir = path.join(root, 'releases');

  if (!fs.existsSync(distDir)) {
    fail('dist/ not found. Run `npm run build` first.');
  }

  const manifestPath = path.join(distDir, 'manifest.json');
  let manifest = {};
  let version = 'unknown';
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    version = manifest.version || version;
  } catch {
    fail('Could not read dist/manifest.json');
  }

  fs.mkdirSync(releasesDir, { recursive: true });

  const outFile = path.join(releasesDir, `textforge-${target}-v${version}.zip`);
  const tmpFile = `${outFile}.tmp`;
  try {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  } catch {}
  const output = fs.createWriteStream(tmpFile);
  const archive = await createZipArchive();

  await new Promise((resolve, reject) => {
    let settled = false;
    const failOnce = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    output.on('close', () => {
      if (settled) return;
      settled = true;
      try {
        if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
        fs.renameSync(tmpFile, outFile);
        console.log(`✅ Created ${path.relative(root, outFile)} (${archive.pointer()} bytes)`);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
    output.on('error', failOnce);

    archive.on('warning', (err) => {
      if (err.code === 'ENOENT') {
        console.warn('⚠️', err.message);
      } else {
        failOnce(err);
      }
    });
    archive.on('error', failOnce);

    archive.pipe(output);

    if (target === 'firefox') {
      const { minimum_chrome_version: _chromeMin, options_page: _optPage, ...restManifest } = manifest;
      const firefoxPermissions = Array.isArray(restManifest.permissions)
        ? restManifest.permissions.filter((p) => p !== 'commands')
        : [];
      const firefoxManifest = {
        ...restManifest,
        permissions: firefoxPermissions,
        background: {
          scripts: ['background.js'],
        },
        options_ui: {
          page: _optPage || 'options.html',
          open_in_tab: true,
        },
        browser_specific_settings: {
          gecko: {
            id: 'textforge@alienhub.dev',
            strict_min_version: '140.0',
            data_collection_permissions: {
              required: ['none'],
            },
          },
          gecko_android: {
            strict_min_version: '142.0',
          },
        },
      };
      archive.glob('**/*', { cwd: distDir, ignore: ['manifest.json'] });
      archive.append(JSON.stringify(firefoxManifest, null, 2) + '\n', { name: 'manifest.json' });
    } else {
      archive.directory(distDir + path.sep, false);
    }

    archive.finalize();
  });
}

main().catch((err) => {
  console.error('❌ Packaging failed:', err);
  process.exit(1);
});
