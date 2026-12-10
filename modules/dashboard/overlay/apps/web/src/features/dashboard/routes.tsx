import {
  type ItemInput,
  type ItemPage,
  itemInput,
  itemPage,
} from "@starter/shared/schemas/dashboard";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { Link, Navigate, Route } from "react-router";
import { Button } from "@/components/ui/button";
import { useRequiredSession } from "../auth/routes";

const url = `${__API_ORIGIN__}/api/v1/items`;

function Items({ user }: { user: string }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("asc");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<ItemPage["items"][number] | null>(
    null,
  );
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const key = ["dashboard", user];
  const items = useQuery({
    queryKey: [...key, search, status, sort, page],
    queryFn: async ({ signal }) => {
      const query = new URLSearchParams({
        search,
        status,
        sort,
        page: String(page),
      });
      const response = await fetch(`${url}?${query}`, {
        credentials: "include",
        signal,
      });
      if (!response.ok) throw new Error("Could not load items.");
      return itemPage.parse(await response.json());
    },
  });
  const save = useMutation({
    mutationFn: async ({ id, input }: { id?: string; input?: ItemInput }) => {
      const response = await fetch(id ? `${url}/${id}` : url, {
        credentials: "include",
        method: input ? (id ? "PATCH" : "POST") : "DELETE",
        ...(input && {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        }),
      });
      if (!response.ok) throw new Error("Could not save the change.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: key });
    },
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = itemInput.safeParse({
      title,
      completed: editing?.completed ?? false,
    });
    if (!input.success) {
      setError("Enter a title of up to 120 characters.");
      return;
    }
    setError("");
    try {
      await save.mutateAsync({ id: editing?.id, input: input.data });
      setEditing(null);
      setTitle("");
    } catch {
      setError("Could not save the change. Try again.");
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-5 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">Items dashboard</h1>
        <Link className="underline" to="/account">
          Your account
        </Link>
      </header>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <label className="grid grow gap-1">
          Item title
          <input
            className="rounded border p-2"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            required
          />
        </label>
        <Button type="submit" disabled={save.isPending}>
          {editing ? "Save item" : "Add item"}
        </Button>
        {editing && (
          <Button
            variant="outline"
            onClick={() => {
              setEditing(null);
              setTitle("");
            }}
          >
            Cancel edit
          </Button>
        )}
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-4">
        <label className="grid gap-1">
          Search
          <input
            className="rounded border p-2"
            value={search}
            maxLength={100}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />
        </label>
        <label className="grid gap-1">
          Status
          <select
            className="rounded border p-2"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
          >
            <option value="all">All</option>
            <option value="open">Open</option>
            <option value="done">Done</option>
          </select>
        </label>
        <label className="grid gap-1">
          Sort
          <select
            className="rounded border p-2"
            value={sort}
            onChange={(event) => {
              setPage(1);
              setSort(event.target.value);
            }}
          >
            <option value="asc">A to Z</option>
            <option value="desc">Z to A</option>
          </select>
        </label>
      </div>
      {items.isPending && <p role="status">Loading items…</p>}
      {items.isError && (
        <div role="alert">
          Could not load items.{" "}
          <Button onClick={() => void items.refetch()}>Retry</Button>
        </div>
      )}
      {items.data?.items.length === 0 && <p>No items found.</p>}
      {items.data && (
        <ul className="divide-y rounded border">
          {items.data.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-2 p-3">
              <span className="grow break-words">{item.title}</span>
              <Button
                variant="outline"
                disabled={save.isPending}
                onClick={() => {
                  setError("");
                  save.mutate(
                    {
                      id: item.id,
                      input: { title: item.title, completed: !item.completed },
                    },
                    { onError: () => setError("Could not update the item.") },
                  );
                }}
              >
                {item.completed ? "Mark open" : "Mark done"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setTitle(item.title);
                  setEditing(item);
                }}
              >
                Edit
              </Button>
              <Button
                variant="outline"
                disabled={save.isPending}
                onClick={() => {
                  setError("");
                  save.mutate(
                    { id: item.id },
                    { onError: () => setError("Could not remove the item.") },
                  );
                }}
              >
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
      <nav aria-label="Item pages" className="flex items-center gap-3">
        <Button
          variant="outline"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </Button>
        <span>Page {page}</span>
        <Button
          variant="outline"
          disabled={!items.data?.hasNext || page === 1000}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </nav>
    </main>
  );
}

function Dashboard() {
  const session = useRequiredSession();
  if (session.isPending) return <p role="status">Checking session…</p>;
  if (session.error) return <p role="alert">Could not load your session.</p>;
  return session.data ? (
    <Items user={session.data.user.id} />
  ) : (
    <Navigate to="/login" replace />
  );
}

export const routes = [
  <Route key="dashboard" path="/dashboard" element={<Dashboard />} />,
];
