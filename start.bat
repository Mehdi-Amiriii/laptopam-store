@echo off
chcp 65001 >nul
REM Starts the Laptopam website locally: FastAPI backend (port 8000) + Next.js frontend (port 3000)
cd /d "%~dp0"

if not exist "backend\.venv\Scripts\python.exe" (
  echo [setup] creating backend virtual environment...
  python -m venv backend\.venv
  backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
)
if not exist "frontend\node_modules" (
  echo [setup] installing frontend packages...
  pushd frontend
  call npm install
  popd
)

start "Laptopam API :8000" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"
start "Laptopam Web :3000" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 6 >nul
start "" http://localhost:3000
