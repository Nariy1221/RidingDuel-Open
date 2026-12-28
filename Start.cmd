@echo off
setlocal
for /f "tokens=2 delims=:" %%C in ('chcp') do set "OLD_CP=%%C"
chcp 65001 >nul
rem ASCII batch commands also work in source ZIPs with LF line endings.
if not exist "%~dp0tools\startup-zh.txt" (
 echo [Problem] Missing startup messages.
 echo [Impact] Cannot start. Extract the complete game ZIP first.
 echo [Error] Missing tools\startup-zh.txt.
 pause
 if defined OLD_CP chcp %OLD_CP% >nul
 exit /b 1
)
for /f "usebackq tokens=1,* delims==" %%K in ("%~dp0tools\startup-zh.txt") do set "RD_MSG_%%K=%%L"
set "PACK_PATH="
if "%~1"=="--pack" (
 set "PACK_PATH=%~dp0Pack"
 if not "%~2"=="" set "PACK_PATH=%~f2"
)
set "MISSING=game directory"
set "RD_RUN_ID=%RANDOM%%RANDOM%%RANDOM%"
set "RD_LOG=%~dp0logs\start-%RD_RUN_ID%.log"
if not exist "%~dp0logs" mkdir "%~dp0logs" 2>nul
(> "%RD_LOG%" echo %DATE% %TIME%) 2>nul || set "RD_LOG="
call :launch
set "RESULT=%errorlevel%"
if defined OLD_CP chcp %OLD_CP% >nul
exit /b %RESULT%

:launch
cd /d "%~dp0" || goto files
for %%F in (server\server.mjs server\diagnostics.mjs setup.mjs package-lock.json) do if not exist "%%F" (
 set "MISSING=%%F"
 goto files
)
set "PORT=5210"
set "RD_PACK="
if defined PACK_PATH (
 set "PORT=5211"
 set "RD_PACK=%PACK_PATH%"
)
if "%RD_DEV%"=="1" set "PORT=21142"
echo %RD_MSG_node%
set "NODE_EXE=node"
set "ARCH=x64"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "ARCH=arm64"
if /i "%PROCESSOR_ARCHITEW6432%"=="ARM64" set "ARCH=arm64"
set "LOCAL_NODE=.runtime\offline-win-%ARCH%\node.exe"
if exist "%LOCAL_NODE%" (
 "%LOCAL_NODE%" tools\offline-check.mjs
 if not errorlevel 1 goto offline
 echo %RD_MSG_offlineMismatch%
 goto failed
)
if exist ".runtime\offline-win-x64\node.exe" goto wrongarch
if exist ".runtime\offline-win-arm64\node.exe" goto wrongarch
call :checknode
if errorlevel 1 (
 call :installer portable
 if errorlevel 1 goto nodefailed
 call :checknode
 if errorlevel 1 goto nodefailed
)
echo %RD_MSG_deps%
if not exist "node_modules\.package-lock.json" (
 call :installer deps
 if errorlevel 1 goto depsfailed
)
goto prepare

:offline
echo %RD_MSG_offline%
set "NODE_EXE=%LOCAL_NODE%"
set "RD_CN=0"
set "RD_OFFLINE=1"

:prepare
"%NODE_EXE%" setup.mjs
if errorlevel 1 goto failed
if "%RD_DEV%"=="1" (
 "%NODE_EXE%" tools/dev-host.mjs
) else (
 "%NODE_EXE%" --no-warnings server/server.mjs
)
if not errorlevel 1 exit /b 0
echo %RD_MSG_stopped%
goto failed

:files
call :fatal "%RD_MSG_files%" "Missing or inaccessible: %MISSING%"
goto failed

:nodefailed
call :fatal "%RD_MSG_nodeFailed%" "Node.js 22.22+ / npm.cmd / node-portable.cmd"
goto failed

:depsfailed
call :fatal "%RD_MSG_depsFailed%" "npm ci failed"
goto failed

:wrongarch
call :fatal "%RD_MSG_arch% %ARCH%" "Missing %LOCAL_NODE%"

:failed
echo %RD_MSG_help%
pause
exit /b 1

:fatal
echo %RD_MSG_problem%%~1
echo %RD_MSG_impact%
if not defined RD_LOG echo %RD_MSG_original% %~2
if defined RD_LOG (
 >>"%RD_LOG%" echo %RD_MSG_problem%%~1
 >>"%RD_LOG%" echo %RD_MSG_impact%
 >>"%RD_LOG%" echo %RD_MSG_original% %~2
 echo %RD_MSG_log% logs/start-%RD_RUN_ID%.log
)
exit /b 1

rem The first install may run before Node is available. Preserve native stderr
rem in the same session log without changing the exit code.
:installer
if not defined RD_LOG goto installDirect
call :installDirect %1 2>"%RD_LOG%.tmp"
set "INSTALL_RESULT=%errorlevel%"
if exist "%RD_LOG%.tmp" (
 type "%RD_LOG%.tmp" >>"%RD_LOG%" || type "%RD_LOG%.tmp"
 del /q "%RD_LOG%.tmp" >nul 2>nul
)
exit /b %INSTALL_RESULT%

:installDirect
if "%1"=="portable" (
 call tools\node-portable.cmd
) else (
 call :deps
)
exit /b %errorlevel%

:checknode
where npm.cmd >nul 2>nul || exit /b 1
node -e "const [m,n]=process.versions.node.split('.').map(Number);process.exit(m>22||m===22&&n>=22?0:1)" >nul 2>nul
exit /b %errorlevel%

:deps
set "sources=https://registry.npmmirror.com https://registry.npmjs.org"
if /i "%RD_SOURCE%"=="official" set "sources=https://registry.npmjs.org https://registry.npmmirror.com"
for %%S in (%sources%) do (
 echo %RD_MSG_install% %%S
 call npm.cmd ci --registry=%%S --fetch-retries=0 --fetch-timeout=30000 --no-fund --no-audit --loglevel=error
 if not errorlevel 1 exit /b 0
 if not "%%S"=="%sources:* =%" echo %RD_MSG_retry%
)
exit /b 1
