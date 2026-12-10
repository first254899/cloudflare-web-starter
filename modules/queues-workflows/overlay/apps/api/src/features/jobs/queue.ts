import { z } from "zod";

export const jobSchema = z.object({
  id: z.uuid(),
  message: z.string().trim().min(1).max(500),
});
export type Job = z.infer<typeof jobSchema>;

export function enqueue(
  binding: Queue,
  message: string,
  id = crypto.randomUUID(),
) {
  return binding.send(jobSchema.parse({ id, message }));
}

export async function processQueue(batch: MessageBatch<unknown>, env: Env) {
  for (const delivery of batch.messages) {
    const job = jobSchema.safeParse(delivery.body);
    if (!job.success) {
      console.warn("Discarded invalid job payload");
      delivery.ack();
      continue;
    }
    try {
      await env.COORDINATOR.getByName(`queue:${job.data.id}`).saveOnce(
        job.data.message.toUpperCase(),
      );
      delivery.ack();
    } catch {
      console.error("Job processing failed; retry scheduled");
      delivery.retry({ delaySeconds: 10 });
    }
  }
}
