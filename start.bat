@echo off
chcp 65001 >nul
cd /d "%~dp0"
title АвтоЖурнал - приложение работает (не закрывайте окно)
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Не найден Node.js. Сначала установите его и запустите setup.bat
  echo   ^(подробно - в файле ИНСТРУКЦИЯ.pdf^)
  echo.
  pause
  exit /b 1
)
node tools\start.mjs %*
echo.
pause
