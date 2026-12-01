import { config as loadEnv } from "dotenv";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { test, type Page } from "@playwright/test";
import type { Database } from "../src/types/database";

loadEnv({ path: ".env.local" });

export function createSupabaseAdminClient(): SupabaseClient<Database> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local " +
        "to run E2E tests that set up or clean up their own data.",
    );
  }

  return createClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export type StaffRole = "administrator" | "nurse";

interface LoginCredentials {
  email: string;
  password: string;
}

function envCredentialsFor(role: StaffRole): { credentials: LoginCredentials | null; varPrefix: string } {
  const varPrefix = role === "administrator" ? "E2E_ADMIN" : "E2E_NURSE";
  const email = process.env[`${varPrefix}_EMAIL`];
  const password = process.env[`${varPrefix}_PASSWORD`];
  return { credentials: email && password ? { email, password } : null, varPrefix };
}

export async function login(page: Page, role: StaffRole): Promise<void> {
  const { credentials, varPrefix } = envCredentialsFor(role);
  if (!credentials) {
    test.skip(
      true,
      `Set ${varPrefix}_EMAIL and ${varPrefix}_PASSWORD in .env.local (a disposable staff ` +
        `account, not a real clinic login) to run this test.`,
    );
    return;
  }

  await page.goto("/login");
  await page.getByLabel("Email").fill(credentials.email);
  await page.getByLabel("Password").fill(credentials.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 15_000 });
}

export function e2eUnique(): string {
  const n = Date.now() * 1000 + Math.floor(Math.random() * 1000);
  return n.toString(26).replace(/[0-9a-p]/g, (c) => String.fromCharCode(97 + parseInt(c, 26)));
}

export function e2eTag(label: string): string {
  return `Autotest ${label} ${e2eUnique()}`;
}

export function e2eNationalId(): string {
  const two = () => String(10 + Math.floor(Math.random() * 90));
  const six = String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0");
  const letter = String.fromCharCode(65 + Math.floor(Math.random() * 26));
  return `${two()}-${six}${letter}${two()}`;
}

export function futureDateOnly(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

export function futureLocalDateTime(hoursFromNow: number): string {
  const d = new Date();
  d.setHours(d.getHours() + hoursFromNow);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}

export async function getAnyActiveCommunityHealthWorkerId(
  supabase: SupabaseClient<Database>,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("community_health_workers")
    .select("id")
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Failed to look up a community health worker: ${error.message}`);
  return data?.id ?? null;
}

export interface CreateTestPatientOptions {
  fullName: string;
  communityHealthWorkerId: string;
  edd: string;
  nationalId?: string;
  phone?: string;
  dateOfBirth?: string;
}

export async function createTestPatientWithPregnancy(
  supabase: SupabaseClient<Database>,
  opts: CreateTestPatientOptions,
): Promise<{ patientId: string }> {
  const { data, error } = await supabase.rpc("register_patient", {
    p_full_name: opts.fullName,
    p_national_id: opts.nationalId ?? null,
    p_date_of_birth: opts.dateOfBirth ?? null,
    p_phone: opts.phone ?? null,
    p_alternative_phone: null,
    p_address: null,
    p_emergency_contact_name: null,
    p_emergency_contact_phone: null,
    p_community_health_worker_id: opts.communityHealthWorkerId,
    p_notes: "Created by the Playwright E2E suite — safe to ignore.",
    p_gravida: null,
    p_para: null,
    p_lmp: null,
    p_edd: opts.edd,
    p_gestational_information: null,
  });

  if (error || !data) {
    throw new Error(`Failed to create test patient: ${error?.message ?? "unknown error"}`);
  }
  return { patientId: data };
}

export async function softDeleteTestPatient(
  supabase: SupabaseClient<Database>,
  patientId: string,
): Promise<void> {
  const { error } = await supabase
    .from("patients")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", patientId);

  if (error) {
    throw new Error(`Failed to soft-delete test patient ${patientId}: ${error.message}`);
  }
}

export async function cancelAllAppointmentsForPatient(
  supabase: SupabaseClient<Database>,
  patientId: string,
): Promise<void> {
  const { error } = await supabase
    .from("appointments")
    .update({ status: "cancelled", cancellation_reason: "E2E test cleanup" })
    .eq("patient_id", patientId)
    .neq("status", "cancelled");

  if (error) {
    throw new Error(`Failed to cancel test appointments for patient ${patientId}: ${error.message}`);
  }
}

export async function tryHardDeleteAuthUser(
  supabase: SupabaseClient<Database>,
  authUserId: string,
): Promise<boolean> {
  const { error } = await supabase.auth.admin.deleteUser(authUserId);
  return !error;
}

export async function deactivateTestUser(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<void> {
  const { error } = await supabase.from("users").update({ status: "inactive" }).eq("id", userId);
  if (error) {
    throw new Error(`Failed to deactivate test user ${userId}: ${error.message}`);
  }
}
