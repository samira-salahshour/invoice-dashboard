import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeInvoice } from "../../lib/__tests__/fixtures";
import { InvoiceResults } from "../InvoiceResults";

const invoices = [
  makeInvoice({ id: "a", number: "INV-0002", displayStatus: "paid" }),
  makeInvoice({ id: "b", number: "INV-0001", displayStatus: "pending" }),
];

describe("InvoiceResults", () => {
  it("announces the count and shows every invoice without filters", () => {
    render(
      <InvoiceResults invoices={invoices} filters={{ query: "", status: "all" }} hasInvoices />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("2 invoices");
    expect(screen.getByRole("table", { name: "All invoices" })).toBeInTheDocument();
    expect(screen.getAllByRole("rowheader")).toHaveLength(2);
  });

  it("names the table after the filter when filtering", () => {
    render(
      <InvoiceResults
        invoices={invoices.slice(0, 1)}
        filters={{ query: "inv", status: "paid" }}
        hasInvoices
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("1 invoice found matching “inv”");
    expect(screen.getByRole("table", { name: "Matching invoices" })).toBeInTheDocument();
  });

  it("offers to clear the filters when nothing matches", () => {
    render(
      <InvoiceResults invoices={[]} filters={{ query: "zzz", status: "all" }} hasInvoices />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("No invoices found matching “zzz”");
    expect(screen.getByRole("heading", { name: "No invoices found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Clear filters" })).toHaveAttribute(
      "href",
      "/invoices",
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("invites creating an invoice when there are none at all", () => {
    render(
      <InvoiceResults
        invoices={[]}
        filters={{ query: "", status: "all" }}
        hasInvoices={false}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("0 invoices");
    expect(screen.getByRole("heading", { name: "No invoices yet" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create invoice" })).toHaveAttribute(
      "href",
      "/invoices/new",
    );
  });
});
