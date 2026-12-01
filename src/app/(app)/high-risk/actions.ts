"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { reviewRiskFlag, listRiskFlagsForPatient } from "@/lib/services/riskService";
import { reviewRiskFlagSchema, type ReviewRiskFlagInput } from "@/lib/validation/riskFlagSchemas";
import type { RiskFlagRow } from "@/types/database";

export interface ActionResult {
  status: "success" | "error";
  message?: string;
}

export async function reviewRiskFlagAction(
  flagId: string,
  patientId: string,
  input: ReviewRiskFlagInput,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = reviewRiskFlagSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  try {
    await reviewRiskFlag(flagId, parsed.data.status, parsed.data.review_notes, user.id);
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : "Failed to update risk flag." };
  }

  revalidatePath("/high-risk");
  revalidatePath("/dashboard");
  revalidatePath("/patients");
  revalidatePath(`/patients/${patientId}`);
  return { status: "success" };
}

export async function listRiskFlagsForPatientAction(patientId: string): Promise<RiskFlagRow[]> {
  await requireUser();
  return listRiskFlagsForPatient(patientId);
}
