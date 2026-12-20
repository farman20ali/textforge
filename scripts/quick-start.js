#!/usr/bin/env node

/**
 * Quick Start Script
 * Automates workspace setup and initial build for TextForge.
 */

const path = require('path');
const { execSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..');

console.log('🚀 TextForge - Quick Start Setup');
console.log('=================================\n');

const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0], 10);

if (majorVersion < 18) {
  console.error('❌ Node.js 18+ is required. You have', nodeVersion);
  process.exit(1);
}

console.log('✅ Node.js version check passed:', nodeVersion);

console.log('📦 Installing workspace dependencies...');
execSync('npm install', { cwd: repoRoot, stdio: 'inherit' });

console.log('\n🔨 Building shared + extension...');
execSync('npm run build', { cwd: repoRoot, stdio: 'inherit' });

console.log('\n🔍 Validating extension bundle...');
execSync('npm run validate', { cwd: repoRoot, stdio: 'inherit' });

console.log('\n🎉 Setup Complete!');
console.log('1. Open chrome://extensions/ (or edge://extensions/)');
console.log('2. Enable "Developer mode"');
console.log('3. Click "Load unpacked" and select packages/extension/dist');
console.log('4. Open examples/test-extension.html to test expansion\n');
