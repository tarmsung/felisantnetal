import { z } from "zod";
import { todayKey } from "@/lib/calendar";

const DAY_MS = 86_400_000;

export function isRealDate(key: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

export function addDays(key: string, n: number): string {
  return new Date(Date.parse(`${key}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

export function ageInYears(dob: string, today: string): number {
  const [by, bm, bd] = dob.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  return ty - by - (tm < bm || (tm === bm && td < bd) ? 1 : 0);
}

export const MIN_PATIENT_AGE = 12;
export function maxGravidaForAge(age: number): number {
  return Math.max(1, age - (MIN_PATIENT_AGE - 1));
}
export const MAX_PATIENT_AGE = 60;
export const MAX_LMP_AGE_DAYS = 308;
export const MAX_EDD_OVERDUE_DAYS = 28;
export const MAX_EDD_AHEAD_DAYS = 294;
export const MIN_LMP_TO_EDD_DAYS = 245;
export const MAX_LMP_TO_EDD_DAYS = 315;

export interface DateIssue {
  path: "date_of_birth" | "lmp" | "edd";
  message: string;
}

export function checkPatientDates(
  d: { date_of_birth?: string; lmp?: string; edd?: string },
  today: string = todayKey(),
  mode: "register" | "edit" = "register",
): DateIssue[] {
  const registering = mode === "register";
  const issues: DateIssue[] = [];

  if (d.date_of_birth) {
    if (!isRealDate(d.date_of_birth)) {
      issues.push({ path: "date_of_birth", message: "That isn't a real calendar date." });
    } else if (d.date_of_birth > today) {
      issues.push({ path: "date_of_birth", message: "Date of birth can't be in the future." });
    } else {
      const age = ageInYears(d.date_of_birth, today);
      if (age < MIN_PATIENT_AGE) {
        issues.push({ path: "date_of_birth", message: `That makes the patient ${age} — check the year.` });
      } else if (age > MAX_PATIENT_AGE) {
        issues.push({ path: "date_of_birth", message: `That makes the patient ${age} — check the year.` });
      }
    }
  }

  if (d.lmp) {
    if (!isRealDate(d.lmp)) {
      issues.push({ path: "lmp", message: "That isn't a real calendar date." });
    } else if (d.lmp > today) {
      issues.push({ path: "lmp", message: "Last menstrual period can't be in the future." });
    } else if (registering && daysBetween(d.lmp, today) > MAX_LMP_AGE_DAYS) {
      issues.push({
        path: "lmp",
        message: "That's more than 44 weeks ago — too long for a current pregnancy. Check the date.",
      });
    }
  }

  if (d.edd) {
    if (!isRealDate(d.edd)) {
      issues.push({ path: "edd", message: "That isn't a real calendar date." });
    } else if (registering && daysBetween(d.edd, today) > MAX_EDD_OVERDUE_DAYS) {
      issues.push({ path: "edd", message: "That's more than 4 weeks in the past. Check the date." });
    } else if (daysBetween(today, d.edd) > MAX_EDD_AHEAD_DAYS) {
      issues.push({ path: "edd", message: "That's more than 42 weeks away — too far ahead. Check the date." });
    }
  }

  if (d.lmp && d.edd && isRealDate(d.lmp) && isRealDate(d.edd) && !issues.some((i) => i.path === "lmp" || i.path === "edd")) {
    const gap = daysBetween(d.lmp, d.edd);
    if (gap <= 0) {
      issues.push({ path: "edd", message: "The due date must be after the last menstrual period." });
    } else if (gap < MIN_LMP_TO_EDD_DAYS || gap > MAX_LMP_TO_EDD_DAYS) {
      issues.push({
        path: "edd",
        message: `The due date is normally about 40 weeks after the LMP — these are ${gap} days apart. Check one of them.`,
      });
    }
  }

  return issues;
}

export const MAX_APPOINTMENT_AHEAD_DAYS = 300;
export const MAX_VISIT_AGE_DAYS = 330;
export const APPOINTMENT_PAST_GRACE_MINUTES = 15;

export function checkAppointmentDateTime(local: string, nowMs: number = Date.now()): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m || !isRealDate(m[1]) || Number(m[2]) > 23 || Number(m[3]) > 59) {
    return "That isn't a real date and time.";
  }
  const at = Date.parse(`${local}:00+02:00`);
  if (Number.isNaN(at)) return "That isn't a real date and time.";
  if (at < nowMs - APPOINTMENT_PAST_GRACE_MINUTES * 60_000) {
    return "That time has already passed — pick a date and time from now onwards.";
  }
  if (at > nowMs + MAX_APPOINTMENT_AHEAD_DAYS * DAY_MS) {
    return "That's more than 10 months away — check the date.";
  }
  return null;
}

export function checkVisitDate(date: string, today: string = todayKey()): string | null {
  if (!isRealDate(date)) return "That isn't a real calendar date.";
  if (date > today) return "A visit can't be recorded for a future date.";
  if (daysBetween(date, today) > MAX_VISIT_AGE_DAYS) {
    return "That's more than 11 months ago — too long for a current pregnancy. Check the date.";
  }
  return null;
}

export function checkAgeVsGravida(
  dateOfBirth: string | undefined,
  gravida: number | undefined,
  today: string = todayKey(),
): string | null {
  if (!dateOfBirth || gravida === undefined || !isRealDate(dateOfBirth) || dateOfBirth > today) return null;
  const age = ageInYears(dateOfBirth, today);
  const max = maxGravidaForAge(age);
  if (gravida > max) {
    return `${gravida} pregnancies at age ${age} isn't possible — check the date of birth or gravida.`;
  }
  return null;
}

const ZIM_NATIONAL_ID = /^(\d{2})[-\s]?(\d{6,7})[-\s]?([A-Za-z])[-\s]?(\d{2})$/;

export function normalizeZimNationalId(raw: string): string | null {
  const m = ZIM_NATIONAL_ID.exec(raw.trim());
  if (!m) return null;
  const [, reg, serial, letter, district] = m;
  if (reg === "00" || district === "00") return null;
  return `${reg}-${serial}${letter.toUpperCase()}${district}`;
}

export const NATIONAL_ID_MESSAGE =
  "Enter a valid Zimbabwean national ID, e.g. 63-123456A42 (2 digits, 6–7 digits, a letter, 2 digits).";

export function normalizeZimPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]/g, "");
  const m = /^(?:\+263|00263|263|0)?(\d{7,9})$/.exec(cleaned);
  if (!m) return null;
  const national = m[1];
  if (national.startsWith("7")) {
    return /^7[1378]\d{7}$/.test(national) ? `0${national}` : null;
  }
  return /^[2-68]\d{6,8}$/.test(national) ? `0${national}` : null;
}

export const PHONE_MESSAGE =
  "Enter a valid Zimbabwean number, e.g. 0771234567 or +263 77 123 4567.";

const NAME = /^\p{L}[\p{L}\p{M}'’.\- ]+$/u;

export function normalizeName(raw: string): string | null {
  const collapsed = raw.trim().replace(/\s+/g, " ");
  if (!NAME.test(collapsed)) return null;
  const allLower = collapsed === collapsed.toLowerCase();
  const allUpper = collapsed === collapsed.toUpperCase();
  if (!allLower && !allUpper) return collapsed;
  return collapsed
    .toLowerCase()
    .replace(/(^|[\s\-'’])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

export const NAME_MESSAGE = "Use letters only (spaces, hyphens and apostrophes are fine) — no digits or symbols.";

export const nameField = (label: string, max = 200) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max)
    .refine((v) => normalizeName(v) !== null, { message: NAME_MESSAGE })
    .transform((v) => normalizeName(v)!);

export const optionalNameField = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || normalizeName(v) !== null, { message: NAME_MESSAGE })
    .transform((v) => (v ? normalizeName(v)! : undefined));

export const optionalPhoneField = () =>
  z
    .string()
    .trim()
    .max(32)
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || normalizeZimPhone(v) !== null, { message: PHONE_MESSAGE })
    .transform((v) => (v ? normalizeZimPhone(v)! : undefined));

export const optionalNationalIdField = () =>
  z
    .string()
    .trim()
    .max(32)
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || normalizeZimNationalId(v) !== null, { message: NATIONAL_ID_MESSAGE })
    .transform((v) => (v ? normalizeZimNationalId(v)! : undefined));
