from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def test_request_timing_header_present(client: TestClient) -> None:
    res = client.get("/health")
    assert res.status_code == 200
    assert "x-process-time" in res.headers
    assert res.headers["x-process-time"].endswith("ms")


def test_organizer_dashboard_rich_analytics(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org Rich", "orgrich@example.com", role="organizer")
    att1_headers = register_and_get_headers(client, "Att Rich 1", "attrich1@example.com", role="attendee")
    att2_headers = register_and_get_headers(client, "Att Rich 2", "attrich2@example.com", role="attendee")

    e1 = client.post(
        "/events",
        json={
            "title": "Tech Deep Dive",
            "description": "Engineering workshop with full capacity and waitlist.",
            "category": "Tech",
            "location": "Austin, TX",
            "date": (date.today() + timedelta(days=5)).isoformat(),
            "start_time": "10:00:00",
            "end_time": "14:00:00",
            "capacity": 2,
            "price": "50.00",
            "status": "published",
        },
        headers=org_headers,
    ).json()["id"]

    e2 = client.post(
        "/events",
        json={
            "title": "Acoustic Night",
            "description": "Live indie acoustic music evening.",
            "category": "Music",
            "location": "Austin, TX",
            "date": (date.today() + timedelta(days=12)).isoformat(),
            "start_time": "19:00:00",
            "end_time": "22:00:00",
            "capacity": 10,
            "price": "20.00",
            "status": "published",
        },
        headers=org_headers,
    ).json()["id"]

    # Fill e1 completely (2 seats), check in booking, add att2 to waitlist, submit a 5-star review
    b1 = client.post("/bookings", json={"event_id": e1, "quantity": 2}, headers=att1_headers).json()["id"]
    assert client.post(f"/organizer/events/{e1}/attendees/{b1}/checkin", headers=org_headers).status_code == 200
    assert client.post(f"/events/{e1}/waitlist", headers=att2_headers).status_code == 201
    assert (
        client.post(f"/events/{e1}/reviews", json={"rating": 5, "comment": "Awesome!"}, headers=att1_headers).status_code
        == 201
    )

    # Book 1 seat on e2 (not checked in) and review with 3 stars -> overall average = 4.0
    assert client.post("/bookings", json={"event_id": e2, "quantity": 1}, headers=att2_headers).status_code == 201
    assert client.post(f"/events/{e2}/reviews", json={"rating": 3}, headers=att2_headers).status_code == 201

    dash = client.get("/organizer/dashboard", headers=org_headers)
    assert dash.status_code == 200
    body = dash.json()

    assert body["total_confirmed_bookings"] == 3
    assert body["total_checked_in"] == 2
    assert body["check_in_rate"] == 66.7
    assert body["total_waitlisted"] == 1
    assert body["average_rating"] == 4.0
    assert body["total_revenue"] == "120.00"

    assert len(body["category_breakdown"]) == 2
    assert body["category_breakdown"][0]["category"] == "Tech"
    assert body["category_breakdown"][0]["confirmed_bookings"] == 2
    assert body["category_breakdown"][0]["revenue"] == "100.00"
    assert body["category_breakdown"][1]["category"] == "Music"
    assert body["category_breakdown"][1]["confirmed_bookings"] == 1
