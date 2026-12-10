import { env } from "cloudflare:workers";
import { expect, it } from "vitest";

it("serializes increments and persists an idempotent result across stubs", async () => {
  const name = crypto.randomUUID();
  const object = env.COORDINATOR.getByName(name);
  expect(
    (await Promise.all([object.increment(), object.increment()])).sort(),
  ).toEqual([1, 2]);
  expect(await object.saveOnce("first")).toBe("first");
  expect(await env.COORDINATOR.getByName(name).saveOnce("second")).toBe(
    "first",
  );
});
