@echo off
cd /d "%~dp0"
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>=24||(a===22&&b>=18)?0:1)" || (echo Install Node.js 24 LTS & pause & exit /b 1)
docker info >nul 2>&1 || (echo Start Docker Desktop and wait for the engine, then retry. & pause & exit /b 1)
call npm install --no-audit --no-fund || goto fail
node scripts/setup.mjs || goto fail
call npm run typecheck || goto fail
echo Open http://localhost:3000
call npm run dev -- --hostname 127.0.0.1 --port 3000
exit /b
:fail
echo Setup failed. See the error above.
pause
exit /b 1
