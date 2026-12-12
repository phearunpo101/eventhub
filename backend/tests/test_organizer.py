from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def _create_event(
    client: TestClient,
    headers: dict[str, str],
    title: str = "DevOps Conference",
    category: str = "Tech",
    capacity: int = 10,
    price: str = "50.00",
) -> int:
    res = client.post(
        "/events",
        json={
            "title": title,
            "description": "Deep dive into deployment pipelines, observability, and SRE.",
            "category": category,
            "location": "Boston, MA",
            "date": (date.today() + timedelta(days=15)).isoformat(),
            "start_time": "09:30:00",
            "end_time": "16:30:00",
            "capacity": capacity,
            "price": price,
        },
        headers=headers,
    )
    assert res.status_code == 201, res.text
    return res.json()["id"]


def test_organizer_dashboard_attendees_and_rbac(client: TestClient) -> None:
    org1_headers = register_and_get_headers(client, "Org Alpha", "orgalpha@example.com", role="organizer")
    org2_headers = register_and_get_headers(client, "Org Beta", "orgbeta@example.com", role="organizer")
    att1_headers = register_and_get_headers(client, "Alice Attendee", "alice@example.com", role="attendee")
    att2_headers = register_and_get_headers(client, "Bob Attendee", "bob@example.com", role="attendee")

    # Guest blocked -> 401
    assert client.get("/organizer/dashboard").status_code == 401

    # Attendee blocked from organizer endpoints -> 403
    assert client.get("/organizer/dashboard", headers=att1_headers).status_code == 403

    event_id = _create_event(client, org1_headers, capacity=4, price="25.00")

    # Attendee blocked from viewing event attendees -> 403
    assert client.get(f"/organizer/events/{event_id}/attendees", headers=att1_headers).status_code == 403

    # Second organizer blocked from viewing first organizer's event attendees -> 403
    assert client.get(f"/organizer/events/{event_id}/attendees", headers=org2_headers).status_code == 403

    # Organizer cannot book their own event -> 400
    self_book = client.post("/bookings", json={"event_id": event_id}, headers=org1_headers)
    assert self_book.status_code == 400

    # Two attendees book the event, one cancels
    b1 = client.post("/bookings", json={"event_id": event_id}, headers=att1_headers)
    b2 = client.post("/bookings", json={"event_id": event_id}, headers=att2_headers)
    assert b1.status_code == 201
    assert b2.status_code == 201
    assert client.delete(f"/bookings/{b2.json()['id']}", headers=att2_headers).status_code == 200

    # Organizer dashboard reflects 1 confirmed booking, $25.00 revenue, 25.0% occupancy
    dash = client.get("/organizer/dashboard", headers=org1_headers)
    assert dash.status_code == 200
    body = dash.json()
    assert body["total_events"] == 1
    assert body["upcoming_events"] == 1
    assert body["total_confirmed_bookings"] == 1
    assert body["total_revenue"] == "25.00"
    assert body["average_occupancy_rate"] == 25.0
    assert len(body["events"]) == 1
    assert body["events"][0]["available_seats"] == 3

    # Organizer attendee roster returns both bookings and supports status filter
    all_attendees = client.get(f"/organizer/events/{event_id}/attendees", headers=org1_headers)
    assert all_attendees.status_code == 200
    assert len(all_attendees.json()) == 2

    confirmed_only = client.get(
        f"/organizer/events/{event_id}/attendees",
        params={"status": "confirmed"},
        headers=org1_headers,
    )
    assert confirmed_only.status_code == 200
    assert len(confirmed_only.json()) == 1
    assert confirmed_only.json()[0]["attendee_email"] == "alice@example.com"


def test_event_category_validation(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org Cat", "orgcat@example.com", role="organizer")

    invalid_res = client.post(
        "/events",
        json={
            "title": "Invalid Category Event",
            "description": "This event uses an unsupported category name.",
            "category": "Underwater Basket Weaving",
            "location": "Remote",
            "date": (date.today() + timedelta(days=5)).isoformat(),
            "start_time": "10:00:00",
            "end_time": "12:00:00",
            "capacity": 20,
            "price": "0.00",
        },
        headers=org_headers,
    )
    assert invalid_res.status_code == 422
