import { expect, test, type Page } from "@playwright/test";

// Every test starts from its own page load and changes no data, so the
// tests can run in any order and in parallel.

function mainNav(page: Page) {
  return page.getByRole("navigation", { name: "Main" });
}

/**
 * Opens the mobile menu. A click that lands before React has hydrated the
 * page is lost (as it would be for a person, who then clicks again), so this
 * clicks only while the menu is still closed and retries until it opens.
 */
async function openMenu(page: Page) {
  const menu = page.getByRole("button", { name: "Menu" });
  await expect(async () => {
    if ((await menu.getAttribute("aria-expanded")) !== "true") await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true", { timeout: 1_000 });
  }).toPass();
  return menu;
}

test.describe("on a desktop screen", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("shows the sidebar navigation with the current page marked", async ({ page }) => {
    await page.goto("/");

    await expect(mainNav(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
    await expect(mainNav(page).getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    for (const name of ["Invoices", "New invoice"]) {
      await expect(mainNav(page).getByRole("link", { name })).not.toHaveAttribute(
        "aria-current",
      );
    }
  });

  test("the skip link is the first tab stop and moves focus to the main content", async ({
    page,
  }) => {
    await page.goto("/");

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
  });
});

test.describe("on a 375 px wide screen", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("opens the menu with the button and closes it with Escape", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(mainNav(page)).toBeHidden();

    const menu = await openMenu(page);
    await expect(mainNav(page)).toBeVisible();

    // The menu marks the current page too. Waiting for it also means the
    // streamed nav has replaced its fallback links before focus moves there.
    const dashboardLink = mainNav(page).getByRole("link", { name: "Dashboard" });
    await expect(dashboardLink).toHaveAttribute("aria-current", "page");

    await dashboardLink.focus();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeFocused();
    await expect(mainNav(page)).toBeHidden();
  });

  test("closes the menu after following a link", async ({ page }) => {
    await page.goto("/does-not-exist");
    const menu = await openMenu(page);
    await mainNav(page).getByRole("link", { name: "Dashboard" }).click();

    await expect(page).toHaveURL("/");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(mainNav(page)).toBeHidden();
  });

  test("closes the menu when a link outside it is followed", async ({ page }) => {
    await page.goto("/does-not-exist");
    const menu = await openMenu(page);
    await page.getByRole("link", { name: "Back to dashboard" }).click();

    await expect(page).toHaveURL("/");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(mainNav(page)).toBeHidden();
  });

  test("closes the menu on browser Back", async ({ page }) => {
    await page.goto("/does-not-exist");
    // Opening the menu first proves the page has hydrated, so the link below
    // is a client-side navigation and Back fires popstate in the same app.
    await openMenu(page);
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Back to dashboard" }).click();
    await expect(page).toHaveURL("/");

    const menu = await openMenu(page);
    await page.goBack();
    await expect(page).toHaveURL("/does-not-exist");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(mainNav(page)).toBeHidden();
  });

  test("fits the screen without horizontal scrolling", async ({ page }) => {
    await page.goto("/");
    await openMenu(page);
    await expect(mainNav(page)).toBeVisible();

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflows).toBe(false);
  });
});

test("an unknown page shows a 404 with a way back to the dashboard", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);

  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Invoice dashboard" })).toBeVisible();
});

test("the layout survives a global .hidden rule from a browser extension", async ({ page }) => {
  // Some extensions inject `.hidden { display: none !important }`. Responsive
  // elements must use max-*:hidden so they never carry the bare class.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/invoices");
  await page.addStyleTag({ content: ".hidden { display: none !important; }" });

  await expect(mainNav(page)).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Issued" })).toBeVisible();
});
