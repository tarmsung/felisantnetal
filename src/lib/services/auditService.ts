import "server-only";
import { headers } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuditLogRow } from "@/types/database";

export interface AuditLogInput {
  userId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
}

export async function logAuditEvent(input: AuditLogInput): Promise<void> {
  try {
    const supabase = await createSupabaseServerClient();
    const requestHeaders = await headers();

    const { error } = await supabase.from("audit_logs").insert({
      user_id: input.userId,
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId ?? null,
      old_values: input.oldValues ?? null,
      new_values: input.newValues ?? null,
      ip_address: requestHeaders.get("x-forwarded-for"),
      user_agent: requestHeaders.get("user-agent"),
    });

    if (error) {
      console.error("[auditService] failed to write audit log:", error.message);
    }
  } catch (err) {
    console.error("[auditService] unexpected failure:", err);
  }
}

export function diffForAudit(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): Pick<AuditLogInput, "oldValues" | "newValues"> | null {
  const oldValues: Record<string, unknown> = {};
  const newValues: Record<string, unknown> = {};

  for (const key of Object.keys(after)) {
    const beforeVal = before[key];
    const afterVal = after[key];
    const changed =
      beforeVal instanceof Date || afterVal instanceof Date
        ? String(beforeVal) !== String(afterVal)
        : JSON.stringify(beforeVal) !== JSON.stringify(afterVal);
    if (changed) {
      oldValues[key] = beforeVal ?? null;
      newValues[key] = afterVal ?? null;
    }
  }

  if (Object.keys(newValues).length === 0) return null;
  return { oldValues, newValues };
}

export interface AuditLogEntry extends AuditLogRow {
  actor_name: string | null;
}

async function attachActorNames(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  rows: AuditLogRow[],
): Promise<AuditLogEntry[]> {
  if (rows.length === 0) return [];
  const userIds = Array.from(new Set(rows.map((row) => row.user_id).filter((id): id is string => Boolean(id))));

  const nameById = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: users } = await supabase.from("users").select("id, full_name").in("id", userIds);
    for (const u of users ?? []) nameById.set(u.id, u.full_name);
  }

  return rows.map((row) => ({
    ...row,
    actor_name: row.user_id ? (nameById.get(row.user_id) ?? "Unknown user") : "System",
  }));
}

export async function listAuditLogsForEntity(
  entityType: string,
  entityId: string,
): Promise<AuditLogEntry[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("*")
    .eq("entity_type", entityType)
    .eq("entity_id", entityId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return attachActorNames(supabase, data);
}

export interface AuditLogFilters {
  entityType?: string;
  userId?: string;
  actionContains?: string;
  startIso?: string;
  endIso?: string;
}

const AUDIT_LOG_PAGE_SIZE = 25;

export interface ListAuditLogsResult {
  rows: AuditLogEntry[];
  total: number;
  page: number;
  pageSize: number;
}

export async function listAuditLogs(filters: AuditLogFilters = {}, page = 1): Promise<ListAuditLogsResult> {
  const supabase = await createSupabaseServerClient();
  const safePage = Math.max(1, page);
  const from = (safePage - 1) * AUDIT_LOG_PAGE_SIZE;
  const to = from + AUDIT_LOG_PAGE_SIZE - 1;

  let builder = supabase.from("audit_logs").select("*", { count: "exact" });
  if (filters.entityType) builder = builder.eq("entity_type", filters.entityType);
  if (filters.userId) builder = builder.eq("user_id", filters.userId);
  if (filters.actionContains) builder = builder.ilike("action", `%${filters.actionContains}%`);
  if (filters.startIso) builder = builder.gte("created_at", filters.startIso);
  if (filters.endIso) builder = builder.lt("created_at", filters.endIso);

  const { data, error, count } = await builder.order("created_at", { ascending: false }).range(from, to);
  if (error) throw new Error(`Failed to load audit logs: ${error.message}`);

  const rows = await attachActorNames(supabase, data ?? []);
  return { rows, total: count ?? 0, page: safePage, pageSize: AUDIT_LOG_PAGE_SIZE };
}

export async function listAuditLogEntityTypes(): Promise<string[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("entity_type")
    .order("created_at", { ascending: false })
    .limit(5000);
  if (error || !data) return [];
  return Array.from(new Set(data.map((row) => row.entity_type))).sort();
}
