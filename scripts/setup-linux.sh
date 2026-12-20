#!/bin/bash
# TextForge - Linux/macOS Setup Script
# Automated environment setup for Unix-based systems

set -e  # Exit on error

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_ROOT"

echo "========================================"
echo "TextForge - Setup Script"
echo "========================================"
echo ""

# Check Node.js installation
if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js is not installed!"
    echo ""
    echo "Please install Node.js 18+ from: https://nodejs.org/"
    echo "Or use your package manager:"
    echo "  Ubuntu/Debian: sudo apt install nodejs npm"
    echo "  macOS: brew install node"
    echo "  Fedora: sudo dnf install nodejs npm"
    exit 1
fi

NODE_VERSION=$(node -v)
echo "[OK] Node.js version: $NODE_VERSION"

# Check npm installation
if ! command -v npm &> /dev/null; then
    echo "[ERROR] npm is not installed!"
    exit 1
fi

NPM_VERSION=$(npm -v)
echo "[OK] npm version: $NPM_VERSION"
echo ""

# Install root dependencies
echo "[1/4] Installing root dependencies..."
npm install
echo "[OK] Root dependencies installed"
echo ""

# Install shared package dependencies
echo "[2/4] Installing shared package dependencies..."
cd packages/shared
npm install
cd ../..
echo "[OK] Shared package dependencies installed"
echo ""

# Install extension package dependencies
echo "[3/4] Installing extension package dependencies..."
cd packages/extension
npm install
cd ../..
echo "[OK] Extension package dependencies installed"
echo ""

# Build the project
echo "[4/4] Building the project..."
if npm run build; then
    echo "[OK] Build completed successfully"
else
    echo "[WARNING] Build had errors, but dependencies are installed"
    echo "You can try building manually with: npm run build"
fi
echo ""

echo "========================================"
echo "Setup Complete!"
echo "========================================"
echo ""
echo "Next Steps:"
echo "  1. Load extension in Chrome:"
echo "     - Open chrome://extensions/"
echo "     - Enable 'Developer mode'"
echo "     - Click 'Load unpacked'"
echo "     - Select: packages/extension/dist"
echo ""
echo "  2. Start development:"
echo "     - npm run dev"
echo ""
echo "  3. Build for production:"
echo "     - npm run build"
echo ""
echo "  4. Package for Chrome Web Store:"
echo "     - cd packages/extension"
echo "     - npm run package"
echo ""
echo "See PUBLISHING.md for publishing instructions."
echo ""
