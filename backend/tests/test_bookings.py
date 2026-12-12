from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def _create_event(client: TestClient, headers: dict[str, str], capacity: int = 2) -> int:
    payload = {
        "title": "Cloud Native Summit",
        "description": "Hands-on cloud architecture and Kubernetes workshop.",
        "category": "Tech",
        "location": "New York, NY",
        "date": (date.today() + timedelta(days=14)).isoformat(),
        "start_time": "09:00:00",
        "end_time": "17:00:00",
        "capacity": capacity,
        "price": "49.00",
    }
    res = client.post("/events", json=payload, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()["id"]


def test_booking_lifecycle_capacity_and_authorization(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org Book", "orgbook@example.com", role="organizer")
    att1_headers = register_and_get_headers(client, "Attendee One", "att1@example.com", role="attendee")
    att2_headers = register_and_get_headers(client, "Attendee Two", "att2@example.com", role="attendee")

    event_id = _create_event(client, org_headers, capacity=1)

    # Unauthenticated booking rejected -> 401
    assert client.post("/bookings", json={"event_id": event_id}).status_code == 401

    # Attendee 1 books event -> 201
    book_res = client.post("/bookings", json={"event_id": event_id}, headers=att1_headers)
    assert book_res.status_code == 201
    booking_id = book_res.json()["id"]
    assert book_res.json()["status"] == "confirmed"
    assert book_res.json()["event"]["id"] == event_id

    # Event available seats decremented to 0
    event_res = client.get(f"/events/{event_id}")
    assert event_res.status_code == 200
    assert event_res.json()["booked_count"] == 1
    assert event_res.json()["available_seats"] == 0

    # Duplicate booking by Attendee 1 rejected -> 409
    assert client.post("/bookings", json={"event_id": event_id}, headers=att1_headers).status_code == 409

    # Sold-out booking by Attendee 2 rejected -> 409
    assert client.post("/bookings", json={"event_id": event_id}, headers=att2_headers).status_code == 409

    # Attendee 2 cannot view or cancel Attendee 1's booking -> 403
    assert client.get(f"/bookings/{booking_id}", headers=att2_headers).status_code == 403
    assert client.delete(f"/bookings/{booking_id}", headers=att2_headers).status_code == 403

    # Attendee 1 checks dashboard stats
    stats_res = client.get("/bookings/me/stats", headers=att1_headers)
    assert stats_res.status_code == 200
    assert stats_res.json() == {
        "total_bookings": 1,
        "upcoming_confirmed": 1,
        "past_attended": 0,
        "cancelled_bookings": 0,
    }

    # Attendee 1 cancels booking -> 200 and seat restored
    cancel_res = client.delete(f"/bookings/{booking_id}", headers=att1_headers)
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"

    # Cancelling again returns 400
    assert client.delete(f"/bookings/{booking_id}", headers=att1_headers).status_code == 400

    # Seat is now available for Attendee 2
    assert client.get(f"/events/{event_id}").json()["available_seats"] == 1
    rebook_res = client.post("/bookings", json={"event_id": event_id}, headers=att2_headers)
    assert rebook_res.status_code == 201

    # Attendee 1's filtered bookings list
    cancelled_list = client.get("/bookings/me", params={"status": "cancelled"}, headers=att1_headers)
    assert cancelled_list.status_code == 200
    assert len(cancelled_list.json()) == 1
    assert cancelled_list.json()[0]["id"] == booking_id
