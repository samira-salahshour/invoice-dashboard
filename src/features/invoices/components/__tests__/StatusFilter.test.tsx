import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusFilter } from "../StatusFilter";

function links() {
  return within(screen.getByRole("navigation", { name: "Filter by status" })).getAllByRole(
    "link",
  );
}

describe("StatusFilter", () => {
  it("offers All, Paid, Pending and Overdue", () => {
    render(<StatusFilter filters={{ query: "", status: "all" }} />);
    expect(links().map((link) => link.textContent)).toEqual([
      "All",
      "Paid",
      "Pending",
      "Overdue",
    ]);
  });

  it("marks only the active status as the current page", () => {
    render(<StatusFilter filters={{ query: "", status: "overdue" }} />);

    const current = links().filter((link) => link.getAttribute("aria-current") === "page");
    expect(current.map((link) => link.textContent)).toEqual(["Overdue"]);
  });

  it("links to each status and keeps the search query", () => {
    render(<StatusFilter filters={{ query: "acme", status: "paid" }} />);

    expect(links().map((link) => link.getAttribute("href"))).toEqual([
      "/invoices?q=acme",
      "/invoices?q=acme&status=paid",
      "/invoices?q=acme&status=pending",
      "/invoices?q=acme&status=overdue",
    ]);
  });

  it("links All to the plain list when there is no query", () => {
    render(<StatusFilter filters={{ query: "", status: "pending" }} />);
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute("href", "/invoices");
  });
});
