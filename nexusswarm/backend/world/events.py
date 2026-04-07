"""
NexusSwarm Event Scheduler — scripted + emergent events.
"""

import random
from typing import Dict, List

class EventScheduler:
    def __init__(self, grid):
        self.grid = grid
        self._scripted_events: List[Dict] = []

    def load_scenario(self, events: List[Dict]):
        self._scripted_events = events

    def step(self, tick: int, world_state: Dict):
        """Run both scripted and emergent events this tick."""
        self._emergent_events(tick, world_state)

    def _emergent_events(self, tick: int, world_state: Dict):
        """Generate random emergent events that make the world feel alive."""
        g = self.grid

        # Random wind-driven fire jump (5% chance per tick)
        if random.random() < 0.05:
            fire_cells = [(x, y) for x in range(g.width) for y in range(g.height)
                         if g.cells[x][y]["fire_intensity"] > 0.5]
            if fire_cells:
                src = random.choice(fire_cells)
                # Jump 3-6 cells in wind direction
                jump = random.randint(3, 6)
                g.set_fire(min(79, src[0] + jump), min(79, src[1] + jump), 0.5)

        # Signal degradation for unconfirmed survivors (2% chance)
        if random.random() < 0.02:
            for x in range(g.width):
                for y in range(g.height):
                    s = g.cells[x][y].get("survivor")
                    if s and not s["confirmed"]:
                        s["signal_strength"] = max(0.1, s["signal_strength"] - 0.05)
