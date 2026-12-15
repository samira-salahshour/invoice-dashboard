import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeInvoice } from "../../lib/__tests__/fixtures";
import { RecentInvoices, RecentInvoicesSkeleton } from "../RecentInvoices";

describe("RecentInvoices", () => {
  it("is a titled section with a link to all invoices", () => {
    render(<RecentInvoices invoices={[makeInvoice({ id: "a", displayStatus: "paid" })]} />);

    const section = screen.getByRole("region", { name: "Recent invoices" });
    expect(within(section).getByRole("link", { name: "View all invoices" })).toHaveAttribute(
      "href",
      "/invoices",
    );
    expect(within(section).getByRole("table", { name: "Newest invoices" })).toBeInTheDocument();
  });

  it("shows the invoices it is given", () => {
    render(
      <RecentInvoices
        invoices={[
          makeInvoice({ id: "a", number: "INV-0003", displayStatus: "paid" }),
          makeInvoice({ id: "b", number: "INV-0002", displayStatus: "overdue" }),
        ]}
      />,
    );
    expect(screen.getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual([
      "INV-0003",
      "INV-0002",
    ]);
  });

  it("shows an empty state under the section heading when there are none", () => {
    render(<RecentInvoices invoices={[]} />);

    expect(
      screen.getByRole("heading", { level: 3, name: "No invoices yet" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create invoice" })).toBeInTheDocument();
  });
});

describe("RecentInvoicesSkeleton", () => {
  it("keeps the section heading and announces loading", () => {
    render(<RecentInvoicesSkeleton />);

    expect(screen.getByRole("region", { name: "Recent invoices" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading invoices…");
  });
});
