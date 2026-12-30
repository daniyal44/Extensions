@echo off
setlocal
cd /d "%~dp0"

where git >nul 2>nul
if errorlevel 1 (
  echo Git is not installed or not in PATH.
  echo Install Git for Windows and try again.
  pause
  exit /b 1
)

if not exist ".git" (
  echo This folder is not a git repository.
  pause
  exit /b 1
)

for /f "usebackq delims=" %%b in (`git rev-parse --abbrev-ref HEAD`) do set "BRANCH=%%b"
if not defined BRANCH set "BRANCH=main"

git diff --quiet >nul 2>nul
git diff --cached --quiet >nul 2>nul
if not errorlevel 1 echo Note: uncommitted changes present; they are not included in this push.

echo Pushing branch %BRANCH% to origin...
git push -u origin %BRANCH%
if errorlevel 1 (
  echo.
  echo Push failed. If GitHub asked for credentials:
  echo   Username: your GitHub username
  echo   Password: a personal access token with repo access
  echo Or sign in once with: git config --global credential.helper manager
) else (
  echo.
  echo Push completed.
)

echo.
pause
exit /b 0
