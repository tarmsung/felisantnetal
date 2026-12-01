import { config as loadEnv } from "dotenv";
import { createClient } from "@supabase/supabase-js";

loadEnv({ path: ".env.local" });
import type { Database } from "../src/types/database";

function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local before running this script.",
    );
    process.exit(1);
  }

  return createClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const fullName = process.env.SEED_ADMIN_NAME ?? "Clinic Administrator";

  if (!email || !password) {
    console.error(
      "Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env.local before running this script.",
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("SEED_ADMIN_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }

  const supabase = createServiceClient();

  const { data: existing } = await supabase
    .from("users")
    .select("id, email, role")
    .eq("email", email)
    .maybeSingle();

  if (existing) {
    console.log(
      `A user with email ${email} already exists (role: ${existing.role}). Nothing to do.`,
    );
    return;
  }

  const { data: created, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authError || !created.user) {
    console.error(`Failed to create auth user: ${authError?.message ?? "unknown error"}`);
    process.exit(1);
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .insert({
      id: created.user.id,
      full_name: fullName,
      email,
      role: "administrator",
      status: "active",
    })
    .select("*")
    .single();

  if (profileError || !profile) {
    await supabase.auth.admin.deleteUser(created.user.id);
    console.error(`Failed to create user profile: ${profileError?.message ?? "unknown error"}`);
    process.exit(1);
  }

  console.log("Administrator account created:");
  console.log(`  Name:  ${profile.full_name}`);
  console.log(`  Email: ${profile.email}`);
  console.log(
    "Sign in at /login with the password you set in SEED_ADMIN_PASSWORD, then change it from the account's own settings.",
  );
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
