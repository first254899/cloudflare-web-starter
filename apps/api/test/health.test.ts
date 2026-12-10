import { exports } from "cloudflare:workers";
import { apiErrorSchema, healthSchema } from "@starter/shared";
import { expect, it } from "vitest";

const healthUrl = "https://api.example.test/api/v1/health";

it("serves the shared health contract from the Worker", async () => {
  const response = await exports.default.fetch(healthUrl);
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  expect(healthSchema.parse(await response.json())).toEqual({ status: "ok" });
});

it("returns the shared error format for unknown routes", async () => {
  const response = await exports.default.fetch(
    "https://api.example.test/api/v1/unknown",
  );
  expect(response.status).toBe(404);
  expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
    "NOT_FOUND",
  );
});

it.each([
  ["https://web.example.test", "https://web.example.test"],
  ["https://web.example.test.invalid", null],
  ["null", null],
])(
  "allows preflight only for the configured origin (%s)",
  async (origin, allowed) => {
    const response = await exports.default.fetch(healthUrl, {
      method: "OPTIONS",
      headers: { Origin: origin, "Access-Control-Request-Method": "GET" },
    });
    expect(response.status).toBe(204);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(allowed);
    expect(response.headers.get("Access-Control-Allow-Credentials")).toBeNull();
  },
);

it("returns CORS headers on allowed browser GET requests", async () => {
  const origin = "https://web.example.test";
  const response = await exports.default.fetch(healthUrl, {
    headers: { Origin: origin },
  });
  expect(response.status).toBe(200);
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(origin);
  expect(response.headers.get("Access-Control-Allow-Credentials")).toBeNull();
  expect(response.headers.get("Vary")).toContain("Origin");
});

it("advertises only known methods and headers during preflight", async () => {
  const response = await exports.default.fetch(healthUrl, {
    method: "OPTIONS",
    headers: {
      Origin: "https://web.example.test",
      "Access-Control-Request-Method": "GET",
      "Access-Control-Request-Headers": "accept, x-unexpected",
    },
  });
  expect(response.headers.get("Access-Control-Allow-Headers")).toBe("Accept");
  expect(response.headers.get("Access-Control-Allow-Methods")).toBe("GET,HEAD");
});
