@echo off
setlocal
rem If the dev server is already listening, do nothing.
netstat -ano | findstr ":3012" | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 exit /b 0
rem Otherwise relaunch it.
call "%~dp0start-dev-server.cmd"
endlocal