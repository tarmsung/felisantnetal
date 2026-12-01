import type { ClinicalRuleRow, ClinicalVisitRow } from "@/types/database";

const CLINICAL_FIELDS = [
  "weight_kg",
  "blood_pressure_systolic",
  "blood_pressure_diastolic",
  "fundal_height_cm",
  "fetal_heart_rate",
  "hb_g_dl",
] as const;
type ClinicalField = (typeof CLINICAL_FIELDS)[number];

function isClinicalField(field: string): field is ClinicalField {
  return (CLINICAL_FIELDS as readonly string[]).includes(field);
}

export type EvaluableVisit = Pick<ClinicalVisitRow, ClinicalField>;

function extractFieldValue(visit: EvaluableVisit, field: string): number | null {
  if (!isClinicalField(field)) return null;
  const value = visit[field];
  return typeof value === "number" ? value : null;
}

export function evaluateRule(rule: ClinicalRuleRow, visit: EvaluableVisit): boolean {
  const value = extractFieldValue(visit, rule.field);
  if (value == null) return false;

  switch (rule.operator) {
    case "lt":
      return rule.threshold_min != null && value < rule.threshold_min;
    case "lte":
      return rule.threshold_min != null && value <= rule.threshold_min;
    case "gt":
      return rule.threshold_min != null && value > rule.threshold_min;
    case "gte":
      return rule.threshold_min != null && value >= rule.threshold_min;
    case "between":
      return (
        rule.threshold_min != null &&
        rule.threshold_max != null &&
        value >= rule.threshold_min &&
        value <= rule.threshold_max
      );
    case "outside":
      return (
        rule.threshold_min != null &&
        rule.threshold_max != null &&
        (value < rule.threshold_min || value > rule.threshold_max)
      );
    default:
      return false;
  }
}

export interface TriggeredRule {
  rule: ClinicalRuleRow;
  value: number;
}

export function evaluateVisitAgainstRules(
  visit: EvaluableVisit,
  rules: ClinicalRuleRow[],
): TriggeredRule[] {
  return rules
    .filter((rule) => evaluateRule(rule, visit))
    .map((rule) => ({ rule, value: extractFieldValue(visit, rule.field) as number }));
}
