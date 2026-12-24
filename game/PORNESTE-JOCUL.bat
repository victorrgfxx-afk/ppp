@echo off
rem Poiana Campina: porneste jocul pe calculatorul tau (dublu-click). Nu trebuie instalat nimic.
title Poiana Campina
cd /d "%~dp0"
if not exist "tools\server.ps1" (
  echo Dezarhiveaza intai tot folderul ^(click dreapta pe arhiva, Extract All^), apoi porneste de acolo.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\server.ps1" %*
pause
