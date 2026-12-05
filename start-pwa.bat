@echo off
cd /d "%~dp0"
echo Starting Kansai Travel PWA on http://127.0.0.1:4173/ ...
start "" "http://127.0.0.1:4173/"
"C:\Program Files\nodejs\node.exe" ".\node_modules\vite\bin\vite.js" preview --port 4173 --host 127.0.0.1
pause
