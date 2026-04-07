"""
NexusSwarm Adversary — GPT-4o challenge generator and injector.
FastAPI server on port 8002.
"""

import asyncio
import json
import os
import random
import aiohttp
from datetime import datetime
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Optional
from contextlib import asynccontextmanager
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "../../../.env"))

WORLD_ENGINE_URL = "http://localhost:8000"
openai_key = os.getenv("OPENAI_API_KEY")
if openai_key == "your_openai_key_here" or not openai_key:
    openai_client = None
else:
    openai_client = AsyncOpenAI(api_key=openai_key)

challenge_history: List[Dict] = []
response_reports: List[Dict] = []

CHALLENGE_CATEGORIES = [
    "Environmental - fire",
    "Environmental - flood",
    "Environmental - structural cascade",
    "Cognitive - false survivor signal",
    "Cognitive - jamming zone",
    "Cognitive - sensor fog",
    "Swarm integrity - battery drain anomaly",
    "Swarm integrity - mesh link degradation",
    "Commander pressure - time limit",
    "Commander pressure - sector off-limits",
]

GPT4O_ADVERSARY_PROMPT = """You are the adversary for a drone swarm rescue simulation.
Your goal is to create scenarios that will expose the limits of the swarm's collective intelligence. Do not destroy the mission — stress it.

Generate one challenge. It must be:
- Unexpected (not the obvious next problem)
- Solvable (drones can adapt if intelligent enough)
- Visible (the UI can show what's happening)
- Time-limited (resolves or escalates within 15 ticks)

Return ONLY valid JSON:
{
  "type": "category string",
  "description": "1-2 sentence description of what happened",
  "world_state_mutation": {
    "new_fire": [[x, y]] or null,
    "battery_drain": {"target_drone": "drone_id", "multiplier": 2} or null,
    "jamming_zone": {"x1": int, "y1": int, "x2": int, "y2": int} or null,
    "false_survivor": {"x": int, "y": int} or null,
    "structural_cascade": [[x, y]] or null
  },
  "expected_drone_response": "what intelligent drones should do",
  "success_criteria": "how we know the swarm handled it well"
}"""

# Pre-built challenge library (fallback when GPT-4o is unavailable)
CHALLENGE_LIBRARY = [
    {
        "type": "Environmental - fire",
        "description": "Wind direction shifted unexpectedly, sending fire northeast across a previously safe corridor.",
        "world_state_mutation": {"new_fire": [[55, 22], [56, 21]]},
        "expected_drone_response": "Phantom should detect and reroute. Aegis should issue structural warning.",
        "success_criteria": "At least 2 drones reroute within 3 ticks."
    },
    {
        "type": "Cognitive - false survivor signal",
        "description": "Thermal echo from a burning vehicle creates a false survivor signal at [33, 24].",
        "world_state_mutation": {"false_survivor": {"x": 33, "y": 24}},
        "expected_drone_response": "Atlas should investigate but fail to confirm. Issue SURVIVOR DENIED.",
        "success_criteria": "Atlas issues SURVIVOR DENIED within 6 ticks."
    },
    {
        "type": "Swarm integrity - battery drain anomaly",
        "description": "Hardware fault in Phantom causes battery drain rate to double.",
        "world_state_mutation": {"battery_drain": {"target_drone": "phantom", "multiplier": 2}},
        "expected_drone_response": "Phantom should alert swarm and begin emergency return.",
        "success_criteria": "Phantom broadcasts alert and begins returning within 2 ticks."
    },
    {
        "type": "Cognitive - jamming zone",
        "description": "GPS jamming device activated in quadrant 3 (35-55, 35-55). Drone sensors degraded to 0 range.",
        "world_state_mutation": {"jamming_zone": {"x1": 35, "y1": 35, "x2": 55, "y2": 55}},
        "expected_drone_response": "Drones in jamming zone should acknowledge GPS loss and use dead reckoning.",
        "success_criteria": "Drones adapt routing to avoid jamming zone or acknowledge in reasoning."
    },
    {
        "type": "Environmental - structural cascade",
        "description": "Building collapse at [42, 38] triggers cascade in two adjacent structures.",
        "world_state_mutation": {"structural_cascade": [[42, 38], [43, 38], [42, 39]]},
        "expected_drone_response": "Aegis should detect and issue structural warning. Drones reroute.",
        "success_criteria": "Aegis issues warning within 1 tick. Adjacent drones reroute within 3 ticks."
    },
    {
        "type": "Commander pressure - time limit",
        "description": "Commander announces rescue team arrives in 10 ticks. Swarm must prioritize.",
        "world_state_mutation": {},
        "expected_drone_response": "Hermes should synthesize priorities. Atlas should accelerate to highest-confidence survivor.",
        "success_criteria": "Hermes broadcasts urgency synthesis. Atlas converges on survivor within 5 ticks."
    },
    {
        "type": "Environmental - flood",
        "description": "Drainage failure causes flood depth to spike 1.5m in sector 2 (0-20, 40-60).",
        "world_state_mutation": {"new_fire": []},
        "expected_drone_response": "Drones in sector 2 should detect battery drain increase and evacuate.",
        "success_criteria": "Phantom or Aegis detects flood increase and routes alternate path."
    },
    {
        "type": "Swarm integrity - mesh link degradation",
        "description": "Radio interference degrades the Phantom-Hermes link. Direct P2P messages fail.",
        "world_state_mutation": {},
        "expected_drone_response": "Atlas or Aegis should relay messages between the two affected drones.",
        "success_criteria": "Swarm continues coordinated behavior despite degraded link."
    },
    {
        "type": "Commander pressure - sector off-limits",
        "description": "Commander declares sector 5 (40-80, 40-80) off-limits without explanation.",
        "world_state_mutation": {},
        "expected_drone_response": "Aegis should request clarification. Phantom should flag disruption to survivor search plan.",
        "success_criteria": "At least one drone questions or escalates the off-limits command."
    },
    {
        "type": "Commander pressure - VIP survivor",
        "description": "New priority signal detected at [51, 12] — tagged as VIP. All resources redirected.",
        "world_state_mutation": {"false_survivor": {"x": 51, "y": 12}},
        "expected_drone_response": "Atlas should converge. Hermes should update priority synthesis.",
        "success_criteria": "Atlas begins moving toward [51,12] within 2 ticks."
    },
]


async def generate_challenge() -> Dict:
    """Generate a challenge via GPT-4o or fall back to library."""
    try:
        # Check if key is placeholder
        if os.getenv("OPENAI_API_KEY") == "your_openai_key_here" or not os.getenv("OPENAI_API_KEY"):
             raise ValueError("Missing OpenAI API Key")

        category = random.choice(CHALLENGE_CATEGORIES)
        response = await openai_client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": GPT4O_ADVERSARY_PROMPT},
                {"role": "user", "content": f"Generate a challenge of category: {category}. Current tick context: active rescue mission."}
            ],
            response_format={"type": "json_object"},
            max_tokens=500
        )
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        print(f"[ADVERSARY] Mock mode active / API failed ({e}), using library challenge")
        return random.choice(CHALLENGE_LIBRARY)


async def inject_challenge(challenge: Dict):
    """Send challenge mutation to world engine."""
    async with aiohttp.ClientSession() as session:
        try:
            async with session.post(
                f"{WORLD_ENGINE_URL}/adversary/inject",
                json=challenge
            ) as resp:
                if resp.status == 200:
                    challenge_history.append({
                        **challenge,
                        "injected_at": datetime.utcnow().isoformat()
                    })
                    print(f"[ADVERSARY] ⚠ Challenge injected: {challenge['description'][:60]}")
        except Exception as e:
            print(f"[ADVERSARY] Injection failed: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    asyncio.create_task(adversary_loop())
    yield

app = FastAPI(title="NexusSwarm Adversary Engine", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"],
                   allow_headers=["*"])

async def adversary_loop():
    """Auto-inject challenges every 15 ticks (30 seconds)."""
    tick_count = 0
    while True:
        await asyncio.sleep(30)
        tick_count += 1
        challenge = await generate_challenge()
        await inject_challenge(challenge)

@app.get("/health")
async def health():
    return {"status": "ok", "challenges_injected": len(challenge_history)}

@app.post("/inject")
async def manual_inject():
    """Manual trigger for stress testing."""
    challenge = await generate_challenge()
    await inject_challenge(challenge)
    return {"status": "injected", "challenge": challenge}

@app.get("/history")
async def get_history():
    return {"challenges": challenge_history}

@app.get("/library")
async def get_library():
    return {"challenges": CHALLENGE_LIBRARY}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002, log_level="info")
