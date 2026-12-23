"""The drone agents talk to the server that start_all.bat launches (main:app)."""
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import main  # noqa: E402


@pytest.fixture
def client():
    with TestClient(main.app) as c:
        yield c


def move(direction="N", drone_id="phantom"):
    return {"drone_id": drone_id, "action": "move", "direction": direction,
            "reasoning": "Scanning north.", "confidence": 0.9, "emotional_state": "ALERT"}


@pytest.mark.parametrize("drone_id", ["phantom", "aegis", "hermes", "atlas"])
def test_every_drone_can_perceive(client, drone_id):
    res = client.get(f"/drone/{drone_id}/perception")
    assert res.status_code == 200
    body = res.json()
    x, y = body["position"]
    assert f"{x},{y}" in body["cells"]


def test_perception_includes_a_nearby_survivor(client):
    drone = main.engine.state.drones["atlas"]
    main.engine.state.survivors["s1"] = main.SurvivorSignal("s1", drone.x, drone.y, "audio", 0.7)
    body = client.get("/drone/atlas/perception").json()
    assert body["cells"][f"{drone.x},{drone.y}"]["survivor"]["id"] == "s1"


def test_unknown_drone_is_rejected(client):
    assert client.get("/drone/nobody/perception").status_code == 404
    assert client.post("/drone/action", json=move(drone_id="nobody")).status_code == 400


def test_action_moves_the_drone_and_reaches_the_dashboard(client):
    y = main.engine.state.drones["phantom"].y
    with client.websocket_connect("/ws") as ws:
        assert client.post("/drone/action", json=move()).status_code == 200
        state = ws.receive_json()
    assert state["drones"]["phantom"]["y"] == y - 1
    assert state["drones"]["phantom"]["emotional_state"] == "ALERT"
    assert state["reasoning_log"][-1]["text"] == "Scanning north."


def test_scripted_demo_is_not_disturbed(client):
    main.engine.running = True
    before = main.engine._serialize_state()
    res = client.post("/drone/action", json=move())
    main.engine.running = False
    assert res.json()["status"] == "ignored"
    assert main.engine._serialize_state() == before
