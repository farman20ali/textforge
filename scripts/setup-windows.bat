@echo off
REM TextForge - Windows Setup Script
REM Automated environment setup for Windows developers

pushd "%~dp0\.."

echo ========================================
echo TextForge - Windows Setup
echo ========================================
echo.

REM Check Node.js installation
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed!
    echo.
    echo Please install Node.js 18+ from: https://nodejs.org/
    echo After installation, re-run this script.
    pause
    exit /b 1
)

REM Check Node version
for /f "tokens=1" %%i in ('node -v') do set NODE_VERSION=%%i
echo [OK] Node.js version: %NODE_VERSION%

REM Check npm installation
where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] npm is not installed!
    pause
    exit /b 1
)

REM Check npm version
for /f "tokens=1" %%i in ('npm -v') do set NPM_VERSION=%%i
echo [OK] npm version: %NPM_VERSION%
echo.

REM Install root dependencies
echo [1/4] Installing root dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install root dependencies
    pause
    exit /b 1
)
echo [OK] Root dependencies installed
echo.

REM Install shared package dependencies
echo [2/4] Installing shared package dependencies...
cd packages\shared
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install shared package dependencies
    cd ..\..
    pause
    exit /b 1
)
cd ..\..
echo [OK] Shared package dependencies installed
echo.

REM Install extension package dependencies
echo [3/4] Installing extension package dependencies...
cd packages\extension
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install extension package dependencies
    cd ..\..
    pause
    exit /b 1
)
cd ..\..
echo [OK] Extension package dependencies installed
echo.

REM Build the project
echo [4/4] Building the project...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] Build had errors, but dependencies are installed
    echo You can try building manually with: npm run build
    echo.
)
echo.

echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next Steps:
echo   1. Load extension in Chrome:
echo      - Open chrome://extensions/
echo      - Enable "Developer mode"
echo      - Click "Load unpacked"
echo      - Select: packages\extension\dist
echo.
echo   2. Start development:
echo      - npm run dev
echo.
echo   3. Build for production:
echo      - npm run build
echo.
echo   4. Package for Chrome Web Store:
echo      - cd packages\extension
echo      - npm run package
echo.
echo See PUBLISHING.md for publishing instructions.
echo.
pause
