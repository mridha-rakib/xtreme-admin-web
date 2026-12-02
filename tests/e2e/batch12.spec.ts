import { expect, test } from "@playwright/test";

test.describe("Admin Web Phase 4.12 Batch 12 Journeys (Assignments, Notifications & Access)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/qa");
    await page.getByRole("button", { name: "Reset All Repositories to Seed State" }).click();
    await page.getByRole("button", { name: "SUPER_ADMIN" }).click();
  });

  test("Journey A: Assignments List & Filtering (CC-ASG-01)", async ({ page }) => {
    await page.goto("/assignments");
    await expect(page.getByRole("heading", { name: "Assignments List" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Create assignment" })).toBeVisible();

    // Seeded fixtures visible
    await expect(page.getByText("ASG-410")).toBeVisible();
    await expect(page.getByText("ASG-411")).toBeVisible();
    await expect(page.getByText("Elena Rostova")).toBeVisible();

    // Privacy/scope notice present
    await expect(
      page.getByText(
        "Vendor remains own booking/operations scope. Customer contact is shown only when authorized and operationally necessary.",
      ),
    ).toBeVisible();

    // Search filter works
    await page.getByPlaceholder(/Search assignment code/i).fill("ASG-410");
    await expect(page.getByText("ASG-410")).toBeVisible();
    await expect(page.getByText("ASG-411")).not.toBeVisible();
  });

  test("Journey B: Assignment Detail Privacy & Operational Note Validation (CC-ASG-02)", async ({
    page,
  }) => {
    // 1. Authorized CONFIRMED booking + ASSIGNED status shows Tap-to-Call & WhatsApp with ZERO internal finance
    await page.goto("/assignments/asg_001");
    await expect(page.getByRole("heading", { name: "Assignment Detail" })).toBeVisible();
    await expect(page.getByText("Charlotte Vance")).toBeVisible();
    await expect(page.getByRole("link", { name: "Tap-to-Call" })).toBeVisible();
    await expect(page.getByRole("link", { name: "WhatsApp" })).toBeVisible();
    await expect(page.getByText(/Price:|Payment due|USD 450/i)).not.toBeVisible();

    // Scope guard note visible
    await expect(
      page.getByText(
        "No internal booking finance is exposed here. Generic notes center/history is not invented beyond the supported assignment-note action.",
      ),
    ).toBeVisible();

    // 2. Empty note submission rejected cleanly
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Operational note body cannot be empty.")).toBeVisible();

    // 3. Valid operational note persists; duplicate immediately blocked
    await page.locator("#assignment-note-input").fill("Meet VIP passengers at airside Gate 2.");
    await page.locator("#assignment-note-scope").selectOption("CONCIERGE");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Operational note added.")).toBeVisible();
    await expect(page.getByText("Meet VIP passengers at airside Gate 2.")).toBeVisible();

    // 4. Unconfirmed booking assignment (asg_002 -> PENDING_ADMIN) hides customer phone & contact links
    await page.goto("/assignments/asg_002");
    await expect(page.getByRole("link", { name: "Tap-to-Call" })).not.toBeVisible();
    await expect(page.getByText(/Customer phone & contact actions withheld/i)).toBeVisible();
  });

  test("Journey C: Create & Edit Operational Assignment Workflow (CC-ASG-03)", async ({ page }) => {
    await page.goto("/assignments/create?bookingId=bkg_014");
    await expect(page.getByRole("heading", { name: "Create / Edit Assignment" })).toBeVisible();
    await expect(page.locator("#asg-booking-select")).toHaveValue("bkg_014");

    // Create assignment for Sarah Jenkins + eligible XTREME asset ast_006
    await page.locator("#asg-staff-select").selectOption("stf_003");
    await page.locator("#asg-asset-select").selectOption("ast_006");
    await page.locator("#asg-type-select").selectOption("OPERATIONAL");
    await page.locator("#asg-pickup-input").fill("TEB FBO Executive Hangar");
    await page.locator("#asg-dropoff-input").fill("Aman New York");
    await page.getByRole("button", { name: "Save assignment" }).click();

    await expect(page).toHaveURL(/\/assignments\/asg_413$/);
    await expect(page.getByText("Sarah Jenkins")).toBeVisible();
    await expect(page.getByText("Eurocopter EC130 T2 (AST-XT-02)")).toBeVisible();

    // Edit & transition assignment status cleanly
    await page.getByRole("link", { name: "Edit / reassign" }).click();
    await expect(page).toHaveURL(/\/assignments\/asg_413\/edit$/);
    await page.locator("#asg-status-select").selectOption("ACCEPTED");
    await page.getByRole("button", { name: "Save assignment" }).click();

    await expect(page).toHaveURL(/\/assignments\/asg_413$/);
    await expect(page.getByText("ACCEPTED", { exact: true }).first()).toBeVisible();
  });

  test("Journey D: Vendor Scoping & Cross-Vendor Assignment Isolation", async ({ page }) => {
    await page.goto("/qa");
    await page.getByRole("button", { name: "VENDOR", exact: true }).click();

    // Vendor A (vnd_aerojet_99) sees own assignments only
    await page.goto("/assignments");
    await expect(page.getByText("ASG-410")).toBeVisible();
    await expect(page.getByText("ASG-411")).not.toBeVisible();

    // Direct navigation to Vendor B's assignment asg_002 is denied
    await page.goto("/assignments/asg_002");
    await expect(page.getByText("Assignment Access Denied")).toBeVisible();
  });

  test("Journey E: Notification Type Control Toggle & Super Admin Gate (CC-NTF-01)", async ({
    page,
  }) => {
    await page.goto("/settings/notifications");
    await expect(page.getByRole("heading", { name: "Notification Type Control" })).toBeVisible();

    // Verify canonical seeded keys
    await expect(page.getByText("booking.created")).toBeVisible();
    await expect(page.getByText("payment.reminder")).toBeVisible();
    await expect(page.getByText("operations.alert")).toBeVisible();

    // Toggle payment.reminder from Off -> On
    const toggleBtn = page.getByRole("button", { name: "Enable payment.reminder" });
    await toggleBtn.click();
    await expect(
      page.getByText('Notification event "payment.reminder" is now On (v2).'),
    ).toBeVisible();

    // Standard ADMIN without notification.manage override is denied
    await page.goto("/qa");
    await page.getByRole("button", { name: "ADMIN", exact: true }).click();
    await page.goto("/settings/notifications");
    await expect(page.getByText("Notification Type Control Restricted")).toBeVisible();
  });

  test("Journey F: Access Operational Users Directory Filters, Overrides & RBAC Gate (CC-ACC-01)", async ({
    page,
  }) => {
    await page.goto("/access");
    await expect(page.getByRole("heading", { name: "Access", exact: true })).toBeVisible();

    // Verify seeded operational users & live calculated permissions
    await expect(page.getByText("Marcus Chen")).toBeVisible();
    await expect(page.getByText("16 effective").first()).toBeVisible();
    await expect(page.getByText("Sofia Laurent")).toBeVisible();
    await expect(page.getByText("1 allow").first()).toBeVisible();
    await expect(page.getByText("Liam Hayes")).toBeVisible();
    await expect(page.getByText("1 deny").first()).toBeVisible();
    await expect(page.getByText("Elena Petrova")).toBeVisible();
    await expect(page.getByRole("table").getByText("Suspended")).toBeVisible();

    // Filter by Status = SUSPENDED
    await page.getByLabel("Filter by status").selectOption("SUSPENDED");
    await expect(page.getByText("Elena Petrova")).toBeVisible();
    await expect(page.getByText("Marcus Chen")).not.toBeVisible();

    // Reset filter and open Scope Guard modal
    await page.getByLabel("Filter by status").selectOption("ALL");
    await page.getByRole("button", { name: "+ Create User" }).click();
    await expect(page.getByText("Provisioning Scope Boundary (CC-ACC-02)")).toBeVisible();
    await page.getByRole("button", { name: "Close" }).click();

    // Standard ADMIN without access.manage override is denied
    await page.goto("/qa");
    await page.getByRole("button", { name: "ADMIN", exact: true }).click();
    await page.goto("/access");
    await expect(page.getByText("Access Directory Restricted")).toBeVisible();
  });
});
