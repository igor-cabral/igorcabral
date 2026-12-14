@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py "_editor\server.py"
  goto :fim
)
where python >nul 2>nul
if %errorlevel%==0 (
  python "_editor\server.py"
  goto :fim
)
echo.
echo O Python nao foi encontrado neste computador.
echo Instale gratis em https://www.python.org/downloads/
echo (marque a opcao "Add Python to PATH" durante a instalacao)
echo e depois de dois cliques neste arquivo de novo.
echo.
:fim
pause
