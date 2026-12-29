@echo off
chcp 65001 >nul
if not exist "%~dp0instaluj.ps1" (
  echo Najpierw rozpakuj caly plik ZIP: prawy przycisk myszy, "Wyodrebnij wszystkie".
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0instaluj.ps1"
pause
