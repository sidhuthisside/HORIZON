from dataclasses import dataclass, field
from typing import Dict, List, Optional
import time

@dataclass
class DroneState:
    id: str
    name: str
    role: str
    x: int
    y: int
    battery: float = 100.0
    emotional_state: str = "SEARCHING"
    last_reasoning: str = ""
    confidence: float = 0.8
    active: bool = True
    color: str = "#00d4ff"
    trail: List[tuple] = field(default_factory=list)
    gps_status: Optional[dict] = None


@dataclass 
class SurvivorSignal:
    id: str
    x: int
    y: int
    signal_type: str
    strength: float
    detected: bool = False
    confirmed: bool = False
    confirmed_by: List[str] = field(default_factory=list)

@dataclass
class WorldState:
    tick: int = 0
    grid: List[List[dict]] = field(default_factory=list)
    drones: Dict[str, DroneState] = field(default_factory=dict)
    survivors: Dict[str, SurvivorSignal] = field(default_factory=dict)
    active_negotiation: Optional[dict] = None
    active_vote: Optional[dict] = None
    active_refusal: Optional[dict] = None
    last_breath_active: bool = False
    last_breath_drone: Optional[str] = None
    reasoning_log: List[dict] = field(default_factory=list)
    events: List[dict] = field(default_factory=list)
    hypotheses: List[dict] = field(default_factory=list)
    threat_level: int = 0
    mission_complete: bool = False
    twin_futures: Optional[dict] = None

def init_world() -> WorldState:
    state = WorldState()
    
    # Initialize 80x80 grid
    state.grid = []
    import random
    random.seed(42)
    
    terrain_types = ['road', 'rubble', 'building', 'open']
    weights = [0.3, 0.25, 0.2, 0.25]
    
    for y in range(80):
        row = []
        for x in range(80):
            cell_type = random.choices(terrain_types, weights)[0]
            row.append({
                "type": cell_type,
                "discovered": False,
                "fire_intensity": 0.0,
                "flood_depth": 0.0,
                "structural_integrity": random.uniform(0.4, 1.0),
                "threat_level": 0,
                "survivor": None,
                "disputed": False,
            })
        state.grid.append(row)
    
    # Place flood zone
    for y in range(10, 20):
        for x in range(5, 25):
            state.grid[y][x]["type"] = "flood"
            state.grid[y][x]["flood_depth"] = random.uniform(0.5, 2.5)
    
    # Initialize drones at center
    state.drones = {
        "phantom": DroneState("phantom","Phantom","Scout", 39,39, color="#00d4ff"),
        "aegis":   DroneState("aegis",  "Aegis",  "Guard", 40,39, color="#ffaa00"),
        "hermes":  DroneState("hermes", "Hermes", "Relay", 39,40, color="#9988ff"),
        "atlas":   DroneState("atlas",  "Atlas",  "Rescue",40,40, color="#00ff88"),
    }
    
    return state
