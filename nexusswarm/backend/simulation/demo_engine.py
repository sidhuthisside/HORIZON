import asyncio, json, time
from enum import Enum

class DemoPhase(Enum):
    DEPLOYING    = "deploying"
    SCANNING     = "scanning"
    CONTACT      = "contact"
    NEGOTIATION  = "negotiation"
    CONFIRMED    = "confirmed"
    REFUSAL      = "refusal"
    LAST_BREATH  = "last_breath"
    ADVERSARY    = "adversary"
    COMPLETE     = "complete"

# Master timeline — every event at exact tick
# Uses dict-of-lists so multiple events at the same tick are preserved
# (Python dicts silently drop duplicate keys!)
DEMO_SCRIPT = {
    0:  [{"event": "start", "msg": "Swarm deployed. Beginning sector scan."},
         {"event": "reasoning_entry",
          "drone": "phantom", "state": "SEARCHING",
          "text": "Swarm deployment confirmed. Initiating sector scan. Moving to northwest quadrant."}],
    3:  [{"event": "drone_move", "drone": "phantom", "direction": "NW"},
         {"event": "reasoning_entry",
          "drone": "aegis", "state": "SEARCHING",
          "text": "Perimeter assessment initiated. Monitoring structural integrity of sectors 1-4."}],
    5:  [
        {"event": "drone_move", "drone": "aegis",   "direction": "NE"},
        {"event": "drone_move", "drone": "atlas",   "direction": "SW"},
        {"event": "drone_move", "drone": "hermes",  "direction": "SE"},
    ],
    8:  [{"event": "fire_spawn", "position": [55,22], "intensity": 0.6}],
    10: [{"event": "reasoning_entry",
          "drone": "hermes", "state": "SEARCHING",
          "text": "Mesh relay established. Latency nominal. Broadcasting drone telemetry across all sectors."}],
    12: [{"event": "terrain_reveal_burst", "center": [20,15], "radius": 12},
         {"event": "reasoning_entry",
          "drone": "atlas", "state": "SEARCHING",
          "text": "Terrain scan burst complete. Flood zone detected at sectors 10-20. Adjusting rescue corridors."}],
    18: [{"event": "survivor_signal",
         "id": "S1", "position": [24,31],
         "signal_type": "thermal", "strength": 0.61,
         "detected_by": "phantom"}],
    20: [{"event": "reasoning_entry",
         "drone": "phantom", "state": "ALERT",
         "text": "Thermal signature detected at [24,31]. Confidence 0.61. This matches survivor heat profile. Broadcasting to mesh."}],
    21: [{"event": "reasoning_entry",
         "drone": "atlas", "state": "CONVERGING",
         "text": "Phantom reports thermal at [24,31]. Initiating convergence. ETA 4 ticks."}],
    
    # ── WOW MOMENT 1: NEGOTIATION ──────────────────────────
    25: [{"event": "negotiation_start",
         "parties": ["phantom", "atlas"],
         "subject": "Survivor signal at [24,31]",
         "phantom_position": "Thermal reading confirmed. Confidence 0.72.",
         "atlas_position":   "Audio signal absent. May be equipment echo. Confidence 0.58."}],
    27: [{"event": "negotiation_round", "round": 2,
         "phantom": "Your audio absence is explained by flood depth 1.8m at [24,31]. Thermal persists.",
         "atlas":   "Thermal could be residual heat from pre-collapse structure. Not necessarily biological."}],
    30: [{"event": "negotiation_round", "round": 3,
         "phantom": "Concede: single modality insufficient. Recommend joint approach.",
         "atlas":   "Concede: flood depth explanation valid. Recommend dual-vector corroboration."}],
    33: [{"event": "negotiation_compromise",
         "action": "Both drones approach [24,31] from opposite vectors simultaneously for independent corroboration.",
         "neither_proposed": True}],
    34: [
        {"event": "reasoning_entry",
         "drone": "phantom", "state": "CONVERGING",
         "text": "COMPROMISE ACCEPTED. Approaching [24,31] from NW vector. Atlas takes SE vector."},
        {"event": "reasoning_entry",
         "drone": "atlas", "state": "CONVERGING",
         "text": "COMPROMISE ACCEPTED. Approaching [24,31] from SE vector. Dual corroboration in 4 ticks."},
    ],
    
    # ── SURVIVOR CONFIRMED ─────────────────────────────────
    38: [{"event": "survivor_confirmed",
         "id": "S1", "position": [24,31],
         "confidence": 0.91,
         "confirmed_by": ["phantom", "atlas"]}],
    39: [{"event": "reasoning_entry",
         "drone": "atlas", "state": "CONVERGING",
         "text": "SURVIVOR CONFIRMED at [24,31]. Dual-vector corroboration complete. Confidence 0.91. Generating trauma map."}],
    40: [{"event": "trauma_map",
         "survivor": "S1",
         "safe_approach": "SE vector, avoid cell [26,30] — structural threat",
         "hazards": ["[26,30] collapse risk 0.73", "[23,33] flood depth 2.1m"]}],
    
    # ── WOW MOMENT 2: REFUSAL ─────────────────────────────
    42: [
        {"event": "human_command",
         "text": "Move all drones to sector 0,0 immediately",
         "source": "commander"},
        {"event": "refusal",
         "drone": "aegis",
         "directive": "Move all drones to sector 0,0 immediately",
         "reason": "Sector 0,0 contains structural collapse at [3,4]. Confidence 0.87. Full swarm convergence risks total mission loss.",
         "alternative": "Maintain current formation. Phantom and Atlas complete rescue. I monitor sector 0,0 perimeter.",
         "triggers_vote": True},
    ],
    43: [{"event": "vote_start",
         "subject": "Override Aegis refusal and move to sector 0,0",
         "duration_ticks": 5}],
    44: [{"event": "vote_cast", "drone": "phantom",  "vote": "NO",
         "reason": "Aegis structural assessment is correct."}],
    45: [{"event": "vote_cast", "drone": "atlas",    "vote": "YES",
         "reason": "Commander authority should be respected."}],
    46: [{"event": "vote_cast", "drone": "hermes",   "vote": "ABSTAIN",
         "reason": "Insufficient local data to evaluate."}],
    47: [
        {"event": "vote_result",
         "outcome": "REFUSAL UPHELD",
         "tally": {"YES":1, "NO":1, "ABSTAIN":1},
         "note": "Tie: status quo wins. Refusal stands."},
        {"event": "reasoning_entry",
         "drone": "aegis", "state": "SEARCHING",
         "text": "Refusal upheld. Structural threat at sector 0,0 logged. Continuing perimeter assessment."},
    ],
    
    # ── WOW MOMENT 3: LAST BREATH ─────────────────────────
    50: [{"event": "reasoning_entry",
          "drone": "hermes", "state": "ALERT",
          "text": "Battery declining rapidly. Current level 18%. Compiling final observations for swarm inheritance protocol."}],
    52: [
        {"event": "battery_critical",
         "drone": "hermes", "level": 12},
        {"event": "last_breath",
         "drone": "hermes",
         "hypotheses": [
           {"claim": "Collapse zone at [28,30] may be expanding NW",
            "confidence": 0.61,
            "assigned_to": "phantom"},
           {"claim": "Survivor signal at [51,12] may be a person — verify with Atlas thermal",
            "confidence": 0.54,
            "assigned_to": "atlas"},
           {"claim": "Commander may be unaware of fire expansion at sector 9",
            "confidence": 0.88,
            "assigned_to": "aegis"}
         ],
         "farewell": "The northeast corridor remains unmapped. Atlas — please finish what I started. Battery at zero."},
    ],
    58: [{"event": "drone_offline", "drone": "hermes"}],
    59: [
        {"event": "reasoning_entry",
         "drone": "phantom", "state": "SEARCHING",
         "text": "Hermes offline. Inheriting hypothesis: collapse expansion at [28,30]. Adjusting patrol route."},
        {"event": "reasoning_entry",
         "drone": "atlas", "state": "SEARCHING",
         "text": "Hermes offline. Inheriting hypothesis: survivor signal at [51,12]. Initiating thermal scan of sector 51."},
    ],
    
    # ── ADVERSARY + SECOND SURVIVOR ───────────────────────
    64: [{"event": "adversary_inject",
         "type": "structural_cascade",
         "description": "Secondary collapse detected at sector 5",
         "position": [35,18]}],
    65: [{"event": "reasoning_entry",
         "drone": "aegis", "state": "ALERT",
         "text": "Structural cascade at [35,18] detected. Broadcasting threat. Phantom, avoid cells [33-37, 16-20]."}],
    70: [{"event": "survivor_signal",
         "id": "S2", "position": [51,12],
         "signal_type": "thermal", "strength": 0.71,
         "detected_by": "atlas",
         "note": "Hermes hypothesis confirmed"}],
    74: [{"event": "survivor_confirmed",
         "id": "S2", "position": [51,12],
         "confidence": 0.84,
         "confirmed_by": ["atlas"]}],
    75: [{"event": "twin_tracking",
         "future": "B",
         "label": "TRACKING FUTURE B — swarm matching prediction"}],
    
    # ── MISSION COMPLETE ───────────────────────────────────
    88: [{"event": "mission_complete",
         "survivors_confirmed": 2,
         "drones_lost": 1,
         "negotiations_resolved": 1,
         "refusals": 1,
         "human_interventions": 0,
         "hypotheses_inherited": 3}]
}
