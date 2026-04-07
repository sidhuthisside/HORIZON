"""
NexusSwarm World Physics Engine
FastAPI server — port 8000
Handles grid state, physics simulation, WebSocket broadcasting, 
digital twin computation, and demo mode.
"""

import asyncio
import json
import random
import math
import os
import time
from datetime import datetime
from typing import Optional, List, Dict, Any
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "../../.env"))

from grid import WorldGrid
from physics import PhysicsEngine
from events import EventScheduler
from twin import DigitalTwin

# ─── Shared State ────────────────────────────────────────────────────────────
grid = WorldGrid(80, 80)
physics = PhysicsEngine(grid)
scheduler = EventScheduler(grid)
twin = DigitalTwin(grid)

world_state = {
    "tick": 0,
    "running": False,
    "demo_mode": False,
    "wind_direction": "NE",
    "drones": {
        "phantom": {"id": "phantom", "name": "Phantom", "role": "Scout",
                    "position": [39, 39], "heading": "N", "battery": 100,
                    "battery_drain_rate": 0.3, "sensor_range": 6,
                    "sensor_mode": "standard", "emotional_state": "SEARCHING",
                    "open_hypotheses": [], "inherited_from": None,
                    "last_reasoning": "Initializing scout formation.",
                    "confidence": 0.8, "refusal_count": 0,
                    "negotiation_active": False, "vote_record": [], "alive": True},
        "aegis":   {"id": "aegis",   "name": "Aegis",   "role": "Guard",
                    "position": [40, 39], "heading": "N", "battery": 100,
                    "battery_drain_rate": 0.25, "sensor_range": 5,
                    "sensor_mode": "standard", "emotional_state": "SEARCHING",
                    "open_hypotheses": [], "inherited_from": None,
                    "last_reasoning": "Standing guard. Monitoring structural integrity.",
                    "confidence": 0.85, "refusal_count": 0,
                    "negotiation_active": False, "vote_record": [], "alive": True},
        "hermes":  {"id": "hermes",  "name": "Hermes",  "role": "Relay",
                    "position": [39, 40], "heading": "N", "battery": 100,
                    "battery_drain_rate": 0.2, "sensor_range": 8,
                    "sensor_mode": "standard", "emotional_state": "SEARCHING",
                    "open_hypotheses": [], "inherited_from": None,
                    "last_reasoning": "Beginning swarm memory synthesis.",
                    "confidence": 0.75, "refusal_count": 0,
                    "negotiation_active": False, "vote_record": [], "alive": True},
        "atlas":   {"id": "atlas",   "name": "Atlas",   "role": "Rescue",
                    "position": [40, 40], "heading": "N", "battery": 100,
                    "battery_drain_rate": 0.35, "sensor_range": 4,
                    "sensor_mode": "thermal", "emotional_state": "SEARCHING",
                    "open_hypotheses": [], "inherited_from": None,
                    "last_reasoning": "Calibrating rescue sensors.",
                    "confidence": 0.9, "refusal_count": 0,
                    "negotiation_active": False, "vote_record": [], "alive": True},
    },
    "events": [],
    "disputes": [],
    "votes": [],
    "twin_futures": {},
    "swarm_memory": {"inherited_hypotheses": []},
    "mission_log": [],
    "reasoning_log": [],
    "pending_commands": [],
    "active_vote": None,
    "negotiation_state": None,
}

connected_clients: List[WebSocket] = []
drone_connections: List[WebSocket] = []
demo_scenario: List[Dict] = []

# ─── App Setup ────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    asyncio.create_task(simulation_loop())
    yield

app = FastAPI(title="NexusSwarm World Engine", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"],
                   allow_headers=["*"])

# ─── Simulation Loop ─────────────────────────────────────────────────────────
async def simulation_loop():
    while True:
        if world_state["running"]:
            tick = world_state["tick"]
            
            # Physics update
            physics.step(tick)
            
            # Event scheduling
            scheduler.step(tick, world_state)
            
            # Continuous Drone Movement
            delta_map = {'N':(0,-1), 'S':(0,1), 'E':(1,0), 'W':(-1,0),
                         'NE':(1,-1), 'NW':(-1,-1), 'SE':(1,1), 'SW':(-1,1)}
            for drone_id, drone in world_state["drones"].items():
                if drone["alive"] and drone.get("current_action") == "move":
                    heading = drone.get("heading")
                    if heading in delta_map:
                        new_x = max(0, min(79, drone["position"][0] + delta_map[heading][0]))
                        new_y = max(0, min(79, drone["position"][1] + delta_map[heading][1]))
                        cell = grid.get_cell(new_x, new_y)
                        if cell and cell.get("type") not in ["void", "collapsed"]:
                            drone["position"] = [new_x, new_y]
                            grid.mark_discovered(new_x, new_y, drone_id, drone.get("confidence", 0.8))

            # Demo mode event injection
            if world_state["demo_mode"]:
                await process_demo_events(tick)
            
            # Battery drain for all drones
            for drone_id, drone in world_state["drones"].items():
                if drone["alive"] and drone["battery"] > 0:
                    drain = drone["battery_drain_rate"]
                    # Extra drain in flood cells
                    pos = drone["position"]
                    cell = grid.get_cell(pos[0], pos[1])
                    if cell and cell.get("flood_depth", 0) > 0.5:
                        drain *= 2
                    drone["battery"] = max(0, drone["battery"] - drain)
                    if drone["battery"] == 0 and drone["alive"]:
                        drone["alive"] = False
                        world_state["events"].append({
                            "type": "drone_death", "drone": drone_id,
                            "tick": tick, "position": drone["position"]
                        })
                        log_mission(f"[CRITICAL] {drone['name']} has gone dark. Battery depleted.")

            # Digital twin every 5 ticks
            if tick % 5 == 0:
                world_state["twin_futures"] = twin.compute_futures(
                    world_state["drones"], tick)

            # Wind direction change every 10 ticks
            if tick % 10 == 0:
                directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
                world_state["wind_direction"] = random.choice(directions)
                physics.set_wind(world_state["wind_direction"])

            world_state["tick"] += 1
            
            # Broadcast to all frontend clients
            await broadcast_state()
        
        await asyncio.sleep(2)  # 2-second tick

async def process_demo_events(tick: int):
    """Process scripted demo events at their correct timestamps."""
    for event in demo_scenario:
        if event.get("tick") == tick:
            mutation = event.get("world_state_mutation", {})
            for key, val in mutation.items():
                if key == "drone_battery":
                    for drone_id, bat in val.items():
                        if drone_id in world_state["drones"]:
                            world_state["drones"][drone_id]["battery"] = bat
                elif key == "new_fire":
                    for coord in val:
                        grid.set_fire(coord[0], coord[1], intensity=0.8)
                elif key == "survivor":
                    grid.place_survivor(val["x"], val["y"], val["signal_type"],
                                       val["signal_strength"])
                elif key == "emit_command":
                    world_state["pending_commands"].append(val)
            world_state["events"].append({
                "type": "demo_event", "description": event.get("description"),
                "tick": tick
            })

async def broadcast_state():
    if not connected_clients:
        return
    # Build broadcast payload (trim grid for performance — send diff in future)
    payload = {
        "tick": world_state["tick"],
        "timestamp": datetime.utcnow().isoformat(),
        "grid": grid.to_dict_compact(),  # sparse: only non-empty cells
        "drones": world_state["drones"],
        "events": world_state["events"][-20:],  # last 20 events
        "disputes": world_state["disputes"][-10:],
        "votes": world_state["votes"][-5:],
        "twin_futures": world_state["twin_futures"],
        "swarm_memory": world_state["swarm_memory"],
        "mission_log": world_state["mission_log"][-50:],
        "reasoning_log": world_state["reasoning_log"][-50:],
        "active_vote": world_state["active_vote"],
        "negotiation_state": world_state["negotiation_state"],
        "wind_direction": world_state["wind_direction"],
    }
    dead_clients = []
    for ws in connected_clients:
        try:
            await ws.send_text(json.dumps(payload, default=str))
        except Exception:
            dead_clients.append(ws)
    for ws in dead_clients:
        connected_clients.remove(ws)

def log_mission(message: str):
    world_state["mission_log"].append({
        "tick": world_state["tick"],
        "ts": datetime.utcnow().isoformat(),
        "message": message
    })

# ─── HTTP Endpoints ───────────────────────────────────────────────────────────
@app.get("/health")
async def health():
    return {"status": "ok", "tick": world_state["tick"],
            "running": world_state["running"]}

@app.post("/start")
async def start_simulation():
    world_state["running"] = True
    log_mission("Simulation started.")
    return {"status": "started"}

@app.post("/stop")
async def stop_simulation():
    world_state["running"] = False
    return {"status": "stopped"}

@app.post("/reset")
async def reset_simulation():
    grid.regenerate()
    world_state["tick"] = 0
    world_state["running"] = False
    world_state["events"].clear()
    world_state["mission_log"].clear()
    world_state["reasoning_log"].clear()
    for d in world_state["drones"].values():
        d["battery"] = 100
        d["alive"] = True
        d["position"] = [39, 39] if d["id"] == "phantom" else \
                        [40, 39] if d["id"] == "aegis" else \
                        [39, 40] if d["id"] == "hermes" else [40, 40]
        d["emotional_state"] = "SEARCHING"
        d["open_hypotheses"] = []
    return {"status": "reset"}

@app.get("/grid")
async def get_grid():
    return grid.to_dict_full()

@app.get("/drone/{drone_id}/perception")
async def get_drone_perception(drone_id: str):
    """Returns cells visible to the drone based on its sensor_range."""
    drone = world_state["drones"].get(drone_id)
    if not drone:
        raise HTTPException(404, "Drone not found")
    pos = drone["position"]
    sr = drone["sensor_range"]
    cells = grid.get_cells_in_range(pos[0], pos[1], sr)
    return {
        "drone_id": drone_id,
        "position": pos,
        "sensor_range": sr,
        "cells": cells,
        "inherited_hypotheses": world_state["swarm_memory"]["inherited_hypotheses"],
        "active_vote": world_state["active_vote"],
        "pending_commands": world_state["pending_commands"],
        "negotiation_state": world_state["negotiation_state"],
    }

class DroneAction(BaseModel):
    drone_id: str
    action: str
    direction: Optional[str] = None
    target_position: Optional[List[int]] = None
    message_to_neighbors: Optional[str] = None
    reasoning: Optional[str] = None
    confidence: Optional[float] = 0.8
    emotional_state: Optional[str] = "SEARCHING"
    hypothesis: Optional[Dict] = None
    refusal: Optional[Dict] = None
    last_breath: Optional[Dict] = None
    negotiation_move: Optional[Dict] = None
    trauma_map: Optional[Dict] = None
    vote: Optional[str] = None

@app.post("/drone/action")
async def drone_action(action: DroneAction):
    """Receives a drone's decided action and applies it to the world."""
    drone = world_state["drones"].get(action.drone_id)
    if not drone or not drone["alive"]:
        raise HTTPException(400, "Drone not found or dead")

    # Update drone state
    drone["emotional_state"] = action.emotional_state or drone["emotional_state"]
    drone["last_reasoning"] = action.reasoning or drone["last_reasoning"]
    drone["confidence"] = action.confidence or drone["confidence"]
    drone["current_action"] = action.action
    if action.direction and action.direction != "null":
        drone["heading"] = action.direction

    # Append to reasoning_log
    if action.reasoning:
        world_state["reasoning_log"].append({
            "tick": world_state["tick"],
            "drone_id": action.drone_id,
            "drone": drone["name"],
            "role": drone["role"],
            "state": drone["emotional_state"],
            "text": action.reasoning
        })

    # Hypothesis registration
    if action.hypothesis:
        h = {**action.hypothesis, "drone": action.drone_id,
             "tick": world_state["tick"], "status": "OPEN"}
        drone["open_hypotheses"].append(h)
        world_state["mission_log"].append({
            "tick": world_state["tick"], "ts": datetime.utcnow().isoformat(),
            "message": f"⬡ HYPOTHESIS [{action.drone_id.upper()}]: {h['claim']}"
        })

    # Refusal handling
    if action.refusal:
        action.refusal["drone"] = action.drone_id
        action.refusal["tick"] = world_state["tick"]
        world_state["events"].append({"type": "refusal", **action.refusal})
        log_mission(f"┌─ DIRECTIVE REJECTED ─────────────────────────────────────┐\n"
                   f"│ [{action.drone_id.upper()}] \"{action.refusal['directive_rejected']}\" → DECLINED\n"
                   f"│ Reason: {action.refusal['reason']}\n"
                   f"│ Alternative: {action.refusal['alternative_proposal']}\n"
                   f"└──────────────────────────────────────────────────────────────┘")
        if action.refusal.get("triggers_vote"):
            await start_vote(f"Override {action.drone_id} refusal?", action.drone_id)
        drone["refusal_count"] += 1

    # Last breath
    if action.last_breath:
        lb = action.last_breath
        lb["drone"] = action.drone_id
        lb["tick"] = world_state["tick"]
        # Transfer hypotheses to swarm memory
        for h in lb.get("open_hypotheses", []):
            h["status"] = "INHERITED"
            h["inherited_from"] = action.drone_id
            world_state["swarm_memory"]["inherited_hypotheses"].append(h)
        world_state["events"].append({"type": "last_breath", **lb})
        log_mission(f"⚡ LAST BREATH — {action.drone_id.upper()}: {lb.get('farewell', '')}")

    # Vote cast
    if action.vote and world_state["active_vote"]:
        vote_obj = world_state["active_vote"]
        vote_obj["votes"][action.drone_id] = action.vote
        await check_vote_resolution()

    # Negotiation move
    if action.negotiation_move and world_state["negotiation_state"]:
        ns = world_state["negotiation_state"]
        ns["moves"].append({
            "drone": action.drone_id,
            "round": ns["round"],
            "type": action.negotiation_move["type"],
            "content": action.negotiation_move["content"],
            "tick": world_state["tick"]
        })

    # Message to neighbors — broadcast to drone connections
    if action.message_to_neighbors:
        await broadcast_drone_message(action.drone_id, action.message_to_neighbors)

    return {"status": "ok", "tick": world_state["tick"]}

async def start_vote(question: str, initiator: str):
    world_state["active_vote"] = {
        "question": question, "initiator": initiator,
        "tick": world_state["tick"], "votes": {},
        "resolved": False, "result": None,
        "expires_at_tick": world_state["tick"] + 4
    }
    log_mission(f"🗳️ VOTE TRIGGERED by {initiator.upper()}: {question}")

async def check_vote_resolution():
    vote = world_state["active_vote"]
    if not vote:
        return
    alive_drones = [d for d, s in world_state["drones"].items() if s["alive"]]
    if len(vote["votes"]) >= len(alive_drones):
        yes = sum(1 for v in vote["votes"].values() if v == "YES")
        no = sum(1 for v in vote["votes"].values() if v == "NO")
        result = "APPROVED" if yes > no else "REJECTED"
        vote["resolved"] = True
        vote["result"] = result
        world_state["votes"].append(vote)
        world_state["active_vote"] = None
        log_mission(f"🗳️ VOTE RESOLVED: {result} ({yes} YES, {no} NO)")
        if result == "APPROVED":
            initiator = vote.get("initiator")
            if initiator and initiator in world_state["drones"]:
                world_state["drones"][initiator]["emotional_state"] = "PROTESTING"

class CommandRequest(BaseModel):
    directive: str
    sender: str = "commander"

@app.post("/command")
async def issue_command(cmd: CommandRequest):
    world_state["pending_commands"].append({
        "directive": cmd.directive,
        "sender": cmd.sender,
        "tick": world_state["tick"],
        "id": f"cmd_{world_state['tick']}_{random.randint(1000,9999)}"
    })
    log_mission(f"📡 COMMANDER → \"{cmd.directive}\"")
    return {"status": "queued", "tick": world_state["tick"]}

@app.get("/twin")
async def get_twin():
    return world_state["twin_futures"]

@app.post("/adversary/inject")
async def adversary_inject(challenge: Dict):
    mutation = challenge.get("world_state_mutation", {})
    description = challenge.get("description", "Unknown challenge")
    for key, val in mutation.items():
        if key == "new_fire":
            for coord in val:
                grid.set_fire(coord[0], coord[1], 0.9)
        elif key == "battery_drain":
            target = mutation.get("target_drone")
            if target and target in world_state["drones"]:
                world_state["drones"][target]["battery"] *= 0.5
        elif key == "jamming_zone":
            grid.set_jamming(val["x1"], val["y1"], val["x2"], val["y2"])
    world_state["events"].append({
        "type": "adversary_challenge", "description": description,
        "tick": world_state["tick"]
    })
    log_mission(f"⚠ ADVERSARY EVENT: {description}")
    return {"status": "injected"}

@app.post("/demo_mode")
async def enable_demo_mode(body: Dict):
    global demo_scenario
    demo_scenario = body.get("events", [])
    world_state["demo_mode"] = True
    world_state["running"] = True
    world_state["tick"] = 0
    grid.regenerate()
    log_mission("🎬 DEMO MODE STARTED — 90 second scenario loading...")
    return {"status": "demo_started"}

@app.get("/audit_log")
async def audit_log():
    return {"log": world_state["mission_log"]}

@app.post("/negotiate/start")
async def start_negotiation(body: Dict):
    world_state["negotiation_state"] = {
        "cell": body.get("cell"), "parties": body.get("parties", []),
        "round": 1, "max_rounds": 4, "moves": [],
        "status": "ACTIVE", "tick": world_state["tick"],
        "compromise": None
    }
    log_mission(f"⚔️ NEGOTIATION STARTED: {body['parties']} over cell {body['cell']}")
    return {"status": "negotiation_started"}

# ─── WebSocket ────────────────────────────────────────────────────────────────
@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    connected_clients.append(ws)
    try:
        while True:
            await ws.receive_text()  # Keep alive
    except WebSocketDisconnect:
        connected_clients.remove(ws)

@app.websocket("/drone-bus")
async def drone_bus(ws: WebSocket):
    await ws.accept()
    drone_connections.append(ws)
    try:
        while True:
            msg = await ws.receive_text()
            # Fan out to all other drone connections
            for other in drone_connections:
                if other != ws:
                    try:
                        await other.send_text(msg)
                    except Exception:
                        pass
    except WebSocketDisconnect:
        if ws in drone_connections:
            drone_connections.remove(ws)

async def broadcast_drone_message(sender_id: str, message: str):
    payload = json.dumps({"from": sender_id, "message": message,
                          "tick": world_state["tick"]})
    for ws in drone_connections:
        try:
            await ws.send_text(payload)
        except Exception:
            pass

# ─── Helpers ─────────────────────────────────────────────────────────────────
DIRECTION_DELTAS = {
    "N": (0, -1), "NE": (1, -1), "E": (1, 0), "SE": (1, 1),
    "S": (0, 1), "SW": (-1, 1), "W": (-1, 0), "NW": (-1, -1)
}

def direction_to_delta(direction: str):
    return DIRECTION_DELTAS.get(direction, (0, 0))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")
