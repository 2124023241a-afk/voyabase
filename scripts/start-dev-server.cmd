@echo off
setlocal
cd /d "%~dp0.."
rem Kill anything already listening on 3012
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":3012" ^| findstr "LISTENING"') do taskkill /F /PID %%P >nul 2>&1
rem Start the dev server in the current console. The caller runs this batch in a
rem hidden console (watch-dev-server.vbs / Voyabase-Dev-Hidden.vbs), and "start /b"
rem keeps node in that same hidden console so no window is ever created.
start "" /b "C:\Program Files\nodejs\node.exe" "%~dp0..\node_modules\next\dist\bin\next" dev -p 3012 >> dev-server.log 2>&1
endlocal