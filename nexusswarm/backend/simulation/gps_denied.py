"""
GPS-Denied Navigation Module for NexusSwarm
Dead reckoning + swarm triangulation for GPS-denied zones.
"""

class GPSDeniedNavigator:
    """Simulates GPS-denied navigation per drone."""

    # GPS denied zones: rows 10-20 and rows 45-55
    DENIED_Y_RANGES = [(10, 20), (45, 55)]

    def __init__(self, drone_id: str):
        self.drone_id = drone_id
        self.last_gps_position = None
        self.last_gps_tick = 0
        self.dead_reckoning_position = None
        self.accumulated_error = 0.0
        self.gps_denied = False
        self.visual_landmarks = {}

    def _in_denied_zone(self, y: int) -> bool:
        for lo, hi in self.DENIED_Y_RANGES:
            if lo <= y <= hi:
                return True
        return False

    def update(self, drone, world_state, current_tick: int) -> dict:
        in_denied_zone = self._in_denied_zone(drone.y)

        if in_denied_zone and not self.gps_denied:
            # Just entered GPS-denied zone
            self.gps_denied = True
            self.last_gps_position = (drone.x, drone.y)
            self.last_gps_tick = current_tick
            self.dead_reckoning_position = (drone.x, drone.y)
            self.accumulated_error = 0.0
            return {
                "gps_status": "DENIED",
                "navigation_mode": "DEAD_RECKONING",
                "last_known": list(self.last_gps_position),
                "estimated_position": list(self.dead_reckoning_position),
                "error_radius": 0.0
            }

        elif in_denied_zone and self.gps_denied:
            # Continue dead reckoning
            ticks_denied = current_tick - self.last_gps_tick
            self.accumulated_error = min(5.0, ticks_denied * 0.1)

            # Swarm triangulation: use neighbor positions to correct drift
            neighbor_correction = self._triangulate_from_neighbors(drone, world_state)
            if neighbor_correction:
                self.accumulated_error *= 0.7  # neighbours reduce error

            mode = "DEAD_RECKONING + SWARM_TRIANGULATION" if neighbor_correction else "DEAD_RECKONING"

            return {
                "gps_status": "DENIED",
                "navigation_mode": mode,
                "last_known": list(self.last_gps_position) if self.last_gps_position else [drone.x, drone.y],
                "estimated_position": [drone.x, drone.y],
                "error_radius": round(self.accumulated_error, 2),
                "ticks_denied": ticks_denied,
                "neighbors_in_range": neighbor_correction
            }

        else:
            # GPS available
            self.gps_denied = False
            self.accumulated_error = 0.0
            return {
                "gps_status": "ACTIVE",
                "navigation_mode": "GPS",
                "position": [drone.x, drone.y],
                "error_radius": 0.0
            }

    def _triangulate_from_neighbors(self, drone, world_state) -> int:
        """Return count of active neighbours within 15 cells."""
        neighbours = 0
        for d_id, d in world_state.drones.items():
            if d_id == self.drone_id or not d.active:
                continue
            dist = ((d.x - drone.x) ** 2 + (d.y - drone.y) ** 2) ** 0.5
            if dist <= 15:
                neighbours += 1
        return neighbours
