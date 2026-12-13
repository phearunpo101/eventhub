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


def test_change_password_flow(client: TestClient) -> None:
    reg = client.post(
        "/register",
        json={
            "name": "Sam Security",
            "email": "sam@example.com",
            "password": "InitialPassword1!",
            "role": "attendee",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # Wrong current password -> 400
    wrong_cur = client.put(
        "/me/password",
        json={"current_password": "WrongPassword1!", "new_password": "NewPassword2!"},
        headers=headers,
    )
    assert wrong_cur.status_code == 400

    # Same password -> 400
    same_pw = client.put(
        "/me/password",
        json={"current_password": "InitialPassword1!", "new_password": "InitialPassword1!"},
        headers=headers,
    )
    assert same_pw.status_code == 400

    # Valid password change -> 200
    ok_res = client.put(
        "/me/password",
        json={"current_password": "InitialPassword1!", "new_password": "NewPassword2!"},
        headers=headers,
    )
    assert ok_res.status_code == 200

    # Old password fails login, new password succeeds
    assert (
        client.post("/login", json={"email": "sam@example.com", "password": "InitialPassword1!"}).status_code
        == 401
    )
    assert (
        client.post("/login", json={"email": "sam@example.com", "password": "NewPassword2!"}).status_code
        == 200
    )
