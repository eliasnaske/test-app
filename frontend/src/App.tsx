import { useEffect, useState, type FormEvent } from "react";
import { api, type Todo } from "./api";

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.list().then(setTodos, (e: Error) => setError(e.message));
  }, []);

  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function add(event: FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    run(async () => {
      const todo = await api.create(trimmed);
      setTodos((prev) => [...prev, todo]);
      setTitle("");
    });
  }

  function toggle(todo: Todo) {
    run(async () => {
      const updated = await api.update(todo.id, { done: !todo.done });
      setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    });
  }

  function remove(todo: Todo) {
    run(async () => {
      await api.remove(todo.id);
      setTodos((prev) => prev.filter((t) => t.id !== todo.id));
    });
  }

  function clearCompleted() {
    run(async () => {
      await api.clearCompleted();
      setTodos((prev) => prev.filter((t) => !t.done));
    });
  }

  const open = todos.filter((t) => !t.done).length;
  const completed = todos.length - open;

  return (
    <main>
      <h1>Todos</h1>
      <form onSubmit={add}>
        <input
          aria-label="New todo"
          placeholder="What needs doing?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit">Add</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul>
        {todos.map((todo) => (
          <li key={todo.id} className={todo.done ? "done" : undefined}>
            <label>
              <input type="checkbox" checked={todo.done} onChange={() => toggle(todo)} />
              {todo.title}
            </label>
            <button aria-label={`Delete ${todo.title}`} onClick={() => remove(todo)}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <footer>
        <p className="count">{open} open</p>
        {completed > 0 && (
          <button type="button" onClick={clearCompleted}>
            Clear completed
          </button>
        )}
      </footer>
    </main>
  );
}
