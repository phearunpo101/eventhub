from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def test_announcements_fanout_ratings_and_public_organizer_profile(client: TestClient) -> None:
    org1_headers = register_and_get_headers(client, "Org Ann 1", "organn1@example.com", role="organizer")
    org2_headers = register_and_get_headers(client, "Org Ann 2", "organn2@example.com", role="organizer")
    att_headers = register_and_get_headers(client, "Att Ann", "attann@example.com", role="attendee")

    att_id = client.get("/me", headers=att_headers).json()["id"]

    pub_res = client.post(
        "/events",
        json={
            "title": "Cloud Summit Live",
            "description": "Cloud architecture deep dive with live demos and Q&A.",
            "category": "Tech",
            "location": "Seattle, WA",
            "date": (date.today() + timedelta(days=14)).isoformat(),
            "start_time": "09:00:00",
            "end_time": "16:00:00",
            "capacity": 40,
            "price": "30.00",
            "status": "published",
        },
        headers=org1_headers,
    )
    assert pub_res.status_code == 201
    event_id = pub_res.json()["id"]
    org1_id = pub_res.json()["organizer_id"]

    # Create a draft event (must NOT appear on public organizer profile)
    draft_res = client.post(
        "/events",
        json={
            "title": "Secret Draft Meetup",
            "description": "Unpublished draft event that should stay hidden publicly.",
            "category": "Networking",
            "location": "Seattle, WA",
            "date": (date.today() + timedelta(days=25)).isoformat(),
            "start_time": "18:00:00",
            "end_time": "20:00:00",
            "capacity": 20,
            "price": "0.00",
            "status": "draft",
        },
        headers=org1_headers,
    )
    assert draft_res.status_code == 201

    # Attendee books and reviews the published event
    assert client.post("/bookings", json={"event_id": event_id, "quantity": 1}, headers=att_headers).status_code == 201
    assert (
        client.post(f"/events/{event_id}/reviews", json={"rating": 5, "comment": "Superb!"}, headers=att_headers).status_code
        == 201
    )

    # Event listing & detail expose grouped average_rating and review_count
    listed = client.get("/events").json()["items"]
    assert len(listed) == 1
    assert listed[0]["average_rating"] == 5.0
    assert listed[0]["review_count"] == 1

    # Non-owner cannot post announcement -> 403
    assert (
        client.post(
            f"/events/{event_id}/announcements",
            json={"title": "Unauthorized", "message": "Should be rejected by RBAC."},
            headers=org2_headers,
        ).status_code
        == 403
    )

    # Owner posts announcement -> notifies confirmed attendee
    ann_res = client.post(
        f"/events/{event_id}/announcements",
        json={"title": "Room Changed to Hall B", "message": "Please check in at Hall B main doors."},
        headers=org1_headers,
    )
    assert ann_res.status_code == 201
    ann_id = ann_res.json()["id"]

    notifs = client.get("/notifications", headers=att_headers).json()
    assert any(n["title"] == "Update: Cloud Summit Live" for n in notifs)

    # Public can list announcements, owner can delete
    assert len(client.get(f"/events/{event_id}/announcements").json()) == 1
    assert client.delete(f"/events/{event_id}/announcements/{ann_id}", headers=org1_headers).status_code == 204
    assert client.get(f"/events/{event_id}/announcements").json() == []

    # Public organizer profile shows only published events + rating summary
    profile = client.get(f"/organizers/{org1_id}")
    assert profile.status_code == 200
    body = profile.json()
    assert body["name"] == "Org Ann 1"
    assert body["published_events_count"] == 1
    assert body["total_reviews"] == 1
    assert body["average_rating"] == 5.0
    assert len(body["events"]) == 1

    # Non-organizer user ID returns 404
    assert client.get(f"/organizers/{att_id}").status_code == 404
