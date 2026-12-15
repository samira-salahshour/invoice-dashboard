import { expect, test, type Locator, type Page } from "@playwright/test";

const STATUSES = ["Paid", "Pending", "Overdue"] as const;

// Exact amounts depend on the in-memory store, which other flows may change,
// so these tests check structure and format. Unit tests cover the numbers.
const AMOUNT = /^€\d{1,3}(,\d{3})*\.\d{2}$/;
const COUNT = /^\d+ invoices?$/;

function overview(page: Page): Locator {
  return page.getByRole("region", { name: "Financial overview" });
}

function cards(page: Page): Locator {
  return overview(page).getByRole("listitem");
}

test("home page shows the invoice dashboard", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.ok()).toBe(true);

  await expect(page).toHaveTitle("Invoice dashboard");
  await expect(
    page.getByRole("heading", { level: 1, name: "Invoice dashboard" }),
  ).toBeVisible();
});

test("financial overview shows a card per status with an amount and a count", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    overview(page).getByRole("heading", { level: 2, name: "Financial overview" }),
  ).toBeVisible();
  await expect(cards(page)).toHaveCount(STATUSES.length);

  for (const [index, status] of STATUSES.entries()) {
    const card = cards(page).nth(index);
    await expect(card.getByRole("heading", { level: 3 })).toHaveText(status);

    const values = card.getByRole("definition");
    await expect(values.nth(0)).toHaveText(AMOUNT);
    await expect(values.nth(1)).toHaveText(COUNT);
  }
});

async function cardBoxes(page: Page) {
  await expect(cards(page)).toHaveCount(STATUSES.length);
  const boxes = await Promise.all(
    STATUSES.map((_, index) => cards(page).nth(index).boundingBox()),
  );
  return boxes.map((box) => {
    if (!box) throw new Error("Summary card is not rendered");
    return box;
  });
}

test.describe("on a 640 px wide screen", () => {
  test.use({ viewport: { width: 640, height: 800 } });

  test("shows the summary cards side by side in three columns", async ({ page }) => {
    await page.goto("/");
    const [first, second, third] = await cardBoxes(page);

    expect(second.y).toBe(first.y);
    expect(third.y).toBe(first.y);
    expect(second.x).toBeGreaterThan(first.x);
    expect(third.x).toBeGreaterThan(second.x);
  });
});

test.describe("on a 375 px wide screen", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("stacks the summary cards in one column without horizontal scrolling", async ({
    page,
  }) => {
    await page.goto("/");
    const [first, second, third] = await cardBoxes(page);

    expect(second.x).toBe(first.x);
    expect(third.x).toBe(first.x);
    expect(second.y).toBeGreaterThan(first.y);
    expect(third.y).toBeGreaterThan(second.y);

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflows).toBe(false);
  });
});
