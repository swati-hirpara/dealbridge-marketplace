@echo off
title DealBridge - B2B Negotiation Marketplace
color 0B
cd /d "%~dp0"

echo ========================================================
echo   DealBridge: B2B Negotiation Marketplace (MERN Stack)
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed on this PC.
  echo Please install Node.js LTS from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)

if not exist "server\.env" (
  if exist "server\.env.example" (
    copy /y "server\.env.example" "server\.env" >nul
    echo [INFO] Created server\.env from server\.env.example
  )
)

echo [1/3] Checking npm packages...
set MONGOMS_DISABLE_POSTINSTALL=1
if not exist "node_modules" (
  echo Installing root dependencies...
  call npm install
  if errorlevel 1 goto :err
)
if not exist "server\node_modules" (
  echo Installing server dependencies...
  call npm install --prefix server
  if errorlevel 1 goto :err
)
if not exist "client\node_modules" (
  echo Installing client dependencies...
  call npm install --prefix client
  if errorlevel 1 goto :err
)

echo.
echo [2/3] Checking MongoDB (local or built-in portable database)...
echo Note: If MongoDB Server is not installed on this PC, DealBridge will
echo automatically launch a built-in portable MongoDB and seed 50 products!
echo (First-time portable DB download may take ~30-60 seconds.)
echo.

echo [3/3] Starting DealBridge API & Frontend and opening browser...
set VITE_OPEN=true
call npm run dev
if errorlevel 1 goto :err
goto :eof

:err
echo.
echo [ERROR] Something went wrong while starting DealBridge.
pause
exit /b 1
