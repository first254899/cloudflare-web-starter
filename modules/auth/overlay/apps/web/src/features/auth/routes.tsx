import { useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useState } from "react";
import { Link, Navigate, Route, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { authClient } from "./client";

export function useRequiredSession() {
  return authClient.useSession();
}

function Credentials({ register = false }: { register?: boolean }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const navigate = useNavigate();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = {
      email: String(form.get("email")),
      password: String(form.get("password")),
    };
    setError("");
    setPending(true);
    try {
      const result = register
        ? await authClient.signUp.email({
            ...credentials,
            name: String(form.get("name")),
          })
        : await authClient.signIn.email(credentials);
      if (result.error) throw new Error();
      await navigate("/account", { replace: true });
    } catch {
      setError(
        register
          ? "Registration failed. Verify the details and try again."
          : "Sign-in failed. Check your credentials and try again.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="mx-auto max-w-sm space-y-5 p-6">
      <h1 className="text-2xl font-semibold">
        {register ? "Create an account" : "Sign in"}
      </h1>
      <form className="grid gap-3" onSubmit={submit}>
        {register && (
          <label>
            Name
            <input
              className="block w-full rounded border p-2"
              name="name"
              autoComplete="name"
              required
              maxLength={80}
            />
          </label>
        )}
        <label>
          Email
          <input
            className="block w-full rounded border p-2"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <label>
          Password
          <input
            className="block w-full rounded border p-2"
            name="password"
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            minLength={register ? 12 : undefined}
            maxLength={128}
            required
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={pending}>
          {register ? "Register" : "Sign in"}
        </Button>
      </form>
      <Link className="underline" to={register ? "/login" : "/register"}>
        {register ? "Sign in" : "Create an account"}
      </Link>
    </main>
  );
}

function Account() {
  const session = useRequiredSession();
  const query = useQueryClient();
  const [error, setError] = useState(false);
  if (session.isPending) return <p role="status">Checking session…</p>;
  if (session.error)
    return (
      <p role="alert">Could not load your session. Refresh to try again.</p>
    );
  if (!session.data) return <Navigate to="/login" replace />;
  return (
    <main className="mx-auto max-w-lg space-y-4 p-6">
      <h1 className="text-2xl font-semibold">Your account</h1>
      <p>{session.data.user.name}</p>
      <Button
        onClick={async () => {
          try {
            const result = await authClient.signOut();
            if (result.error) throw new Error();
            query.clear();
          } catch {
            setError(true);
          }
        }}
      >
        Sign out
      </Button>
      {error && <p role="alert">Sign-out failed. Try again.</p>}
    </main>
  );
}

export const routes = [
  <Route key="login" path="/login" element={<Credentials />} />,
  <Route key="register" path="/register" element={<Credentials register />} />,
  <Route key="account" path="/account" element={<Account />} />,
];
