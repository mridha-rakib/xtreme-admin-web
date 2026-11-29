import path from "node:path";
import { test } from "@playwright/test";

test.describe("Batch 11 Visual Audit Capture at 1440x900", () => {
  const auditDir = path.resolve(process.cwd(), "docs/audit/batch-11/browser");

  test("Capture all 5 Batch 11 screens in Chromium at 1440x900", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Reset repositories to initial seeded state and sign in as SUPER_ADMIN
    await page.goto("/qa");
    await page.getByRole("button", { name: "Reset All Repositories to Seed State" }).click();
    await page.getByRole("button", { name: "SUPER_ADMIN" }).click();

    // 1. CC-GEO-01: Geography Directory (95:4656)
    await page.goto("/geography");
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: path.join(auditDir, "CC-GEO-01_browser.png"),
      fullPage: true,
    });

    // 2. CC-GEO-02: Create Country (95:4758)
    await page.goto("/geography/countries/create");
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: path.join(auditDir, "CC-GEO-02_create_browser.png"),
      fullPage: true,
    });

    // 3. CC-GEO-02: Edit Country (95:4758)
    await page.goto("/geography/countries/geo_cty_fr/edit");
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: path.join(auditDir, "CC-GEO-02_edit_browser.png"),
      fullPage: true,
    });

    // 4. CC-GEO-03: Create City (95:4828)
    await page.goto("/geography/cities/create");
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: path.join(auditDir, "CC-GEO-03_create_browser.png"),
      fullPage: true,
    });

    // 5. CC-GEO-03: Edit City (95:4828)
    await page.goto("/geography/cities/geo_city_nice/edit");
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: path.join(auditDir, "CC-GEO-03_edit_browser.png"),
      fullPage: true,
    });

    // 6. CC-GEO-04: Create Destination (95:4898)
    await page.goto("/geography/destinations/create");
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: path.join(auditDir, "CC-GEO-04_create_browser.png"),
      fullPage: true,
    });

    // 7. CC-GEO-04: Edit Destination (95:4898)
    await page.goto("/geography/destinations/geo_dst_bev/edit");
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: path.join(auditDir, "CC-GEO-04_edit_browser.png"),
      fullPage: true,
    });

    // 8. CC-GEO-05: Service / Vendor Geographic Coverage Assignment (95:4968)
    await page.goto("/geography/coverage");
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: path.join(auditDir, "CC-GEO-05_browser.png"),
      fullPage: true,
    });
  });
});
