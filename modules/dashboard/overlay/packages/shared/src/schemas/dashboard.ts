import { z } from "zod";

export const itemInput = z.object({
  title: z.string().trim().min(1, "Enter a title").max(120),
  completed: z.boolean(),
});
export const itemQuery = z.object({
  search: z.string().trim().max(100).default(""),
  status: z.enum(["all", "open", "done"]).default("all"),
  sort: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export const itemPage = z.object({
  items: z.array(itemInput.extend({ id: z.uuid() })),
  hasNext: z.boolean(),
});
export type ItemInput = z.infer<typeof itemInput>;
export type ItemPage = z.infer<typeof itemPage>;
