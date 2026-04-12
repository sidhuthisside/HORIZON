"""
Trauma Map generator for NexusSwarm.
When a survivor is confirmed, generates a safe-approach plan
by scanning a 5-cell radius for hazards.
"""


DIRECTION_DELTAS = {
    "N":  (0, -1), "S":  (0,  1),
    "E":  (1,  0), "W":  (-1,  0),
    "NE": (1, -1), "NW": (-1, -1),
    "SE": (1,  1), "SW": (-1,  1),
}


def count_hazards_in_direction(x: int, y: int, direction: str, grid: list) -> int:
    """Count hazard cells along a 5-step path in the given direction."""
    dx, dy = DIRECTION_DELTAS.get(direction, (0, 0))
    count = 0
    for step in range(1, 6):
        nx, ny = x + dx * step, y + dy * step
        if not (0 <= nx < 80 and 0 <= ny < 80):
            count += 99  # wall — heavily penalise
            break
        cell = grid[ny][nx]
        if cell.get("type") in ("fire", "flood"):
            count += 2
        if cell.get("structural_integrity", 1.0) < 0.4:
            count += 2
        if cell.get("type") == "rubble":
            count += 1
    return count


def generate_trauma_map(confirmed_position: list, grid: list, drones: dict, confidence: float = 0.9) -> dict:
    """
    Generate a trauma map around a confirmed survivor position.
    Returns safe approach direction, nearby hazards, and medical priority.
    """
    x, y = confirmed_position
    hazards = []

    # Scan 5-cell radius for hazards
    for dy in range(-5, 6):
        for dx in range(-5, 6):
            nx, ny = x + dx, y + dy
            if not (0 <= nx < 80 and 0 <= ny < 80):
                continue
            cell = grid[ny][nx]
            if cell.get("structural_integrity", 1.0) < 0.4:
                hazards.append({"type": "collapse", "pos": [nx, ny],
                                 "severity": round(1 - cell["structural_integrity"], 2)})
            if cell.get("flood_depth", 0) > 1.5:
                hazards.append({"type": "flood", "pos": [nx, ny],
                                 "severity": round(cell["flood_depth"] / 3, 2)})
            if cell.get("type") == "fire":
                hazards.append({"type": "fire", "pos": [nx, ny],
                                 "severity": round(cell.get("fire_intensity", 0.5), 2)})

    # Find safest approach direction
    directions = list(DIRECTION_DELTAS.keys())
    safest = "SE"
    min_hazards = 999
    for d in directions:
        path_hazards = count_hazards_in_direction(x, y, d, grid)
        if path_hazards < min_hazards:
            min_hazards = path_hazards
            safest = d

    medical_priority = "HIGH" if confidence > 0.9 else "MEDIUM"
    team_size = 2 if len(hazards) > 3 else 1

    return {
        "survivor_position": [x, y],
        "safe_approach_direction": safest,
        "hazards_nearby": hazards[:5],
        "hazard_count": len(hazards),
        "recommended_team_size": team_size,
        "medical_priority": medical_priority,
        "generation_tick": None,  # filled in by engine
    }
