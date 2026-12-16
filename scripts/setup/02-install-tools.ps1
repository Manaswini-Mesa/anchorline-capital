# Anchorline Capital - install MISSING tools only (via winget). Never overwrites existing installs.
# Asks y/N before each install. Run in a normal PowerShell; winget asks for elevation itself if needed.
$ErrorActionPreference = 'Stop'
function Has($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Ask($q, $default = 'n') {
  $a = Read-Host "$q [$(if($default -eq 'y'){'Y/n'}else{'y/N'})]"
  if ([string]::IsNullOrWhiteSpace($a)) { $a = $default }
  return $a -match '^[Yy]'
}
if (-not (Has 'winget')) { Write-Host "winget not found. Install 'App Installer' from Microsoft Store first." -ForegroundColor Red; exit 1 }

$tools = @(
  @{ Name='Python 3.12';     Detect={ (Has 'py') -or ((Has 'python') -and ((python --version 2>&1) -match 'Python 3\.(1[0-3])')) }; Id='Python.Python.3.12'; Def='y'; Note='3.10-3.13 is fine; PyTorch/spaCy wheels lag the newest Python, so 3.12 is the safe pick' },
  @{ Name='Node.js LTS';     Detect={ Has 'node' }; Id='OpenJS.NodeJS.LTS'; Def='y'; Note='includes npm' },
  @{ Name='Git';             Detect={ Has 'git' }; Id='Git.Git'; Def='y'; Note='also gives Claude Code its Bash tool' },
  @{ Name='GitHub CLI';      Detect={ Has 'gh' }; Id='GitHub.cli'; Def='y'; Note='gh auth login, repo creation, Actions logs' },
  @{ Name='VS Code';         Detect={ (Has 'code') -or (Has 'code.cmd') }; Id='Microsoft.VisualStudioCode'; Def='y'; Note='skip if you use Cursor/Windsurf/PyCharm' },
  @{ Name='Claude Code CLI'; Detect={ Has 'claude' }; Id='Anthropic.ClaudeCode'; Def='n'; Note='install is free; USING it needs a paid Claude plan (Pro+)' },
  @{ Name='Postman';         Detect={ (Test-Path "$env:LOCALAPPDATA\Postman\Postman.exe") }; Id='Postman.Postman'; Def='n'; Note='free alternatives: Bruno, REST Client (tests/api.http), FastAPI /docs' },
  @{ Name='Ollama';          Detect={ Has 'ollama' }; Id='Ollama.Ollama'; Def='n'; Note='local LLM runtime (~1 GB); models 2-5 GB each, only downloaded by "ollama pull"' },
  @{ Name='Docker Desktop';  Detect={ Has 'docker' }; Id='Docker.DockerDesktop'; Def='n'; Note='OPTIONAL; free for personal/education/small business; needs WSL2; uses 2-4 GB RAM' }
)

$installed = @()
foreach ($t in $tools) {
  if (& $t.Detect) { Write-Host ("[skip]    {0} already installed - leaving it alone" -f $t.Name) -ForegroundColor DarkGray; continue }
  Write-Host ""
  Write-Host ("[missing] {0}  ({1})" -f $t.Name, $t.Note) -ForegroundColor Yellow
  if (Ask "  Install $($t.Name) with winget ($($t.Id))?" $t.Def) {
    winget install --id $t.Id --exact --source winget --silent
    $installed += $t.Name
  }
}

# WSL2 (optional; needed by Docker Desktop, Airflow, semgrep-native)
$wsl = (wsl --status 2>&1 | Out-String)
if ($LASTEXITCODE -ne 0 -or $wsl -match 'not installed') {
  Write-Host "`n[missing] WSL2 (optional - needed only for Docker Desktop / Linux-only tools)" -ForegroundColor Yellow
  if (Ask "  Install WSL2 now? (requires ADMIN PowerShell and a REBOOT)" 'n') { wsl --install }
}

Write-Host "`nDone. Installed this run: $(if($installed){$installed -join ', '}else{'nothing'})" -ForegroundColor Green
Write-Host "IMPORTANT: close and reopen PowerShell so PATH updates, then run 01-inspect.ps1 again to verify."
