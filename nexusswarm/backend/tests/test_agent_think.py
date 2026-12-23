"""DroneAgent._think against a stubbed Anthropic client (no network, no key needed)."""
import asyncio
import json
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND / "drones"))
sys.path.insert(0, str(BACKEND / "drones" / "roles"))
import agent  # noqa: E402
from roles.atlas import Atlas  # noqa: E402

ACTION = {"action": "move", "direction": "NE", "reasoning": "Heat to the north-east.",
          "emotional_state": "ALERT", "confidence": 0.9}


class FakeMessages:
    def __init__(self, content, stop_reason="end_turn"):
        self.content, self.stop_reason, self.calls = content, stop_reason, []

    async def create(self, **kwargs):
        self.calls.append(kwargs)
        return SimpleNamespace(content=self.content, stop_reason=self.stop_reason)


def text(s):
    return SimpleNamespace(type="text", text=s)


def thinking():
    return SimpleNamespace(type="thinking", thinking="", signature="sig")


@pytest.fixture
def drone(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-key")
    monkeypatch.delenv("HORIZON_MODEL", raising=False)
    return Atlas()


def think(drone, messages):
    fake = SimpleNamespace(messages=messages)
    agent.ANTHROPIC_API = fake
    return asyncio.run(drone._think({"cells": {}, "position": [40, 40]}))


def test_reads_the_text_block_even_when_a_thinking_block_comes_first(drone):
    messages = FakeMessages([thinking(), text(json.dumps(ACTION))])
    assert think(drone, messages)["reasoning"] == "Heat to the north-east."


def test_requests_a_current_model_with_room_for_the_reply(drone):
    messages = FakeMessages([text(json.dumps(ACTION))])
    think(drone, messages)
    call = messages.calls[0]
    assert call["model"] == "claude-haiku-5-5"
    assert call["output_config"] == {"effort": "low"}
    assert call["max_tokens"] >= 2048


def test_model_can_be_chosen_from_the_environment(drone, monkeypatch):
    monkeypatch.setenv("HORIZON_MODEL", "claude-opus-5-6")
    messages = FakeMessages([text(json.dumps(ACTION))])
    think(drone, messages)
    assert messages.calls[0]["model"] == "claude-opus-5-6"


@pytest.mark.parametrize("stop_reason", ["refusal", "max_tokens"])
def test_unusable_replies_fall_back_instead_of_crashing(drone, stop_reason):
    messages = FakeMessages([text('{"action": "mo')], stop_reason)
    action = think(drone, messages)
    assert action["action"] == "move"
    assert action["message_to_neighbors"] == "Procedural scan in progress."
