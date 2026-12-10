import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import { chunkText, mockProvider } from "../src/features/rag/retrieval";

it("chunks text, ranks passages, and attaches source references without calling AI", async () => {
  const text = `${"Cloudflare stores documents in R2. ".repeat(20)}${"Bananas grow in tropical climates. ".repeat(18)}`;
  const chunks = chunkText(text);
  expect(chunks.length).toBeGreaterThan(1);
  const sources = await mockProvider.retrieve(
    "doc",
    chunks,
    "Where are bananas grown?",
  );
  expect(sources[0].text).toContain("Bananas");
  expect(await mockProvider.answer("Where?", sources)).toContain(
    `[${sources[0].index + 1}]`,
  );
  expect(await mockProvider.retrieve("doc", chunks, "volcano")).toEqual([]);
});

it("enforces a stable per-user request limit", async () => {
  const object = env.COORDINATOR.getByName(crypto.randomUUID());
  expect(await object.allow(1, 3_600_000)).toBe(true);
  expect(await object.allow(1, 3_600_000)).toBe(false);
});
