"""Fill an empty database with sample todos: uv run python -m app.seed"""

import os

from app.db import connect

SAMPLE_TODOS = [
    ("Buy milk", False),
    ("Write the weekly report", True),
    ("Book dentist appointment", False),
]


def main() -> None:
    conn = connect(os.environ.get("TODO_DB", "data/todos.db"))
    if conn.execute("SELECT COUNT(*) FROM todos").fetchone()[0] > 0:
        print("Database already has todos, not seeding.")
        return
    conn.executemany(
        "INSERT INTO todos (title, done) VALUES (?, ?)",
        [(title, int(done)) for title, done in SAMPLE_TODOS],
    )
    conn.commit()
    print(f"Added {len(SAMPLE_TODOS)} sample todos.")


if __name__ == "__main__":
    main()
