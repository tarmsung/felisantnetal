import { z } from "zod";
import { checkVisitDate } from "./rules";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : undefined));

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.")
  .superRefine((value, ctx) => {
    const problem = checkVisitDate(value);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  });

const optionalDecimal = (min: number, max: number) =>
  z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? Number(v) : undefined))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= min && v <= max), {
      message: `Enter a value between ${min} and ${max}.`,
    });

const visitNumber = z
  .string()
  .trim()
  .regex(/^\d+$/, "Enter the visit number.")
  .transform((v) => Number(v))
  .refine((v) => v >= 1 && v <= 30, { message: "Enter a visit number between 1 and 30." });

const optionalUuid = z
  .string()
  .trim()
  .uuid()
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? v : undefined));

export const recordVisitSchema = z.object({
  patient_id: z.string().uuid(),
  pregnancy_id: z.string().uuid(),
  appointment_id: optionalUuid,
  visit_number: visitNumber,
  visit_date: isoDate,
  weight_kg: optionalDecimal(20, 200),
  blood_pressure_systolic: optionalDecimal(40, 260),
  blood_pressure_diastolic: optionalDecimal(20, 180),
  fundal_height_cm: optionalDecimal(0, 60),
  fetal_heart_rate: optionalDecimal(50, 220),
  hb_g_dl: optionalDecimal(2, 20),
  clinical_notes: optionalText(4000),
});

export type RecordVisitInput = z.infer<typeof recordVisitSchema>;
export type RecordVisitValues = z.input<typeof recordVisitSchema>;

export const updateVisitSchema = z.object({
  weight_kg: optionalDecimal(20, 200),
  blood_pressure_systolic: optionalDecimal(40, 260),
  blood_pressure_diastolic: optionalDecimal(20, 180),
  fundal_height_cm: optionalDecimal(0, 60),
  fetal_heart_rate: optionalDecimal(50, 220),
  hb_g_dl: optionalDecimal(2, 20),
  clinical_notes: optionalText(4000),
  correction_reason: z.string().trim().min(1, "Explain why this record is being corrected.").max(500),
});

export type UpdateVisitInput = z.infer<typeof updateVisitSchema>;
export type UpdateVisitValues = z.input<typeof updateVisitSchema>;
