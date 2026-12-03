export type Todo = {
  id: number;
  title: string;
  done: boolean;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    throw new Error(`${init?.method ?? "GET"} ${path} failed: ${res.status}`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const api = {
  list: () => request<Todo[]>("/todos"),
  create: (title: string) =>
    request<Todo>("/todos", { method: "POST", body: JSON.stringify({ title }) }),
  update: (id: number, changes: Partial<Pick<Todo, "title" | "done">>) =>
    request<Todo>(`/todos/${id}`, { method: "PATCH", body: JSON.stringify(changes) }),
  remove: (id: number) => request<void>(`/todos/${id}`, { method: "DELETE" }),
  clearCompleted: () => request<{ deleted: number }>("/todos/completed", { method: "DELETE" }),
};
