#!/usr/bin/env node

/**
 * Cross-platform release helper for TextForge (Windows, Linux, macOS).
 *
 * Modes:
 *   1) github : Download built store zips + SHA256SUMS.txt from a GitHub Release tag and verify checksums.
 *   2) local  : Build, validate, and package Chrome + Firefox zips locally with SHA-256 output.
 *
 * Examples:
 *   node scripts/get-release.js                          # Interactive prompt
 *   node scripts/get-release.js --mode github --tag v1.0.1
 *   node scripts/get-release.js --mode local
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');
const { execSync, spawnSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));

function parseRepoSlug() {
  const repoUrl = pkg.repository?.url || 'https://github.com/farman20ali/textforge.git';
  const match = String(repoUrl).match(/github\.com[:/]([^/]+\/[^/.]+)(?:\.git)?$/i);
  return match ? match[1] : 'farman20ali/textforge';
}

function normalizeTag(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return `v${pkg.version}`;
  return trimmed.startsWith('v') ? trimmed : `v${trimmed}`;
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function parseArgs(argv) {
  const opts = { mode: '', tag: '', out: '', verifyAttestation: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--mode' || arg === '-m') opts.mode = (argv[++i] || '').toLowerCase();
    else if (arg === '--github') opts.mode = 'github';
    else if (arg === '--local') opts.mode = 'local';
    else if (arg === '--tag' || arg === '-t') opts.tag = argv[++i] || '';
    else if (arg === '--out' || arg === '-o') opts.out = argv[++i] || '';
    else if (arg === '--verify-attestation') opts.verifyAttestation = true;
    else if (arg === '--help' || arg === '-h') {
      console.log(`Usage: node scripts/get-release.js [--mode github|local] [--tag vX.Y.Z] [--out dir] [--verify-attestation]`);
      process.exit(0);
    }
  }
  return opts;
}

function ask(rl, question) {
  return new Promise((resolve) => rl.question(question, (ans) => resolve(ans.trim())));
}

async function promptOptions(opts) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    if (!opts.mode) {
      console.log('\nTextForge Release Helper');
      console.log('  1) Pull CI-built release zips from GitHub tag (recommended for store uploads)');
      console.log('  2) Build & package releases locally');
      const choice = await ask(rl, 'Select option [1/2]: ');
      opts.mode = choice === '2' ? 'local' : 'github';
    }
    if (opts.mode === 'github' && !opts.tag) {
      const defaultTag = `v${pkg.version}`;
      const entered = await ask(rl, `Release tag [${defaultTag}]: `);
      opts.tag = entered || defaultTag;
    }
  } finally {
    rl.close();
  }
  return opts;
}

async function downloadFile(url, destPath) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} downloading ${url}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
}

function parseChecksumFile(content) {
  const map = new Map();
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
    if (match) {
      map.set(path.basename(match[2].trim()), match[1].toLowerCase());
    }
  }
  return map;
}

function hasGhCli() {
  const res = spawnSync('gh', ['--version'], { stdio: 'ignore' });
  return res.status === 0;
}

async function pullFromGithub(tagInput, customOut, verifyAttestation) {
  const tag = normalizeTag(tagInput);
  const slug = parseRepoSlug();
  const outDir = customOut
    ? path.resolve(repoRoot, customOut)
    : path.join(repoRoot, 'packages', 'extension', 'releases', `github-${tag}`);

  fs.mkdirSync(outDir, { recursive: true });

  const assets = [
    `textforge-chrome-${tag}.zip`,
    `textforge-firefox-${tag}.zip`,
    'SHA256SUMS.txt',
  ];

  console.log(`\nFetching release ${tag} from ${slug} into ${path.relative(repoRoot, outDir)}...`);

  const useGh = hasGhCli();
  if (useGh) {
    const dl = spawnSync(
      'gh',
      [
        'release',
        'download',
        tag,
        '--repo',
        slug,
        '--dir',
        outDir,
        '--clobber',
        '--pattern',
        '*.zip',
        '--pattern',
        'SHA256SUMS.txt',
      ],
      { cwd: repoRoot, stdio: 'inherit' }
    );
    if (dl.status !== 0) {
      throw new Error(`gh release download failed for tag ${tag}`);
    }
  } else {
    for (const asset of assets) {
      const url = `https://github.com/${slug}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(asset)}`;
      const dest = path.join(outDir, asset);
      console.log(`  Downloading ${asset}...`);
      await downloadFile(url, dest);
    }
  }

  const sumsPath = path.join(outDir, 'SHA256SUMS.txt');
  if (!fs.existsSync(sumsPath)) {
    throw new Error('SHA256SUMS.txt missing from downloaded release assets.');
  }

  const expected = parseChecksumFile(fs.readFileSync(sumsPath, 'utf8'));
  console.log('\nVerifying SHA-256 checksums:');
  for (const zipName of [`textforge-chrome-${tag}.zip`, `textforge-firefox-${tag}.zip`]) {
    const zipPath = path.join(outDir, zipName);
    if (!fs.existsSync(zipPath)) {
      throw new Error(`Missing downloaded artifact: ${zipName}`);
    }
    const actual = sha256File(zipPath);
    const exp = expected.get(zipName);
    if (!exp || actual !== exp) {
      throw new Error(`Checksum mismatch for ${zipName}! expected=${exp || 'none'} actual=${actual}`);
    }
    console.log(`  ✅ ${zipName}`);
    console.log(`     SHA-256: ${actual}`);
  }

  if (verifyAttestation && useGh) {
    console.log('\nVerifying GitHub build provenance attestation...');
    for (const zipName of [`textforge-chrome-${tag}.zip`, `textforge-firefox-${tag}.zip`]) {
      const zipPath = path.join(outDir, zipName);
      const att = spawnSync('gh', ['attestation', 'verify', zipPath, '--repo', slug], {
        cwd: repoRoot,
        stdio: 'inherit',
      });
      if (att.status !== 0) {
        throw new Error(`Attestation verification failed for ${zipName}`);
      }
    }
  }

  console.log('\nReady for store upload:');
  console.log(`  Chrome / Edge : ${path.join(outDir, `textforge-chrome-${tag}.zip`)}`);
  console.log(`  Firefox (AMO) : ${path.join(outDir, `textforge-firefox-${tag}.zip`)}`);
}

function buildLocally() {
  console.log('\nBuilding, validating, and packaging releases locally...');
  execSync('npm run release', { cwd: repoRoot, stdio: 'inherit' });

  const tag = normalizeTag(`v${pkg.version}`);
  const releasesDir = path.join(repoRoot, 'packages', 'extension', 'releases');
  const zips = [`textforge-chrome-${tag}.zip`, `textforge-firefox-${tag}.zip`];
  const lines = [];

  console.log('\nLocal release artifacts & SHA-256 checksums:');
  for (const zipName of zips) {
    const zipPath = path.join(releasesDir, zipName);
    if (!fs.existsSync(zipPath)) {
      throw new Error(`Expected artifact not found: ${zipPath}`);
    }
    const digest = sha256File(zipPath);
    lines.push(`${digest}  ${zipName}`);
    console.log(`  ✅ ${zipName}`);
    console.log(`     SHA-256: ${digest}`);
  }

  fs.writeFileSync(path.join(releasesDir, 'SHA256SUMS.txt'), lines.join('\n') + '\n', 'utf8');
  console.log(`\nChecksums saved to ${path.relative(repoRoot, path.join(releasesDir, 'SHA256SUMS.txt'))}`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.mode) {
    await promptOptions(opts);
  }
  if (opts.mode === 'github') {
    await pullFromGithub(opts.tag || `v${pkg.version}`, opts.out, opts.verifyAttestation);
  } else if (opts.mode === 'local') {
    buildLocally();
  } else {
    throw new Error(`Unknown mode "${opts.mode}". Use --mode github or --mode local.`);
  }
}

main().catch((err) => {
  console.error(`\n❌ ${err.message}`);
  process.exit(1);
});
