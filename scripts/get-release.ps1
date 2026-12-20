Param(
  [ValidateSet('github', 'local', '')]
  [string]$Mode = '',
  [string]$Tag = '',
  [string]$OutDir = '',
  [switch]$VerifyAttestation
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $repoRoot

$argsList = @('scripts/get-release.js')
if ($Mode) { $argsList += @('--mode', $Mode) }
if ($Tag) { $argsList += @('--tag', $Tag) }
if ($OutDir) { $argsList += @('--out', $OutDir) }
if ($VerifyAttestation) { $argsList += '--verify-attestation' }

node @argsList
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
