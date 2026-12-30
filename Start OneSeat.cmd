@echo off
setlocal
cd /d "%~dp0"
node -e "fetch('http://127.0.0.1:4360/health',{signal:AbortSignal.timeout(1200)}).then(r=>r.json()).then(x=>process.exit(x.site==='desk'&&x.ready?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  echo OneSeat is already running at http://127.0.0.1:4360/
  pause
  exit /b 0
)
if not exist "node_modules\fastify\package.json" (
  call npm.cmd ci
  if errorlevel 1 goto failure
)
echo Open http://127.0.0.1:4360/ after the four site addresses appear.
call npm.cmd run dev
if not errorlevel 1 exit /b 0
:failure
echo OneSeat could not start. Use Node 24 or newer and see README.md for troubleshooting.
pause
exit /b 1

