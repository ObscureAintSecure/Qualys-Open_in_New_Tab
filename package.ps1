# Builds the Chrome Web Store upload zip in dist/.
# Only runtime files go in; docs, dev notes, and scripts stay out.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$version = (Get-Content manifest.json -Raw | ConvertFrom-Json).version
$files = 'manifest.json', 'background.js', 'content.js', 'icons'
$zip = "dist/open-in-new-tab-for-qualys-$version.zip"

New-Item -ItemType Directory -Force dist | Out-Null
if (Test-Path $zip) { Remove-Item $zip }
Compress-Archive -Path $files -DestinationPath $zip
Write-Output "Built $zip"
