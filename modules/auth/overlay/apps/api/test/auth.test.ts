import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import items from "../drizzle/migrations/0000_items.sql?raw";
import auth from "../drizzle/migrations/0001_auth.sql?raw";
import { app } from "../src/app";

it("enforces sessions, trusted origins, logout and server-side roles", async () => {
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
    BETTER_AUTH_SECRET: "test-only-auth-fixture-A32zYke82gDsGw92",
  };
  const account = "/api/v1/account";
  function request(path: string, options: RequestInit = {}) {
    return app.request(`${origin}${path}`, options, bindings);
  }
  function post(
    path: string,
    body: unknown,
    cookie?: string,
    from: string = origin,
  ) {
    return request(`/api/auth/${path}`, {
      method: "POST",
      headers: {
        Origin: from,
        "Content-Type": "application/json",
        ...(cookie && { Cookie: cookie }),
      },
      body: JSON.stringify(body),
    });
  }
  expect((await request(account)).status).toBe(401);
  const credentials = {
    email: "sample@example.test",
    password: "a-local-test-password",
  };
  const signup = await post("sign-up/email", {
    ...credentials,
    name: "Sample",
    role: "admin",
  });
  expect(signup.status).toBe(200);
  const session = signup.headers.get("set-cookie") ?? "";
  expect(session).toContain("HttpOnly");
  expect(session).toContain("SameSite=Lax");
  const signedIn = await post("sign-in/email", credentials);
  expect(signedIn.status).toBe(200);
  const cookie = signedIn.headers.get("set-cookie")?.split(";")[0] ?? "";
  expect(
    await (await request(account, { headers: { Cookie: cookie } })).json(),
  ).toEqual({ name: "Sample", role: "user" });
  expect(
    (await request(`${account}/admin`, { headers: { Cookie: cookie } })).status,
  ).toBe(403);
  await env.DB.prepare("UPDATE user SET role = ? WHERE email = ?")
    .bind("admin", credentials.email)
    .run();
  expect(
    (await request(`${account}/admin`, { headers: { Cookie: cookie } })).status,
  ).toBe(200);
  expect(
    (await post("sign-out", {}, cookie, "https://untrusted.example.test"))
      .status,
  ).toBe(403);
  expect((await post("sign-out", {}, cookie)).status).toBe(200);
  expect((await request(account, { headers: { Cookie: cookie } })).status).toBe(
    401,
  );
});
