@echo off
REM NexusSwarm — Start All Services
REM Run this from the nexusswarm directory

echo.
echo ╔════════════════════════════════════╗
echo ║   NEXUSSWARM — LAUNCHING STACK     ║
echo ╚════════════════════════════════════╝
echo.

REM Set working directory
set ROOT=%~dp0..

REM 1. Start World Physics Engine
echo [1/4] Starting World Physics Engine (port 8000)...
start "NexusSwarm-World" powershell -NoExit -Command "Set-Location -Path '%ROOT%\backend'; pip install uvicorn; uvicorn main:app --host 0.0.0.0 --port 8000"

REM 2. Wait for world engine to initialize
timeout /t 4 /nobreak > nul

REM 3. Start Drone Swarm
echo [2/4] Starting Drone Swarm (port 8001)...  
start "NexusSwarm-Drones" powershell -NoExit -Command "Set-Location -Path '%ROOT%\backend\drones'; python run_swarm.py"

REM 4. Start Adversary Engine
echo [3/4] Starting Adversary Engine (port 8002)...
start "NexusSwarm-Adversary" powershell -NoExit -Command "Set-Location -Path '%ROOT%\backend\adversary'; python challenger.py"

REM 5. Start Frontend
echo [4/4] Starting Frontend (port 5173)...
start "NexusSwarm-Frontend" powershell -NoExit -Command "Set-Location -Path '%ROOT%\nexusswarm-ui'; npm run dev"

echo.
echo ✓ All services launching...
echo.
echo  World Engine:  http://localhost:8000
echo  Drone Swarm:   http://localhost:8001
echo  Adversary:     http://localhost:8002
echo  Frontend:      http://localhost:5173
echo.
echo  WebSocket:     ws://localhost:8000/ws
echo.
echo Press any key to open the frontend...
pause > nul
start "" "http://localhost:5173"
