@echo off
setlocal
title Deploy THREADS to Netlify
cd /d "%~dp0"

echo ==================================================
echo   Deploying THREADS to Netlify (No GitHub)
echo ==================================================
echo.

where netlify >nul 2>&1
if errorlevel 1 (
    echo Netlify CLI not found. Installing netlify-cli globally...
    call npm install -g netlify-cli
    if errorlevel 1 (
        echo Failed to install Netlify CLI.
        pause
        exit /b 1
    )
)

echo [1/4] Checking Netlify authentication...
call netlify status >nul 2>&1
if errorlevel 1 (
    echo Please authenticate with Netlify in the browser window...
    call netlify login
    if errorlevel 1 (
        echo Netlify login cancelled or failed.
        pause
        exit /b 1
    )
)

echo [2/4] Ensuring dependencies are installed...
call npm --prefix client install
if errorlevel 1 (
    echo Client dependency install failed.
    pause
    exit /b 1
)
call npm --prefix server install
if errorlevel 1 (
    echo Server dependency install failed.
    pause
    exit /b 1
)

echo [3/4] Building latest React frontend...
call npm --prefix client run build
if errorlevel 1 (
    echo Frontend build failed.
    pause
    exit /b 1
)

echo [4/4] Deploying frontend and serverless functions to Netlify production...
call netlify deploy --prod
if errorlevel 1 (
    echo Netlify production deployment failed.
    pause
    exit /b 1
)

echo.
echo Deployment completed successfully!
pause
endlocal
