@echo off
rem (V137) Poiana Campina: scoate toata harta pentru Blender si Unreal Engine (dublu-click). In pagina care se deschide
rem apesi un singur buton si alegi un folder gol. Cere Chrome sau Edge; nu trebuie instalat nimic.
title Poiana Campina - export 3D
cd /d "%~dp0"
if not exist "tools\server.ps1" (
  echo Dezarhiveaza intai tot folderul ^(click dreapta pe arhiva, Extract All^), apoi porneste de acolo.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\server.ps1" -Page "?export" %*
pause
