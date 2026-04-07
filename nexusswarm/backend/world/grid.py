"""
NexusSwarm World Grid — 80×80 terrain with biomes and full cell schema.
"""

import random
import math
from typing import Dict, List, Optional, Any

class WorldGrid:
    def __init__(self, width: int = 80, height: int = 80):
        self.width = width
        self.height = height
        self.cells: List[List[Dict]] = []
        self.jamming_zones: List[Dict] = []
        self.regenerate()

    def regenerate(self):
        """Generate a new 80×80 grid with biomes using simplex-like noise."""
        self.cells = [[self._make_cell(x, y) for y in range(self.height)]
                      for x in range(self.width)]
        self.jamming_zones = []
        self._seed_survivors()
        self._seed_threats()

    def _make_cell(self, x: int, y: int) -> Dict:
        """Generate a single cell based on its position."""
        # Elevation: use distance from center rings for terrain variety
        cx, cy = 40, 40
        dist = math.sqrt((x - cx)**2 + (y - cy)**2)
        noise = random.gauss(0, 8)
        elevation = max(0, min(10, int(5 - dist / 10 + noise / 5)))

        # Assign biome type based on elevation + random seed
        r = random.random()
        if elevation < 2:
            cell_type = "flood" if r < 0.3 else "open"
        elif elevation < 4:
            cell_type = "road" if r < 0.35 else ("building" if r < 0.7 else "open")
        elif elevation < 7:
            cell_type = "building" if r < 0.4 else ("rubble" if r < 0.55 else "open")
        else:
            cell_type = "rubble" if r < 0.4 else "open"

        # Start edge sectors with fire
        fire = 0.0
        if x < 5 or x > 74 or y < 5 or y > 74:
            fire = random.uniform(0.3, 0.8) if random.random() < 0.15 else 0.0

        # Buildings get structural integrity
        integrity = random.uniform(0.4, 1.0) if cell_type == "building" else 1.0

        # Low elevation areas get some flood
        flood = random.uniform(0.0, 0.5) if elevation < 2 and random.random() < 0.4 else 0.0

        return {
            "type": cell_type,
            "elevation": elevation,
            "structural_integrity": integrity,
            "fire_intensity": fire,
            "flood_depth": flood,
            "smoke": fire > 0.3,
            "impassable_until": 0,
            "discovered_by": [],
            "confidence_map": {},
            "disputed": False,
            "survivor": None,
            "threat": None,
            "ghost_markers": [],  # Phantom route ghost markers
            "consensus": "UNKNOWN",
        }

    def _seed_survivors(self):
        """Place 5-8 survivors in non-fire, traversable cells."""
        placed = 0
        signal_types = ["thermal", "audio", "chemical", "visual"]
        targets = random.randint(5, 8)
        while placed < targets:
            x = random.randint(5, 74)
            y = random.randint(5, 74)
            cell = self.cells[x][y]
            if cell["fire_intensity"] < 0.3 and cell["type"] not in ["void"]:
                cell["survivor"] = {
                    "id": f"S{placed+1:02d}",
                    "signal_type": random.choice(signal_types),
                    "signal_strength": random.uniform(0.4, 1.0),
                    "confirmed": False,
                    "confirmed_by": []
                }
                placed += 1

    def _seed_threats(self):
        """Place structural and chemical threats."""
        for _ in range(12):
            x = random.randint(5, 74)
            y = random.randint(5, 74)
            cell = self.cells[x][y]
            if cell["type"] == "building" and not cell["survivor"]:
                cell["threat"] = {
                    "type": random.choice(["collapse", "unstable_ground"]),
                    "severity": random.randint(1, 3),
                    "radius": random.randint(1, 3)
                }

    def get_cell(self, x: int, y: int) -> Optional[Dict]:
        if 0 <= x < self.width and 0 <= y < self.height:
            return self.cells[x][y]
        return None

    def get_cells_in_range(self, cx: int, cy: int, r: int) -> Dict[str, Any]:
        """Return dict of visible cells in sensor range."""
        result = {}
        for x in range(max(0, cx - r), min(self.width, cx + r + 1)):
            for y in range(max(0, cy - r), min(self.height, cy + r + 1)):
                dist = math.sqrt((x - cx)**2 + (y - cy)**2)
                if dist <= r:
                    result[f"{x},{y}"] = self.cells[x][y]
        return result

    def mark_discovered(self, x: int, y: int, drone_id: str, confidence: float):
        cell = self.get_cell(x, y)
        if cell:
            if drone_id not in cell["discovered_by"]:
                cell["discovered_by"].append(drone_id)
            cell["confidence_map"][drone_id] = confidence
            # Update consensus
            if len(cell["discovered_by"]) >= 2:
                confidences = list(cell["confidence_map"].values())
                avg_conf = sum(confidences) / len(confidences)
                max_conf = max(confidences)
                if max_conf > 0.85:
                    cell["consensus"] = "CONFIRMED"
                elif avg_conf > 0.5:
                    cell["consensus"] = "UNVERIFIED"
                else:
                    cell["consensus"] = "UNKNOWN"
            elif len(cell["discovered_by"]) == 1:
                cell["consensus"] = "UNVERIFIED"

    def set_fire(self, x: int, y: int, intensity: float = 0.8):
        cell = self.get_cell(x, y)
        if cell:
            cell["fire_intensity"] = min(1.0, intensity)
            cell["smoke"] = True
            if cell["type"] not in ["fire"]:
                cell["type"] = "fire"

    def set_jamming(self, x1: int, y1: int, x2: int, y2: int):
        self.jamming_zones.append({"x1": x1, "y1": y1, "x2": x2, "y2": y2})

    def is_jammed(self, x: int, y: int) -> bool:
        for z in self.jamming_zones:
            if z["x1"] <= x <= z["x2"] and z["y1"] <= y <= z["y2"]:
                return True
        return False

    def place_survivor(self, x: int, y: int, signal_type: str, strength: float):
        cell = self.get_cell(x, y)
        if cell:
            cell["survivor"] = {
                "id": f"SIG_{x}_{y}",
                "signal_type": signal_type,
                "signal_strength": strength,
                "confirmed": False,
                "confirmed_by": []
            }

    def confirm_survivor(self, x: int, y: int, drone_id: str):
        cell = self.get_cell(x, y)
        if cell and cell["survivor"]:
            cell["survivor"]["confirmed"] = True
            if drone_id not in cell["survivor"]["confirmed_by"]:
                cell["survivor"]["confirmed_by"].append(drone_id)

    def collapse_building(self, x: int, y: int, radius: int = 1):
        """Cascade collapse from a building cell."""
        cell = self.get_cell(x, y)
        if cell:
            cell["type"] = "rubble"
            cell["structural_integrity"] = 0.0
            cell["impassable_until"] = 999  # Will be unlocked by physics
        for dx in range(-radius, radius + 1):
            for dy in range(-radius, radius + 1):
                neighbor = self.get_cell(x + dx, y + dy)
                if neighbor and neighbor != cell:
                    neighbor["structural_integrity"] = max(
                        0, neighbor["structural_integrity"] - 0.2)

    def to_dict_compact(self) -> Dict:
        """Return only non-default cells for efficient WebSocket broadcast."""
        result = {}
        for x in range(self.width):
            for y in range(self.height):
                cell = self.cells[x][y]
                # Include if it has any interesting data
                if (cell["fire_intensity"] > 0 or cell["flood_depth"] > 0 or
                        cell["survivor"] or cell["threat"] or
                        cell["discovered_by"] or cell["type"] not in ["open"] or
                        cell["consensus"] != "UNKNOWN"):
                    result[f"{x},{y}"] = {
                        "type": cell["type"],
                        "elevation": cell["elevation"],
                        "fire": round(cell["fire_intensity"], 2),
                        "flood": round(cell["flood_depth"], 2),
                        "smoke": cell["smoke"],
                        "survivor": cell["survivor"],
                        "threat": cell["threat"],
                        "consensus": cell["consensus"],
                        "disputed": cell["disputed"],
                        "discovered_by": cell["discovered_by"],
                        "confidence_map": cell["confidence_map"],
                        "ghost_markers": cell["ghost_markers"],
                        "structural_integrity": round(cell["structural_integrity"], 2),
                    }
        return {"width": self.width, "height": self.height, "cells": result}

    def to_dict_full(self) -> Dict:
        """Full grid export."""
        return {
            "width": self.width, "height": self.height,
            "cells": [[self.cells[x][y] for y in range(self.height)]
                      for x in range(self.width)]
        }
