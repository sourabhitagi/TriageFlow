@echo off
setlocal
cd /d "%~dp0frontend"
echo === TriageFlow frontend (Vite on http://localhost:5173) ===
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js / npm was not found on PATH. Install Node.js LTS from nodejs.org, then run this again.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo Installing frontend dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed. Check the messages above.
    pause
    exit /b 1
  )
)
echo Starting frontend... keep this window open. Press Ctrl+C to stop.
echo Open http://localhost:5173 in your browser.
call npm run dev
echo.
echo Frontend stopped or failed to start. If port 5173 is already in use,
echo close the other frontend window first, then run this again.
pause
