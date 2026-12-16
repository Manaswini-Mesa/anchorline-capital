# Environment Setup (Windows, beginner-friendly)

All commands run in **Windows PowerShell** from the project folder:
```powershell
cd $env:USERPROFILE\ai-builds\ANCHORLINE-CAPITAL
```

## Step 1 — Inspect (read-only, changes nothing)
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup\01-inspect.ps1
```
Writes `scripts\setup\inspect-report.txt` listing Python, Node, Git, gh, VS Code, Claude Code, Postman, Docker, WSL, Ollama, GPU, RAM and disk. Tell Claude "done" so it can read the report.

## Step 2 — Install only what's missing (asks before each)
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup\02-install-tools.ps1
```
Uses `winget`. Existing installs are skipped. **Close and reopen PowerShell afterwards** so new programs are on PATH.

**Using what you already have:** any Python 3.10–3.13 works, and so does any Node 20+. Cursor, Windsurf or PyCharm can replace VS Code. Bruno, Insomnia or the REST Client extension can replace Postman. Podman or Rancher Desktop can replace Docker. Conda or uv can replace venv+pip.

## Step 3 — Project setup (inside the project folder only)
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup\03-setup-project.ps1
# with AI libraries (~1.5–2 GB):   ... 03-setup-project.ps1 -WithML
# with optional extras:            ... 03-setup-project.ps1 -WithOptional
```
This creates `.venv`, installs packages, runs `npm ci`, copies `.env.example` to `.env`, then runs tests, lint, the frontend build, env validation and connection checks.

## Step 4 — Git + safety hooks
```powershell
git init
git add .
git status            # confirm NO .env file is listed
.venv\Scripts\pre-commit install
git commit -m "Phase 1 infrastructure"
```
(`ai-builds` is already a git repo. Running `git init` inside `ANCHORLINE-CAPITAL` gives this project its own repo, which is what you want.)

## Step 5 — Launch the test apps
```powershell
# Terminal 1 — backend   -> http://127.0.0.1:8000/health   (API docs: /docs, metrics: /metrics)
powershell -ExecutionPolicy Bypass -File scripts\dev-backend.ps1
# Terminal 2 — frontend  -> http://localhost:3000
powershell -ExecutionPolicy Bypass -File scripts\dev-frontend.ps1
```
The page should show "FastAPI … reachable" with a badge per integration.

## Step 6 — Add credentials gradually
Follow `API_CREDENTIALS_CHECKLIST.md`. After each key:
```powershell
.venv\Scripts\python scripts\validate_env.py
.venv\Scripts\python scripts\check_connections.py
.venv\Scripts\python -m pytest -m live     # optional live checks (no-key sources)
```

## Optional
| Task | Command |
|---|---|
| Hardware check before AI downloads | `.venv\Scripts\python scripts\setup\ml-hardware-check.py` |
| Download FinBERT (~440 MB) | `.venv\Scripts\python -m models.download finbert` |
| spaCy small model (~13 MB) | `.venv\Scripts\python -m models.download spacy` |
| Playwright browser (~150 MB) + e2e | `cd frontend; npx playwright install chromium; npm run build; npm run test:e2e` |
| Local Postgres + pgvector | `docker compose up -d db` |
| Prometheus + Grafana | `docker compose --profile monitoring up -d` |
| Ollama small model (~2 GB) | `ollama pull llama3.2:3b` |
| Package inventory | `powershell -ExecutionPolicy Bypass -File scripts\setup\04-collect-report.ps1` |

## Hardware guidance
| | Minimum | Comfortable |
|---|---|---|
| RAM | 8 GB (FinBERT + small Ollama model, one at a time) | 16 GB+ |
| Free disk | ~6 GB (tools ~3 GB + .venv ~1.3 GB + node_modules ~0.5 GB) | 15–20 GB with PyTorch, FinBERT, one Ollama model, Docker |
| GPU | Not required (CPU-only setup) | NVIDIA GPU optional for later |
