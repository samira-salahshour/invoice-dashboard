import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActiveNavList } from "../ActiveNavList";
import { NavList } from "../NavList";
import { SidebarNav } from "../SidebarNav";

const pathname = vi.hoisted(() => ({ current: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

beforeEach(() => {
  pathname.current = "/";
});

function currentLinks() {
  return screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page")
    .map((link) => link.textContent);
}

describe("NavList", () => {
  it("links to every main page", () => {
    render(<NavList />);

    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Invoices" })).toHaveAttribute("href", "/invoices");
    expect(screen.getByRole("link", { name: "New invoice" })).toHaveAttribute(
      "href",
      "/invoices/new",
    );
  });

  it("marks only the active link as the current page", () => {
    render(<NavList activeHref="/invoices" />);
    expect(currentLinks()).toEqual(["Invoices"]);
  });

  it("marks nothing without an active href", () => {
    render(<NavList />);
    expect(currentLinks()).toEqual([]);
  });

  it("names links by their text only, with icons hidden", () => {
    const { container } = render(<NavList />);
    const icons = container.querySelectorAll("svg");

    expect(icons).toHaveLength(3);
    icons.forEach((icon) => expect(icon).toHaveAttribute("aria-hidden", "true"));
  });
});

describe("ActiveNavList", () => {
  it.each([
    ["/", "Dashboard"],
    ["/invoices", "Invoices"],
    ["/invoices/seed-01", "Invoices"],
    ["/invoices/new", "New invoice"],
  ])("marks the item for %s", (path, label) => {
    pathname.current = path;
    render(<ActiveNavList />);
    expect(currentLinks()).toEqual([label]);
  });
});

describe("SidebarNav", () => {
  it("is a navigation landmark named Main", () => {
    pathname.current = "/invoices";
    render(<SidebarNav />);

    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getAllByRole("link")).toHaveLength(3);
    expect(currentLinks()).toEqual(["Invoices"]);
  });
});
