import { DurableObject } from "cloudflare:workers";

export class Coordinator extends DurableObject {
  async increment() {
    return this.ctx.storage.transaction(async (tx) => {
      const count = ((await tx.get<number>("count")) ?? 0) + 1;
      await tx.put("count", count);
      return count;
    });
  }

  async saveOnce(value: string) {
    return this.ctx.storage.transaction(async (tx) => {
      const existing = await tx.get<string>("result");
      if (existing !== undefined) return existing;
      await tx.put("result", value);
      return value;
    });
  }

  async allow(limit: number, windowMs: number) {
    return this.ctx.storage.transaction(async (tx) => {
      const window = Math.floor(Date.now() / windowMs);
      const last = await tx.get<{ window: number; count: number }>("quota");
      const count = last?.window === window ? last.count : 0;
      if (count >= limit) return false;
      await tx.put("quota", { window, count: count + 1 });
      return true;
    });
  }
}
