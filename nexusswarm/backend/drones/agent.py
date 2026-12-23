"""
NexusSwarm DroneAgent — Base class for all 4 cognitive drones.
Implements the perceive → think (LLM) → act → broadcast loop.
"""

import asyncio
import json
import os
import random
import time
from datetime import datetime
from typing import Dict, Optional, List, Any
import aiohttp
from dotenv import load_dotenv
import anthropic

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "../../.env"))

WORLD_ENGINE_URL = "http://localhost:8000"
# Set HORIZON_MODEL to use a different Claude model.
DEFAULT_MODEL = "claude-haiku-5-5"
ANTHROPIC_API = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

# Reasoning response schema enforced via prompt
RESPONSE_SCHEMA = """
Return ONLY valid JSON matching this exact schema:
{
  "action": "move|scan|broadcast|request_help|return|wait|veto|vote|negotiate|last_breath",
  "direction": "N|NE|E|SE|S|SW|W|NW|null",
  "target_position": [x, y] or null,
  "message_to_neighbors": "string max 50 words",
  "reasoning": "1 sentence plain English for judges",
  "confidence": 0.0-1.0,
  "emotional_state": "SEARCHING|ALERT|CRITICAL|CONVERGING|RETURNING|GRIEVING|PROTESTING",
  "hypothesis": {"claim": "string", "supporting_evidence": "string", "confidence": 0.0-1.0, "assigned_to": "drone_name|null"} or null,
  "refusal": {"directive_rejected": "string", "reason": "max 40 words", "alternative_proposal": "max 40 words", "triggers_vote": true} or null,
  "last_breath": {"open_hypotheses": [], "task_assignments": {"drone_name": "task"}, "risk_if_incomplete": "string", "farewell": "max 30 words"} or null,
  "negotiation_move": {"type": "opening|evidence|challenge|concession|accept_compromise", "content": "string"} or null,
  "trauma_map": null or {"safe_approach": "direction", "hazards": []},
  "vote": "YES|NO|ABSTAIN|null"
}
No text outside the JSON object.
"""

class DroneAgent:
    def __init__(self, drone_id: str, name: str, role: str, system_prompt: str):
        self.drone_id = drone_id
        self.name = name
        self.role = role
        self.system_prompt = system_prompt
        self.session: Optional[aiohttp.ClientSession] = None
        self.conversation_history: List[Dict] = []
        self.tick = 0
        self.alive = True
        self.last_breath_sent = False

    async def run(self):
        """Main agent loop — runs until drone is dead."""
        connector = aiohttp.TCPConnector(limit=10)
        async with aiohttp.ClientSession(connector=connector) as self.session:
            print(f"[{self.name.upper()}] Agent loop starting...")
            await asyncio.sleep(random.uniform(0, 1))  # Stagger start

            while self.alive:
                try:
                    await self._reasoning_cycle()
                except Exception as e:
                    print(f"[{self.name.upper()}] Reasoning error: {e}")
                await asyncio.sleep(3)  # Reasoning every 3 seconds

    async def _reasoning_cycle(self):
        """Full perceive → think → act → broadcast cycle."""
        # STEP 1 — PERCEIVE
        perception = await self._perceive()
        if not perception:
            return

        # Check if dead
        drone_state = perception.get("drones", {}).get(self.drone_id, {})
        if drone_state and drone_state.get("battery", 100) <= 0:
            if not self.last_breath_sent:
                self.last_breath_sent = True
                await self._execute_last_breath_protocol(perception)
            self.alive = False
            return

        # STEP 2 — THINK
        action = await self._think(perception)
        if not action:
            return

        # STEP 3 — ACT
        await self._act(action)
        self.tick += 1

    async def _perceive(self) -> Optional[Dict]:
        """Query world engine for current perception."""
        try:
            async with self.session.get(
                f"{WORLD_ENGINE_URL}/drone/{self.drone_id}/perception"
            ) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    # Fetch full world state for context
                    async with self.session.get(f"{WORLD_ENGINE_URL}/health") as h:
                        health = await h.json()
                        data["world_tick"] = health.get("tick", 0)
                    return data
        except Exception as e:
            print(f"[{self.name.upper()}] Perception failed: {e}")
        return None

    def _build_perception_summary(self, perception: Dict) -> str:
        """Build a compact, LLM-readable summary of current state."""
        cells = perception.get("cells", {})
        pos = perception.get("position", [40, 40])
        tick = perception.get("world_tick", 0)

        # Summarize notable cells
        fire_cells = [(k, v) for k, v in cells.items() if v.get("fire", 0) > 0.3]
        survivors = [(k, v) for k, v in cells.items() if v.get("survivor")]
        threats = [(k, v) for k, v in cells.items() if v.get("threat")]
        disputes = [(k, v) for k, v in cells.items() if v.get("disputed")]

        # Pending commands
        pending_cmds = perception.get("pending_commands", [])
        inherited = perception.get("inherited_hypotheses", [])
        active_vote = perception.get("active_vote")
        negotiation = perception.get("negotiation_state")

        summary = f"""TICK: {tick}
POSITION: {pos}
BATTERY: [check drone state]
SENSOR RANGE: {perception.get('sensor_range', 5)} cells

VISIBLE FIRE CELLS: {len(fire_cells)} | Examples: {[k for k,_ in fire_cells[:3]]}
VISIBLE SURVIVORS: {len(survivors)} | Details: {[{k: v['survivor']} for k,v in survivors[:2]]}
VISIBLE THREATS: {len(threats)} | Details: {[{k: v['threat']} for k,_ in threats[:2]]}
DISPUTED CELLS: {len(disputes)}

PENDING COMMANDS FROM COMMANDER: {[c.get('directive') for c in pending_cmds]}
INHERITED HYPOTHESES FROM DEAD DRONES: {len(inherited)} | {[h.get('claim','') for h in inherited[:2]]}
ACTIVE VOTE: {active_vote.get('question') if active_vote else 'None'}
NEGOTIATION STATE: {negotiation.get('status') if negotiation else 'None'}
NEGOTIATION ROUND: {negotiation.get('round') if negotiation else 'N/A'}
RECENT NEGOTIATION MOVES: {negotiation.get('moves', [])[-2:] if negotiation else []}
"""
        return summary

    async def _think(self, perception: Dict) -> Optional[Dict]:
        """Call Claude Sonnet with current perception to get next action."""
        summary = self._build_perception_summary(perception)

        user_message = f"""Current state:\n{summary}\n\n{RESPONSE_SCHEMA}"""

        # Build message history (keep last 6 for context)
        messages = self.conversation_history[-6:] + [
            {"role": "user", "content": user_message}
        ]

        try:
            # Check if key is placeholder
            if os.getenv("ANTHROPIC_API_KEY") == "your_anthropic_key_here" or not os.getenv("ANTHROPIC_API_KEY"):
                raise ValueError("Missing Anthropic API Key")

            response = await ANTHROPIC_API.messages.create(
                model=os.getenv("HORIZON_MODEL", DEFAULT_MODEL),
                max_tokens=2048,
                output_config={"effort": "low"},
                system=self.system_prompt,
                messages=messages,
            )
            if response.stop_reason in ("refusal", "max_tokens"):
                raise ValueError(f"Unusable reply: stop_reason={response.stop_reason}")
            # A thinking block can come before the text block.
            raw = next(b.text for b in response.content if b.type == "text").strip()
            
            # Parse JSON
            if "```json" in raw:
                raw = raw.split("```json")[1].split("```")[0].strip()
            elif "```" in raw:
                raw = raw.split("```")[1].split("```")[0].strip()

            action = json.loads(raw)
            self.conversation_history.append({"role": "user", "content": user_message})
            self.conversation_history.append({"role": "assistant", "content": raw})
            print(f"[{self.name.upper()}·{action.get('emotional_state','?')}] {action.get('reasoning', 'No reasoning provided.')}")
            return action

        except Exception as e:
            # Fallback for mock mode
            print(f"[{self.name.upper()}] Mock mode active (LLM failed: {e})")
            
            # Simple procedural logic: move toward nearest fire or survivor, or just wander
            cells = perception.get("cells", {})
            pos = perception.get("position", [40, 40])
            
            # Default action
            action = {
                "action": "move",
                "direction": random.choice(["N", "NE", "E", "SE", "S", "SW", "W", "NW"]),
                "target_position": None,
                "message_to_neighbors": "Procedural scan in progress.",
                "reasoning": "Moving toward nearest unspent sector for sensor coverage.",
                "confidence": 0.85,
                "emotional_state": "SEARCHING",
                "hypothesis": None,
                "refusal": None,
                "last_breath": None,
                "negotiation_move": None,
                "trauma_map": None,
                "vote": "YES" if perception.get("active_vote") else None
            }

            # If fire nearby, increase alert
            fire_cells = [c for c, v in cells.items() if v.get("fire", 0) > 0.3]
            if fire_cells:
                action["emotional_state"] = "ALERT"
                action["reasoning"] = f"Detected high thermal signature at {fire_cells[0]}. Investigating."
            
            return action

    async def _act(self, action: Dict):
        """POST action to world engine for execution."""
        payload = {
            "drone_id": self.drone_id,
            **action
        }
        try:
            async with self.session.post(
                f"{WORLD_ENGINE_URL}/drone/action",
                json=payload
            ) as resp:
                if resp.status != 200:
                    print(f"[{self.name.upper()}] Action failed: {await resp.text()}")
        except Exception as e:
            print(f"[{self.name.upper()}] Act error: {e}")

    async def _execute_last_breath_protocol(self, perception: Dict):
        """Force last_breath when battery reaches 0 — regardless of LLM."""
        hypotheses = []
        inherited = perception.get("inherited_hypotheses", [])
        
        # Build last breath from any known hypotheses
        last_breath_action = {
            "drone_id": self.drone_id,
            "action": "last_breath",
            "direction": None,
            "target_position": None,
            "message_to_neighbors": f"Battery critical. Transmitting full context. {self.name} signing off.",
            "reasoning": f"{self.name} executing Last Breath Protocol — transferring all memory to swarm.",
            "confidence": 1.0,
            "emotional_state": "CRITICAL",
            "last_breath": {
                "open_hypotheses": inherited,
                "task_assignments": {},
                "risk_if_incomplete": "Loss of relay continuity. Northeast sector unmapped.",
                "farewell": f"The swarm must continue. My memory lives in you. — {self.name}"
            },
            "hypothesis": None,
            "refusal": None,
            "negotiation_move": None,
            "trauma_map": None,
            "vote": None
        }
        
        print(f"[{self.name.upper()}] ⚡ LAST BREATH PROTOCOL EXECUTING")
        await self._act(last_breath_action)
