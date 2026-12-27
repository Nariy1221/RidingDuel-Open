@echo off
setlocal
cd /d "%~dp0"
set "PORT=5210"
set "RD_PACK="
if "%~1"=="--pack" (
 set "PORT=5211"
 set "RD_PACK=%~dp0Pack"
 if not "%~2"=="" set "RD_PACK=%~f2"
)
if "%RD_DEV%"=="1" set "PORT=21142"
echo [1/4] Checking Node.js...
set "ARCH=x64"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "ARCH=arm64"
if /i "%PROCESSOR_ARCHITEW6432%"=="ARM64" set "ARCH=arm64"
set "LOCAL_NODE=.runtime\offline-win-%ARCH%\node.exe"
if exist "%LOCAL_NODE%" (
 "%LOCAL_NODE%" tools\offline-check.mjs
 if not errorlevel 1 goto offline
 echo Offline dependencies do not match. See README.md.
 goto failed
)
if exist ".runtime\offline-win-x64\node.exe" goto wrongarch
if exist ".runtime\offline-win-arm64\node.exe" goto wrongarch
call :checknode
if errorlevel 1 (
 call tools\node-portable.cmd
 if errorlevel 1 goto failed
 call :checknode
 if errorlevel 1 goto failed
)
echo [2/4] Checking npm packages...
if not exist "node_modules\.package-lock.json" (
 call :deps
 if errorlevel 1 goto failed
)
if "%RD_DEV%"=="1" (
 node setup.mjs
 if errorlevel 1 goto failed
 node tools/dev-host.mjs
 exit /b
)
call npm start
if not errorlevel 1 exit /b 0
goto failed
:offline
echo [2/4] Using local offline dependencies...
set "RD_CN=0"
set "RD_OFFLINE=1"
"%LOCAL_NODE%" setup.mjs
if errorlevel 1 goto failed
if "%RD_DEV%"=="1" (
 "%LOCAL_NODE%" tools/dev-host.mjs
 exit /b
)
"%LOCAL_NODE%" --no-warnings server/server.mjs
if not errorlevel 1 exit /b 0
:failed
echo Startup failed. See README.md for troubleshooting.
pause
exit /b 1

:wrongarch
echo Please use the Windows %ARCH% offline ZIP.
goto failed

:checknode
where npm.cmd >nul 2>nul || exit /b 1
node -e "const [m,n]=process.versions.node.split('.').map(Number);process.exit(m>22||m===22&&n>=22?0:1)" >nul 2>nul
exit /b %errorlevel%

:deps
set "sources=https://registry.npmmirror.com https://registry.npmjs.org"
if /i "%RD_SOURCE%"=="official" set "sources=https://registry.npmjs.org https://registry.npmmirror.com"
for %%S in (%sources%) do (
 echo Installing dependencies from %%S
 call npm.cmd ci --registry=%%S --fetch-retries=0 --fetch-timeout=30000 --no-fund --no-audit --loglevel=http
 if not errorlevel 1 exit /b 0
)
exit /b 1
