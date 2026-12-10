import {
  createExecutionContext,
  createMessageBatch,
  getQueueResult,
  introspectWorkflowInstance,
} from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import { processQueue } from "../src/features/jobs/queue";

it("acknowledges queue retries idempotently and discards invalid payloads", async () => {
  const id = crypto.randomUUID();
  const batch = createMessageBatch("starter-local-jobs", [
    {
      id: "one",
      timestamp: Date.now(),
      attempts: 1,
      body: { id, message: "saved" },
    },
    {
      id: "two",
      timestamp: Date.now(),
      attempts: 1,
      body: { id, message: "duplicate" },
    },
    { id: "three", timestamp: Date.now(), attempts: 1, body: {} },
  ]);
  const context = createExecutionContext();
  await processQueue(batch, env);
  expect((await getQueueResult(batch, context)).explicitAcks).toEqual([
    "one",
    "two",
    "three",
  ]);
  expect(await env.COORDINATOR.getByName(`queue:${id}`).saveOnce("other")).toBe(
    "SAVED",
  );
});

it("runs the persistent workflow in the local emulator", async () => {
  const id = crypto.randomUUID();
  await using handle = await introspectWorkflowInstance(env.JOB_WORKFLOW, id);
  await env.JOB_WORKFLOW.create({ id, params: { id, message: "workflow" } });
  await handle.waitForStatus("complete");
  expect(
    await env.COORDINATOR.getByName(`workflow:${id}`).saveOnce("other"),
  ).toBe("WORKFLOW");
});
