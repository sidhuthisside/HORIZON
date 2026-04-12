"""
Tamper-proof audit log for NexusSwarm.
Every reasoning entry, vote, refusal, and survivor detection is chained
with SHA-256 hashes so manipulation is detectable.
"""
from simulation.security import SwarmSecurityLayer


class AuditLog:
    def __init__(self):
        self.entries = []
        self.chain_hash = "GENESIS"
        self.security = SwarmSecurityLayer()

    def append(self, drone_id: str, action: str, reasoning: str,
               tick: int, confidence: float = 1.0) -> dict:
        """Append a signed, chained audit entry."""
        entry = {
            "tick": tick,
            "drone": drone_id,
            "action": action,
            "reasoning": reasoning,
            "confidence": round(confidence, 3),
            "prev_hash": self.chain_hash,
        }
        entry["hash"] = self.security.hash_audit_entry(
            {k: v for k, v in entry.items() if k != "hash"},
            self.chain_hash
        )
        self.chain_hash = entry["hash"]
        self.entries.append(entry)
        return entry

    def verify_integrity(self) -> dict:
        """Verify the entire audit chain is untampered."""
        current_hash = "GENESIS"
        for i, entry in enumerate(self.entries):
            payload = {k: v for k, v in entry.items() if k != "hash"}
            expected = self.security.hash_audit_entry(payload, current_hash)
            if entry["hash"] != expected:
                return {
                    "valid": False,
                    "failed_at_entry": i,
                    "tick": entry.get("tick"),
                    "drone": entry.get("drone"),
                }
            current_hash = entry["hash"]
        return {
            "valid": True,
            "total_entries": len(self.entries),
            "final_hash": current_hash,
        }

    def export(self) -> list:
        return list(self.entries)
