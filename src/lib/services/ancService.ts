import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { addDaysToIsoDate } from "@/lib/dates";
import { logAuditEvent, diffForAudit } from "@/lib/services/auditService";
import type { AncScheduleTemplateRow, PregnancyRow } from "@/types/database";

export async function getActiveScheduleTemplates(): Promise<AncScheduleTemplateRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("anc_schedule_templates")
    .select("*")
    .eq("is_active", true)
    .order("visit_number");

  if (error) throw new Error(`Failed to load ANC schedule configuration: ${error.message}`);
  return data ?? [];
}

export async function listAllAncScheduleTemplates(): Promise<AncScheduleTemplateRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("anc_schedule_templates").select("*").order("visit_number");
  if (error) throw new Error(`Failed to load ANC schedule configuration: ${error.message}`);
  return data ?? [];
}

export interface UpdateAncScheduleTemplateInput {
  recommendedGestationalWeek?: number;
  isActive: boolean;
  notes?: string;
}

export async function updateAncScheduleTemplate(
  id: string,
  input: UpdateAncScheduleTemplateInput,
  actingAdminId: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data: before, error: fetchError } = await supabase
    .from("anc_schedule_templates")
    .select("*")
    .eq("id", id)
    .single();
  if (fetchError || !before) throw new Error(`Schedule slot not found: ${fetchError?.message ?? "unknown error"}`);

  const { error } = await supabase
    .from("anc_schedule_templates")
    .update({
      recommended_gestational_week: input.recommendedGestationalWeek ?? null,
      is_active: input.isActive,
      notes: input.notes ?? null,
      updated_by: actingAdminId,
    })
    .eq("id", id);
  if (error) throw new Error(`Failed to update schedule slot: ${error.message}`);

  const { data: after } = await supabase.from("anc_schedule_templates").select("*").eq("id", id).maybeSingle();
  const diff = after ? diffForAudit(before, after) : null;
  if (diff) {
    await logAuditEvent({
      userId: actingAdminId,
      action: "anc_schedule_template.update",
      entityType: "anc_schedule_template",
      entityId: id,
      ...diff,
    });
  }
}

export interface NextVisitSuggestion {
  visitNumber: number | null;
  template: AncScheduleTemplateRow | null;
  suggestedDate: string | null;
  reasonNoSuggestion: string | null;
}

export async function suggestNextVisit(
  pregnancy: Pick<PregnancyRow, "lmp">,
  existingVisitNumbers: number[],
): Promise<NextVisitSuggestion> {
  const templates = await getActiveScheduleTemplates();
  const usedNumbers = new Set(existingVisitNumbers);
  const nextTemplate = templates.find((t) => !usedNumbers.has(t.visit_number)) ?? null;

  if (!nextTemplate) {
    return {
      visitNumber: null,
      template: null,
      suggestedDate: null,
      reasonNoSuggestion:
        existingVisitNumbers.length > 0
          ? "Every configured ANC visit already has an appointment."
          : "No ANC visit schedule is configured.",
    };
  }

  if (nextTemplate.recommended_gestational_week == null) {
    return {
      visitNumber: nextTemplate.visit_number,
      template: nextTemplate,
      suggestedDate: null,
      reasonNoSuggestion:
        "This visit's recommended timing hasn't been configured by an administrator yet — pick a date manually.",
    };
  }

  if (!pregnancy.lmp) {
    return {
      visitNumber: nextTemplate.visit_number,
      template: nextTemplate,
      suggestedDate: null,
      reasonNoSuggestion: "No last menstrual period on file to calculate a date from.",
    };
  }

  const suggestedDate = addDaysToIsoDate(
    pregnancy.lmp,
    nextTemplate.recommended_gestational_week * 7,
  );
  if (!suggestedDate) {
    return {
      visitNumber: nextTemplate.visit_number,
      template: nextTemplate,
      suggestedDate: null,
      reasonNoSuggestion: "The recorded LMP date isn't valid.",
    };
  }

  return {
    visitNumber: nextTemplate.visit_number,
    template: nextTemplate,
    suggestedDate,
    reasonNoSuggestion: null,
  };
}

export interface NextVisitNumberSuggestion {
  visitNumber: number | null;
  template: AncScheduleTemplateRow | null;
}

export async function suggestNextVisitNumber(
  existingVisitNumbers: number[],
): Promise<NextVisitNumberSuggestion> {
  const templates = await getActiveScheduleTemplates();
  const usedNumbers = new Set(existingVisitNumbers);
  const nextTemplate = templates.find((t) => !usedNumbers.has(t.visit_number)) ?? null;
  return { visitNumber: nextTemplate?.visit_number ?? null, template: nextTemplate };
}
