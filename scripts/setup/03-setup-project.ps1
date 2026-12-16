# Anchorline Capital - project-local setup (no system-wide changes):
#   .venv + Python packages, frontend node_modules, .env from template, git hooks, verification.
#   -WithML        add PyTorch CPU + Transformers/spaCy/XGBoost/LightGBM (~1.5-2 GB)
#   -WithOptional  add Playwright/Scrapy/DVC/Celery/Google libs (Playwright browser NOT downloaded)
param([switch]$WithML, [switch]$WithOptional)
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
Set-Location $root

$py = $null
if (Get-Command py -ErrorAction SilentlyContinue) {
  foreach ($v in '3.12','3.13','3.11','3.10') { & py "-$v" -c "1" 2>$null; if ($LASTEXITCODE -eq 0) { $py = @('py', "-$v"); break } }
}
if (-not $py) { $py = @('python') }
Write-Host "Using: $(& $py[0] $py[1..9] --version)"

if (-not (Test-Path .venv)) { & $py[0] $py[1..9] -m venv .venv }
$vpy = Join-Path $root '.venv\Scripts\python.exe'
& $vpy -m pip install --upgrade pip --quiet
& $vpy -m pip install -r requirements.txt
# Windows Smart App Control blocks SQLAlchemy's unsigned compiled extension (_processors_cy).
# Reinstall it as pure Python so it imports. Harmless on machines without Smart App Control.
$saVer = ((& $vpy -m pip show sqlalchemy) | Select-String '^Version').ToString().Split(' ')[1]
$env:DISABLE_SQLALCHEMY_CEXT = '1'
& $vpy -m pip install --force-reinstall --no-deps --no-binary sqlalchemy "sqlalchemy==$saVer" --quiet
if ($WithML) {
  & $vpy scripts\setup\ml-hardware-check.py
  & $vpy -m pip install torch --index-url https://download.pytorch.org/whl/cpu
  & $vpy -m pip install -r requirements-ml.txt
  & $vpy -m spacy download en_core_web_sm
}
if ($WithOptional) { & $vpy -m pip install -r requirements-optional.txt }

if (-not (Test-Path .env)) { Copy-Item .env.example .env; Write-Host "Created .env from template (fill in keys later)." }
if (-not (Test-Path frontend\.env.local)) { Copy-Item frontend\.env.local.example frontend\.env.local }

Push-Location frontend; npm ci; Pop-Location

if (Test-Path .git) { & $vpy -m pre_commit install } else { Write-Host "(git repo not initialised yet - run 'git init' then '.venv\Scripts\pre-commit install')" }

Write-Host "`nVerifying..." -ForegroundColor Cyan
& $vpy -m pytest -q
& $vpy -m ruff check .
& $vpy scripts\build_registry.py
Push-Location frontend; npm run typecheck; npm run lint; npm run build; Pop-Location
& $vpy scripts\validate_env.py
& $vpy scripts\check_connections.py
Write-Host "`nSetup complete. Launch: scripts\dev-backend.ps1 and scripts\dev-frontend.ps1" -ForegroundColor Green
