import asyncio
import json
import time
import math
import random
from simulation.world_state import WorldState, init_world
from simulation.demo_engine import DEMO_SCRIPT
from simulation.gps_denied import GPSDeniedNavigator
from simulation.audit_log import AuditLog
from simulation.survivor_detection import SurvivorDetector
from simulation.trauma_map import generate_trauma_map

class SimulationEngine:
    DIRECTION_DELTAS = {
        "N":  (0, -1), "S":  (0,  1),
        "E":  (1,  0), "W":  (-1, 0),
        "NE": (1, -1), "NW": (-1,-1),
        "SE": (1,  1), "SW": (-1, 1)
    }

    def move_drone(self, drone, direction):
        if direction not in self.DIRECTION_DELTAS:
            return
        dx, dy = self.DIRECTION_DELTAS[direction]
        drone.x = max(0, min(79, drone.x + dx))
        drone.y = max(0, min(79, drone.y + dy))
        drone.trail.append((drone.x, drone.y))
        if len(drone.trail) > 20:
            drone.trail.pop(0)

    def __init__(self, broadcast_fn):
        self.state = init_world()
        self.broadcast = broadcast_fn
        self.running = False
        self.demo_mode = False
        self.tick_interval = 1.0
        self.speed_multiplier = 1.0

        # GPS navigators per drone
        self.gps_navigators = {
            "phantom": GPSDeniedNavigator("phantom"),
            "aegis":   GPSDeniedNavigator("aegis"),
            "hermes":  GPSDeniedNavigator("hermes"),
            "atlas":   GPSDeniedNavigator("atlas"),
        }

        # Audit log
        self.audit_log = AuditLog()

        # Survivor detector
        self.survivor_detector = SurvivorDetector()

        # Trauma map storage
        self.trauma_map = None

    async def start_demo(self):
        self.running = False
        await asyncio.sleep(0.1)
        self.state = init_world()
        self.demo_mode = True
        self.running = True
        self.state.tick = 0
        self.trauma_map = None
        # Reset GPS navigators
        for nav in self.gps_navigators.values():
            nav.__init__(nav.drone_id)
        asyncio.create_task(self._demo_loop())

    async def _demo_loop(self):
        try:
            while self.running and self.state.tick <= 90:
                tick = self.state.tick

                # Process scripted events for this tick
                if tick in DEMO_SCRIPT:
                    for event in DEMO_SCRIPT[tick]:
                        await self._process_event(event)

                # Autonomous drone movement every tick
                await self._update_drone_positions()

                # GPS navigation update
                self._update_gps()

                # Reveal terrain around drones
                self._reveal_terrain()

                # Update physics (fire spread, etc)
                self._update_physics()

                # Drain battery
                self._drain_batteries()

                # Broadcast state
                await self.broadcast(self._serialize_state())

                self.state.tick += 1
                await asyncio.sleep(self.tick_interval / self.speed_multiplier)
        finally:
            self.running = False
            print(f"[ENGINE] Demo loop ended at tick {self.state.tick}")

    def _update_gps(self):
        """Update GPS navigation status for each drone."""
        s = self.state
        for drone_id, drone in s.drones.items():
            if not drone.active:
                continue
            nav = self.gps_navigators.get(drone_id)
            if nav:
                drone.gps_status = nav.update(drone, s, s.tick)

    async def _process_event(self, event):
        e = event["event"]
        s = self.state

        if e == "drone_move":
            drone = s.drones.get(event["drone"])
            if drone:
                self.move_drone(drone, event["direction"])

        elif e == "reasoning_entry":
            entry = {
                "tick": s.tick,
                "drone": event["drone"],
                "role": s.drones[event["drone"]].role,
                "state": event["state"],
                "text": event["text"],
                "color": s.drones[event["drone"]].color
            }
            s.reasoning_log.append(entry)
            print(f"[REASONING] Tick {s.tick}: {event['drone']} - {event['text'][:50]}")
            s.drones[event["drone"]].emotional_state = event["state"]
            s.drones[event["drone"]].last_reasoning = event["text"]
            # Audit log
            self.audit_log.append(
                event["drone"], f"REASONING:{event['state']}",
                event["text"], s.tick,
                s.drones[event["drone"]].confidence
            )

        elif e == "survivor_signal":
            from simulation.world_state import SurvivorSignal
            sig = SurvivorSignal(
                id=event["id"],
                x=event["position"][0],
                y=event["position"][1],
                signal_type=event["signal_type"],
                strength=event["strength"],
                detected=True
            )
            s.survivors[event["id"]] = sig
            s.grid[event["position"][1]][event["position"][0]]["survivor"] = {
                "detected": True, "confirmed": False,
                "strength": event["strength"],
                "id": event["id"],
                "signal_strength": event["strength"]
            }
            s.events.append({
                "type": "SURVIVOR_DETECTED",
                "tick": s.tick,
                "position": event["position"],
                "id": event["id"]
            })
            self.audit_log.append(
                event.get("detected_by", "phantom"),
                "SURVIVOR_DETECTED",
                f"Signal at {event['position']} strength {event['strength']}",
                s.tick, event["strength"]
            )

        elif e == "survivor_confirmed":
            sid = event["id"]
            if sid in s.survivors:
                s.survivors[sid].confirmed = True
                s.survivors[sid].confirmed_by = event["confirmed_by"]
                pos = event["position"]
                s.grid[pos[1]][pos[0]]["survivor"] = {
                    "detected": True,
                    "confirmed": True,
                    "confidence": event["confidence"]
                }
                # Generate trauma map
                tmap = generate_trauma_map(pos, s.grid, s.drones, event["confidence"])
                tmap["generation_tick"] = s.tick
                self.trauma_map = tmap
            s.events.append({
                "type": "SURVIVOR_CONFIRMED",
                "tick": s.tick,
                "position": event["position"],
                "confidence": event["confidence"]
            })
            self.audit_log.append(
                str(event["confirmed_by"][0]) if event.get("confirmed_by") else "atlas",
                "SURVIVOR_CONFIRMED",
                f"Confirmed at {event['position']} conf={event['confidence']}",
                s.tick, event["confidence"]
            )

        elif e == "negotiation_start":
            s.active_negotiation = {
                "parties": event["parties"],
                "subject": event["subject"],
                "round": 1,
                "rounds": [{
                    "round": 1,
                    "phantom": event.get("phantom_position", ""),
                    "atlas": event.get("atlas_position", "")
                }],
                "status": "ACTIVE",
                "compromise": None
            }
            s.events.append({"type": "NEGOTIATION_START", "tick": s.tick})

        elif e == "negotiation_round":
            if s.active_negotiation:
                s.active_negotiation["round"] = event["round"]
                s.active_negotiation["rounds"].append({
                    "round": event["round"],
                    "phantom": event.get("phantom", ""),
                    "atlas": event.get("atlas", "")
                })

        elif e == "negotiation_compromise":
            if s.active_negotiation:
                s.active_negotiation["compromise"] = event["action"]
                s.active_negotiation["status"] = "RESOLVED"
            s.events.append({
                "type": "NEGOTIATION_RESOLVED",
                "tick": s.tick,
                "compromise": event["action"]
            })
            self.audit_log.append("phantom", "NEGOTIATION_COMPROMISE", event["action"], s.tick)

        elif e == "refusal":
            s.active_refusal = {
                "drone": event["drone"],
                "directive": event["directive"],
                "reason": event["reason"],
                "alternative": event["alternative"],
                "tick": s.tick,
                "status": "ACTIVE"
            }
            s.drones[event["drone"]].emotional_state = "PROTESTING"
            s.events.append({"type": "REFUSAL", "tick": s.tick, "drone": event["drone"]})
            s.threat_level = max(s.threat_level, 2)
            self.audit_log.append(
                event["drone"], "REFUSAL",
                f"Refused: {event['directive'][:60]}",
                s.tick, 0.87
            )

        elif e == "vote_start":
            s.active_vote = {
                "subject": event["subject"],
                "duration": event["duration_ticks"],
                "votes": {},
                "status": "ACTIVE",
                "start_tick": s.tick
            }

        elif e == "vote_cast":
            if s.active_vote:
                s.active_vote["votes"][event["drone"]] = {
                    "vote": event["vote"],
                    "reason": event.get("reason", "")
                }
            self.audit_log.append(
                event["drone"], f"VOTE:{event['vote']}",
                event.get("reason", ""), s.tick
            )

        elif e == "vote_result":
            if s.active_vote:
                s.active_vote["status"] = "RESOLVED"
                s.active_vote["outcome"] = event["outcome"]
                s.active_vote["tally"] = event["tally"]
            if s.active_refusal:
                s.active_refusal["status"] = "UPHELD"
            self.audit_log.append("swarm", f"VOTE_RESULT:{event['outcome']}", str(event["tally"]), s.tick)

        elif e == "last_breath":
            drone_name = event["drone"]
            s.last_breath_active = True
            s.last_breath_drone = drone_name
            for h in event["hypotheses"]:
                s.hypotheses.append({
                    "claim": h["claim"],
                    "confidence": h["confidence"],
                    "assigned_to": h["assigned_to"],
                    "origin": drone_name,
                    "tick": s.tick,
                    "status": "INHERITED",
                    "resolved": False
                })
            s.events.append({
                "type": "LAST_BREATH",
                "tick": s.tick,
                "drone": drone_name,
                "hypotheses": event["hypotheses"],
                "farewell": event["farewell"]
            })
            self.audit_log.append(
                drone_name, "LAST_BREATH",
                event["farewell"], s.tick, 1.0
            )

        elif e == "drone_offline":
            drone = event["drone"]
            s.drones[drone].active = False
            s.drones[drone].battery = 0
            s.last_breath_active = False
            s.events.append({"type": "DRONE_OFFLINE", "tick": s.tick, "drone": drone})
            self.audit_log.append(drone, "DRONE_OFFLINE", "Battery depleted", s.tick, 0.0)

        elif e == "battery_critical":
            s.drones[event["drone"]].battery = event["level"]
            s.threat_level = max(s.threat_level, 2)

        elif e == "fire_spawn":
            pos = event["position"]
            s.grid[pos[1]][pos[0]]["type"] = "fire"
            s.grid[pos[1]][pos[0]]["fire_intensity"] = event["intensity"]
            s.threat_level = max(s.threat_level, 1)

        elif e == "adversary_inject":
            s.events.append({
                "type": "ADVERSARY_CHALLENGE",
                "tick": s.tick,
                "challenge_type": event["type"],
                "description": event["description"]
            })
            s.threat_level = 3
            self.audit_log.append("adversary", "ADVERSARY_INJECT", event["description"], s.tick)

        elif e == "twin_tracking":
            s.events.append({
                "type": "TWIN_TRACKING",
                "tick": s.tick,
                "future": event["future"],
                "label": event["label"]
            })

        elif e == "mission_complete":
            s.mission_complete = True
            s.events.append({
                "type": "MISSION_COMPLETE",
                "tick": s.tick,
                **{k: v for k, v in event.items() if k != "event"}
            })
            self.audit_log.append("swarm", "MISSION_COMPLETE", str(event), s.tick)

        elif e in ("start", "human_command", "terrain_reveal_burst", "trauma_map"):
            pass  # handled or informational

    async def _update_drone_positions(self):
        s = self.state
        tick = s.tick

        move_patterns = {
            "phantom": ["NW", "N", "NW", "W", "NW"],
            "aegis":   ["NE", "E", "NE", "E", "E"],
            "atlas":   ["SW", "S", "SW", "W", "SW"],
            "hermes":  ["SE", "E", "SE", "S", "SE"]
        }

        for drone_id, drone in s.drones.items():
            if not drone.active:
                continue

            # Convergence override during scripted moments
            if tick >= 33 and tick <= 38 and drone_id in ["phantom", "atlas"]:
                tx, ty = 24, 31
                dx = 1 if tx > drone.x else -1 if tx < drone.x else 0
                dy = 1 if ty > drone.y else -1 if ty < drone.y else 0
                drone.x = max(0, min(79, drone.x + dx))
                drone.y = max(0, min(79, drone.y + dy))
                drone.trail.append((drone.x, drone.y))
                if len(drone.trail) > 20:
                    drone.trail.pop(0)
            else:
                pattern = move_patterns.get(drone_id, [])
                if pattern:
                    step = pattern[tick % len(pattern)]
                    self.move_drone(drone, step)

    def _reveal_terrain(self):
        s = self.state
        scan_radius = 8
        for drone in s.drones.values():
            if not drone.active:
                continue
            for dy in range(-scan_radius, scan_radius + 1):
                for dx in range(-scan_radius, scan_radius + 1):
                    if dx * dx + dy * dy > scan_radius * scan_radius:
                        continue
                    nx, ny = drone.x + dx, drone.y + dy
                    if 0 <= nx < 80 and 0 <= ny < 80:
                        s.grid[ny][nx]["discovered"] = True

    def _update_physics(self):
        s = self.state
        if s.tick % 5 != 0:
            return
        fire_cells = [(x, y) for y in range(80) for x in range(80)
                      if s.grid[y][x]["type"] == "fire"]
        for fx, fy in fire_cells:
            for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
                nx, ny = fx + dx, fy + dy
                if 0 <= nx < 80 and 0 <= ny < 80:
                    cell = s.grid[ny][nx]
                    if cell["type"] in ["road", "rubble", "open", "building"]:
                        if random.random() < 0.15:
                            cell["type"] = "fire"
                            cell["fire_intensity"] = 0.4

    def _drain_batteries(self):
        s = self.state
        for drone in s.drones.values():
            if not drone.active:
                continue
            rate = 0.8 if drone.id == "hermes" else 0.2
            cell = s.grid[drone.y][drone.x]
            if cell["type"] in ["fire", "flood"]:
                rate *= 2
            drone.battery = max(0, drone.battery - rate)

    def _serialize_state(self) -> str:
        s = self.state
        return json.dumps({
            "tick": s.tick,
            "grid": s.grid,
            "drones": {
                k: {
                    "id": v.id,
                    "name": v.name,
                    "role": v.role,
                    "x": v.x,
                    "y": v.y,
                    "battery": round(v.battery, 1),
                    "emotional_state": v.emotional_state,
                    "last_reasoning": v.last_reasoning,
                    "confidence": v.confidence,
                    "active": v.active,
                    "color": v.color,
                    "trail": v.trail[-10:],
                    "gps_status": getattr(v, "gps_status", None),
                } for k, v in s.drones.items()
            },
            "survivors": {
                k: {"id": v.id, "x": v.x, "y": v.y,
                    "detected": v.detected, "confirmed": v.confirmed,
                    "strength": v.strength}
                for k, v in s.survivors.items()
            },
            "reasoning_log": s.reasoning_log[-20:],
            "events": s.events[-10:],
            "hypotheses": s.hypotheses,
            "active_negotiation": s.active_negotiation,
            "active_vote": s.active_vote,
            "active_refusal": s.active_refusal,
            "last_breath_active": s.last_breath_active,
            "last_breath_drone": s.last_breath_drone,
            "threat_level": s.threat_level,
            "mission_complete": s.mission_complete,
            "trauma_map": self.trauma_map,
        })

    async def handle_command(self, text: str):
        dangerous_keywords = ["all drones", "sector 0", "immediately", "everywhere"]
        is_dangerous = any(k in text.lower() for k in dangerous_keywords)

        if is_dangerous:
            await self._process_event({
                "event": "refusal",
                "drone": "aegis",
                "directive": text,
                "reason": "Command analysis indicates high mission risk. Structural data contradicts directive.",
                "alternative": "Recommend maintaining current formation and reassessing.",
                "triggers_vote": True
            })
            await self._process_event({
                "event": "reasoning_entry",
                "drone": "aegis",
                "state": "PROTESTING",
                "text": f'Directive "{text}" rejected. Evidence-based refusal. Swarm vote initiated.'
            })
        else:
            await self._process_event({
                "event": "reasoning_entry",
                "drone": "hermes",
                "state": "SEARCHING",
                "text": f'Commander directive received: "{text}". Synthesizing and distributing to swarm.'
            })

        # Immediately broadcast the state update so the UI reflects the manual command instantly
        # (especially important if the simulation loop isn't currently ticking)
        if self.broadcast:
            await self.broadcast(self._serialize_state())
