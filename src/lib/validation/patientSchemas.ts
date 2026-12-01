import { z } from "zod";
import {
  checkAgeVsGravida,
  checkPatientDates,
  nameField,
  optionalNameField,
  optionalNationalIdField,
  optionalPhoneField,
} from "./rules";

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
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? v : undefined));

const optionalInt = (max: number, min = 0) =>
  z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? Number(v) : undefined))
    .refine((v) => v === undefined || (Number.isInteger(v) && v >= min && v <= max), {
      message: `Enter a whole number between ${min} and ${max}.`,
    });

function patientRefiner(mode: "register" | "edit") {
  return (
    d: { date_of_birth?: string; lmp?: string; edd?: string; gravida?: number; para?: number },
    ctx: z.RefinementCtx,
  ) => {
    for (const issue of checkPatientDates(d, undefined, mode)) {
      ctx.addIssue({ code: "custom", path: [issue.path], message: issue.message });
    }
    const ageProblem = checkAgeVsGravida(d.date_of_birth, d.gravida);
    if (ageProblem) ctx.addIssue({ code: "custom", path: ["gravida"], message: ageProblem });
    if (d.gravida !== undefined && d.para !== undefined && d.para > d.gravida) {
      ctx.addIssue({
        code: "custom",
        path: ["para"],
        message: "Para (previous births) can't be more than gravida (total pregnancies).",
      });
    }
  };
}

const patientBaseSchema = z.object({
  full_name: nameField("Full name"),
  national_id: optionalNationalIdField(),
  date_of_birth: isoDate,
  phone: optionalPhoneField(),
  alternative_phone: optionalPhoneField(),
  address: optionalText(500),
  emergency_contact_name: optionalNameField(200),
  emergency_contact_phone: optionalPhoneField(),
  community_health_worker_id: z
    .string()
    .uuid("Select a community health worker."),
  notes: optionalText(2000),
  gravida: optionalInt(30, 1),
  para: optionalInt(30),
  lmp: isoDate,
  edd: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Estimated date of delivery is required."),
  gestational_information: optionalText(2000),
});

export const patientFormSchema = patientBaseSchema.superRefine(patientRefiner("register"));
export const patientEditFormSchema = patientBaseSchema.superRefine(patientRefiner("edit"));

export type PatientFormInput = z.infer<typeof patientFormSchema>;
export type PatientFormValues = z.input<typeof patientFormSchema>;

const patientOutputBase = z
  .object({
  full_name: nameField("Full name"),
  national_id: optionalNationalIdField(),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  phone: optionalPhoneField(),
  alternative_phone: optionalPhoneField(),
  address: z.string().trim().max(500).optional(),
  emergency_contact_name: optionalNameField(200),
  emergency_contact_phone: optionalPhoneField(),
  community_health_worker_id: z.string().uuid("Select a community health worker."),
  notes: z.string().trim().max(2000).optional(),
  gravida: z.number().int().min(1).max(30).optional(),
  para: z.number().int().min(0).max(30).optional(),
  lmp: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  edd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Estimated date of delivery is required."),
  gestational_information: z.string().trim().max(2000).optional(),
  });

export const patientOutputSchema = patientOutputBase.superRefine(patientRefiner("register"));
export const patientEditOutputSchema = patientOutputBase.superRefine(patientRefiner("edit"));

export const duplicateCheckSchema = patientBaseSchema.pick({
  full_name: true,
  national_id: true,
  phone: true,
  date_of_birth: true,
});

export type DuplicateCheckInput = z.infer<typeof duplicateCheckSchema>;
