from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def test_banner_upload_validation_and_authorization(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org Up", "orgup@example.com", role="organizer")
    att_headers = register_and_get_headers(client, "Att Up", "attup@example.com", role="attendee")

    # Attendee rejected -> 403
    att_res = client.post(
        "/uploads/banner",
        files={"file": ("test.png", b"\x89PNG\r\n\x1a\nfake", "image/png")},
        headers=att_headers,
    )
    assert att_res.status_code == 403

    # Unsupported MIME rejected -> 400
    bad_res = client.post(
        "/uploads/banner",
        files={"file": ("notes.txt", b"hello", "text/plain")},
        headers=org_headers,
    )
    assert bad_res.status_code == 400

    # Valid PNG accepted -> 201 and URL returned
    ok_res = client.post(
        "/uploads/banner",
        files={"file": ("banner.png", b"\x89PNG\r\n\x1a\ncontent", "image/png")},
        headers=org_headers,
    )
    assert ok_res.status_code == 201
    url = ok_res.json()["url"]
    assert "/uploads/banners/" in url
    assert url.endswith(".png")


def test_event_duplication_and_notifications_lifecycle(client: TestClient) -> None:
    org1_headers = register_and_get_headers(client, "Org Dup 1", "orgdup1@example.com", role="organizer")
    org2_headers = register_and_get_headers(client, "Org Dup 2", "orgdup2@example.com", role="organizer")
    att_headers = register_and_get_headers(client, "Att Notif", "attnotif@example.com", role="attendee")

    create_res = client.post(
        "/events",
        json={
            "title": "Annual Robotics Expo",
            "description": "Showcasing autonomous robotics, sensors, and embedded AI.",
            "category": "Tech",
            "location": "San Jose, CA",
            "date": (date.today() + timedelta(days=15)).isoformat(),
            "start_time": "10:00:00",
            "end_time": "17:00:00",
            "capacity": 25,
            "price": "35.00",
            "status": "published",
        },
        headers=org1_headers,
    )
    assert create_res.status_code == 201
    event_id = create_res.json()["id"]

    # Non-owner cannot duplicate -> 403
    assert client.post(f"/events/{event_id}/duplicate", headers=org2_headers).status_code == 403

    # Owner duplicates event -> created as draft with "(Copy)"
    dup_res = client.post(f"/events/{event_id}/duplicate", headers=org1_headers)
    assert dup_res.status_code == 201
    assert dup_res.json()["title"] == "Annual Robotics Expo (Copy)"
    assert dup_res.json()["status"] == "draft"
    assert dup_res.json()["id"] != event_id

    # Attendee books and then cancels -> 2 unread notifications generated
    book = client.post("/bookings", json={"event_id": event_id, "quantity": 1}, headers=att_headers)
    assert book.status_code == 201
    assert client.delete(f"/bookings/{book.json()['id']}", headers=att_headers).status_code == 200

    unread = client.get("/notifications/unread-count", headers=att_headers)
    assert unread.status_code == 200
    assert unread.json()["unread_count"] == 2

    items = client.get("/notifications", headers=att_headers).json()
    assert len(items) == 2
    assert items[0]["title"] == "Booking Cancelled"
    assert items[1]["title"] == "Booking Confirmed"

    # Mark first notification read -> unread becomes 1
    mark_one = client.post(f"/notifications/{items[0]['id']}/read", headers=att_headers)
    assert mark_one.status_code == 200
    assert mark_one.json()["is_read"] is True
    assert client.get("/notifications/unread-count", headers=att_headers).json()["unread_count"] == 1

    # Mark all read -> unread becomes 0
    mark_all = client.post("/notifications/read-all", headers=att_headers)
    assert mark_all.status_code == 200
    assert mark_all.json()["unread_count"] == 0
