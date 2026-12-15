import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { MobileNav } from "../MobileNav";

function renderNav() {
  render(
    <>
      <a href="#home">Brand</a>
      <MobileNav>
        <nav aria-label="Main">
          <a href="#invoices">Invoices</a>
        </nav>
      </MobileNav>
      <p>Page content</p>
    </>,
  );
  return screen.getByRole("button", { name: "Menu" });
}

describe("MobileNav", () => {
  it("starts closed with the navigation hidden", () => {
    const button = renderNav();

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("points the button at the panel it controls", () => {
    const button = renderNav();
    const panelId = button.getAttribute("aria-controls");

    expect(panelId).toBeTruthy();
    expect(document.getElementById(panelId ?? "")).toContainElement(
      screen.getByRole("navigation", { hidden: true }),
    );
  });

  it("opens and closes with the button", async () => {
    const user = userEvent.setup();
    const button = renderNav();

    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("navigation", { name: "Main" })).toBeVisible();

    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the button", async () => {
    const user = userEvent.setup();
    const button = renderNav();

    await user.click(button);
    await user.tab();
    expect(screen.getByRole("link", { name: "Invoices" })).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("closes on Escape with nothing focused and moves focus to the button", async () => {
    const user = userEvent.setup();
    const button = renderNav();

    await user.click(button);
    button.blur();
    await user.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("closes on Escape but leaves focus on a control outside the menu", async () => {
    const user = userEvent.setup();
    const button = renderNav();
    const brand = screen.getByRole("link", { name: "Brand" });

    await user.click(button);
    brand.focus();
    await user.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(brand).toHaveFocus();
  });

  it("stays open when another control already handled Escape", async () => {
    const user = userEvent.setup();
    const button = renderNav();
    const brand = screen.getByRole("link", { name: "Brand" });
    brand.addEventListener("keydown", (event) => {
      if (event.key === "Escape") event.preventDefault();
    });

    await user.click(button);
    brand.focus();
    await user.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("ignores Escape while closed", async () => {
    const user = userEvent.setup();
    const button = renderNav();

    button.blur();
    await user.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).not.toHaveFocus();
  });

  it("closes when a link inside is clicked and hands focus back to the button", async () => {
    const user = userEvent.setup();
    const button = renderNav();

    await user.click(button);
    await user.click(screen.getByRole("link", { name: "Invoices" }));
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("closes when a link outside the menu is clicked", async () => {
    const user = userEvent.setup();
    const button = renderNav();

    await user.click(button);
    await user.click(screen.getByRole("link", { name: "Brand" }));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("closes on a click outside the menu", async () => {
    const user = userEvent.setup();
    const button = renderNav();

    await user.click(button);
    await user.click(screen.getByText("Page content"));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("stays open on a click inside the panel that isn't a link", async () => {
    const user = userEvent.setup();
    const button = renderNav();

    await user.click(button);
    await user.click(screen.getByRole("navigation", { name: "Main" }));
    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("closes on browser back or forward", async () => {
    const user = userEvent.setup();
    const button = renderNav();

    await user.click(button);
    act(() => {
      fireEvent.popState(window);
    });
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("is operable with the keyboard alone", async () => {
    const user = userEvent.setup();
    const button = renderNav();

    button.focus();
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
  });
});
