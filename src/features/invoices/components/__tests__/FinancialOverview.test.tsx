import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { StatusSummary } from "../../types";
import {
  FinancialOverview,
  FinancialOverviewSkeleton,
} from "../FinancialOverview";

const summary: StatusSummary = {
  paid: { count: 7, totalCents: 839_990 },
  pending: { count: 4, totalCents: 731_240 },
  overdue: { count: 1, totalCents: 60_000 },
};

describe("FinancialOverview", () => {
  it("is a section named by its heading", () => {
    render(<FinancialOverview summary={summary} />);

    expect(
      screen.getByRole("region", { name: "Financial overview" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Financial overview" }),
    ).toBeInTheDocument();
  });

  it("shows one card per status in paid, pending, overdue order", () => {
    render(<FinancialOverview summary={summary} />);

    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    const headings = items.map(
      (item) => within(item).getByRole("heading", { level: 3 }).textContent,
    );
    expect(headings).toEqual(["Paid", "Pending", "Overdue"]);
  });

  it("puts each status's own amount and count on its card", () => {
    render(<FinancialOverview summary={summary} />);
    const [paid, pending, overdue] = screen.getAllByRole("listitem");

    expect(paid).toHaveTextContent("€8,399.90");
    expect(paid).toHaveTextContent("7 invoices");
    expect(pending).toHaveTextContent("€7,312.40");
    expect(pending).toHaveTextContent("4 invoices");
    expect(overdue).toHaveTextContent("€600.00");
    expect(overdue).toHaveTextContent("1 invoice");
  });

  it("shows zero cards when there are no invoices", () => {
    const empty: StatusSummary = {
      paid: { count: 0, totalCents: 0 },
      pending: { count: 0, totalCents: 0 },
      overdue: { count: 0, totalCents: 0 },
    };
    render(<FinancialOverview summary={empty} />);

    expect(screen.getAllByText("€0.00")).toHaveLength(3);
    expect(screen.getAllByText("0 invoices")).toHaveLength(3);
  });
});

describe("FinancialOverviewSkeleton", () => {
  it("keeps the section heading and announces loading", () => {
    render(<FinancialOverviewSkeleton />);

    expect(
      screen.getByRole("region", { name: "Financial overview" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading financial overview…",
    );
  });

  it("hides the placeholder cards from assistive technology", () => {
    render(<FinancialOverviewSkeleton />);

    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
  });
});
