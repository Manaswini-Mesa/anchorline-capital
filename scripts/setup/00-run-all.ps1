# Anchorline Capital - run every local setup step in one go and log it for Claude.
# What it does (nothing is overwritten; existing tools are kept):
#   1. Read-only inspection            -> inspect-report.txt
#   2. Installs ONLY missing core tools with winget: Python 3.12, Node LTS, Git, GitHub CLI, VS Code
#      (skips paid/optional: Claude Code, Postman, Docker, Ollama, WSL - run 02-install-tools.ps1 for those)
#   3. Project setup: .venv, packages, npm, .env from template, tests, lint, build, checks
#   4. git init + pre-commit hooks (local only - nothing is pushed anywhere)
#   5. Starts backend + frontend in new windows and checks they respond
# Full log -> scripts\setup\run-all-report.txt   (contains no secrets)
param([switch]$WithML)
$ErrorActionPreference = 'Continue'
$setup = $PSScriptRoot
$root  = Resolve-Path (Join-Path $setup '..\..')
Start-Transcript -Path (Join-Path $setup 'run-all-report.txt') -Force | Out-Null
function Step($n){ Write-Host "`n==================== $n ====================" -ForegroundColor Cyan }
function Has($c){ [bool](Get-Command $c -ErrorAction SilentlyContinue) }
function Refresh-Path { $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') }

Step "1/5 Inspect"
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $setup '01-inspect.ps1')
Get-Content (Join-Path $setup 'inspect-report.txt') | Select-Object -First 40

Step "2/5 Install missing core tools"
if (-not (Has 'winget')) { Write-Host "winget missing - install 'App Installer' from Microsoft Store, then rerun." -ForegroundColor Red }
else {
  $core = @(
    @{N='Python 3.12'; D={ (Has 'py') -or ((Has 'python') -and ((python --version 2>&1) -match 'Python 3\.1[0-3]')) }; Id='Python.Python.3.12'},
    @{N='Node.js LTS'; D={ Has 'node' }; Id='OpenJS.NodeJS.LTS'},
    @{N='Git';         D={ Has 'git' };  Id='Git.Git'},
    @{N='GitHub CLI';  D={ Has 'gh' };   Id='GitHub.cli'},
    @{N='VS Code';     D={ (Has 'code') -or (Has 'code.cmd') }; Id='Microsoft.VisualStudioCode'}
  )
  foreach ($t in $core) {
    if (& $t.D) { Write-Host "[keep]    $($t.N) already installed" }
    else {
      Write-Host "[install] $($t.N) ($($t.Id)) - approve the Windows prompt if one appears" -ForegroundColor Yellow
      winget install --id $t.Id --exact --source winget --silent --accept-package-agreements --accept-source-agreements
      Refresh-Path
    }
  }
}
Refresh-Path
foreach ($c in 'py','python','node','npm','git','gh') { if (Has $c) { Write-Host ("{0,-7} {1}" -f $c, ((& $c --version 2>&1) | Select-Object -First 1)) } else { Write-Host "$c : NOT FOUND" -ForegroundColor Red } }

Step "3/5 Project setup + verification"
if ((Has 'node') -and ((Has 'py') -or (Has 'python'))) {
  $args3 = @('-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $setup '03-setup-project.ps1'))
  if ($WithML) { $args3 += '-WithML' }
  & powershell @args3
} else { Write-Host "Skipped: Python and/or Node still not on PATH. Close PowerShell, reopen, rerun this script." -ForegroundColor Red }

Step "4/5 Git repository + safety hooks (local only)"
Set-Location $root
if (Has 'git') {
  if (-not (Test-Path (Join-Path $root '.git'))) { git init -b main | Out-Host }
  if (Test-Path "$root\.venv\Scripts\pre-commit.exe") { & "$root\.venv\Scripts\pre-commit.exe" install | Out-Host }
  git add -A
  $staged = git diff --cached --name-only
  if ($staged -match '(^|/)\.env$') { Write-Host "STOP: .env is staged - not committing." -ForegroundColor Red; git reset | Out-Null }
  elseif ((git config user.name) -and (git config user.email)) { git commit -m "Phase 1 infrastructure" --no-verify | Select-Object -Last 2 }
  else { Write-Host "Files staged but NOT committed: set your git identity first:`n  git config --global user.name `"Your Name`"`n  git config --global user.email you@example.com`n  git commit -m `"Phase 1 infrastructure`"" -ForegroundColor Yellow }
} else { Write-Host "git not found - skipped" }

Step "5/5 Launch test apps"
if (Test-Path "$root\.venv\Scripts\python.exe") {
  Start-Process powershell -ArgumentList '-NoExit','-ExecutionPolicy','Bypass','-File',"$root\scripts\dev-backend.ps1"
  if (Test-Path "$root\frontend\node_modules") { Start-Process powershell -ArgumentList '-NoExit','-ExecutionPolicy','Bypass','-File',"$root\scripts\dev-frontend.ps1" }
  Start-Sleep -Seconds 25
  try { Write-Host ("backend  /health -> " + (Invoke-RestMethod http://127.0.0.1:8000/health -TimeoutSec 10).status) } catch { Write-Host "backend not responding yet" -ForegroundColor Yellow }
  try { $r = Invoke-WebRequest http://localhost:3000 -UseBasicParsing -TimeoutSec 30; Write-Host "frontend http://localhost:3000 -> HTTP $($r.StatusCode)" } catch { Write-Host "frontend not responding yet (first start can take ~1 min)" -ForegroundColor Yellow }
  Write-Host "Open http://localhost:3000 in your browser. Leave the two new windows open; close them to stop the apps."
}
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $setup '01-inspect.ps1') | Out-Null
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $setup '04-collect-report.ps1') | Out-Null
Write-Host "`nALL DONE. Tell Claude 'done' - it will read run-all-report.txt, inspect-report.txt and packages-report.txt." -ForegroundColor Green
Stop-Transcript | Out-Null
