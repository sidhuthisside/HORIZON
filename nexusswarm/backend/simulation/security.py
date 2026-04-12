"""
Cryptographic security layer for NexusSwarm drone communications.
Uses HMAC-SHA256 for message signing and hash chaining for audit integrity.
"""
import hashlib
import hmac
import time
import json


class SwarmSecurityLayer:
    """Drone identity keys — in production: Ed25519; for simulation: HMAC-SHA256."""

    DRONE_KEYS = {
        "phantom": "phantom_secret_key_nexusswarm_2026",
        "aegis":   "aegis_secret_key_nexusswarm_2026",
        "hermes":  "hermes_secret_key_nexusswarm_2026",
        "atlas":   "atlas_secret_key_nexusswarm_2026",
    }

    def sign_message(self, drone_id: str, message: dict) -> dict:
        """Sign a peer message with the drone's key."""
        payload = json.dumps(message, sort_keys=True)
        key = self.DRONE_KEYS[drone_id].encode()
        signature = hmac.new(
            key, payload.encode(), hashlib.sha256
        ).hexdigest()[:16]  # short sig for display

        return {
            **message,
            "sender": drone_id,
            "timestamp": round(time.time(), 3),
            "signature": signature,
            "verified": True,
        }

    def verify_message(self, message: dict) -> bool:
        """Verify a received peer message."""
        message = dict(message)  # shallow copy to avoid mutating caller's dict
        sender = message.get("sender")
        if sender not in self.DRONE_KEYS:
            return False
        sig = message.pop("signature", None)
        message.pop("verified", None)
        message.pop("timestamp", None)  # exclude timestamp from verification payload
        payload = json.dumps(message, sort_keys=True)
        key = self.DRONE_KEYS[sender].encode()
        expected = hmac.new(
            key, payload.encode(), hashlib.sha256
        ).hexdigest()[:16]
        return hmac.compare_digest(sig or "", expected)

    def hash_audit_entry(self, entry: dict, prev_hash: str) -> str:
        """Create a tamper-proof hash linking to previous entry."""
        content = prev_hash + json.dumps(entry, sort_keys=True)
        return hashlib.sha256(content.encode()).hexdigest()[:12]
