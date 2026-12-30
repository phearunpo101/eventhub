from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def _create_event(client: TestClient, headers: dict[str, str]) -> int:
    res = client.post(
        "/events",
        json={
            "title": "DevTools Live 2026",
            "description": "Live sessions on developer tooling, testing, and CI/CD.",
            "category": "Tech",
            "location": "Boston, MA",
            "date": (date.today() + timedelta(days=10)).isoformat(),
            "start_time": "10:00:00",
            "end_time": "16:00:00",
            "capacity": 30,
            "price": "25.00",
            "status": "published",
        },
        headers=headers,
    )
    assert res.status_code == 201
    return res.json()["id"]


def test_event_qa_workflow_and_notifications(client: TestClient) -> None:
    org1_headers = register_and_get_headers(client, "Org QA 1", "orgqa1@example.com", role="organizer")
    org2_headers = register_and_get_headers(client, "Org QA 2", "orgqa2@example.com", role="organizer")
    att_headers = register_and_get_headers(client, "Att QA", "attqa@example.com", role="attendee")

    event_id = _create_event(client, org1_headers)

    # Attendee asks a question -> organizer receives notification
    ask_res = client.post(
        f"/events/{event_id}/questions",
        json={"question": "Will lunch and coffee be provided during the break?"},
        headers=att_headers,
    )
    assert ask_res.status_code == 201
    qid = ask_res.json()["id"]
    assert ask_res.json()["answer"] is None

    org_notifs = client.get("/notifications", headers=org1_headers).json()
    assert any("New Question" in n["title"] for n in org_notifs)

    # Other organizer cannot answer -> 403
    assert (
        client.put(
            f"/events/{event_id}/questions/{qid}/answer",
            json={"answer": "Not my event"},
            headers=org2_headers,
        ).status_code
        == 403
    )

    # Owner answers -> attendee receives notification
    ans_res = client.put(
        f"/events/{event_id}/questions/{qid}/answer",
        json={"answer": "Yes! Coffee, pastries, and lunch are included."},
        headers=org1_headers,
    )
    assert ans_res.status_code == 200
    assert ans_res.json()["answered_at"] is not None

    att_notifs = client.get("/notifications", headers=att_headers).json()
    assert any("Question Answered" in n["title"] for n in att_notifs)

    # Author deletes their own question -> 204
    assert client.delete(f"/events/{event_id}/questions/{qid}", headers=att_headers).status_code == 204
    assert client.get(f"/events/{event_id}/questions").json() == []


def test_door_checkin_by_ticket_code(client: TestClient) -> None:
    org1_headers = register_and_get_headers(client, "Org Code 1", "orgcode1@example.com", role="organizer")
    org2_headers = register_and_get_headers(client, "Org Code 2", "orgcode2@example.com", role="organizer")
    att_headers = register_and_get_headers(client, "Att Code", "attcode@example.com", role="attendee")

    event_id = _create_event(client, org1_headers)
    booking = client.post("/bookings", json={"event_id": event_id, "quantity": 2}, headers=att_headers).json()
    ticket_code = booking["ticket_code"]

    # Non-owner blocked -> 403
    assert (
        client.post(
            f"/organizer/events/{event_id}/checkin-by-code",
            json={"ticket_code": ticket_code},
            headers=org2_headers,
        ).status_code
        == 403
    )

    # Unknown ticket code -> 404
    assert (
        client.post(
            f"/organizer/events/{event_id}/checkin-by-code",
            json={"ticket_code": "EH-9999-ZZZZZZ"},
            headers=org1_headers,
        ).status_code
        == 404
    )

    # Valid lowercase code succeeds -> 200
    ok_res = client.post(
        f"/organizer/events/{event_id}/checkin-by-code",
        json={"ticket_code": ticket_code.lower()},
        headers=org1_headers,
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["checked_in_at"] is not None

    # Checking in the same ticket code again -> 409
    dup_res = client.post(
        f"/organizer/events/{event_id}/checkin-by-code",
        json={"ticket_code": ticket_code},
        headers=org1_headers,
    )
    assert dup_res.status_code == 409
