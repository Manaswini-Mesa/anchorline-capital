# Start FastAPI on http://127.0.0.1:8000  (docs at /docs)
$root = Resolve-Path (Join-Path $PSScriptRoot '..')
Set-Location $root
& "$root\.venv\Scripts\python.exe" -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
