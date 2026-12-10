import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import { createCache } from "../src/features/cache/cache";

it("writes, reads and invalidates a cache entry locally", async () => {
  const cache = createCache(env.CACHE);
  expect(() => cache.write("item", "value", 5)).toThrow(RangeError);
  await cache.write("item", "value", 60);
  expect(await cache.read("item")).toBe("value");
  await cache.invalidate("item");
  expect(await cache.read("item")).toBeNull();
});
