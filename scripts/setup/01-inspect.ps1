# Anchorline Capital - Phase 1 environment inspection (READ-ONLY: changes nothing)
$ErrorActionPreference = 'SilentlyContinue'
$out = Join-Path $PSScriptRoot 'inspect-report.txt'
$r = New-Object System.Collections.Generic.List[string]
function Add($s){ $r.Add([string]$s) }
function Ver($label, $cmd, $verArgs){
  $c = Get-Command $cmd -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($c) { $v = (& $c.Source @verArgs 2>&1 | Out-String).Trim() -replace "`r?`n",' | '
            Add ("[FOUND]   {0,-18} {1}  ({2})" -f $label, $v, $c.Source) }
  else    { Add ("[MISSING] {0}" -f $label) }
}
Add "=== SYSTEM ==="
$os = Get-CimInstance Win32_OperatingSystem
Add ("OS: {0} build {1} ({2})" -f $os.Caption, $os.BuildNumber, $os.OSArchitecture)
Add ("RAM total GB: {0:N1}  free GB: {1:N1}" -f ($os.TotalVisibleMemorySize/1MB), ($os.FreePhysicalMemory/1MB))
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
Add ("CPU: {0}  cores={1} threads={2}" -f $cpu.Name.Trim(), $cpu.NumberOfCores, $cpu.NumberOfLogicalProcessors)
Get-CimInstance Win32_VideoController | ForEach-Object { Add ("GPU: {0}  VRAM~{1:N1}GB" -f $_.Name, ($_.AdapterRAM/1GB)) }
Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Used -ne $null } | ForEach-Object { Add ("Disk {0}: free {1:N1} GB / total {2:N1} GB" -f $_.Name, ($_.Free/1GB), (($_.Used+$_.Free)/1GB)) }
Add ("PowerShell: {0}  ExecutionPolicy: {1}" -f $PSVersionTable.PSVersion, (Get-ExecutionPolicy))
Add ("Virtualization firmware enabled: {0}" -f $cpu.VirtualizationFirmwareEnabled)
Add ""
Add "=== REQUIRED TOOLS ==="
Ver 'python' 'python' @('--version')
Ver 'py launcher' 'py' @('--list')
Ver 'pip' 'pip' @('--version')
Ver 'node' 'node' @('--version')
Ver 'npm' 'npm.cmd' @('--version')
Ver 'git' 'git' @('--version')
Ver 'VS Code' 'code.cmd' @('--version')
Ver 'Claude Code CLI' 'claude' @('--version')
$pm = @("$env:LOCALAPPDATA\Postman\Postman.exe","$env:ProgramFiles\Postman\Postman.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if ($pm) { Add ("[FOUND]   Postman            {0}  ({1})" -f (Get-Item $pm).VersionInfo.ProductVersion, $pm) } else { Add "[MISSING] Postman" }
Ver 'docker' 'docker' @('--version')
Add ""
Add "=== ALTERNATIVES / EXTRAS ==="
Ver 'pnpm' 'pnpm' @('--version')
Ver 'yarn' 'yarn' @('--version')
Ver 'bun' 'bun' @('--version')
Ver 'uv' 'uv' @('--version')
Ver 'conda' 'conda' @('--version')
Ver 'poetry' 'poetry' @('--version')
Ver 'ollama' 'ollama' @('--version')
Ver 'winget' 'winget' @('--version')
Ver 'choco' 'choco' @('--version')
Ver 'scoop' 'scoop' @('--version')
Ver 'wsl' 'wsl' @('--status')
Ver 'nvidia-smi' 'nvidia-smi' @('--query-gpu=name,memory.total,driver_version','--format=csv,noheader')
Ver 'podman' 'podman' @('--version')
Ver 'gh (GitHub CLI)' 'gh' @('--version')
Ver 'psql' 'psql' @('--version')
Ver 'cursor' 'cursor' @('--version')
Add ""
Add "=== INSTALLED PROGRAMS (matching dev keywords) ==="
$keys = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*','HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*'
Get-ItemProperty $keys | Where-Object { $_.DisplayName -match 'Python|Node|Git|Visual Studio|Postman|Insomnia|Bruno|Docker|Rancher|Podman|Anaconda|Miniconda|Ollama|LM Studio|PostgreSQL|pgAdmin|DBeaver|Cursor|Windsurf|JetBrains|PyCharm|WebStorm|NVIDIA|CUDA' } |
  Sort-Object DisplayName -Unique | ForEach-Object { Add ("  {0}  {1}" -f $_.DisplayName, $_.DisplayVersion) }
Add ""
Add "=== VS CODE EXTENSIONS ==="
$cc = Get-Command code.cmd -ErrorAction SilentlyContinue
if ($cc) { (& code.cmd --list-extensions --show-versions 2>$null) | ForEach-Object { Add "  $_" } }
Add ""
Add "=== GLOBAL PYTHON PACKAGES (relevant) ==="
if (Get-Command python -ErrorAction SilentlyContinue) {
  (& python -m pip list 2>$null) | Select-String -Pattern 'fastapi|uvicorn|pydantic|sqlalchemy|alembic|httpx|pandas|numpy|dotenv|apscheduler|pytest|torch|transformers|spacy|scikit|statsmodels|requests|beautifulsoup|lxml|scrapy|supabase|alpaca|ruff|virtualenv|pipenv' | ForEach-Object { Add "  $_" }
}
Add ""
Add "=== GLOBAL NPM PACKAGES ==="
if (Get-Command npm.cmd -ErrorAction SilentlyContinue) { (& npm.cmd ls -g --depth=0 2>$null) | ForEach-Object { Add "  $_" } }
Add ""
Add "=== PATHS ==="
Add ("Scratch C: free check, HF cache: {0}" -f (Test-Path "$env:USERPROFILE\.cache\huggingface"))
Add ("Ollama models dir exists: {0}" -f (Test-Path "$env:USERPROFILE\.ollama"))
$r | Set-Content -Path $out -Encoding UTF8
Write-Host "Inspection complete -> $out"
