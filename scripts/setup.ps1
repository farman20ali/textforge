Param(
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'

Write-Host "TextForge - Windows Setup" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan

# Ensure we are in repo root
$repoRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $repoRoot

Write-Host "Installing dependencies (workspaces)..." -ForegroundColor Yellow
npm install

if (-not $SkipBuild) {
  Write-Host "Building shared + extension..." -ForegroundColor Yellow
  npm run build
}

Write-Host "Validating extension dist output..." -ForegroundColor Yellow
node scripts/validate-extension.js

Write-Host "Packaging Chrome upload ZIP..." -ForegroundColor Yellow
npm run package:chrome

Write-Host "Done." -ForegroundColor Green
Write-Host "Chrome upload ZIP is in: packages/extension/releases" -ForegroundColor Green
