# Writes installed Python + npm package inventories next to the inspect report (read-only).
$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$out = Join-Path $PSScriptRoot 'packages-report.txt'
$lines = @("=== Python (.venv) ===")
if (Test-Path "$root\.venv\Scripts\python.exe") { $lines += (& "$root\.venv\Scripts\python.exe" -m pip list 2>$null) } else { $lines += "no .venv yet" }
$lines += "", "=== npm (frontend) ==="
if (Test-Path "$root\frontend\node_modules") { Push-Location "$root\frontend"; $lines += (npm ls --depth=0 2>$null); Pop-Location } else { $lines += "no node_modules yet" }
$lines | Set-Content $out -Encoding UTF8
Write-Host "Package inventory -> $out"
