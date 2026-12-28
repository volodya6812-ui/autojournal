@echo off
chcp 65001 >nul
cd /d "%~dp0"
title АвтоЖурнал - настройка
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Не найден Node.js.
  echo   Скачайте и установите версию LTS с сайта https://nodejs.org
  echo   После установки закройте это окно и снова запустите setup.bat
  echo.
  pause
  exit /b 1
)
node tools\setup.mjs %*
echo.
pause
