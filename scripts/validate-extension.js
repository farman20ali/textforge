#!/usr/bin/env node

/**
 * Extension Validation Script
 * Checks if all required files are present for Chrome extension loading
 */

const fs = require('fs');
const path = require('path');

const distPath = path.join(__dirname, '..', 'packages', 'extension', 'dist');

console.log('🔍 Validating TextForge extension...\n');

const requiredFiles = [
  'manifest.json',
  'background.js', 
  'content.js',
  'content.css',
  'popup.html',
  'popup.js',
  'options.html',
  'options.js',
  'icons/icon16.png',
  'icons/icon32.png',
  'icons/icon48.png',
  'icons/icon128.png'
];

let allValid = true;

console.log('📋 Checking required files:');
requiredFiles.forEach(file => {
  const filePath = path.join(distPath, file);
  const exists = fs.existsSync(filePath);
  const status = exists ? '✅' : '❌';
  console.log(`  ${status} ${file}`);
  if (!exists) allValid = false;
});

console.log('\n📄 Validating manifest.json:');
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(distPath, 'manifest.json'), 'utf8'));
  
  // Check manifest version
  console.log(`  ✅ Manifest version: ${manifest.manifest_version}`);
  
  // Check required fields
  const requiredManifestFields = ['name', 'version', 'background', 'content_scripts', 'permissions'];
  requiredManifestFields.forEach(field => {
    const exists = manifest.hasOwnProperty(field);
    const status = exists ? '✅' : '❌';
    console.log(`  ${status} ${field}`);
    if (!exists) allValid = false;
  });
  
  // Check for problematic references
  if (manifest.storage && manifest.storage.managed_schema) {
    console.log(`  ❌ Found problematic managed_schema reference`);
    allValid = false;
  } else {
    console.log(`  ✅ No problematic schema references`);
  }
  
} catch (error) {
  console.log(`  ❌ Error reading manifest: ${error.message}`);
  allValid = false;
}

console.log('\n' + '='.repeat(50));

if (allValid) {
  console.log('🎉 VALIDATION PASSED!');
  console.log('✅ Extension is ready to load in Chrome');
  console.log('\n📥 To install:');
  console.log('1. Open Chrome → chrome://extensions/');
  console.log('2. Enable "Developer mode"');
  console.log('3. Click "Load unpacked"');
  console.log(`4. Select folder: ${distPath}`);
  console.log('\n🚀 Happy testing!');
} else {
  console.log('❌ VALIDATION FAILED!');
  console.log('🔧 Please fix the issues above before loading the extension.');
}

console.log('');