@echo off
setlocal
title THREADS - Men's Wear Retail OS
cd /d "%~dp0"

echo ==================================================
echo   Starting THREADS Inventory ^& Sales System
echo ==================================================
echo.

:: Ensure MongoDB Windows service is running
sc query MongoDB | find "RUNNING" >nul 2>&1
if errorlevel 1 (
    echo Starting MongoDB service...
    net start MongoDB >nul 2>&1
    timeout /t 2 /nobreak >nul
)

:: Start Express unified server if port 5000 is not already listening
netstat -ano | findstr ":5000 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    echo Starting THREADS Unified Server on port 5000...
    start "THREADS Server" /D "%~dp0server" cmd /k "node server.js"
    echo Waiting for server to initialize...
    powershell -NoProfile -Command "for ($i=0; $i -lt 30; $i++) { try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:5000/api/health' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Milliseconds 500 }"
) else (
    echo THREADS Server is already running on port 5000.
)

echo Opening http://localhost:5000/login in your default browser...
start "" "http://localhost:5000/login"
echo.
echo THREADS is ready at http://localhost:5000/login
endlocal
