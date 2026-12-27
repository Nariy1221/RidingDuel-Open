@echo off
setlocal
set "RD_DEV=1"
set "P=%~1"
if not defined P set "P=%~dp0Pack"
if not exist "%P%" if exist "%~dp0..\Pack" set "P=%~dp0..\Pack"
if exist "%P%" (call "%~dp0Start.cmd" --pack "%P%") else (call "%~dp0Start.cmd")
