@echo off
setlocal
cd /d "%~dp0"
title ClearSpend - Budget and Financial Record

:: 1. Detect Node.js in PATH or standard installation folders
where node >nul 2>&1
if %errorlevel% equ 0 goto :node_found

if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
    goto :node_found
)
if exist "C:\Program Files (x86)\nodejs\node.exe" (
    set "PATH=C:\Program Files (x86)\nodejs;%PATH%"
    goto :node_found
)
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" (
    set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
    goto :node_found
)
if exist "%PROGRAMFILES%\nodejs\node.exe" (
    set "PATH=%PROGRAMFILES%\nodejs;%PATH%"
    goto :node_found
)
if exist "C:\tools\nodejs\node.exe" (
    set "PATH=C:\tools\nodejs;%PATH%"
    goto :node_found
)
if exist "C:\nodejs\node.exe" (
    set "PATH=C:\nodejs;%PATH%"
    goto :node_found
)

:: If Node is not found, display clear message and pause
echo.
echo ==============================================================
echo  [ERROR] Node.js is not found on this computer.
echo.
echo  ClearSpend needs Node.js to run locally in your computer lab.
echo  1. If Node.js is installed in a custom lab folder,
echo     add it to PATH or ask your instructor / lab technician.
echo  2. Or download and install Node.js LTS from:
echo     https://nodejs.org/
echo ==============================================================
echo.
pause
exit /b 1

:node_found
:: 2. Check dependencies (node_modules)
if exist "%~dp0node_modules" goto :run_app

echo.
echo ==============================================================
echo  [INFO] Dependencies (node_modules) not detected.
echo  Installing required packages... (requires internet access)
echo ==============================================================
echo.
call npm install --legacy-peer-deps
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Dependency installation failed.
    echo Please ensure you are connected to the internet and try again.
    pause
    exit /b 1
)

:run_app
:: 3. Run the portable launch orchestrator with quoted paths
node "%~dp0scripts\run.js" %*

if %errorlevel% neq 0 (
    echo.
    echo [INFO] ClearSpend server has stopped.
    pause
)
