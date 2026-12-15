import { expect, test, type Page } from "@playwright/test";

// The store is shared by every test and other specs create invoices, so these
// tests never depend on exact counts: they search for seeded clients and check
// that every visible row matches what was asked for.

function invoiceTable(page: Page) {
  return page.getByRole("table");
}

function rowHeaders(page: Page) {
  return invoiceTable(page).getByRole("rowheader");
}

function searchBox(page: Page) {
  return page.getByRole("searchbox", { name: "Search invoices" });
}

function statusLinks(page: Page) {
  return page.getByRole("navigation", { name: "Filter by status" }).getByRole("link");
}

test.describe("invoice list", () => {
  test("lists invoices in an accessible table with a result count", async ({ page }) => {
    await page.goto("/invoices");

    await expect(page).toHaveTitle("Invoices · Invoice dashboard");
    await expect(page.getByRole("heading", { level: 1, name: "Invoices" })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: /^\d+ invoices?$/ })).toBeVisible();
    await expect(invoiceTable(page)).toHaveAccessibleName("All invoices");
    await expect(rowHeaders(page).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Invoices", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("searches as you type, and keeps the search in the URL", async ({ page }) => {
    await page.goto("/invoices");
    await expect(page.getByRole("status").filter({ hasText: /invoices?$/ })).toBeVisible();

    // A marker on window only survives client-side navigation, not a reload.
    await page.evaluate(() => {
      (window as Window & { __sameDocument?: boolean }).__sameDocument = true;
    });
    await searchBox(page).pressSequentially("bluebird", { delay: 30 });

    await expect(page).toHaveURL(/\/invoices\?q=bluebird$/);
    expect(
      await page.evaluate(() => (window as Window & { __sameDocument?: boolean }).__sameDocument),
    ).toBe(true);
    await expect(page.getByRole("status").filter({ hasText: "matching “bluebird”" })).toBeVisible();
    await expect(invoiceTable(page)).toHaveAccessibleName("Matching invoices");
    for (const row of await invoiceTable(page).getByRole("row").all()) {
      if (await row.getByRole("rowheader").count()) {
        await expect(row).toContainText("Bluebird Studio");
      }
    }

    await page.reload();
    await expect(searchBox(page)).toHaveValue("bluebird");
    await expect(rowHeaders(page).first()).toBeVisible();
  });

  test("filters by status and keeps the search when switching", async ({ page }) => {
    await page.goto("/invoices?q=northwind");

    await statusLinks(page).filter({ hasText: "Pending" }).click();

    await expect(page).toHaveURL(/\/invoices\?q=northwind&status=pending$/);
    await expect(statusLinks(page).filter({ hasText: "Pending" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(searchBox(page)).toHaveValue("northwind");
    const rows = invoiceTable(page).getByRole("row").filter({ has: page.getByRole("rowheader") });
    await expect(rows.first()).toBeVisible();
    for (const row of await rows.all()) {
      await expect(row).toContainText("Northwind Traders");
      await expect(row).toContainText("Pending");
    }
  });

  test("shows only overdue invoices under Overdue", async ({ page }) => {
    await page.goto("/invoices?status=overdue");

    const rows = invoiceTable(page).getByRole("row").filter({ has: page.getByRole("rowheader") });
    await expect(rows.first()).toBeVisible();
    for (const row of await rows.all()) {
      await expect(row).toContainText("Overdue");
    }
  });

  test("offers to clear the filters when nothing matches", async ({ page }) => {
    await page.goto("/invoices?q=no-such-client-xyz&status=paid");

    await expect(page.getByRole("heading", { name: "No invoices found" })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "No invoices found" })).toBeVisible();
    await expect(invoiceTable(page)).toHaveCount(0);

    await page.getByRole("link", { name: "Clear filters" }).click();

    await expect(page).toHaveURL(/\/invoices$/);
    await expect(searchBox(page)).toHaveValue("");
    await expect(statusLinks(page).filter({ hasText: "All" })).toHaveAttribute("aria-current", "page");
    await expect(rowHeaders(page).first()).toBeVisible();
  });

  test("clearing the search gives the plain list URL", async ({ page }) => {
    await page.goto("/invoices?q=bluebird");
    await expect(searchBox(page)).toHaveValue("bluebird");

    await searchBox(page).clear();
    await searchBox(page).press("Enter");

    await expect(page).toHaveURL(/\/invoices$/);
  });

  test("fits a 375 px screen without page-level horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/invoices");
    await expect(rowHeaders(page).first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("search form", () => {
  test("submits on Enter and keeps the status filter", async ({ page }) => {
    await page.goto("/invoices?status=paid");
    await expect(statusLinks(page).filter({ hasText: "Paid" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await searchBox(page).fill("bluebird");
    await searchBox(page).press("Enter");

    await expect(page).toHaveURL(/\/invoices\?q=bluebird&status=paid$/);
    await expect(searchBox(page)).toHaveValue("bluebird");
    await expect(page.getByRole("status").filter({ hasText: "matching “bluebird”" })).toBeVisible();
  });
});

test.describe("recent invoices on the dashboard", () => {
  test("shows up to five of the newest invoices and links to the list", async ({ page }) => {
    await page.goto("/");

    const section = page.getByRole("region", { name: "Recent invoices" });
    const rows = section.getByRole("rowheader");
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeLessThanOrEqual(5);

    await section.getByRole("link", { name: "View all invoices" }).click();
    await expect(page).toHaveURL(/\/invoices$/);
    await expect(page.getByRole("heading", { level: 1, name: "Invoices" })).toBeVisible();
  });
});
