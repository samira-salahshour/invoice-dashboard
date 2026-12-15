import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STATUS_LABELS } from "../../lib/status";
import { INVOICE_STATUSES } from "../../types";
import { StatusBadge } from "../StatusBadge";

describe("StatusBadge", () => {
  it.each(INVOICE_STATUSES)("shows the %s label as text", (status) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(STATUS_LABELS[status])).toBeInTheDocument();
  });

  it("exposes only the label to assistive technology", () => {
    const { container } = render(<StatusBadge status="overdue" />);
    const badge = container.firstElementChild;

    expect(badge).toHaveTextContent(/^Overdue$/);
    expect(badge?.querySelector("[aria-hidden='true']")).toBeEmptyDOMElement();
  });
});
