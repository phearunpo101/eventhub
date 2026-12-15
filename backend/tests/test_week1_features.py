from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def _event_payload(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "title": "Week 1 Summit",
        "description": "Testing draft lifecycle, multi-ticket quantity, and attendee check-in.",
        "category": "Conference",
        "location": "Denver, CO",
        "date": (date.today() + timedelta(days=10)).isoformat(),
        "start_time": "10:00:00",
        "end_time": "16:00:00",
        "capacity": 5,
        "price": "20.00",
        "status": "draft",
    }
    payload.update(overrides)
    return payload


def test_event_status_lifecycle_and_public_visibility(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org Status", "orgstatus@example.com", role="organizer")
    att_headers = register_and_get_headers(client, "Att Status", "attstatus@example.com", role="attendee")

    create_res = client.post("/events", json=_event_payload(status="draft"), headers=org_headers)
    assert create_res.status_code == 201
    event_id = create_res.json()["id"]
    org_id = create_res.json()["organizer_id"]
    assert create_res.json()["status"] == "draft"

    # Draft is hidden from public discovery
    assert client.get("/events").json()["total"] == 0

    # Organizer can still see their draft when filtering by organizer_id
    assert client.get("/events", params={"organizer_id": org_id}).json()["total"] == 1

    # Attendees cannot book a draft event -> 400
    assert client.post("/bookings", json={"event_id": event_id, "quantity": 1}, headers=att_headers).status_code == 400

    # Publish the event -> now visible publicly and bookable
    pub_res = client.put(f"/events/{event_id}", json={"status": "published"}, headers=org_headers)
    assert pub_res.status_code == 200
    assert pub_res.json()["status"] == "published"
    assert client.get("/events").json()["total"] == 1


def test_multi_ticket_quantity_ticket_code_and_checkin(client: TestClient) -> None:
    org1_headers = register_and_get_headers(client, "Org Multi", "orgmulti@example.com", role="organizer")
    org2_headers = register_and_get_headers(client, "Org Other", "orgother@example.com", role="organizer")
    att1_headers = register_and_get_headers(client, "Att Multi 1", "attm1@example.com", role="attendee")
    att2_headers = register_and_get_headers(client, "Att Multi 2", "attm2@example.com", role="attendee")

    create_res = client.post(
        "/events",
        json=_event_payload(status="published", capacity=5, price="30.00"),
        headers=org1_headers,
    )
    assert create_res.status_code == 201
    event_id = create_res.json()["id"]

    # Attendee 1 books 3 seats
    b1 = client.post("/bookings", json={"event_id": event_id, "quantity": 3}, headers=att1_headers)
    assert b1.status_code == 201
    b1_body = b1.json()
    booking_id = b1_body["id"]
    assert b1_body["quantity"] == 3
    assert b1_body["ticket_code"].startswith(f"EH-{event_id:04d}-")
    assert b1_body["checked_in_at"] is None

    # Available seats should now be 2
    ev = client.get(f"/events/{event_id}").json()
    assert ev["booked_count"] == 3
    assert ev["available_seats"] == 2

    # Attendee 2 requesting 3 seats fails -> 409
    assert client.post("/bookings", json={"event_id": event_id, "quantity": 3}, headers=att2_headers).status_code == 409

    # Organizer dashboard revenue reflects 3 * $30.00 = $90.00
    dash = client.get("/organizer/dashboard", headers=org1_headers).json()
    assert dash["total_confirmed_bookings"] == 3
    assert dash["total_revenue"] == "90.00"

    # Other organizer cannot check in attendee -> 403
    assert (
        client.post(f"/organizer/events/{event_id}/attendees/{booking_id}/checkin", headers=org2_headers).status_code
        == 403
    )

    # Owner checks in attendee -> sets checked_in_at
    checkin_on = client.post(
        f"/organizer/events/{event_id}/attendees/{booking_id}/checkin", headers=org1_headers
    )
    assert checkin_on.status_code == 200
    assert checkin_on.json()["checked_in_at"] is not None
    assert checkin_on.json()["quantity"] == 3

    # Calling again toggles check-in back off
    checkin_off = client.post(
        f"/organizer/events/{event_id}/attendees/{booking_id}/checkin", headers=org1_headers
    )
    assert checkin_off.status_code == 200
    assert checkin_off.json()["checked_in_at"] is None
