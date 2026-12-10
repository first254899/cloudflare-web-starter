import { type FormEvent, useState } from "react";
import { Link, Navigate, Route } from "react-router";
import { Button } from "@/components/ui/button";
import { useRequiredSession } from "../auth/routes";

const endpoint = `${__API_ORIGIN__}/api/v1/rag`;
type Reply = {
  answer: string;
  sources: { citation: number; title: string; text: string }[];
};

async function request<T>(path: string, body: object): Promise<T> {
  const response = await fetch(`${endpoint}/${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 429)
    throw new Error(
      "Usage limit reached. Try again in the next hourly window.",
    );
  if (!response.ok)
    throw new Error(
      "The request did not complete. Check the input and try again.",
    );
  return response.json() as Promise<T>;
}

function AskDocument() {
  const [document, setDocument] = useState("");
  const [reply, setReply] = useState<Reply>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>, ingest: boolean) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    setReply(undefined);
    try {
      if (ingest) {
        const item = await request<{ id: string }>("documents", {
          title: data.get("title"),
          text: data.get("text"),
        });
        setDocument(item.id);
      } else {
        setReply(
          await request<Reply>("answer", {
            document,
            question: data.get("question"),
          }),
        );
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "The request failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <header className="flex flex-wrap justify-between gap-3">
        <h1 className="text-3xl font-semibold">Ask your document</h1>
        <Link className="underline" to="/account">
          Your account
        </Link>
      </header>
      <form
        className="grid gap-3"
        onSubmit={(event) => void submit(event, true)}
      >
        <label className="grid gap-1">
          Document title
          <input
            name="title"
            className="rounded border p-2"
            maxLength={100}
            required
          />
        </label>
        <label className="grid gap-1">
          Document text
          <textarea
            name="text"
            className="min-h-28 rounded border p-2"
            maxLength={12000}
            required
          />
        </label>
        <Button type="submit" disabled={busy}>
          Ingest document
        </Button>
      </form>
      {document && <p role="status">Document ready.</p>}
      <form
        className="grid gap-3"
        onSubmit={(event) => void submit(event, false)}
      >
        <label className="grid gap-1">
          Question
          <input
            name="question"
            className="rounded border p-2"
            maxLength={500}
            required
          />
        </label>
        <Button type="submit" disabled={busy || !document}>
          Ask
        </Button>
      </form>
      {error && <p role="alert">{error}</p>}
      {reply && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Answer</h2>
          <p className="whitespace-pre-wrap">{reply.answer}</p>
          {reply.sources.length > 0 && (
            <>
              <h3 className="font-semibold">Sources</h3>
              <ul className="space-y-2">
                {reply.sources.map(({ citation, title, text }) => (
                  <li key={citation}>
                    <strong>
                      [{citation}] {title}
                    </strong>
                    <p>{text}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </main>
  );
}

function ProtectedAsk() {
  const session = useRequiredSession();
  if (session.isPending) return <p role="status">Checking session…</p>;
  if (session.error) return <p role="alert">Could not load your session.</p>;
  return session.data ? (
    <AskDocument key={session.data.user.id} />
  ) : (
    <Navigate to="/login" replace />
  );
}

export const routes = [
  <Route key="ask" path="/ask" element={<ProtectedAsk />} />,
];
