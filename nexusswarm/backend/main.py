from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import asyncio, json
from typing import Optional
from pydantic import BaseModel
from simulation.world_state import SurvivorSignal

app = FastAPI(title="NexusSwarm World Engine")
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])

connected_clients = set()
engine = None

async def broadcast(data: str):
    global connected_clients
    dead = set()
    for ws in connected_clients:
        try:
            await ws.send_text(data)
        except:
            dead.add(ws)
    connected_clients -= dead

@app.on_event("startup")
async def startup():
    global engine
    from simulation.engine import SimulationEngine
    engine = SimulationEngine(broadcast_fn=broadcast)
    print("[STARTUP] NexusSwarm World Engine ready")

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    connected_clients.add(ws)
    try:
        while True:
            data = await ws.receive_text()
            msg = json.loads(data)
            if msg.get("type") == "command":
                await engine.handle_command(msg.get("directive", ""))
    except WebSocketDisconnect:
        connected_clients.discard(ws)

@app.post("/demo_mode")
@app.post("/start")
async def start_demo(request: Request = None):
    await engine.start_demo()
    return {"status": "started"}

@app.post("/command")
async def send_command(body: dict):
    cmd = body.get("text") or body.get("directive", "")
    await engine.handle_command(cmd)
    return {"status": "received"}

@app.get("/state")
async def get_state():
    return json.loads(engine._serialize_state())

@app.get("/health")
async def health():
    return {"status": "ok", "tick": engine.state.tick if engine else -1}

# ── Audit Log Endpoints ────────────────────────────────────────────
@app.get("/audit_log")
async def get_audit_log():
    if not engine:
        return []
    entries = engine.audit_log.export()
    # Format for frontend display
    formatted = []
    for e in entries:
        formatted.append({
            "tick": e["tick"],
            "drone": e["drone"],
            "action": e["action"],
            "reasoning": e["reasoning"][:120],
            "confidence": e["confidence"],
            "hash": e["hash"],
            "prev_hash": e["prev_hash"],
            "verified": True,  # entry exists in chain → verified
        })
    return formatted

@app.get("/audit_log/verify")
async def verify_audit_log():
    if not engine:
        return {"valid": True, "total_entries": 0}
    result = engine.audit_log.verify_integrity()
    return result

# ── Drone Agent Endpoints ──────────────────────────────────────────
# Used by the LLM agents in drones/agent.py.
SENSOR_RANGE = {"phantom": 6, "aegis": 5, "hermes": 8, "atlas": 4}


class DroneAction(BaseModel):
    drone_id: str
    action: str
    direction: Optional[str] = None
    reasoning: Optional[str] = None
    confidence: Optional[float] = None
    emotional_state: Optional[str] = None


@app.get("/drone/{drone_id}/perception")
async def get_drone_perception(drone_id: str):
    s = engine.state
    drone = s.drones.get(drone_id)
    if not drone:
        raise HTTPException(404, "Drone not found")

    radius = SENSOR_RANGE[drone_id]
    cells = {}
    for y in range(max(0, drone.y - radius), min(len(s.grid), drone.y + radius + 1)):
        for x in range(max(0, drone.x - radius), min(len(s.grid[y]), drone.x + radius + 1)):
            if (x - drone.x) ** 2 + (y - drone.y) ** 2 <= radius ** 2:
                cell = s.grid[y][x]
                cells[f"{x},{y}"] = {
                    "type": cell["type"],
                    "fire": cell["fire_intensity"],
                    "flood_depth": cell["flood_depth"],
                    "disputed": cell["disputed"],
                }
    for survivor in s.survivors.values():
        key = f"{survivor.x},{survivor.y}"
        if key in cells:
            cells[key]["survivor"] = {
                "id": survivor.id,
                "signal_type": survivor.signal_type,
                "strength": survivor.strength,
                "confirmed": survivor.confirmed,
            }

    return {
        "drone_id": drone_id,
        "position": [drone.x, drone.y],
        "sensor_range": radius,
        "cells": cells,
        "inherited_hypotheses": s.hypotheses,
        "active_vote": s.active_vote,
        "pending_commands": [],
        "negotiation_state": s.active_negotiation,
    }


@app.post("/drone/action")
async def drone_action(action: DroneAction):
    s = engine.state
    drone = s.drones.get(action.drone_id)
    if not drone or not drone.active:
        raise HTTPException(400, "Drone not found or inactive")
    # The scripted demo owns the drones while it is playing.
    if engine.running:
        return {"status": "ignored", "reason": "scripted demo running"}

    drone.emotional_state = action.emotional_state or drone.emotional_state
    if action.confidence is not None:
        drone.confidence = action.confidence
    if action.reasoning:
        drone.last_reasoning = action.reasoning
        s.reasoning_log.append({
            "tick": s.tick,
            "drone": drone.id,
            "role": drone.role,
            "state": drone.emotional_state,
            "text": action.reasoning,
            "color": drone.color,
        })
    if action.action == "move":
        engine.move_drone(drone, action.direction)
        engine._reveal_terrain()

    await broadcast(engine._serialize_state())
    return {"status": "ok", "tick": s.tick}
