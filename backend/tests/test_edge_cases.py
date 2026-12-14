from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def test_health_endpoint(client: TestClient) -> None:
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"


def test_capacity_cannot_drop_below_confirmed_bookings_and_delete_cascades(
    client: TestClient,
) -> None:
    org_headers = register_and_get_headers(client, "Org Edge", "orgedge@example.com", role="organizer")
    att1_headers = register_and_get_headers(client, "Att Edge 1", "attedge1@example.com", role="attendee")
    att2_headers = register_and_get_headers(client, "Att Edge 2", "attedge2@example.com", role="attendee")

    create_res = client.post(
        "/events",
        json={
            "title": "Edge Case Workshop",
            "description": "Testing capacity floor and cascade deletion rules.",
            "category": "Workshop",
            "location": "Chicago, IL",
            "date": (date.today() + timedelta(days=7)).isoformat(),
            "start_time": "10:00:00",
            "end_time": "13:00:00",
            "capacity": 3,
            "price": "15.00",
        },
        headers=org_headers,
    )
    assert create_res.status_code == 201
    event_id = create_res.json()["id"]

    # Two attendees book seats
    assert client.post("/bookings", json={"event_id": event_id}, headers=att1_headers).status_code == 201
    assert client.post("/bookings", json={"event_id": event_id}, headers=att2_headers).status_code == 201

    # Reducing capacity below 2 confirmed bookings rejected -> 400
    low_cap = client.put(f"/events/{event_id}", json={"capacity": 1}, headers=org_headers)
    assert low_cap.status_code == 400

    # Reducing capacity to exactly 2 succeeds -> 200
    exact_cap = client.put(f"/events/{event_id}", json={"capacity": 2}, headers=org_headers)
    assert exact_cap.status_code == 200
    assert exact_cap.json()["available_seats"] == 0

    # Deleting the event cascades its bookings cleanly
    assert client.delete(f"/events/{event_id}", headers=org_headers).status_code == 204
    assert client.get("/bookings/me", headers=att1_headers).json() == []


def test_profile_update_rejects_duplicate_email(client: TestClient) -> None:
    user1_headers = register_and_get_headers(client, "User One", "userone@example.com")
    register_and_get_headers(client, "User Two", "usertwo@example.com")

    dup_res = client.put("/me", json={"email": "usertwo@example.com"}, headers=user1_headers)
    assert dup_res.status_code == 400
