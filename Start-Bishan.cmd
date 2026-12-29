@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\Bishan.ps1" -Action Open
set "status=%ERRORLEVEL%"
if not "%status%"=="0" (
  echo See tools\README.md for Epic sign-in and setup.
  pause
)
exit /b %status%
