#!/usr/bin/env node

/**
 * Extension Validation Script
 * Verifies required files, strict CSP, and minimal manifest permissions in packages/extension/dist.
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
  'popup.css',
  'options.html',
  'options.js',
  'options.css',
  'manager.html',
  'manager.js',
  'manager.css',
  'welcome.html',
  'welcome.js',
  'welcome.css',
  'icons/icon16.png',
  'icons/icon32.png',
  'icons/icon48.png',
  'icons/icon128.png',
];

let allValid = true;

console.log('📋 Checking required files:');
requiredFiles.forEach((file) => {
  const filePath = path.join(distPath, file);
  const exists = fs.existsSync(filePath);
  const status = exists ? '✅' : '❌';
  console.log(`  ${status} ${file}`);
  if (!exists) allValid = false;
});

console.log('\n📄 Validating manifest.json:');
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(distPath, 'manifest.json'), 'utf8'));

  console.log(`  ✅ Manifest version: ${manifest.manifest_version}`);

  const requiredManifestFields = ['name', 'version', 'background', 'permissions'];
  requiredManifestFields.forEach((field) => {
    const exists = Object.prototype.hasOwnProperty.call(manifest, field);
    const status = exists ? '✅' : '❌';
    console.log(`  ${status} ${field}`);
    if (!exists) allValid = false;
  });

  // Security & trust guard: fail if broad <all_urls> host access is requested by default
  const hostPerms = Array.isArray(manifest.host_permissions) ? manifest.host_permissions : [];
  if (hostPerms.length > 0) {
    console.log(`  ❌ host_permissions must be empty (use optional_host_permissions): ${hostPerms.join(', ')}`);
    allValid = false;
  } else {
    console.log('  ✅ No broad host_permissions in default manifest');
  }

  const staticContentScripts = Array.isArray(manifest.content_scripts) ? manifest.content_scripts : [];
  const hasBroadContentScript = staticContentScripts.some((cs) =>
    Array.isArray(cs.matches) && cs.matches.some((m) => m === '<all_urls>' || m === '*://*/*')
  );
  if (hasBroadContentScript) {
    console.log('  ❌ Static content_scripts must not match <all_urls>');
    allValid = false;
  } else {
    console.log('  ✅ No static <all_urls> content_scripts');
  }

  const csp = manifest.content_security_policy?.extension_pages || '';
  if (!csp.includes("connect-src 'none'")) {
    console.log("  ❌ extension_pages CSP must enforce connect-src 'none'");
    allValid = false;
  } else {
    console.log("  ✅ Zero-network CSP enforced (connect-src 'none')");
  }

  if (!csp.includes("style-src 'self'")) {
    console.log("  ❌ extension_pages CSP must enforce style-src 'self'");
    allValid = false;
  } else {
    console.log("  ✅ Strict style-src 'self' enforced");
  }

  // Ensure shipped HTML extension pages do not contain inline style attributes
  const htmlPages = ['popup.html', 'options.html', 'manager.html', 'welcome.html'];
  for (const page of htmlPages) {
    const html = fs.readFileSync(path.join(distPath, page), 'utf8');
    if (/\sstyle\s*=/i.test(html)) {
      console.log(`  ❌ ${page} contains an inline style attribute (blocked by CSP)`);
      allValid = false;
    }
  }
  console.log('  ✅ No inline style attributes in extension HTML pages');

  if (manifest.storage && manifest.storage.managed_schema) {
    console.log('  ❌ Found problematic managed_schema reference');
    allValid = false;
  } else {
    console.log('  ✅ No problematic schema references');
  }
} catch (error) {
  console.log(`  ❌ Error reading manifest: ${error.message}`);
  allValid = false;
}

console.log('\n' + '='.repeat(50));

if (allValid) {
  console.log('🎉 VALIDATION PASSED!');
  console.log('✅ Extension is ready to load in Chrome / Edge / Firefox');
  console.log(`📁 Unpacked folder: ${distPath}`);
} else {
  console.log('❌ VALIDATION FAILED!');
  console.log('🔧 Please fix the issues above before loading or packaging the extension.');
  process.exit(1);
}

console.log('');
