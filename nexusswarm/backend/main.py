from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import asyncio, json

app = FastAPI()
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

from fastapi import Request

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
    return {"status": "ok"}
