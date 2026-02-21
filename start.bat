@echo off
powershell -ExecutionPolicy Bypass -File "%~dp0start.ps1"

echo.
echo   Opening browser in 60 seconds...
timeout /t 60 /nobreak >nul
start http://localhost:3000

echo.
echo   Browser opened. You can close this window.
pause >nul
