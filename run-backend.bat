@echo off
setlocal
cd /d "%~dp0backend"
echo === TriageFlow backend (FastAPI on http://localhost:8000) ===
where python >nul 2>nul
if errorlevel 1 (
  echo Python was not found on PATH. Install Python 3.10+ from python.org, then run this again.
  pause
  exit /b 1
)
if not exist ".venv\Scripts\python.exe" (
  echo Creating virtual environment...
  python -m venv .venv
  if errorlevel 1 (
    echo Failed to create the virtual environment.
    pause
    exit /b 1
  )
)
echo Installing backend dependencies...
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 (
  echo Dependency install failed. Check the messages above.
  pause
  exit /b 1
)
echo Starting backend... keep this window open. Press Ctrl+C to stop.
".venv\Scripts\python.exe" -m uvicorn main:app --reload --port 8000
echo.
echo Backend stopped or failed to start. If port 8000 is already in use,
echo close the other backend window first, then run this again.
pause
