"""
NexusSwarm Swarm Orchestrator — runs all 4 drone agents concurrently.
FastAPI server on port 8001.
"""

import asyncio
import os
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "../../.env"))

sys.path.append(os.path.dirname(__file__))
sys.path.append(os.path.join(os.path.dirname(__file__), "roles"))

from roles.phantom import Phantom
from roles.aegis import Aegis
from roles.hermes import Hermes
from roles.atlas import Atlas

drones = {
    "phantom": Phantom(),
    "aegis": Aegis(),
    "hermes": Hermes(),
    "atlas": Atlas(),
}

drone_tasks = []

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Start all drone loops concurrently."""
    print("NexusSwarm: Launching 4 drone agents...")
    tasks = [asyncio.create_task(drone.run()) for drone in drones.values()]
    drone_tasks.extend(tasks)
    print("All 4 agents active: Phantom, Aegis, Hermes, Atlas")
    yield
    for t in tasks:
        t.cancel()

app = FastAPI(title="NexusSwarm Drone Swarm", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"],
                   allow_headers=["*"])

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "drones": {
            k: {"alive": d.alive, "role": d.role, "tick": d.tick}
            for k, d in drones.items()
        }
    }

@app.get("/drones")
async def get_drones():
    return {k: {"id": d.drone_id, "name": d.name, "role": d.role,
                "alive": d.alive} for k, d in drones.items()}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001, log_level="info")
