#!/usr/bin/env node

/**
 * Generates or updates a release document at docs/release/release_doc_<tag>.md.
 *
 * Usage:
 *   node scripts/generate-release-doc.js v1.0.1
 *   node scripts/generate-release-doc.js          # defaults to v<package.json version>
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
const manifest = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'packages', 'extension', 'public', 'manifest.json'), 'utf8')
);

function normalizeTag(raw) {
  const value = (raw || `v${pkg.version}`).trim();
  return value.startsWith('v') ? value : `v${value}`;
}

function safeExec(cmd) {
  try {
    return execSync(cmd, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function sha256File(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function formatSize(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const bytes = fs.statSync(filePath).size;
  return `${(bytes / 1024).toFixed(2)} KB (${bytes} bytes)`;
}

function extractChangelogSection(version) {
  const changelogPath = path.join(repoRoot, 'CHANGELOG.md');
  if (!fs.existsSync(changelogPath)) return [];
  const lines = fs.readFileSync(changelogPath, 'utf8').split(/\r?\n/);
  const headerPrefix = `## ${version}`;
  const startIdx = lines.findIndex((line) => line.startsWith(headerPrefix));
  if (startIdx === -1) return [];

  const section = [];
  for (let i = startIdx + 1; i < lines.length; i++) {
    if (lines[i].startsWith('## ')) break;
    if (lines[i].trim()) section.push(lines[i]);
  }
  return section;
}

function getPreviousTag(currentTag) {
  const allTags = safeExec('git tag --sort=-v:refname')
    .split(/\r?\n/)
    .map((t) => t.trim())
    .filter(Boolean);
  const idx = allTags.indexOf(currentTag);
  if (idx !== -1 && idx + 1 < allTags.length) return allTags[idx + 1];
  if (idx === -1 && allTags.length > 0 && allTags[0] !== currentTag) return allTags[0];
  return '';
}

function getCommits(prevTag, currentTag) {
  const targetExists = Boolean(safeExec(`git rev-parse --verify "${currentTag}"`));
  const endRef = targetExists ? currentTag : 'HEAD';
  const range = prevTag ? `${prevTag}..${endRef}` : endRef;
  const log = safeExec(`git log ${range} --pretty=format:"- %s (%h)" -n 30`);
  return log ? log.split(/\r?\n/).filter(Boolean) : [];
}

function main() {
  const tag = normalizeTag(process.argv[2]);
  const version = tag.replace(/^v/, '');
  const releaseDate = new Date().toISOString().split('T')[0];
  const commitSha = safeExec(`git rev-parse --short "${tag}"`) || safeExec('git rev-parse --short HEAD') || 'untagged';

  const releasesDir = path.join(repoRoot, 'packages', 'extension', 'releases');
  const chromeZipName = `textforge-chrome-${tag}.zip`;
  const firefoxZipName = `textforge-firefox-${tag}.zip`;
  const chromeZipPath = path.join(releasesDir, chromeZipName);
  const firefoxZipPath = path.join(releasesDir, firefoxZipName);

  const chromeSha = sha256File(chromeZipPath) || 'Generated when built in Release CI (`npm run release`)';
  const firefoxSha = sha256File(firefoxZipPath) || 'Generated when built in Release CI (`npm run release`)';
  const chromeSize = formatSize(chromeZipPath) || 'Pending package build';
  const firefoxSize = formatSize(firefoxZipPath) || 'Pending package build';

  const changelogItems = extractChangelogSection(version);
  const prevTag = getPreviousTag(tag);
  const commitItems = getCommits(prevTag, tag);

  const notesBlock =
    changelogItems.length > 0
      ? changelogItems.join('\n')
      : commitItems.length > 0
        ? commitItems.join('\n')
        : `- Release ${tag} for TextForge (${manifest.name}).`;

  const commitsBlock =
    commitItems.length > 0
      ? commitItems.join('\n')
      : '- No commit range recorded for this tag.';

  const content = `# TextForge Release ${tag}

- **Tag:** \`${tag}\`
- **Version:** \`${version}\`
- **Date:** ${releaseDate}
- **Commit:** \`${commitSha}\`
- **Publisher:** ${manifest.author || pkg.author || 'alienhub'}
- **License:** ${pkg.license || 'Apache-2.0'}

## Summary & Highlights

${notesBlock}

## Security & Permission Posture

- **Network Policy:** Zero outbound requests (\`connect-src 'none'\` in extension CSP).
- **Host Permissions:** No \`<all_urls>\` access at install; uses \`optional_host_permissions\`, \`activeTab\`, and \`scripting\`.
- **Input Safeguards:** Skips \`password\`, \`cc-*\`, and \`one-time-code\` fields; ignores untrusted synthetic events and active IME composition.

## Build Artifacts & SHA-256 Checksums

| Artifact | Target | Size | SHA-256 |
| --- | --- | --- | --- |
| \`${chromeZipName}\` | Chrome Web Store / Edge Add-ons | ${chromeSize} | \`${chromeSha}\` |
| \`${firefoxZipName}\` | Firefox Add-ons (AMO) | ${firefoxSize} | \`${firefoxSha}\` |

## Commits Included${prevTag ? ` (since \`${prevTag}\`)` : ''}

${commitsBlock}

## Verify Locally from Source

\`\`\`bash
git clone https://github.com/farman20ali/textforge.git
cd textforge
git checkout ${tag}
npm ci
npm run lint
npm test
npm run release
\`\`\`
`;

  const outDir = path.join(repoRoot, 'docs', 'release');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `release_doc_${tag}.md`);
  fs.writeFileSync(outFile, content, 'utf8');
  console.log(`✅ Release document written: ${path.relative(repoRoot, outFile)}`);
}

main();
