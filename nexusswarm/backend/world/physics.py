"""
NexusSwarm Physics Engine
Handles fire spread, structural collapse, flood rise, and smoke propagation.
Designed to feel emergent — not rule-based.
"""

import random
import math
from grid import WorldGrid

WIND_VECTORS = {
    "N":  (0, -1), "NE": (1, -1), "E":  (1, 0),  "SE": (1, 1),
    "S":  (0, 1),  "SW": (-1, 1), "W":  (-1, 0), "NW": (-1, -1)
}

NEIGHBOR_OFFSETS = [(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]

class PhysicsEngine:
    def __init__(self, grid: WorldGrid):
        self.grid = grid
        self.wind = (1, -1)  # NE default
        self.fire_age: dict = {}  # cell_key → ticks_burning

    def set_wind(self, direction: str):
        self.wind = WIND_VECTORS.get(direction, (1, -1))

    def step(self, tick: int):
        self._update_fire(tick)
        self._update_flood(tick)
        self._update_collapse(tick)
        self._update_smoke()

    def _update_fire(self, tick: int):
        """Fire spreads in wind direction with higher probability.
        Intensifies in low-elevation. Self-extinguishes after 30 ticks."""
        g = self.grid
        to_ignite = []
        to_extinguish = []

        for x in range(g.width):
            for y in range(g.height):
                cell = g.cells[x][y]
                if cell["fire_intensity"] <= 0:
                    continue

                key = f"{x},{y}"
                age = self.fire_age.get(key, 0) + 1
                self.fire_age[key] = age

                # Extinguish after 30 ticks without neighbors
                active_neighbors = sum(
                    1 for dx, dy in NEIGHBOR_OFFSETS
                    if 0 <= x+dx < g.width and 0 <= y+dy < g.height
                    and g.cells[x+dx][y+dy]["fire_intensity"] > 0
                )
                if age > 30 and active_neighbors == 0:
                    to_extinguish.append((x, y))
                    continue

                # Intensify in low elevation
                if cell["elevation"] < 3:
                    cell["fire_intensity"] = min(1.0, cell["fire_intensity"] + 0.02)

                # Spread to neighbors — wind direction favored
                for dx, dy in NEIGHBOR_OFFSETS:
                    nx, ny = x + dx, y + dy
                    if not (0 <= nx < g.width and 0 <= ny < g.height):
                        continue
                    neighbor = g.cells[nx][ny]
                    if neighbor["fire_intensity"] > 0.1:
                        continue
                    if neighbor["type"] in ["flood", "void"]:
                        continue

                    # Base spread probability
                    base_prob = 0.05 * cell["fire_intensity"]

                    # Wind boost: aligned neighbors get 3x probability
                    wind_aligned = (dx == self.wind[0] and dy == self.wind[1])
                    prob = base_prob * (3 if wind_aligned else 1)

                    if random.random() < prob:
                        to_ignite.append((nx, ny, cell["fire_intensity"] * 0.5))

        for x, y in to_extinguish:
            cell = g.cells[x][y]
            cell["fire_intensity"] = 0.0
            cell["smoke"] = False
            cell["type"] = "rubble" if cell["type"] == "fire" else cell["type"]
            key = f"{x},{y}"
            if key in self.fire_age:
                del self.fire_age[key]

        for x, y, intensity in to_ignite:
            g.set_fire(x, y, intensity)

    def _update_flood(self, tick: int):
        """Flood rises in low-elevation cells. Drowns audio signals at depth>2."""
        g = self.grid
        for x in range(g.width):
            for y in range(g.height):
                cell = g.cells[x][y]
                if cell["type"] in ["flood"] or cell["flood_depth"] > 0:
                    if cell["elevation"] < 3:
                        cell["flood_depth"] = min(3.0, cell["flood_depth"] + 0.05)
                    # Drown audio signals at depth > 2
                    if cell["flood_depth"] > 2.0 and cell["survivor"]:
                        if cell["survivor"]["signal_type"] == "audio":
                            cell["survivor"]["signal_strength"] *= 0.9

    def _update_collapse(self, tick: int):
        """Buildings with low structural integrity may cascade-collapse."""
        g = self.grid
        to_collapse = []
        for x in range(g.width):
            for y in range(g.height):
                cell = g.cells[x][y]
                if (cell["type"] == "building" and
                        cell["structural_integrity"] < 0.3 and
                        random.random() < 0.02):  # 2% chance per tick
                    severity = cell.get("threat", {}).get("severity", 1) if cell["threat"] else 1
                    to_collapse.append((x, y, severity))

        for x, y, severity in to_collapse:
            g.collapse_building(x, y, severity)
            # Set cells impassable for 5 ticks
            for dx in range(-severity, severity + 1):
                for dy in range(-severity, severity + 1):
                    c = g.get_cell(x + dx, y + dy)
                    if c:
                        c["impassable_until"] = tick + 5

    def _update_smoke(self):
        """Smoke propagates to cells adjacent to fire."""
        g = self.grid
        for x in range(g.width):
            for y in range(g.height):
                if g.cells[x][y]["fire_intensity"] > 0.3:
                    for dx, dy in NEIGHBOR_OFFSETS:
                        neighbor = g.get_cell(x + dx, y + dy)
                        if neighbor:
                            neighbor["smoke"] = True
                else:
                    # Clear smoke if no adjacent fire
                    has_fire_neighbor = any(
                        g.cells[x+dx][y+dy]["fire_intensity"] > 0.3
                        for dx, dy in NEIGHBOR_OFFSETS
                        if 0 <= x+dx < g.width and 0 <= y+dy < g.height
                    )
                    if not has_fire_neighbor:
                        g.cells[x][y]["smoke"] = False
