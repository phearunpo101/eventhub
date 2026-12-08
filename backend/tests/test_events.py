from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def _sample_event_payload(days_ahead: int = 10, **overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "title": "FastAPI Architecture Workshop",
        "description": "Learn clean architecture patterns with FastAPI and SQLAlchemy.",
        "category": "Tech",
        "location": "San Francisco, CA",
        "date": (date.today() + timedelta(days=days_ahead)).isoformat(),
        "start_time": "10:00:00",
        "end_time": "14:00:00",
        "capacity": 50,
        "price": "29.99",
        "image_url": "https://example.com/banner.jpg",
    }
    payload.update(overrides)
    return payload


def test_event_crud_and_authorization(client: TestClient) -> None:
    org1_headers = register_and_get_headers(client, "Org One", "org1@example.com", role="organizer")
    org2_headers = register_and_get_headers(client, "Org Two", "org2@example.com", role="organizer")
    att_headers = register_and_get_headers(client, "Attendee", "att@example.com", role="attendee")

    # Attendee cannot create event -> 403
    assert client.post("/events", json=_sample_event_payload(), headers=att_headers).status_code == 403

    # Organizer creates event -> 201
    create_res = client.post("/events", json=_sample_event_payload(), headers=org1_headers)
    assert create_res.status_code == 201
    event_id = create_res.json()["id"]
    assert create_res.json()["available_seats"] == 50

    # Guest can list and read events
    list_res = client.get("/events", params={"search": "FastAPI", "category": "Tech"})
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    # Second organizer cannot update or delete first organizer's event -> 403
    assert (
        client.put(f"/events/{event_id}", json={"title": "Hijacked Title"}, headers=org2_headers).status_code
        == 403
    )
    assert client.delete(f"/events/{event_id}", headers=org2_headers).status_code == 403

    # Owner updates event -> 200
    upd_res = client.put(
        f"/events/{event_id}",
        json={"title": "FastAPI Architecture Masterclass", "capacity": 80},
        headers=org1_headers,
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["title"] == "FastAPI Architecture Masterclass"
    assert upd_res.json()["capacity"] == 80

    # Owner deletes event -> 204
    del_res = client.delete(f"/events/{event_id}", headers=org1_headers)
    assert del_res.status_code == 204
    assert client.get(f"/events/{event_id}").status_code == 404


def test_event_validation_rules(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org Val", "orgval@example.com", role="organizer")

    # Past date rejected
    assert client.post("/events", json=_sample_event_payload(days_ahead=-1), headers=org_headers).status_code == 422
    # Negative price rejected
    assert client.post("/events", json=_sample_event_payload(price="-5.00"), headers=org_headers).status_code == 422
    # Zero capacity rejected
    assert client.post("/events", json=_sample_event_payload(capacity=0), headers=org_headers).status_code == 422
    # End time before start time rejected
    assert (
        client.post(
            "/events",
            json=_sample_event_payload(start_time="15:00:00", end_time="12:00:00"),
            headers=org_headers,
        ).status_code
        == 422
    )
