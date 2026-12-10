import { z } from "zod";

export const healthSchema = z.object({
  status: z.literal("ok"),
});

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
