from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def _create_event(client: TestClient, headers: dict[str, str], capacity: int = 1) -> int:
    res = client.post(
        "/events",
        json={
            "title": "Exclusive Design Lab",
            "description": "Intimate workshop with limited seats and waitlist support.",
            "category": "Workshop",
            "location": "Los Angeles, CA",
            "date": (date.today() + timedelta(days=9)).isoformat(),
            "start_time": "14:00:00",
            "end_time": "17:00:00",
            "capacity": capacity,
            "price": "40.00",
            "status": "published",
        },
        headers=headers,
    )
    assert res.status_code == 201, res.text
    return res.json()["id"]


def test_sold_out_waitlist_queue_ordering(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org WL", "orgwl@example.com", role="organizer")
    att1_headers = register_and_get_headers(client, "Att 1", "wl1@example.com", role="attendee")
    att2_headers = register_and_get_headers(client, "Att 2", "wl2@example.com", role="attendee")
    att3_headers = register_and_get_headers(client, "Att 3", "wl3@example.com", role="attendee")

    event_id = _create_event(client, org_headers, capacity=1)

    # Cannot join waitlist while seats are still available -> 400
    assert client.post(f"/events/{event_id}/waitlist", headers=att2_headers).status_code == 400

    # Attendee 1 fills the last seat
    assert client.post("/bookings", json={"event_id": event_id, "quantity": 1}, headers=att1_headers).status_code == 201

    # Attendee 2 and Attendee 3 join waitlist in order
    w2 = client.post(f"/events/{event_id}/waitlist", headers=att2_headers)
    assert w2.status_code == 201
    assert w2.json() == {
        "event_id": event_id,
        "on_waitlist": True,
        "position": 1,
        "total_waitlisted": 1,
    }

    w3 = client.post(f"/events/{event_id}/waitlist", headers=att3_headers)
    assert w3.status_code == 201
    assert w3.json()["position"] == 2
    assert w3.json()["total_waitlisted"] == 2

    # Attendee 2 leaves waitlist -> Attendee 3 advances to position 1
    leave = client.delete(f"/events/{event_id}/waitlist", headers=att2_headers)
    assert leave.status_code == 200
    assert leave.json()["on_waitlist"] is False
    assert leave.json()["total_waitlisted"] == 1

    status3 = client.get(f"/events/{event_id}/waitlist/status", headers=att3_headers)
    assert status3.status_code == 200
    assert status3.json()["position"] == 1


def test_favorite_events_toggle_and_listing(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org Fav", "orgfav@example.com", role="organizer")
    att_headers = register_and_get_headers(client, "Att Fav", "attfav@example.com", role="attendee")

    event_id = _create_event(client, org_headers, capacity=20)

    # Toggle on
    add_res = client.post(f"/favorites/{event_id}", headers=att_headers)
    assert add_res.status_code == 200
    assert add_res.json() == {"event_id": event_id, "is_favorited": True}

    assert client.get("/favorites/ids", headers=att_headers).json() == [event_id]
    fav_events = client.get("/favorites", headers=att_headers).json()
    assert len(fav_events) == 1
    assert fav_events[0]["id"] == event_id

    # Toggle off
    rem_res = client.post(f"/favorites/{event_id}", headers=att_headers)
    assert rem_res.status_code == 200
    assert rem_res.json() == {"event_id": event_id, "is_favorited": False}
    assert client.get("/favorites/ids", headers=att_headers).json() == []
