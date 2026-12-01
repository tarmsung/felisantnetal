import { test, expect } from "@playwright/test";
import {
  createSupabaseAdminClient,
  login,
  e2eTag,
  e2eUnique,
  deactivateTestUser,
  tryHardDeleteAuthUser,
} from "./helpers";

test.describe("admin users management", () => {
  let admin: ReturnType<typeof createSupabaseAdminClient>;
  let createdUserId: string | null = null;

  test.beforeEach(() => {
    admin = createSupabaseAdminClient();
    createdUserId = null;
  });

  test.afterEach(async () => {
    if (!createdUserId) return;
    await deactivateTestUser(admin, createdUserId);
    await tryHardDeleteAuthUser(admin, createdUserId);
  });

  test("creates a staff account, it appears in the list, and can be deactivated", async ({
    page,
  }) => {
    await login(page, "administrator");

    const fullName = e2eTag("Staff");
    const email = `autotest-staff-${e2eUnique()}@example.com`;

    await page.goto("/users");
    await page.getByRole("button", { name: "Add user" }).click();

    await expect(page.getByRole("heading", { name: "Add staff account" })).toBeVisible();
    await page.getByLabel("Full name").fill(fullName);
    await page.getByLabel("Email").fill(email);

    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page.getByRole("heading", { name: "Account created" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(email, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Done" }).click();

    const { data: created, error } = await admin
      .from("users")
      .select("id")
      .eq("email", email)
      .single();
    expect(error).toBeNull();
    createdUserId = created?.id ?? null;
    expect(createdUserId).not.toBeNull();

    await page.reload();
    await expect(page.getByRole("cell", { name: email })).toBeVisible();

    await page.getByRole("row", { name: new RegExp(email) }).click();
    await expect(page.getByRole("heading", { name: fullName })).toBeVisible();

    await page.getByRole("switch").click();
    await expect(page.getByText("Account deactivated.")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(
      page
        .getByRole("row", { name: new RegExp(email) })
        .getByText("Inactive"),
    ).toBeVisible();
  });
});
