import { test, expect } from "@playwright/test";
import {
  createSupabaseAdminClient,
  getAnyActiveCommunityHealthWorkerId,
  login,
  e2eTag,
  e2eNationalId,
  futureDateOnly,
  softDeleteTestPatient,
} from "./helpers";

test.describe("patient registration", () => {
  let admin: ReturnType<typeof createSupabaseAdminClient>;
  let chwId: string | null = null;
  const createdPatientIds: string[] = [];

  test.beforeEach(async () => {
    admin = createSupabaseAdminClient();
    chwId = await getAnyActiveCommunityHealthWorkerId(admin);
    createdPatientIds.length = 0;
  });

  test.afterEach(async () => {
    for (const id of createdPatientIds) {
      await softDeleteTestPatient(admin, id);
    }
  });

  test("registers a new patient with the minimum required fields", async ({ page }) => {
    test.skip(
      !chwId,
      "No active community health worker on file — add one via /community-health-workers first.",
    );
    await login(page, "nurse");

    const fullName = e2eTag("Register");

    await page.goto("/patients/new");
    await page.getByLabel("Full name").fill(fullName);

    await page.getByLabel("Community health worker").click();
    await page.getByRole("option").first().click();

    await page.getByLabel("Estimated date of delivery (EDD)").fill(futureDateOnly(200));

    await page.getByRole("button", { name: "Register patient" }).click();

    await page.waitForURL(/\/patients\/[0-9a-f-]{36}$/, { timeout: 15_000 });
    const patientId = page.url().split("/").pop()!;
    createdPatientIds.push(patientId);

    await expect(page.getByRole("heading", { name: fullName, level: 1 })).toBeVisible();

    await page.goto("/patients");
    await page.getByLabel("Search patients").fill(fullName);
    await expect(page.getByRole("link", { name: new RegExp(fullName) })).toBeVisible();
  });

  test("surfaces a duplicate-check dialog instead of silently creating a second patient", async ({
    page,
  }) => {
    test.skip(
      !chwId,
      "No active community health worker on file — add one via /community-health-workers first.",
    );
    await login(page, "nurse");

    const fullName = e2eTag("Duplicate");
    const nationalId = e2eNationalId();
    const edd = futureDateOnly(200);

    async function fillMinimumFields() {
      await page.getByLabel("Full name").fill(fullName);
      await page.getByLabel("National ID").fill(nationalId);
      await page.getByLabel("Community health worker").click();
      await page.getByRole("option").first().click();
      await page.getByLabel("Estimated date of delivery (EDD)").fill(edd);
    }

    await page.goto("/patients/new");
    await fillMinimumFields();
    await page.getByRole("button", { name: "Register patient" }).click();
    await page.waitForURL(/\/patients\/[0-9a-f-]{36}$/, { timeout: 15_000 });
    const firstPatientId = page.url().split("/").pop()!;
    createdPatientIds.push(firstPatientId);

    await page.goto("/patients/new");
    await fillMinimumFields();
    await page.getByRole("button", { name: "Register patient" }).click();

    await expect(page.getByText("Possible existing patient")).toBeVisible();
    await expect(page.getByText(fullName)).toBeVisible();

    await page.getByRole("button", { name: "Go back and check" }).click();
    await expect(page.getByText("Possible existing patient")).not.toBeVisible();

    await page.goto("/patients");
    await page.getByLabel("Search patients").fill(nationalId);
    const resultsTable = page.getByRole("table");
    await expect(resultsTable.getByRole("row")).toHaveCount(2);
  });
});
