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


def test_event_search_filters_sorting_and_pagination(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org Filter", "orgfilter@example.com", role="organizer")

    # Categories endpoint returns configured list
    cat_res = client.get("/events/categories")
    assert cat_res.status_code == 200
    assert "Tech" in cat_res.json()

    events_to_create = [
        _sample_event_payload(
            days_ahead=5,
            title="Free Community Tech Meetup",
            category="Tech",
            location="Seattle, WA",
            price="0.00",
        ),
        _sample_event_payload(
            days_ahead=12,
            title="Indie Music Festival",
            category="Music",
            location="Austin, TX",
            price="75.00",
        ),
        _sample_event_payload(
            days_ahead=20,
            title="Design Systems Workshop",
            category="Workshop",
            location="Seattle, WA",
            price="25.00",
        ),
    ]
    for payload in events_to_create:
        res = client.post("/events", json=payload, headers=org_headers)
        assert res.status_code == 201

    # Free-only filter
    free_res = client.get("/events", params={"free_only": True})
    assert free_res.status_code == 200
    assert free_res.json()["total"] == 1
    assert free_res.json()["items"][0]["title"] == "Free Community Tech Meetup"

    # Location filter
    seattle_res = client.get("/events", params={"location": "seattle"})
    assert seattle_res.status_code == 200
    assert seattle_res.json()["total"] == 2

    # Date range filter
    date_from = (date.today() + timedelta(days=10)).isoformat()
    date_to = (date.today() + timedelta(days=15)).isoformat()
    range_res = client.get("/events", params={"date_from": date_from, "date_to": date_to})
    assert range_res.status_code == 200
    assert range_res.json()["total"] == 1
    assert range_res.json()["items"][0]["title"] == "Indie Music Festival"

    # Sort by price descending
    sort_res = client.get("/events", params={"sort_by": "price_desc"})
    assert sort_res.status_code == 200
    titles = [item["title"] for item in sort_res.json()["items"]]
    assert titles == [
        "Indie Music Festival",
        "Design Systems Workshop",
        "Free Community Tech Meetup",
    ]

    # Pagination
    page1 = client.get("/events", params={"page": 1, "limit": 2})
    page2 = client.get("/events", params={"page": 2, "limit": 2})
    assert page1.status_code == 200
    assert page2.status_code == 200
    assert page1.json()["pages"] == 2
    assert len(page1.json()["items"]) == 2
    assert len(page2.json()["items"]) == 1
