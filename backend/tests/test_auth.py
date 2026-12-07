from fastapi.testclient import TestClient


def test_register_login_and_profile(client: TestClient) -> None:
    register_res = client.post(
        "/register",
        json={
            "name": "Jane Doe",
            "email": "jane@example.com",
            "password": "StrongPassword123",
            "role": "attendee",
        },
    )
    assert register_res.status_code == 201
    data = register_res.json()
    assert data["user"]["email"] == "jane@example.com"
    assert data["user"]["role"] == "attendee"
    token = data["access_token"]

    # Duplicate email -> 400
    dup_res = client.post(
        "/register",
        json={
            "name": "Jane Two",
            "email": "jane@example.com",
            "password": "StrongPassword123",
            "role": "attendee",
        },
    )
    assert dup_res.status_code == 400

    # Valid login -> 200
    login_res = client.post(
        "/login",
        json={"email": "jane@example.com", "password": "StrongPassword123"},
    )
    assert login_res.status_code == 200
    assert "access_token" in login_res.json()

    # Invalid password -> 401
    bad_login = client.post(
        "/login",
        json={"email": "jane@example.com", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # Unauthenticated /me -> 401
    assert client.get("/me").status_code == 401

    # Authenticated /me GET & PUT
    headers = {"Authorization": f"Bearer {token}"}
    me_res = client.get("/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["name"] == "Jane Doe"

    update_res = client.put("/me", json={"name": "Jane Updated"}, headers=headers)
    assert update_res.status_code == 200
    assert update_res.json()["name"] == "Jane Updated"
