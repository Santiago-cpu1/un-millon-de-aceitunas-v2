@echo off
cd /d "%~dp0"
start "Aceitunas - servidor" /min node server.js
timeout /t 1 /nobreak >nul
set "NAV=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%NAV%" set "NAV=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
start "" "%NAV%" --app=http://localhost:5178 --force_high_performance_gpu --user-data-dir="%~dp0.navegador" --no-first-run --start-maximized
