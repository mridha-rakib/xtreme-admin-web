import { expect, test } from "@playwright/test";

test.describe("Batch 11: Geography & Geographic Coverage (CC-GEO-01 through CC-GEO-05)", () => {
  test.beforeEach(async ({ page }) => {
    // Reset all mock repositories and authenticate as SUPER_ADMIN
    await page.goto("/qa");
    await page.getByRole("button", { name: "Reset All Repositories to Seed State" }).click();
    await page.getByRole("button", { name: "SUPER_ADMIN" }).click();
  });

  test("Journey A: Geography Directory & Hierarchical Filters (CC-GEO-01)", async ({ page }) => {
    await page.goto("/geography");
    await expect(page.getByRole("heading", { name: "Geography" })).toBeVisible();
    await expect(
      page.getByText("Manage country, city, destination, and timezone hierarchy"),
    ).toBeVisible();

    // Verify action links
    await expect(page.getByRole("link", { name: "+ Add Country" })).toBeVisible();
    await expect(page.getByRole("link", { name: "+ Add City" })).toBeVisible();
    await expect(page.getByRole("link", { name: "+ Add Destination" })).toBeVisible();

    // Verify navigation tabs
    await expect(page.getByRole("link", { name: "Hierarchy Directory" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Coverage Assignment (UI-API-07)" })).toBeVisible();

    // Verify filter dropdowns
    await expect(page.getByLabel("Filter by Country")).toBeVisible();
    await expect(page.getByLabel("Filter by City")).toBeVisible();
    await expect(page.getByLabel("Filter by Destination")).toBeVisible();
    await expect(page.getByLabel("Filter by Status")).toBeVisible();

    // Verify seeded destinations in table
    const table = page.locator('[data-node-id="1144:7227"]');
    await expect(table.getByText("United States").first()).toBeVisible();
    await expect(table.getByText("Los Angeles").first()).toBeVisible();
    await expect(table.getByText("Beverly Hills").first()).toBeVisible();
    await expect(table.getByText("America/Los_Angeles").first()).toBeVisible();

    // Filter by United Kingdom
    await page.getByLabel("Filter by Country").selectOption("geo_cty_gb");
    await expect(table.getByText("United Kingdom").first()).toBeVisible();
    await expect(table.getByText("London").first()).toBeVisible();
    await expect(table.getByText("Mayfair").first()).toBeVisible();
    await expect(table.getByText("Europe/London").first()).toBeVisible();
    await expect(table.getByText("Beverly Hills")).not.toBeVisible();

    // Search query
    await page.getByLabel("Filter by Country").selectOption("ALL");
    await page
      .getByPlaceholder("Search country, city, destination, or timezone...")
      .fill("Courchevel");
    await expect(table.getByText("Courchevel").first()).toBeVisible();
    await expect(table.getByText("Les Trois Vallées").first()).toBeVisible();
  });

  test("Journey B: Create & Edit Country (CC-GEO-02)", async ({ page }) => {
    // 1. Create Country
    await page.goto("/geography/countries/create");
    await expect(page.getByRole("heading", { name: "Create Country" })).toBeVisible();

    await page.locator("#country-iso2").fill("IT");
    await page.locator("#country-name-en").fill("Italy");
    await page.locator("#country-name-fr").fill("Italie");
    await page.locator("#country-timezone").fill("Europe/Rome");
    await page.locator("#country-currency").fill("EUR");
    await page.locator("#country-phone").fill("+39");

    await page.getByRole("button", { name: "Save country" }).click();
    await expect(page).toHaveURL(/\/geography$/);

    // 2. Edit Country
    await page.goto("/geography/countries/geo_cty_fr/edit");
    await expect(page.getByRole("heading", { name: "Edit Country" })).toBeVisible();
    await expect(page.locator("#country-iso2")).toHaveValue("FR");
    await expect(page.locator("#country-name-en")).toHaveValue("France");

    await page.locator("#country-name-en").fill("French Republic");
    await page.getByRole("button", { name: "Save country" }).click();
    await expect(page).toHaveURL(/\/geography$/);
  });

  test("Journey C: Create & Edit City (CC-GEO-03)", async ({ page }) => {
    // 1. Create City
    await page.goto("/geography/cities/create");
    await expect(page.getByRole("heading", { name: "Create City" })).toBeVisible();

    await page.locator("#city-country").selectOption("geo_cty_fr");
    await page.locator("#city-name-en").fill("Cannes");
    await page.locator("#city-timezone").fill("Europe/Paris");

    await page.getByRole("button", { name: "Save city" }).click();
    await expect(page).toHaveURL(/\/geography$/);

    // 2. Edit City
    await page.goto("/geography/cities/geo_city_nice/edit");
    await expect(page.getByRole("heading", { name: "Edit City" })).toBeVisible();
    await expect(page.locator("#city-name-en")).toHaveValue("Nice");

    await page.locator("#city-name-en").fill("Nice Riviera");
    await page.getByRole("button", { name: "Save city" }).click();
    await expect(page).toHaveURL(/\/geography$/);
  });

  test("Journey D: Create & Edit Destination / Area (CC-GEO-04)", async ({ page }) => {
    // 1. Create Destination
    await page.goto("/geography/destinations/create");
    await expect(page.getByRole("heading", { name: "Create Destination / Area" })).toBeVisible();

    await page.locator("#dest-city").selectOption("geo_city_nice");
    await page.locator("#dest-name-en").fill("Promenade des Anglais");
    await page.locator("#dest-type").selectOption("DISTRICT");

    await page.getByRole("button", { name: "Save destination" }).click();
    await expect(page).toHaveURL(/\/geography$/);

    // 2. Edit Destination
    await page.goto("/geography/destinations/geo_dst_bev/edit");
    await expect(page.getByRole("heading", { name: "Edit Destination / Area" })).toBeVisible();
    await expect(page.locator("#dest-name-en")).toHaveValue("Beverly Hills");

    await page.locator("#dest-name-en").fill("Beverly Hills Luxury District");
    await page.getByRole("button", { name: "Save destination" }).click();
    await expect(page).toHaveURL(/\/geography$/);
  });

  test("Journey E: Service / Vendor Geographic Coverage Assignment & UI-API-07 Notice (CC-GEO-05)", async ({
    page,
  }) => {
    // 1. Bare /geography/coverage shows no fabricated hardcoded entity
    await page.goto("/geography/coverage");
    await expect(
      page.getByRole("heading", { name: "Service / Vendor Geographic Coverage Assignment" }),
    ).toBeVisible();
    await expect(page.locator("#geo-coverage-entity")).toHaveValue("");

    // 2. Navigate with real Service context from catalog workflow
    await page.goto("/geography/coverage?contextType=SERVICE&entityId=srv_aviation_01");

    // Verify Selected context
    await expect(page.getByText("Selected context")).toBeVisible();
    await expect(page.getByText("Context type:")).toBeVisible();
    await expect(page.getByRole("button", { name: "Service Offering" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Vendor Partner" })).toBeVisible();

    // Verify Coverage matrix table
    await expect(page.getByText("Country").first()).toBeVisible();
    await expect(page.getByText("City").first()).toBeVisible();
    await expect(page.getByText("Destination").first()).toBeVisible();
    await expect(page.getByText("Active context").first()).toBeVisible();
    await expect(page.getByText("Intended coverage").first()).toBeVisible();

    // Verify matrix rows use real geography and unresolved UI-API-07 state
    await expect(page.getByText("United States").first()).toBeVisible();
    await expect(page.getByText("Beverly Hills").first()).toBeVisible();
    await expect(page.getByText("Unresolved (UI-API-07)").first()).toBeVisible();

    // Switch context to real Vendor Partner
    await page.getByRole("button", { name: "Vendor Partner" }).click();
    await page.locator("#geo-coverage-entity").selectOption("vnd_005");
    await expect(page.locator("#geo-coverage-entity")).toHaveValue("vnd_005");

    // Verify UI-API-07 Disabled Save Action & Disclaimer Notice
    const assignBtn = page.getByRole("button", { name: "Assign / remove coverage" });
    await expect(assignBtn).toBeVisible();
    await expect(assignBtn).toBeDisabled();

    // Verify explicit UI-API-07 Notice box
    await expect(page.getByText("UI-API-07 Notice")).toBeVisible();
    await expect(
      page.getByText(
        "No dedicated coverage-assignment endpoint or request/response schema exists. This structural screen must not pretend save/load success semantics are implemented.",
      ),
    ).toBeVisible();
  });
});
