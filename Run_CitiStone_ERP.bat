@echo off
title CITI STONE - Properties & Construction ERP
echo ========================================================
echo   CITI STONE PROPERTIES & CONSTRUCTION MANAGEMENT SYSTEM
echo ========================================================
echo.
echo Launching Desktop Application...
cd /d "%~dp0"
start "" cmd /c "npx electron ."
exit

