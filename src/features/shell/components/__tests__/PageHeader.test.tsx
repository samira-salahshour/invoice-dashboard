import Link from "next/link";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buttonClasses } from "../../lib/buttonStyles";
import { PageHeader } from "../PageHeader";

describe("PageHeader", () => {
  it("renders the title as the page's h1", () => {
    render(<PageHeader title="Invoices" />);
    expect(screen.getByRole("heading", { level: 1, name: "Invoices" })).toBeInTheDocument();
  });

  it("shows the description and actions when given", () => {
    render(
      <PageHeader
        title="Invoices"
        description="All invoices, newest first."
        actions={<Link href="/invoices/new">New invoice</Link>}
      />,
    );

    expect(screen.getByText("All invoices, newest first.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "New invoice" })).toBeInTheDocument();
  });

  it("shows a badge next to the title, outside the heading", () => {
    render(<PageHeader title="INV-0001" badge={<span>Paid</span>} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^INV-0001$/);
    expect(screen.getByText("Paid")).toBeInTheDocument();
  });

  it("renders nothing extra without a description or actions", () => {
    const { container } = render(<PageHeader title="Invoices" />);
    expect(container.querySelector("p")).toBeNull();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("buttonClasses", () => {
  it("defaults to the primary style", () => {
    expect(buttonClasses()).toBe(buttonClasses("primary"));
  });

  it("gives each variant a visible focus outline and its own colors", () => {
    const primary = buttonClasses("primary");
    const secondary = buttonClasses("secondary");

    for (const classes of [primary, secondary]) {
      expect(classes).toContain("focus-visible:outline-2");
    }
    expect(primary).not.toBe(secondary);
  });
});
