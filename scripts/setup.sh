#!/usr/bin/env bash
set -euo pipefail

SKIP_BUILD=0
for arg in "$@"; do
  if [[ "$arg" == "--skip-build" ]]; then
    SKIP_BUILD=1
  fi
done

echo "TextBlaze Pro - Linux/macOS Setup"
echo "================================="

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_ROOT"

echo "Installing dependencies (workspaces)..."
npm install

if [[ "$SKIP_BUILD" -eq 0 ]]; then
  echo "Building shared + extension..."
  npm run build
fi

echo "Validating extension dist output..."
node scripts/validate-extension.js

echo "Packaging Chrome upload ZIP..."
npm run package:chrome

echo "Done. Chrome upload ZIP is in: packages/extension/releases"
