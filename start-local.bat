@echo off
setlocal
set "PROJECT_ROOT=%~dp0"

start "EstateTrust API" /D "%PROJECT_ROOT%server" cmd /k "npm start"
start "EstateTrust Client" /D "%PROJECT_ROOT%client" cmd /k "npm run dev"

endlocal
