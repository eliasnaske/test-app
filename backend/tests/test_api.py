import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture
def client() -> TestClient:
    return TestClient(create_app(db_path=":memory:", static_dir=None))


def test_health(client: TestClient) -> None:
    assert client.get("/api/health").json() == {"status": "ok"}


def test_starts_empty(client: TestClient) -> None:
    assert client.get("/api/todos").json() == []


def test_create_and_list(client: TestClient) -> None:
    res = client.post("/api/todos", json={"title": "  Buy milk  "})
    assert res.status_code == 201
    assert res.json() == {"id": 1, "title": "Buy milk", "done": False}
    assert client.get("/api/todos").json() == [res.json()]


def test_rejects_empty_title(client: TestClient) -> None:
    assert client.post("/api/todos", json={"title": "   "}).status_code == 422


def test_toggle_done(client: TestClient) -> None:
    todo = client.post("/api/todos", json={"title": "Buy milk"}).json()
    res = client.patch(f"/api/todos/{todo['id']}", json={"done": True})
    assert res.status_code == 200
    assert res.json()["done"] is True


def test_rename(client: TestClient) -> None:
    todo = client.post("/api/todos", json={"title": "Buy milk"}).json()
    res = client.patch(f"/api/todos/{todo['id']}", json={"title": "Buy oat milk"})
    assert res.json()["title"] == "Buy oat milk"


def test_delete(client: TestClient) -> None:
    todo = client.post("/api/todos", json={"title": "Buy milk"}).json()
    assert client.delete(f"/api/todos/{todo['id']}").status_code == 204
    assert client.get("/api/todos").json() == []


def test_unknown_todo_is_404(client: TestClient) -> None:
    assert client.patch("/api/todos/99", json={"done": True}).status_code == 404
    assert client.delete("/api/todos/99").status_code == 404


def test_clear_completed(client: TestClient) -> None:
    keep = client.post("/api/todos", json={"title": "Buy milk"}).json()
    for title in ("Write report", "Book dentist"):
        todo = client.post("/api/todos", json={"title": title}).json()
        client.patch(f"/api/todos/{todo['id']}", json={"done": True})
    res = client.delete("/api/todos/completed")
    assert res.status_code == 200
    assert res.json() == {"deleted": 2}
    assert client.get("/api/todos").json() == [keep]


def test_clear_completed_with_nothing_done(client: TestClient) -> None:
    client.post("/api/todos", json={"title": "Buy milk"})
    assert client.delete("/api/todos/completed").json() == {"deleted": 0}
    assert len(client.get("/api/todos").json()) == 1
