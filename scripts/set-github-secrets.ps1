# Copies the three keys the GitHub backup worker needs from .env into the repo's
# Actions secrets. Values go straight from the file into `gh` over stdin: nothing is printed.
# Run it yourself from the repo folder:  powershell -ExecutionPolicy Bypass -File scripts\set-github-secrets.ps1
$ErrorActionPreference = "Stop"
$repo = "Manaswini-Mesa/anchorline-capital"
$envFile = Join-Path $PSScriptRoot "..\.env"
$names = "ALPACA_API_KEY_ID", "ALPACA_API_SECRET_KEY", "GMAIL_APP_PASSWORD"

$values = @{}
foreach ($line in Get-Content $envFile) {
    if ($line -match '^\s*([A-Z_]+)\s*=(.*)$' -and $names -contains $Matches[1]) {
        $v = $Matches[2].Trim()
        if ($v.StartsWith("#")) { $v = "" }  # placeholder note, not a value
        $values[$Matches[1]] = $v.Trim('"').Trim("'")
    }
}
foreach ($n in $names) {
    if (-not $values[$n]) { Write-Host "$n is empty in .env - skipped"; continue }
    $values[$n] | gh secret set $n --repo $repo
    Write-Host "$n uploaded"
}
Write-Host "`nSecrets now on GitHub:"
gh secret list --repo $repo
