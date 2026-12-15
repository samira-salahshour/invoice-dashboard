import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeInvoice } from "../../lib/__tests__/fixtures";
import { InvoiceDetails, InvoiceDetailsSkeleton } from "../InvoiceDetails";

const invoice = makeInvoice({
  id: "a1",
  number: "INV-0042",
  displayStatus: "paid",
  issueDate: "2026-03-01",
  dueDate: "2026-03-15",
  paidDate: "2026-03-10",
  client: { name: "Northwind Traders", email: "billing@northwind.example" },
  lineItems: [
    { id: "l1", description: "Design work", quantity: 3, unitPriceCents: 25_000 },
    { id: "l2", description: "Hosting", quantity: 1, unitPriceCents: 4_999 },
  ],
  totalCents: 79_999,
  notes: "Thanks for your business.",
});

describe("InvoiceDetails", () => {
  it("titles the page with the invoice number and shows the status", () => {
    render(<InvoiceDetails invoice={invoice} />);

    expect(screen.getByRole("heading", { level: 1, name: "INV-0042" })).toBeInTheDocument();
    const header = screen.getByRole("banner");
    expect(header).toContainElement(screen.getByRole("heading", { level: 1 }));
    expect(header).toHaveTextContent("Paid");
    expect(screen.getByText("Billed to Northwind Traders")).toBeInTheDocument();
  });

  it("shows the total amount", () => {
    render(<InvoiceDetails invoice={invoice} />);
    expect(screen.getByRole("region", { name: "Amount" })).toHaveTextContent("€799.99");
  });

  it("shows the client with a mail link", () => {
    render(<InvoiceDetails invoice={invoice} />);
    const billTo = screen.getByRole("region", { name: "Bill to" });

    expect(billTo).toHaveTextContent("Northwind Traders");
    expect(within(billTo).getByRole("link", { name: "billing@northwind.example" })).toHaveAttribute(
      "href",
      "mailto:billing@northwind.example",
    );
  });

  it("lists the dates, including the paid date when there is one", () => {
    render(<InvoiceDetails invoice={invoice} />);
    const dates = within(screen.getByRole("region", { name: "Dates" }));

    expect(dates.getAllByRole("term").map((term) => term.textContent)).toEqual(["Issued", "Due", "Paid"]);
    expect(dates.getAllByRole("definition").map((cell) => cell.textContent)).toEqual([
      "1 Mar 2026",
      "15 Mar 2026",
      "10 Mar 2026",
    ]);
  });

  it("leaves the paid date out for unpaid invoices", () => {
    render(
      <InvoiceDetails
        invoice={{ ...invoice, displayStatus: "overdue", status: "pending", paidDate: undefined }}
      />,
    );
    const dates = within(screen.getByRole("region", { name: "Dates" }));
    expect(dates.getAllByRole("term").map((term) => term.textContent)).toEqual(["Issued", "Due"]);
  });

  it("puts the line items in one scrollable region named by its heading", () => {
    render(<InvoiceDetails invoice={invoice} />);

    const region = screen.getByRole("region", { name: "Line items" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(within(region).getByRole("table")).toBeInTheDocument();
  });

  it("lists each line item with its amount, and the total in the footer", () => {
    render(<InvoiceDetails invoice={invoice} />);
    const table = screen.getByRole("table", { name: "Line items for INV-0042" });

    expect(within(table).getByRole("row", { name: /Design work/ })).toHaveTextContent(
      /Design work\s*3\s*€250\.00\s*€750\.00/,
    );
    expect(within(table).getByRole("row", { name: /Hosting/ })).toHaveTextContent("€49.99");
    expect(within(table).getByRole("row", { name: /Total/ })).toHaveTextContent("€799.99");
  });

  it("shows notes only when there are some", () => {
    const { rerender } = render(<InvoiceDetails invoice={invoice} />);
    expect(screen.getByRole("region", { name: "Notes" })).toHaveTextContent(
      "Thanks for your business.",
    );

    rerender(<InvoiceDetails invoice={{ ...invoice, notes: undefined }} />);
    expect(screen.queryByRole("region", { name: "Notes" })).not.toBeInTheDocument();
  });
});

describe("InvoiceDetailsSkeleton", () => {
  it("announces loading", () => {
    render(<InvoiceDetailsSkeleton />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading invoice…");
  });
});
