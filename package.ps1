# Builds the Chrome Web Store upload zip in ..\qualys-new-tab-dist\,
# outside the folder Chrome loads unpacked.
# Only runtime files go in; docs, dev notes, and scripts stay out.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$version = (Get-Content manifest.json -Raw | ConvertFrom-Json).version
$files = 'manifest.json', 'background.js', 'content.js', 'icons'
$out = Join-Path (Split-Path $PSScriptRoot -Parent) 'qualys-new-tab-dist'
$zip = Join-Path $out "open-in-new-tab-for-qualys-v$version.zip"

New-Item -ItemType Directory -Force $out | Out-Null
if (Test-Path $zip) { Remove-Item $zip }
Compress-Archive -Path $files -DestinationPath $zip
Write-Output "Built $zip"
