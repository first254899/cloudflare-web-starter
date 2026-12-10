import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import items from "../drizzle/migrations/0000_items.sql?raw";
import auth from "../drizzle/migrations/0001_auth.sql?raw";
import { app } from "../src/app";

it("keeps dashboard lists and mutations scoped to separate signed-in users", async () => {
  await env.DB.batch(
    [items, auth].flatMap((migration) =>
      migration
        .split("--> statement-breakpoint")
        .map((sql) => env.DB.prepare(sql.trim())),
    ),
  );
  const origin = env.BETTER_AUTH_URL;
  const bindings = {
    ...env,
    BETTER_AUTH_SECRET: "test-only-dashboard-fixture-E8vV4kF4",
  };
  async function signup(name: string) {
    const response = await app.request(
      `${origin}/api/auth/sign-up/email`,
      {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: `${name}@example.test`,
          name,
          password: "local-test-password-1234",
        }),
      },
      bindings,
    );
    expect(response.status).toBe(200);
    return response.headers.get("set-cookie")?.split(";")[0] ?? "";
  }
  const [alice, bob] = [await signup("alice"), await signup("bob")];
  const prefix = `${origin}/api/v1/items`;
  const headers = (cookie: string) => ({
    Cookie: cookie,
    Origin: origin,
    "Content-Type": "application/json",
  });
  const created = await app.request(
    prefix,
    {
      method: "POST",
      headers: headers(alice),
      body: JSON.stringify({ title: "Private task", completed: false }),
    },
    bindings,
  );
  expect(created.status).toBe(201);
  const { id } = (await created.json()) as { id: string };
  expect(
    await (
      await app.request(prefix, { headers: headers(bob) }, bindings)
    ).json(),
  ).toEqual({ items: [], hasNext: false });
  expect(
    (
      await app.request(
        `${prefix}/${id}`,
        { method: "DELETE", headers: headers(bob) },
        bindings,
      )
    ).status,
  ).toBe(404);
  expect(
    (
      await app.request(
        `${prefix}/${id}`,
        {
          method: "DELETE",
          headers: {
            ...headers(alice),
            Origin: "https://untrusted.example.test",
          },
        },
        bindings,
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await app.request(
        `${prefix}/${id}`,
        { method: "DELETE", headers: headers(alice) },
        bindings,
      )
    ).status,
  ).toBe(204);
});
