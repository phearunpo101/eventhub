from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def _create_event(client: TestClient, headers: dict[str, str], capacity: int = 1) -> int:
    res = client.post(
        "/events",
        json={
            "title": "Architecture Day 2027",
            "description": "Full-day systems design summit with multi-track agenda.",
            "category": "Conference",
            "location": "New York, NY",
            "date": (date.today() + timedelta(days=12)).isoformat(),
            "start_time": "09:00:00",
            "end_time": "17:00:00",
            "capacity": capacity,
            "price": "45.00",
            "status": "published",
        },
        headers=headers,
    )
    assert res.status_code == 201
    return res.json()["id"]


def test_event_agenda_crud_and_validation(client: TestClient) -> None:
    org1_headers = register_and_get_headers(client, "Org Agenda 1", "orgag1@example.com", role="organizer")
    org2_headers = register_and_get_headers(client, "Org Agenda 2", "orgag2@example.com", role="organizer")

    event_id = _create_event(client, org1_headers, capacity=20)

    # End time before start time rejected -> 422
    bad_res = client.post(
        f"/events/{event_id}/agenda",
        json={
            "title": "Broken Slot",
            "start_time": "14:00:00",
            "end_time": "13:00:00",
        },
        headers=org1_headers,
    )
    assert bad_res.status_code == 422

    # Non-owner blocked -> 403
    assert (
        client.post(
            f"/events/{event_id}/agenda",
            json={"title": "Unauthorized Session", "start_time": "10:00:00", "end_time": "11:00:00"},
            headers=org2_headers,
        ).status_code
        == 403
    )

    # Add two sessions out of chronological order -> list returns them sorted by start_time
    s2 = client.post(
        f"/events/{event_id}/agenda",
        json={
            "title": "Afternoon Workshop",
            "speaker": "Alex Rivera",
            "start_time": "13:30:00",
            "end_time": "15:00:00",
        },
        headers=org1_headers,
    )
    s1 = client.post(
        f"/events/{event_id}/agenda",
        json={
            "title": "Opening Keynote",
            "speaker": "Dr. Sarah Lin",
            "start_time": "09:15:00",
            "end_time": "10:00:00",
        },
        headers=org1_headers,
    )
    assert s1.status_code == 201
    assert s2.status_code == 201

    agenda = client.get(f"/events/{event_id}/agenda").json()
    assert [item["title"] for item in agenda] == ["Opening Keynote", "Afternoon Workshop"]

    # Owner deletes first session -> 204
    assert client.delete(f"/events/{event_id}/agenda/{s1.json()['id']}", headers=org1_headers).status_code == 204
    assert len(client.get(f"/events/{event_id}/agenda").json()) == 1


def test_organizer_waitlist_roster_and_user_data_export(client: TestClient) -> None:
    org1_headers = register_and_get_headers(client, "Org WL Roster", "orgwlr@example.com", role="organizer")
    org2_headers = register_and_get_headers(client, "Org WL Other", "orgwlo@example.com", role="organizer")
    att1_headers = register_and_get_headers(client, "Booked Attendee", "booked@example.com", role="attendee")
    att2_headers = register_and_get_headers(client, "Waitlist First", "wlfirst@example.com", role="attendee")
    att3_headers = register_and_get_headers(client, "Waitlist Second", "wlsecond@example.com", role="attendee")

    event_id = _create_event(client, org1_headers, capacity=1)

    # Fill capacity, favorite event, and add two users to waitlist
    assert client.post("/bookings", json={"event_id": event_id, "quantity": 1}, headers=att1_headers).status_code == 201
    assert client.post(f"/favorites/{event_id}", headers=att1_headers).status_code == 200
    assert client.post(f"/events/{event_id}/waitlist", headers=att2_headers).status_code == 201
    assert client.post(f"/events/{event_id}/waitlist", headers=att3_headers).status_code == 201

    # Non-owner blocked from waitlist roster -> 403
    assert client.get(f"/organizer/events/{event_id}/waitlist", headers=org2_headers).status_code == 403

    # Owner receives FIFO waitlist roster with positions 1 and 2
    wl = client.get(f"/organizer/events/{event_id}/waitlist", headers=org1_headers)
    assert wl.status_code == 200
    wl_body = wl.json()
    assert len(wl_body) == 2
    assert wl_body[0]["position"] == 1
    assert wl_body[0]["attendee_email"] == "wlfirst@example.com"
    assert wl_body[1]["position"] == 2
    assert wl_body[1]["attendee_email"] == "wlsecond@example.com"

    # Attendee 1 exports their full account data
    exp = client.get("/me/export", headers=att1_headers)
    assert exp.status_code == 200
    exp_body = exp.json()
    assert exp_body["profile"]["email"] == "booked@example.com"
    assert len(exp_body["bookings"]) == 1
    assert exp_body["favorite_event_ids"] == [event_id]
    assert len(exp_body["notifications"]) >= 1
