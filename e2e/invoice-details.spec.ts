import { expect, test } from "@playwright/test";

// Other specs create invoices, so these tests open seeded invoices by their
// full number (new invoices start at INV-0016) or only assert patterns.

test.describe("invoice details", () => {
  test("opens from the list and shows the whole invoice", async ({ page }) => {
    await page.goto("/invoices?q=INV-0014");

    const firstLink = page.getByRole("table").getByRole("rowheader").first().getByRole("link");
    const number = (await firstLink.textContent())?.trim() ?? "";
    expect(number).toMatch(/^INV-\d{4}$/);
    await firstLink.click();

    await expect(page).toHaveURL(/\/invoices\/[\w-]+$/);
    await expect(page).toHaveTitle(`${number} · Invoice dashboard`);
    await expect(page.getByRole("heading", { level: 1, name: number })).toBeVisible();
    await expect(page.getByText("Billed to Bluebird Studio")).toBeVisible();
    await expect(page.getByRole("region", { name: "Amount" })).toContainText(/€[\d,]+\.\d{2}/);
    await expect(
      page.getByRole("region", { name: "Bill to" }).getByRole("link", { name: "finance@bluebird.example" }),
    ).toHaveAttribute("href", "mailto:finance@bluebird.example");

    const items = page.getByRole("table", { name: `Line items for ${number}` });
    await expect(items.getByRole("row", { name: /^Total/ })).toContainText(/€[\d,]+\.\d{2}/);
    await expect(items.getByRole("rowheader").first()).toBeVisible();

    await expect(page.getByRole("link", { name: "Invoices", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("goes back to the list", async ({ page }) => {
    await page.goto("/invoices?q=northwind");
    await page.getByRole("table").getByRole("rowheader").first().getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1, name: /^INV-\d{4}$/ })).toBeVisible();

    await page.getByRole("link", { name: "All invoices" }).click();

    await expect(page).toHaveURL(/\/invoices$/);
    await expect(page.getByRole("heading", { level: 1, name: "Invoices" })).toBeVisible();
  });

  test("shows a not-found message for an unknown invoice", async ({ page }) => {
    const response = await page.goto("/invoices/does-not-exist");
    // notFound() runs after streaming starts, so the status stays 200 (see the
    // Next docs for notFound) and the page is marked noindex instead.
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle("Invoice not found · Invoice dashboard");

    await expect(page.getByRole("heading", { level: 1, name: "Invoice not found" })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();

    await page.getByRole("link", { name: "Back to invoices" }).click();
    await expect(page).toHaveURL(/\/invoices$/);
  });

  test("fits a 375 px screen without page-level horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/invoices?q=very-long-company");
    await page.getByRole("table").getByRole("rowheader").first().getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1, name: /^INV-\d{4}$/ })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
