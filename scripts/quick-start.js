#!/usr/bin/env node

/**
 * Quick Start Script
 * Automates the setup process for the Text Blaze Clone project
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 TextBlaze Pro - Quick Start Setup');
console.log('=====================================\n');

// Check Node.js version
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);

if (majorVersion < 18) {
  console.error('❌ Node.js 18+ is required. You have', nodeVersion);
  process.exit(1);
}

console.log('✅ Node.js version check passed:', nodeVersion);

// Install dependencies for all packages
const packages = ['shared', 'extension'];

for (const pkg of packages) {
  const packagePath = path.join('packages', pkg);
  
  if (fs.existsSync(packagePath)) {
    console.log(`📦 Installing dependencies for ${pkg}...`);
    
    try {
      execSync('npm install', { 
        cwd: packagePath, 
        stdio: 'inherit' 
      });
      console.log(`✅ ${pkg} dependencies installed\n`);
    } catch (error) {
      console.error(`❌ Failed to install ${pkg} dependencies`);
      process.exit(1);
    }
  }
}

// Build shared package first
console.log('🔨 Building shared package...');
try {
  execSync('npm run build', { 
    cwd: 'packages/shared', 
    stdio: 'inherit' 
  });
  console.log('✅ Shared package built\n');
} catch (error) {
  console.warn('⚠️ Warning: Failed to build shared package. This is normal on first setup.');
  console.log('You can build it manually later with: cd packages/shared && npm run build\n');
}

// Build extension
console.log('🔨 Building extension...');
try {
  execSync('npm run build', { 
    cwd: 'packages/extension', 
    stdio: 'inherit' 
  });
  console.log('✅ Extension built\n');
} catch (error) {
  console.warn('⚠️ Warning: Failed to build extension. This is normal on first setup.');
  console.log('You can build it manually later with: cd packages/extension && npm run build\n');
}

// Create sample configuration
const configPath = 'config/local.config.json';
if (!fs.existsSync(configPath)) {
  console.log('⚙️ Creating local configuration...');
  
  const localConfig = {
    app: {
      name: "TextBlaze Pro Dev",
      version: "1.0.0-dev",
      environment: "development",
      debug: true,
      locale: "en-US",
      timezone: "UTC"
    },
    modules: {
      textExpansion: {
        enabled: true,
        triggerMode: "space",
        caseSensitive: false
      },
      monetization: {
        model: "freemium",
        trial: {
          enabled: true,
          duration: 30
        }
      }
    }
  };
  
  try {
    fs.writeFileSync(configPath, JSON.stringify(localConfig, null, 2));
    console.log('✅ Local configuration created\n');
  } catch (error) {
    console.warn('⚠️ Warning: Could not create local configuration');
  }
}

// Print next steps
console.log('🎉 Setup Complete!');
console.log('=================\n');

console.log('Next Steps:');
console.log('1. Load extension in Chrome:');
console.log('   • Open chrome://extensions/');
console.log('   • Enable "Developer mode"');
console.log('   • Click "Load unpacked"');
console.log('   • Select the "packages/extension/dist" folder\n');

console.log('2. Start development:');
console.log('   • npm run dev (starts all services)');
console.log('   • cd packages/extension && npm run dev (extension only)\n');

console.log('3. Create your first snippet:');
console.log('   • Click the extension icon');
console.log('   • Click "New" to create a snippet');
console.log('   • Try typing your shortcut + space\n');

console.log('4. Build for production:');
console.log('   • npm run build');
console.log('   • npm run package:extension\n');

console.log('📚 Documentation:');
console.log('   • README.md - Project overview');
console.log('   • DEVELOPMENT-PLAN.md - Detailed development guide');
console.log('   • packages/*/README.md - Package-specific docs\n');

console.log('💡 Need help? Check the GitHub issues or documentation!');
console.log('🚀 Happy coding!');