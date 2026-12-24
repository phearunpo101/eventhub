from datetime import date, timedelta
from fastapi.testclient import TestClient

from tests.conftest import register_and_get_headers


def test_promo_code_discount_and_max_uses(client: TestClient) -> None:
    org_headers = register_and_get_headers(client, "Org Promo", "orgpromo@example.com", role="organizer")
    att1_headers = register_and_get_headers(client, "Att Promo 1", "attp1@example.com", role="attendee")
    att2_headers = register_and_get_headers(client, "Att Promo 2", "attp2@example.com", role="attendee")

    ev_res = client.post(
        "/events",
        json={
            "title": "Design Conf 2026",
            "description": "Two-day design systems conference with early-bird promo codes.",
            "category": "Conference",
            "location": "Miami, FL",
            "date": (date.today() + timedelta(days=20)).isoformat(),
            "start_time": "09:00:00",
            "end_time": "17:00:00",
            "capacity": 50,
            "price": "100.00",
            "status": "published",
        },
        headers=org_headers,
    )
    assert ev_res.status_code == 201
    event_id = ev_res.json()["id"]

    # Organizer creates 25% off promo with max_uses=1
    promo_res = client.post(
        f"/organizer/events/{event_id}/promos",
        json={"code": " early25 ", "discount_percent": 25, "max_uses": 1},
        headers=org_headers,
    )
    assert promo_res.status_code == 201
    assert promo_res.json()["code"] == "EARLY25"

    # Public validation succeeds
    val = client.get(f"/events/{event_id}/promos/validate", params={"code": "early25"})
    assert val.status_code == 200
    assert val.json()["valid"] is True
    assert val.json()["discount_percent"] == 25

    # Attendee 1 books 2 tickets with EARLY25 -> 2 * $100 * 0.75 = $150.00
    b1 = client.post(
        "/bookings",
        json={"event_id": event_id, "quantity": 2, "promo_code": "early25"},
        headers=att1_headers,
    )
    assert b1.status_code == 201
    assert b1.json()["promo_code_used"] == "EARLY25"
    assert b1.json()["total_paid"] == "150.00"

    # Organizer dashboard reflects net discounted revenue ($150.00)
    dash = client.get("/organizer/dashboard", headers=org_headers).json()
    assert dash["total_revenue"] == "150.00"

    # Promo is now exhausted (max_uses=1) -> Attendee 2 rejected with 400
    b2 = client.post(
        "/bookings",
        json={"event_id": event_id, "quantity": 1, "promo_code": "EARLY25"},
        headers=att2_headers,
    )
    assert b2.status_code == 400


def test_password_reset_flow_and_token_purpose_isolation(client: TestClient) -> None:
    reg = client.post(
        "/register",
        json={
            "name": "Reset User",
            "email": "resetuser@example.com",
            "password": "OldPassword123!",
            "role": "attendee",
        },
    )
    assert reg.status_code == 201
    access_token = reg.json()["access_token"]

    # Regular access token must NOT be accepted for password reset
    misuse = client.post(
        "/password-reset/confirm",
        json={"token": access_token, "new_password": "NewPassword456!"},
    )
    assert misuse.status_code == 400

    # Request reset token (returned in non-production test environment)
    req = client.post("/password-reset/request", json={"email": "resetuser@example.com"})
    assert req.status_code == 200
    reset_token = req.json()["reset_token"]
    assert reset_token is not None

    # Reset token must NOT work as a Bearer access token on /me
    assert client.get("/me", headers={"Authorization": f"Bearer {reset_token}"}).status_code == 401

    # Confirm reset with valid reset token
    conf = client.post(
        "/password-reset/confirm",
        json={"token": reset_token, "new_password": "NewPassword456!"},
    )
    assert conf.status_code == 200

    # Old password fails, new password succeeds
    assert (
        client.post("/login", json={"email": "resetuser@example.com", "password": "OldPassword123!"}).status_code
        == 401
    )
    assert (
        client.post("/login", json={"email": "resetuser@example.com", "password": "NewPassword456!"}).status_code
        == 200
    )
