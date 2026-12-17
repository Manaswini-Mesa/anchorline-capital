# Registers the trading bot as a Windows scheduled task for the current user:
#  - starts at logon, and the trigger re-fires every 2 minutes forever;
#  - "IgnoreNew" means a fire does nothing while the bot is running, so if it ever dies
#    it is back within 2 minutes;
#  - runs windowless (pythonw), so closing apps or terminals cannot kill it.
# Undo with: powershell -ExecutionPolicy Bypass -File scripts\remove-runner-task.ps1
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$py = Join-Path $root ".venv\Scripts\pythonw.exe"
if (-not (Test-Path $py)) { $py = Join-Path $root ".venv\Scripts\python.exe" }
$name = "Anchorline trading bot"

$action = New-ScheduledTaskAction -Execute $py -Argument "-m trader.runner" -WorkingDirectory $root
$atLogon = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
$every2 = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 2)
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) `
    -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
    -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1)
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $name -Action $action -Trigger $atLogon, $every2 -Settings $settings `
    -Principal $principal -Description "Anchorline Capital paper-trading bot (python -m trader.runner)" -Force | Out-Null
Start-ScheduledTask -TaskName $name
Start-Sleep 5
$t = Get-ScheduledTask -TaskName $name
Write-Host "Task '$name' registered. State: $($t.State)"
Get-Content (Join-Path $root "logs\runner.log") -Tail 3
