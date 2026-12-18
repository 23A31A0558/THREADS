@echo off
setlocal EnableDelayedExpansion
title Update THREADS on GitHub
cd /d "%~dp0"

echo ==================================================
echo   Safe Git Commit ^& Push for THREADS
echo ==================================================
echo.

where git >nul 2>&1
if errorlevel 1 (
    echo Error: Git is not installed or not in PATH.
    pause
    exit /b 1
)

echo [1/4] Checking repository status...
git status --short
echo.

echo [2/4] Scanning for sensitive files that must NOT be staged...
set "SENSITIVE_FOUND=0"
for /f "delims=" %%F in ('git status --porcelain') do (
    set "LINE=%%F"
    set "FILE=!LINE:~3!"
    echo !FILE! | findstr /I /R "(^|\\)\.env$ (^|\\)\.env\. backups\\ \.netlify\\ node_modules\\ client\\dist\\" >nul
    if not errorlevel 1 (
        echo [WARNING] Sensitive or excluded path detected: !FILE!
        set "SENSITIVE_FOUND=1"
    )
)

if "!SENSITIVE_FOUND!"=="1" (
    echo.
    echo Aborted: Sensitive files appeared in git status. Check .gitignore before pushing.
    pause
    exit /b 1
)

echo No sensitive files found in pending changes.
echo.
set /p CONFIRM="Stage, commit, and push all shown changes to origin/main? (Y/N): "
if /I not "%CONFIRM%"=="Y" (
    echo Push cancelled by user.
    pause
    exit /b 0
)

set /p COMMIT_MSG="Enter commit message (leave blank for timestamped update): "
if "%COMMIT_MSG%"=="" (
    for /f "tokens=1-3 delims=/ " %%a in ("%date%") do set "D=%%c-%%a-%%b"
    set "COMMIT_MSG=Update THREADS application"
)

echo.
echo [3/4] Staging and committing changes...
git add .
git diff --cached --name-only | findstr /I /R "(^|/)\.env$ (^|/)\.env\. backups/ \.netlify/ node_modules/ client/dist/" >nul
if not errorlevel 1 (
    echo [ABORTED] Sensitive file detected in staged index! Unstaging...
    git reset
    pause
    exit /b 1
)

git commit -m "%COMMIT_MSG%"
if errorlevel 1 (
    echo Nothing new to commit or commit failed.
    pause
    exit /b 1
)

echo.
echo [4/4] Pushing to GitHub (origin main)...
git push origin main
if errorlevel 1 (
    echo Push failed. Check your GitHub authentication or network connection.
    pause
    exit /b 1
)

echo.
echo Successfully pushed THREADS updates to GitHub!
pause
endlocal
