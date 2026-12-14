@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo HemoPulse Python environment is missing.
  echo First follow RUN-LOCALLY.md to create .venv and install requirements.
  pause
  exit /b 1
)
start "HemoPulse Backend - Ctrl+C to stop" /D "%~dp0" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
start "HemoPulse Frontend - Ctrl+C to stop" /D "%~dp0" cmd /k ".venv\Scripts\python.exe -m http.server 5173 --bind 127.0.0.1 --directory frontend"
timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:5173"
endlocal
