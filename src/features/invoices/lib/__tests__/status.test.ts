import { describe, expect, it } from "vitest";
import type { Invoice } from "../../types";
import { getInvoiceStatus, isInvoiceStatus, withStatus } from "../status";

const TODAY = "2026-06-15";

describe("getInvoiceStatus", () => {
  it("keeps a pending invoice pending up to and including its due date", () => {
    expect(getInvoiceStatus({ status: "pending", dueDate: "2026-06-20" }, TODAY)).toBe("pending");
    expect(getInvoiceStatus({ status: "pending", dueDate: TODAY }, TODAY)).toBe("pending");
  });

  it("marks a pending invoice overdue the day after its due date", () => {
    expect(getInvoiceStatus({ status: "pending", dueDate: "2026-06-14" }, TODAY)).toBe("overdue");
  });

  it("keeps a paid invoice paid even when its due date has passed", () => {
    expect(getInvoiceStatus({ status: "paid", dueDate: "2026-01-01" }, TODAY)).toBe("paid");
  });
});

describe("isInvoiceStatus", () => {
  it("accepts known statuses only", () => {
    expect(isInvoiceStatus("overdue")).toBe(true);
    expect(isInvoiceStatus("all")).toBe(false);
    expect(isInvoiceStatus("Paid")).toBe(false);
    expect(isInvoiceStatus(undefined)).toBe(false);
  });
});

describe("withStatus", () => {
  it("adds the display status and total without changing the invoice", () => {
    const invoice: Invoice = {
      id: "1",
      number: "INV-0001",
      client: { name: "Acme", email: "a@acme.example" },
      issueDate: "2026-05-01",
      dueDate: "2026-05-31",
      status: "pending",
      lineItems: [{ id: "a", description: "Work", quantity: 2, unitPriceCents: 5000 }],
    };

    const result = withStatus(invoice, TODAY);

    expect(result.displayStatus).toBe("overdue");
    expect(result.totalCents).toBe(10000);
    expect(invoice).not.toHaveProperty("displayStatus");
  });
});
