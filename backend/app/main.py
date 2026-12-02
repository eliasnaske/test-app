import os
import sqlite3
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, HTTPException, Response, status
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, StringConstraints

from app.db import connect

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


class TodoCreate(BaseModel):
    title: Title


class TodoUpdate(BaseModel):
    title: Title | None = None
    done: bool | None = None


class Todo(BaseModel):
    id: int
    title: str
    done: bool


def _to_todo(row: sqlite3.Row) -> Todo:
    return Todo(id=row["id"], title=row["title"], done=bool(row["done"]))


def create_app(db_path: str | None = None, static_dir: Path | None = FRONTEND_DIST) -> FastAPI:
    """Build the app. Run with: uvicorn --factory app.main:create_app"""
    conn = connect(db_path or os.environ.get("TODO_DB", "data/todos.db"))
    app = FastAPI(title="Todo")

    def get_row(todo_id: int) -> sqlite3.Row:
        row = conn.execute("SELECT * FROM todos WHERE id = ?", (todo_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Todo not found")
        return row

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/api/todos")
    def list_todos() -> list[Todo]:
        rows = conn.execute("SELECT * FROM todos ORDER BY id").fetchall()
        return [_to_todo(row) for row in rows]

    @app.post("/api/todos", status_code=status.HTTP_201_CREATED)
    def create_todo(body: TodoCreate) -> Todo:
        cur = conn.execute("INSERT INTO todos (title) VALUES (?)", (body.title,))
        conn.commit()
        assert cur.lastrowid is not None
        return _to_todo(get_row(cur.lastrowid))

    # Registered before the "/api/todos/{todo_id}" routes so "completed" isn't read as an id.
    @app.delete("/api/todos/completed", status_code=status.HTTP_204_NO_CONTENT)
    def clear_completed() -> Response:
        conn.execute("DELETE FROM todos WHERE done = 1")
        conn.commit()
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    @app.patch("/api/todos/{todo_id}")
    def update_todo(todo_id: int, body: TodoUpdate) -> Todo:
        get_row(todo_id)
        if body.title is not None:
            conn.execute("UPDATE todos SET title = ? WHERE id = ?", (body.title, todo_id))
        if body.done is not None:
            conn.execute("UPDATE todos SET done = ? WHERE id = ?", (int(body.done), todo_id))
        conn.commit()
        return _to_todo(get_row(todo_id))

    @app.delete("/api/todos/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
    def delete_todo(todo_id: int) -> Response:
        get_row(todo_id)
        conn.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
        conn.commit()
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    # Serve the built frontend (after `npm run build`) from the same port as the API.
    if static_dir is not None and static_dir.is_dir():
        app.mount("/", StaticFiles(directory=static_dir, html=True), name="frontend")

    return app
