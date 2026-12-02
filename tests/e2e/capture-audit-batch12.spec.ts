import path from "node:path";
import { expect, test } from "@playwright/test";

const AUDIT_DIR = path.resolve(process.cwd(), "docs/audit/batch-12/browser");

test.describe("Batch 12 Visual Audit Captures (1440x900)", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/qa");
    await page.getByRole("button", { name: "Reset All Repositories to Seed State" }).click();
    await page.getByRole("button", { name: "SUPER_ADMIN" }).click();
  });

  test("Capture all Batch 12 & corrected CC-GEO-05 screenshots", async ({ page }) => {
    // 1. Corrected CC-GEO-05 (with valid SERVICE context & unresolved UI-API-07 state)
    await page.goto("/geography/coverage?contextType=SERVICE&entityId=srv_aviation_01");
    await expect(
      page.getByRole("heading", { name: "Service / Vendor Geographic Coverage Assignment" }),
    ).toBeVisible();
    await page.screenshot({ path: path.join(AUDIT_DIR, "CC-GEO-05_browser.png") });

    // 2. CC-ASG-01: Assignments List
    await page.goto("/assignments");
    await expect(page.getByRole("heading", { name: "Assignments List" })).toBeVisible();
    await page.screenshot({ path: path.join(AUDIT_DIR, "CC-ASG-01_browser.png") });

    // 3. CC-ASG-02: Assignment Detail (Authorized contact)
    await page.goto("/assignments/asg_001");
    await expect(page.getByRole("heading", { name: "Assignment Detail" })).toBeVisible();
    await page.screenshot({ path: path.join(AUDIT_DIR, "CC-ASG-02_authorized_browser.png") });

    // 4. CC-ASG-02: Assignment Detail (Redacted unconfirmed booking)
    await page.goto("/assignments/asg_002");
    await expect(page.getByText(/Customer phone & contact actions withheld/i)).toBeVisible();
    await page.screenshot({ path: path.join(AUDIT_DIR, "CC-ASG-02_restricted_browser.png") });

    // 5. CC-ASG-03: Create Assignment
    await page.goto("/assignments/create?bookingId=bkg_014");
    await expect(page.getByRole("heading", { name: "Create / Edit Assignment" })).toBeVisible();
    await page.screenshot({ path: path.join(AUDIT_DIR, "CC-ASG-03_create_browser.png") });

    // 6. CC-ASG-03: Edit Assignment
    await page.goto("/assignments/asg_001/edit");
    await expect(page.getByRole("heading", { name: "Create / Edit Assignment" })).toBeVisible();
    await page.screenshot({ path: path.join(AUDIT_DIR, "CC-ASG-03_edit_browser.png") });

    // 7. CC-NTF-01: Notification Type Control
    await page.goto("/settings/notifications");
    await expect(page.getByRole("heading", { name: "Notification Type Control" })).toBeVisible();
    await page.screenshot({ path: path.join(AUDIT_DIR, "CC-NTF-01_browser.png") });

    // 8. CC-ACC-01: Access Directory
    await page.goto("/access");
    await expect(page.getByRole("heading", { name: "Access", exact: true })).toBeVisible();
    await page.screenshot({ path: path.join(AUDIT_DIR, "CC-ACC-01_browser.png") });

    // 9. CC-ACC-01 Filtered view
    await page.getByLabel("Filter by overrides").selectOption("ANY");
    await expect(page.getByText("Sofia Laurent")).toBeVisible();
    await page.screenshot({ path: path.join(AUDIT_DIR, "CC-ACC-01_filtered_browser.png") });
  });
});
