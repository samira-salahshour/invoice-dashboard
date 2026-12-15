import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeInvoice } from "../../lib/__tests__/fixtures";
import { InvoiceTable, InvoiceTableSkeleton } from "../InvoiceTable";

const invoices = [
  makeInvoice({
    id: "a1",
    number: "INV-0002",
    displayStatus: "overdue",
    totalCents: 125_000,
    issueDate: "2026-03-01",
    dueDate: "2026-03-15",
    client: { name: "Northwind Traders", email: "billing@northwind.example" },
  }),
  makeInvoice({
    id: "b2",
    number: "INV-0001",
    displayStatus: "paid",
    totalCents: 4_999,
    client: { name: "Bluebird Studio", email: "finance@bluebird.example" },
  }),
];

describe("InvoiceTable", () => {
  it("is a table with a caption, inside a named, focusable scroll region", () => {
    render(<InvoiceTable invoices={invoices} caption="All invoices" />);

    const region = screen.getByRole("region", { name: "All invoices" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(within(region).getByRole("table", { name: "All invoices" })).toBeInTheDocument();
  });

  it("has column headers for every column", () => {
    render(<InvoiceTable invoices={invoices} caption="All invoices" />);

    const headers = screen.getAllByRole("columnheader").map((cell) => cell.textContent);
    expect(headers).toEqual(["Invoice", "Client", "Issued", "Due", "Amount", "Status"]);
  });

  it("renders one row per invoice, in the given order, headed by its number", () => {
    render(<InvoiceTable invoices={invoices} caption="All invoices" />);

    const rowHeaders = screen.getAllByRole("rowheader").map((cell) => cell.textContent);
    expect(rowHeaders).toEqual(["INV-0002", "INV-0001"]);
  });

  it("links each invoice number to its details page", () => {
    render(<InvoiceTable invoices={invoices} caption="All invoices" />);

    expect(screen.getByRole("link", { name: "INV-0002" })).toHaveAttribute(
      "href",
      "/invoices/a1",
    );
  });

  it("shows client, dates, amount and status as text", () => {
    render(<InvoiceTable invoices={invoices} caption="All invoices" />);
    const row = screen.getByRole("row", { name: /INV-0002/ });

    expect(row).toHaveTextContent("Northwind Traders");
    expect(row).toHaveTextContent("billing@northwind.example");
    expect(row).toHaveTextContent("1 Mar 2026");
    expect(row).toHaveTextContent("15 Mar 2026");
    expect(row).toHaveTextContent("€1,250.00");
    expect(row).toHaveTextContent("Overdue");
  });

  it("keeps the full client name available when it is truncated", () => {
    render(<InvoiceTable invoices={invoices} caption="All invoices" />);
    expect(screen.getByText("Northwind Traders")).toHaveAttribute(
      "title",
      "Northwind Traders",
    );
  });

  it("renders a header but no rows for an empty list", () => {
    render(<InvoiceTable invoices={[]} caption="All invoices" />);

    expect(screen.getAllByRole("columnheader")).toHaveLength(6);
    expect(screen.queryAllByRole("rowheader")).toHaveLength(0);
  });
});

describe("InvoiceTableSkeleton", () => {
  it("announces loading and hides the placeholder table", () => {
    render(<InvoiceTableSkeleton rows={3} />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading invoices…");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
