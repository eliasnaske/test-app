import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "./App";
import type { Todo } from "./api";

let todos: Todo[];

// A tiny in-memory stand-in for the backend API.
function fakeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(input);
  const method = init?.method ?? "GET";
  const json = (body: unknown, status = 200) =>
    Promise.resolve(new Response(JSON.stringify(body), { status }));

  if (url === "/api/todos" && method === "GET") return json(todos);
  if (url === "/api/todos/completed" && method === "DELETE") {
    todos = todos.filter((t) => !t.done);
    return Promise.resolve(new Response(null, { status: 204 }));
  }
  if (url === "/api/todos" && method === "POST") {
    const todo = { id: todos.length + 1, title: JSON.parse(String(init?.body)).title, done: false };
    todos.push(todo);
    return json(todo, 201);
  }
  const id = Number(url.split("/").pop());
  if (method === "PATCH") {
    const todo = todos.find((t) => t.id === id)!;
    Object.assign(todo, JSON.parse(String(init?.body)));
    return json(todo);
  }
  if (method === "DELETE") {
    todos = todos.filter((t) => t.id !== id);
    return Promise.resolve(new Response(null, { status: 204 }));
  }
  return json({ detail: "not found" }, 404);
}

beforeEach(() => {
  todos = [{ id: 1, title: "Buy milk", done: false }];
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("shows todos from the API", async () => {
  render(<App />);
  expect(await screen.findByText("Buy milk")).toBeInTheDocument();
  expect(screen.getByText("1 open")).toBeInTheDocument();
});

test("adds a todo", async () => {
  render(<App />);
  await screen.findByText("Buy milk");
  await userEvent.type(screen.getByLabelText("New todo"), "Walk the dog{Enter}");
  expect(await screen.findByText("Walk the dog")).toBeInTheDocument();
  expect(screen.getByLabelText("New todo")).toHaveValue("");
});

test("marks a todo as done", async () => {
  render(<App />);
  await userEvent.click(await screen.findByRole("checkbox"));
  expect(await screen.findByText("0 open")).toBeInTheDocument();
});

test("deletes a todo", async () => {
  render(<App />);
  await userEvent.click(await screen.findByLabelText("Delete Buy milk"));
  await waitFor(() => expect(screen.queryByText("Buy milk")).not.toBeInTheDocument());
});

test("hides clear completed when nothing is done", async () => {
  render(<App />);
  await screen.findByText("Buy milk");
  expect(screen.queryByRole("button", { name: "Clear completed" })).not.toBeInTheDocument();
});

test("clears completed todos", async () => {
  todos = [
    { id: 1, title: "Buy milk", done: false },
    { id: 2, title: "Write report", done: true },
  ];
  render(<App />);
  await userEvent.click(await screen.findByRole("button", { name: "Clear completed" }));
  await waitFor(() => expect(screen.queryByText("Write report")).not.toBeInTheDocument());
  expect(screen.getByText("Buy milk")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Clear completed" })).not.toBeInTheDocument();
  expect(todos).toEqual([{ id: 1, title: "Buy milk", done: false }]);
});
