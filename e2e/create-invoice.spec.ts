import { expect, test, type Page } from "@playwright/test";

// Every test creates its own client with a unique name, so tests never see
// each other's invoices, whatever order or worker they run in.
function uniqueClient(label: string): string {
  return `E2E ${label} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function lineItem(page: Page, position: number) {
  return page.getByRole("group", { name: `Line item ${position}`, exact: true });
}

async function openForm(page: Page) {
  await page.goto("/invoices/new");
  await expect(page.getByRole("heading", { level: 1, name: "New invoice" })).toBeVisible();
  // Wait for the streamed form, then for hydration (the line amount is live).
  await expect(page.getByLabel("Name", { exact: true })).toBeVisible();
}

async function fillLine(page: Page, position: number, description: string, quantity: string, price: string) {
  const line = lineItem(page, position);
  await line.getByLabel("Description").fill(description);
  await line.getByLabel("Quantity").fill(quantity);
  await line.getByLabel("Unit price (€)").fill(price);
}

test.describe("create invoice", () => {
  test("creates an invoice with several line items and opens it", async ({ page }) => {
    const client = uniqueClient("Create");
    await openForm(page);

    await page.getByLabel("Name", { exact: true }).fill(client);
    await page.getByLabel("Email").fill("billing@e2e.example");
    await fillLine(page, 1, "Discovery workshop", "2", "450");
    // Retried: a click before hydration does nothing.
    await expect(async () => {
      await page.getByRole("button", { name: "Add line item" }).click();
      await expect(lineItem(page, 2)).toBeVisible({ timeout: 1_000 });
    }).toPass();
    await fillLine(page, 2, "Prototype", "1", "1200.50");

    await expect(lineItem(page, 1).getByRole("status", { name: "Amount" })).toHaveText("€900.00");
    await expect(page.getByRole("status", { name: "Total" })).toHaveText("€2,100.50");

    await page.getByRole("button", { name: "Create invoice" }).click();

    await expect(page).toHaveURL(/\/invoices\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1, name: /^INV-\d{4}$/ })).toBeVisible();
    await expect(page.getByText(`Billed to ${client}`)).toBeVisible();
    await expect(page.getByRole("main").getByText("Pending", { exact: true })).toBeVisible();
    const items = page.getByRole("table", { name: /^Line items for INV-/ });
    await expect(items.getByRole("rowheader")).toHaveText(["Discovery workshop", "Prototype", "Total"]);
    await expect(items.getByRole("row", { name: /^Total/ })).toContainText("€2,100.50");

    // The list shows it straight away.
    await page.goto(`/invoices?q=${encodeURIComponent(client)}`);
    await expect(page.getByRole("table").getByRole("rowheader")).toHaveCount(1);
    await expect(page.getByRole("table")).toContainText("€2,100.50");
  });

  test("shows what to fix, and creates the invoice once it is fixed", async ({ page }) => {
    const client = uniqueClient("Fix");
    await openForm(page);

    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Due date").fill("2020-01-01");
    await lineItem(page, 1).getByLabel("Quantity").fill("3");
    await page.getByRole("button", { name: "Create invoice" }).click();

    const summary = page.getByRole("group", { name: /problems with this invoice/ });
    await expect(summary).toBeFocused();
    await expect(summary.getByRole("link")).toHaveText([
      "Enter the client's name.",
      "Enter an email address like name@example.com.",
      "The due date can't be before the issue date.",
      "Line item 1: Enter a description.",
      "Line item 1: Enter a unit price.",
    ]);
    await expect(page).toHaveURL(/\/invoices\/new$/);
    // What was typed survives the rejected submit.
    await expect(page.getByLabel("Email")).toHaveValue("not-an-email");
    await expect(page.getByLabel("Due date")).toHaveValue("2020-01-01");
    await expect(lineItem(page, 1).getByLabel("Quantity")).toHaveValue("3");
    const email = page.getByLabel("Email");
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAccessibleDescription("Enter an email address like name@example.com.");

    await summary.getByRole("link", { name: "Enter the client's name." }).click();
    await expect(page.getByLabel("Name", { exact: true })).toBeFocused();

    await page.getByLabel("Name", { exact: true }).fill(client);
    await email.fill("fixed@e2e.example");
    await page.getByLabel("Due date").fill(await page.getByLabel("Issue date").inputValue());
    await lineItem(page, 1).getByLabel("Description").fill("Consulting");
    await lineItem(page, 1).getByLabel("Unit price (€)").fill("99.95");
    await page.getByRole("button", { name: "Create invoice" }).click();

    await expect(page.getByText(`Billed to ${client}`)).toBeVisible();
  });

  test("the list and dashboard show the new invoice after client-side navigation", async ({
    page,
  }) => {
    const client = uniqueClient("Fresh data");
    const nav = page.getByRole("navigation", { name: "Main" });
    const overview = page.getByRole("region", { name: "Financial overview" });
    // Unpaid = pending + overdue. It only grows while other tests add invoices,
    // even if a pending invoice turns overdue at midnight during the run.
    const unpaidCount = async () => {
      let total = 0;
      for (const status of ["Pending", "Overdue"]) {
        const text = await overview
          .getByRole("listitem")
          .filter({ hasText: status })
          .getByText(/^\d+ invoices?$/)
          .textContent();
        total += parseInt(text ?? "", 10);
      }
      return total;
    };

    // Visit the dashboard and list first, so they stay mounted in the background.
    await page.goto("/");
    await expect(overview.getByRole("listitem")).toHaveCount(3);
    const unpaidBefore = await unpaidCount();
    await nav.getByRole("link", { name: "Invoices" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Invoices" })).toBeVisible();
    await nav.getByRole("link", { name: "New invoice" }).click();
    await expect(page.getByLabel("Name", { exact: true })).toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill(client);
    await page.getByLabel("Email").fill("fresh-data@e2e.example");
    await fillLine(page, 1, "Support", "1", "75");
    await page.getByRole("button", { name: "Create invoice" }).click();
    await expect(page.getByText(`Billed to ${client}`)).toBeVisible();

    // The unfiltered list is the page that stayed mounted; it isn't paginated.
    await nav.getByRole("link", { name: "Invoices" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Invoices" })).toBeVisible();
    await expect(page.getByRole("table").getByRole("row", { name: new RegExp(client) })).toBeVisible();

    await nav.getByRole("link", { name: "Dashboard" }).click();
    await expect(async () => {
      expect(await unpaidCount()).toBeGreaterThan(unpaidBefore);
    }).toPass();
  });

  test("opens a blank form again after creating an invoice", async ({ page }) => {
    const client = uniqueClient("Fresh");
    await openForm(page);
    await page.getByLabel("Name", { exact: true }).fill(client);
    await page.getByLabel("Email").fill("fresh@e2e.example");
    await fillLine(page, 1, "Retainer", "1", "500");
    await page.getByRole("button", { name: "Create invoice" }).click();
    await expect(page.getByText(`Billed to ${client}`)).toBeVisible();

    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "New invoice" }).first().click();

    await expect(page).toHaveURL(/\/invoices\/new$/);
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("");
    await expect(lineItem(page, 1).getByLabel("Description")).toHaveValue("");
  });

  test("fits a 375 px screen without page-level horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openForm(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
