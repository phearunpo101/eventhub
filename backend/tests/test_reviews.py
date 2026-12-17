from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def _create_event(client: TestClient, headers: dict[str, str]) -> int:
    res = client.post(
        "/events",
        json={
            "title": "Product Craft Conference",
            "description": "Talks on design systems, UX engineering, and product discovery.",
            "category": "Conference",
            "location": "San Diego, CA",
            "date": (date.today() + timedelta(days=8)).isoformat(),
            "start_time": "09:00:00",
            "end_time": "17:00:00",
            "capacity": 30,
            "price": "50.00",
            "status": "published",
        },
        headers=headers,
    )
    assert res.status_code == 201
    return res.json()["id"]


def test_verified_attendee_reviews_and_average_rating(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org Rev", "orgrev@example.com", role="organizer")
    att1_headers = register_and_get_headers(client, "Att Rev 1", "attrev1@example.com", role="attendee")
    att2_headers = register_and_get_headers(client, "Att Rev 2", "attrev2@example.com", role="attendee")

    event_id = _create_event(client, org_headers)

    # Organizer cannot review own event -> 400
    assert (
        client.post(f"/events/{event_id}/reviews", json={"rating": 5}, headers=org_headers).status_code
        == 400
    )

    # Unbooked attendee cannot review -> 403
    assert (
        client.post(
            f"/events/{event_id}/reviews",
            json={"rating": 4, "comment": "Looks cool"},
            headers=att1_headers,
        ).status_code
        == 403
    )

    # Both attendees book the event
    assert client.post("/bookings", json={"event_id": event_id, "quantity": 1}, headers=att1_headers).status_code == 201
    assert client.post("/bookings", json={"event_id": event_id, "quantity": 1}, headers=att2_headers).status_code == 201

    # Attendee 1 submits a 5-star review
    r1 = client.post(
        f"/events/{event_id}/reviews",
        json={"rating": 5, "comment": "Fantastic speakers and smooth organization!"},
        headers=att1_headers,
    )
    assert r1.status_code == 201
    r1_id = r1.json()["id"]

    # Attendee 2 submits a 3-star review -> average should be 4.0
    r2 = client.post(
        f"/events/{event_id}/reviews",
        json={"rating": 3, "comment": "Good content, room was a bit crowded."},
        headers=att2_headers,
    )
    assert r2.status_code == 201

    summary = client.get(f"/events/{event_id}/reviews").json()
    assert summary["review_count"] == 2
    assert summary["average_rating"] == 4.0

    # Attendee 2 updates their review to 4 stars -> average becomes 4.5
    upd = client.post(
        f"/events/{event_id}/reviews",
        json={"rating": 4, "comment": "Updated after afternoon workshop — great!"},
        headers=att2_headers,
    )
    assert upd.status_code == 201
    summary2 = client.get(f"/events/{event_id}/reviews").json()
    assert summary2["review_count"] == 2
    assert summary2["average_rating"] == 4.5

    # Attendee 2 cannot delete Attendee 1's review -> 403
    assert client.delete(f"/reviews/{r1_id}", headers=att2_headers).status_code == 403

    # Attendee 1 deletes their own review -> 204
    assert client.delete(f"/reviews/{r1_id}", headers=att1_headers).status_code == 204
    summary3 = client.get(f"/events/{event_id}/reviews").json()
    assert summary3["review_count"] == 1
    assert summary3["average_rating"] == 4.0
