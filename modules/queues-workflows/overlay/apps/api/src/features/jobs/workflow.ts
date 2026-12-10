import {
  WorkflowEntrypoint,
  type WorkflowEvent,
  type WorkflowStep,
} from "cloudflare:workers";
import { type Job, jobSchema } from "./queue";

export class JobWorkflow extends WorkflowEntrypoint<Env, Job> {
  async run(event: WorkflowEvent<Job>, step: WorkflowStep) {
    const job = await step.do("validate and normalize", async () => {
      const parsed = jobSchema.parse(event.payload);
      return { ...parsed, message: parsed.message.toUpperCase() };
    });

    return step.do(
      "persist result",
      { retries: { limit: 3, delay: "2 seconds", backoff: "exponential" } },
      async () =>
        this.env.COORDINATOR.getByName(`workflow:${job.id}`).saveOnce(
          job.message,
        ),
    );
  }
}
