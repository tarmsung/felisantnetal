import { z } from "zod";

export const reviewRiskFlagSchema = z.object({
  status: z.enum(["reviewed", "resolved"]),
  review_notes: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : undefined)),
});

export type ReviewRiskFlagInput = z.infer<typeof reviewRiskFlagSchema>;
