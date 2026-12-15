import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STATUS_LABELS } from "../../lib/status";
import { INVOICE_STATUSES } from "../../types";
import { SummaryCard } from "../SummaryCard";

describe("SummaryCard", () => {
  it.each(INVOICE_STATUSES)("labels the %s card with a heading", (status) => {
    render(<SummaryCard status={status} count={2} totalCents={1000} />);
    expect(
      screen.getByRole("heading", { level: 3, name: STATUS_LABELS[status] }),
    ).toBeInTheDocument();
  });

  it("shows the total in euros and the invoice count", () => {
    render(<SummaryCard status="paid" count={7} totalCents={839_990} />);

    expect(screen.getByText("€8,399.90")).toBeInTheDocument();
    expect(screen.getByText("7 invoices")).toBeInTheDocument();
  });

  it("names each value for assistive technology", () => {
    render(<SummaryCard status="pending" count={1} totalCents={95_000} />);

    const terms = screen.getAllByRole("term").map((term) => term.textContent);
    const values = screen.getAllByRole("definition").map((value) => value.textContent);
    expect(terms).toEqual(["Total amount", "Number of invoices"]);
    expect(values).toEqual(["€950.00", "1 invoice"]);
  });

  it("shows zero amounts for a status with no invoices", () => {
    render(<SummaryCard status="overdue" count={0} totalCents={0} />);

    expect(screen.getByText("€0.00")).toBeInTheDocument();
    expect(screen.getByText("0 invoices")).toBeInTheDocument();
  });
});
