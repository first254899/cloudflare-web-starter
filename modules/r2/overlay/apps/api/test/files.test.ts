import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import {
  maxFileBytes,
  ownerFiles,
  readTextFile,
} from "../src/features/files/storage";

it("isolates objects by owner and supports removal", async () => {
  const owner = ownerFiles(env.FILES, "alice");
  const other = ownerFiles(env.FILES, "bob");
  const id = await owner.put("private document");
  expect(await (await owner.get(id))?.text()).toBe("private document");
  expect(await other.get(id)).toBeNull();
  await other.remove(id);
  expect(await owner.get(id)).not.toBeNull();
  await owner.remove(id);
  expect(await owner.get(id)).toBeNull();
});

it("limits streamed bytes and rejects invalid UTF-8", async () => {
  expect(
    await readTextFile(new Response(new Uint8Array(maxFileBytes + 1)).body),
  ).toBeNull();
  expect(
    await readTextFile(new Response(new Uint8Array([255])).body),
  ).toBeNull();
  expect(await readTextFile(new Response("text").body)).toBe("text");
});
