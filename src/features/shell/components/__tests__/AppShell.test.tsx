import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "../AppShell";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

function renderShell() {
  return render(
    <AppShell>
      <h1>Page title</h1>
    </AppShell>,
  );
}

describe("AppShell", () => {
  it("renders the page inside the main landmark with id main", () => {
    renderShell();
    const main = screen.getByRole("main");

    expect(main).toHaveAttribute("id", "main");
    expect(main).toContainElement(screen.getByRole("heading", { name: "Page title" }));
  });

  it("starts with a skip link to the main content", async () => {
    const user = userEvent.setup();
    renderShell();

    await user.tab();
    const skipLink = screen.getByRole("link", { name: "Skip to main content" });
    expect(skipLink).toHaveFocus();
    expect(skipLink).toHaveAttribute("href", "#main");
  });

  it("makes main focusable by script only, so the skip link can move focus there", () => {
    renderShell();
    expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1");
  });

  it("shows the navigation in both the sidebar and the mobile menu", () => {
    renderShell();

    // CSS hides one of the two at each breakpoint; jsdom doesn't apply it.
    expect(screen.getAllByRole("navigation", { name: "Main", hidden: true })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument();
  });

  it("links the brand to the dashboard", () => {
    renderShell();
    const brandLinks = screen.getAllByRole("link", { name: "Invoice Dashboard" });

    expect(brandLinks).toHaveLength(2);
    brandLinks.forEach((link) => expect(link).toHaveAttribute("href", "/"));
  });
});
