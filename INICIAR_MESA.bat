@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ===============================================
echo          MESA DE BAROVIA - INICIADOR
echo ===============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo ERRO: Node.js nao foi encontrado.
  echo Instale a versao LTS em https://nodejs.org e execute novamente.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Instalando dependencias pela primeira vez...
  call npm install
  if errorlevel 1 (
    echo Falha ao instalar dependencias.
    pause
    exit /b 1
  )
) else if not exist node_modules\sharp\package.json (
  echo Atualizando dependencias necessarias para mapas protegidos...
  call npm install
  if errorlevel 1 (
    echo Falha ao atualizar dependencias.
    pause
    exit /b 1
  )
)

start "Mesa de Barovia" cmd /c "timeout /t 4 ^>nul ^& start http://localhost:3000"
echo Iniciando o servidor. Mantenha esta janela aberta durante a sessao.
echo.
call npm run dev
pause
