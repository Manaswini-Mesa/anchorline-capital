# Stops and removes the trading bot's scheduled task (see install-runner-task.ps1).
$name = "Anchorline trading bot"
Stop-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
Unregister-ScheduledTask -TaskName $name -Confirm:$false
Write-Host "Task '$name' removed."
