@echo off
setlocal
set "arch=x64"
set "sha=4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" (
 set "arch=arm64"
 set "sha=05f458a6f16a9f035b1ee8e007416892b081fc3e3ce89f8f60feba99a8efae61"
)
if /i "%PROCESSOR_ARCHITEW6432%"=="ARM64" (
 set "arch=arm64"
 set "sha=05f458a6f16a9f035b1ee8e007416892b081fc3e3ce89f8f60feba99a8efae61"
)
set "version=v22.24.0"
set "folder=node-%version%-win-%arch%"
if not exist ".runtime" mkdir ".runtime"
pushd ".runtime" || exit /b 1
if exist "%folder%\.ready" if exist "%folder%\node.exe" if exist "%folder%\npm.cmd" goto ready
if exist "%folder%.zip" (
 echo Checking local Node.js archive...
 copy /y "%folder%.zip" node.part >nul
 if not errorlevel 1 (
  call :verify
  if not errorlevel 1 goto extract
 )
 echo Local archive invalid. Trying online sources.
)
set "sources=https://npmmirror.com/mirrors/node https://nodejs.org/dist"
if /i "%RD_SOURCE%"=="official" set "sources=https://nodejs.org/dist https://npmmirror.com/mirrors/node"
for %%S in (%sources%) do (
 echo Downloading portable Node.js from %%S
 curl.exe -fL --connect-timeout 8 --speed-time 15 --speed-limit 8192 --max-time 300 "%%S/%version%/%folder%.zip" -o node.part
 if not errorlevel 1 (
  call :verify
  if not errorlevel 1 goto extract
  echo SHA256 check failed.
 )
)
popd
exit /b 1
:extract
echo Extracting portable Node.js...
tar.exe -xf node.part || (popd & exit /b 1)
echo %sha%>"%folder%\.ready"
:ready
set "bin=%cd%\%folder%"
popd
endlocal & set "PATH=%bin%;%PATH%"
exit /b 0

:verify
powershell.exe -NoProfile -Command "if ([BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([IO.File]::ReadAllBytes((Join-Path $PWD 'node.part')))).Replace('-','') -ne '%sha%') {exit 1}"
exit /b %errorlevel%
