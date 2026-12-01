"use server";

import { requireUser } from "@/lib/auth/session";
import { updatePatient } from "@/lib/services/patientService";
import { patientEditOutputSchema, type PatientFormInput } from "@/lib/validation/patientSchemas";

export type UpdatePatientActionResult =
  | { status: "success" }
  | { status: "error"; message: string };

export async function updatePatientAction(
  patientId: string,
  pregnancyId: string | null,
  input: PatientFormInput,
): Promise<UpdatePatientActionResult> {
  const user = await requireUser();

  const parsed = patientEditOutputSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  try {
    await updatePatient(
      patientId,
      pregnancyId,
      {
        patient: {
          full_name: parsed.data.full_name,
          national_id: parsed.data.national_id ?? null,
          date_of_birth: parsed.data.date_of_birth ?? null,
          phone: parsed.data.phone ?? null,
          alternative_phone: parsed.data.alternative_phone ?? null,
          address: parsed.data.address ?? null,
          emergency_contact_name: parsed.data.emergency_contact_name ?? null,
          emergency_contact_phone: parsed.data.emergency_contact_phone ?? null,
          community_health_worker_id: parsed.data.community_health_worker_id,
          notes: parsed.data.notes ?? null,
        },
        pregnancy: {
          gravida: parsed.data.gravida ?? null,
          para: parsed.data.para ?? null,
          lmp: parsed.data.lmp ?? null,
          edd: parsed.data.edd,
          gestational_information: parsed.data.gestational_information ?? null,
        },
      },
      user.id,
    );
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Failed to update patient.",
    };
  }

  return { status: "success" };
}
