@echo off
setlocal
cd /d "%~dp0"
echo === TriageFlow: starting backend + frontend ===
start "TriageFlow Backend" cmd /k call "%~dp0run-backend.bat"
timeout /t 3 /nobreak >nul
start "TriageFlow Frontend" cmd /k call "%~dp0run-frontend.bat"
echo.
echo Two windows opened: backend on http://localhost:8000, frontend on http://localhost:5173
echo Wait for both to finish starting, then open http://localhost:5173
echo Keep both windows open while using the app.
pause
