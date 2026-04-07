"""
NexusSwarm Digital Twin — computes 3 alternative futures every 5 ticks.
"""

import copy
import random
import math
from typing import Dict, Any

class DigitalTwin:
    def __init__(self, grid):
        self.grid = grid
        self._last_futures = {}

    def compute_futures(self, drones: Dict, tick: int) -> Dict:
        """Simulate 3 futures from current state."""
        alive = {k: v for k, v in drones.items() if v.get("alive", True)}
        if not alive:
            return self._last_futures

        futures = {
            "a": self._future_current_trajectory(alive, tick),
            "b": self._future_converge_on_survivor(alive, tick),
            "c": self._future_split_formation(alive, tick),
        }
        self._last_futures = futures
        return futures

    def _base_metrics(self, drones: Dict, battery_depletion_per_tick: float,
                      coverage_rate: float) -> Dict:
        """Project metrics at T+10, T+20, T+30."""
        avg_battery = sum(d["battery"] for d in drones.values()) / max(1, len(drones))
        # Find survivors in grid
        total_survivors = sum(
            1 for x in range(self.grid.width)
            for y in range(self.grid.height)
            if self.grid.cells[x][y].get("survivor")
        )
        confirmed_survivors = sum(
            1 for x in range(self.grid.width)
            for y in range(self.grid.height)
            if self.grid.cells[x][y].get("survivor", {}) and
               self.grid.cells[x][y]["survivor"].get("confirmed")
        ) if total_survivors > 0 else 0

        results = {}
        for horizon in [10, 20, 30]:
            bat = max(0, avg_battery - battery_depletion_per_tick * horizon)
            drones_alive = max(1, sum(
                1 for d in drones.values()
                if d["battery"] - battery_depletion_per_tick * horizon > 0
            ))
            coverage = min(100, coverage_rate * horizon)
            rescue_prob = min(0.95, (confirmed_survivors / max(1, total_survivors)) +
                              coverage_rate * 0.01 * horizon)
            risk = "LOW" if bat > 60 else ("MEDIUM" if bat > 30 else
                   ("HIGH" if bat > 10 else "CRITICAL"))
            results[f"t{horizon}"] = {
                "survivor_rescue_probability": round(rescue_prob, 2),
                "avg_battery": round(bat, 1),
                "drones_alive": drones_alive,
                "territory_covered_pct": round(coverage, 1),
                "risk": risk,
            }
        return results

    def _future_current_trajectory(self, drones: Dict, tick: int) -> Dict:
        """Future A: drones continue current headings."""
        return {
            "id": "A",
            "label": "Current trajectory",
            "description": "Swarm continues current search pattern",
            "tracking": False,
            **self._base_metrics(drones,
                battery_depletion_per_tick=sum(d["battery_drain_rate"] for d in drones.values()) / max(1, len(drones)),
                coverage_rate=1.2)
        }

    def _future_converge_on_survivor(self, drones: Dict, tick: int) -> Dict:
        """Future B: all drones converge on highest survivor probability."""
        return {
            "id": "B",
            "label": "Converge on highest signal",
            "description": "Swarm converges on strongest survivor signal",
            "tracking": False,
            **self._base_metrics(drones,
                battery_depletion_per_tick=sum(d["battery_drain_rate"] for d in drones.values()) / max(1, len(drones)) * 1.3,
                coverage_rate=0.6)  # Less coverage, more focused
        }

    def _future_split_formation(self, drones: Dict, tick: int) -> Dict:
        """Future C: swarm splits into two sub-groups."""
        return {
            "id": "C",
            "label": "Split formation",
            "description": "Swarm splits: 2 scouts north, 2 rescue south",
            "tracking": False,
            **self._base_metrics(drones,
                battery_depletion_per_tick=sum(d["battery_drain_rate"] for d in drones.values()) / max(1, len(drones)) * 1.1,
                coverage_rate=1.8)  # More coverage
        }
