@echo off
setlocal
cd /d "%~dp0.."
rem Kill anything already listening on 3012
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":3012" ^| findstr "LISTENING"') do taskkill /F /PID %%P >nul 2>&1
rem Start the dev server detached. Node runs directly (no npm.cmd batch
rem layer), so Ctrl+C or crashes never leave a stuck batch prompt.
start "VoyabaseDev" /min cmd /c ""C:\Program Files\nodejs\node.exe" "%~dp0..\node_modules\next\dist\bin\next" dev -p 3012 >> dev-server.log 2>&1"
endlocal