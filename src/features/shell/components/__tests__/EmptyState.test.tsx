import Link from "next/link";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "../EmptyState";

describe("EmptyState", () => {
  it("shows the title as an h2 by default, with the description", () => {
    render(<EmptyState title="No invoices yet" description="Create one to get started." />);

    expect(
      screen.getByRole("heading", { level: 2, name: "No invoices yet" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Create one to get started.")).toBeInTheDocument();
  });

  it("uses the heading level the caller asks for", () => {
    render(<EmptyState title="Nothing here" headingLevel={3} />);
    expect(screen.getByRole("heading", { level: 3, name: "Nothing here" })).toBeInTheDocument();
  });

  it("shows the action when given", () => {
    render(<EmptyState title="No matches" action={<Link href="/invoices">Clear filters</Link>} />);
    expect(screen.getByRole("link", { name: "Clear filters" })).toHaveAttribute(
      "href",
      "/invoices",
    );
  });

  it("hides the decorative icon from assistive technology", () => {
    const { container } = render(<EmptyState title="No matches" />);
    expect(container.querySelector("svg")?.closest("[aria-hidden='true']")).not.toBeNull();
  });
});
