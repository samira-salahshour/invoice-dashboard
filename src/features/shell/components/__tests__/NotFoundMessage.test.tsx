import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NotFoundMessage } from "../NotFoundMessage";

describe("NotFoundMessage", () => {
  it("shows the title as the page's h1, the description and a way back", () => {
    render(
      <NotFoundMessage
        title="Invoice not found"
        description="There's no invoice at this address."
        backHref="/invoices"
        backLabel="Back to invoices"
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Invoice not found" }),
    ).toBeInTheDocument();
    expect(screen.getByText("There's no invoice at this address.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to invoices" })).toHaveAttribute(
      "href",
      "/invoices",
    );
  });
});
