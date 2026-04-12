"""
Multi-modal survivor detection for NexusSwarm.
Fuses thermal, audio, and chemical sensors with weighted confidence scoring.
"""
import random


class SurvivorDetector:
    """Multi-modal sensor fusion for survivor detection."""

    def scan(self, drone, cell: dict, tick: int) -> dict | None:
        """
        Perform a multi-modal sensor scan for survivors.
        Returns a detection result dict or None if no survivor present.
        """
        if not cell.get("survivor"):
            return None

        survivor = cell["survivor"]
        if survivor.get("confirmed"):
            return None  # Already confirmed, skip

        results = {}

        # THERMAL SCAN — range 15 cells, Scout + Rescue roles
        if drone.role in ("Rescue", "Scout"):
            thermal_conf = self._thermal_scan(survivor, drone, cell)
            if thermal_conf > 0:
                results["thermal"] = thermal_conf

        # AUDIO SCAN — range 20 cells, all drones
        audio_conf = self._audio_scan(survivor, cell, tick)
        if audio_conf > 0:
            results["audio"] = audio_conf

        # CHEMICAL SCAN — range 5 cells, Rescue only
        if drone.role == "Rescue":
            chem_conf = self._chemical_scan(survivor, cell)
            if chem_conf > 0:
                results["chemical"] = chem_conf

        if not results:
            return None

        # Weighted sensor fusion
        weights = {"thermal": 0.4, "audio": 0.35, "chemical": 0.25}
        total_weight = sum(weights[k] for k in results)
        confidence = sum(results[k] * weights[k] for k in results) / total_weight

        # Environmental penalties
        if cell.get("flood_depth", 0) > 1.5 and "audio" in results:
            confidence *= 0.7   # Flood muffles audio
        if cell.get("fire_intensity", 0) > 0.3 and "thermal" in results:
            confidence *= 0.85  # Fire noise masks thermal

        confirmed = len(results) >= 2 and confidence > 0.75

        return {
            "survivor_id": survivor.get("id", "unknown"),
            "modalities_used": list(results.keys()),
            "individual_scores": {k: round(v, 3) for k, v in results.items()},
            "combined_confidence": round(confidence, 2),
            "confirmed": confirmed,
            "position": [drone.x, drone.y],
        }

    def _thermal_scan(self, survivor: dict, drone, cell: dict) -> float:
        base = survivor.get("signal_strength", 0.5)
        rubble_penalty = 0.1 if cell.get("type") == "rubble" else 0
        return max(0, base - rubble_penalty + random.uniform(-0.05, 0.05))

    def _audio_scan(self, survivor: dict, cell: dict, tick: int) -> float:
        base = survivor.get("signal_strength", 0.5) * 0.85
        periodic_boost = 0.1 if tick % 7 == 0 else 0
        flood_penalty = 0.3 if cell.get("flood_depth", 0) > 1 else 0
        return max(0, base + periodic_boost - flood_penalty + random.uniform(-0.08, 0.08))

    def _chemical_scan(self, survivor: dict, cell: dict) -> float:
        # CO2 buildup in confined spaces
        base = 0.6 if cell.get("type") in ("building", "rubble") else 0.2
        return max(0, base + random.uniform(-0.1, 0.1))
