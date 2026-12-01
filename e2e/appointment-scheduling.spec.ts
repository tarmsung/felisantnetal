import { test, expect } from "@playwright/test";
import {
  createSupabaseAdminClient,
  getAnyActiveCommunityHealthWorkerId,
  login,
  e2eTag,
  futureDateOnly,
  futureLocalDateTime,
  createTestPatientWithPregnancy,
  cancelAllAppointmentsForPatient,
  softDeleteTestPatient,
} from "./helpers";

test.describe("appointment scheduling", () => {
  let admin: ReturnType<typeof createSupabaseAdminClient>;
  let chwId: string | null = null;
  let patientId: string | null = null;
  let patientFullName = "";

  test.beforeEach(async () => {
    admin = createSupabaseAdminClient();
    chwId = await getAnyActiveCommunityHealthWorkerId(admin);
    patientId = null;
    patientFullName = "";
  });

  test.afterEach(async () => {
    if (patientId) {
      await cancelAllAppointmentsForPatient(admin, patientId);
      await softDeleteTestPatient(admin, patientId);
    }
  });

  test("schedules an appointment for an existing patient and it shows up on the appointments page", async ({
    page,
  }) => {
    test.skip(
      !chwId,
      "No active community health worker on file — add one via /community-health-workers first.",
    );
    await login(page, "nurse");

    patientFullName = e2eTag("Schedule");
    const created = await createTestPatientWithPregnancy(admin, {
      fullName: patientFullName,
      communityHealthWorkerId: chwId!,
      edd: futureDateOnly(150),
    });
    patientId = created.patientId;

    await page.goto(`/patients/${patientId}`);
    await page.getByRole("tab", { name: "Appointments" }).click();
    await page.getByRole("button", { name: "Add appointment" }).click();

    await expect(page.getByRole("heading", { name: "Schedule appointment" })).toBeVisible();

    const scheduledFor = futureLocalDateTime(3);
    await page.getByLabel("Date & time").fill(scheduledFor);
    await page.getByRole("button", { name: "Schedule" }).click();

    await expect(page.getByRole("heading", { name: "Schedule appointment" })).not.toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("listitem").getByText("Scheduled")).toBeVisible();

    await page.goto(`/appointments?view=day&date=${scheduledFor.slice(0, 10)}`);
    await expect(
      page.getByRole("button", { name: new RegExp(patientFullName) }),
    ).toBeVisible();
  });
});
