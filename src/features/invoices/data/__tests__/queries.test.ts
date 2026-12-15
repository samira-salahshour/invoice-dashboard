import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getInvoiceWithStatus,
  getStatusSummary,
  listInvoicesWithStatus,
  listRecentInvoices,
} from "../queries";
import { createInvoice, resetStore } from "../store";

// io() only matters during Next prerendering; outside Next it's a no-op.
vi.mock("next/cache", () => ({ io: async () => {} }));

beforeEach(() => {
  // Midday in Amsterdam, so the seed and the summary agree on "today".
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-15T10:00:00Z"));
  resetStore();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("listInvoicesWithStatus", () => {
  it("returns every invoice newest first, with status and total", async () => {
    const invoices = await listInvoicesWithStatus();

    expect(invoices).toHaveLength(15);
    expect(invoices[0]).toMatchObject({
      number: "INV-0015",
      displayStatus: "pending",
      totalCents: 95_000,
    });
  });

  it("derives overdue from today's date", async () => {
    const meadow = (await listInvoicesWithStatus()).find(
      (invoice) => invoice.client.name === "Meadow Bakery",
    );
    // Issued 20 days ago with 14-day terms: due 6 days ago, still pending.
    expect(meadow?.status).toBe("pending");
    expect(meadow?.displayStatus).toBe("overdue");
  });
});

describe("listRecentInvoices", () => {
  it("returns at most the limit, newest first", async () => {
    const recent = await listRecentInvoices(5);
    expect(recent.map((invoice) => invoice.number)).toEqual([
      "INV-0015",
      "INV-0014",
      "INV-0013",
      "INV-0012",
      "INV-0011",
    ]);
  });

  it("puts a newly created invoice first", async () => {
    await createInvoice({
      client: { name: "Test Client", email: "test@client.example" },
      issueDate: "2026-06-15",
      dueDate: "2026-06-29",
      lineItems: [{ description: "Consulting", quantity: 1, unitPriceCents: 10_000 }],
    });

    const recent = await listRecentInvoices(5);
    expect(recent).toHaveLength(5);
    expect(recent[0]).toMatchObject({ number: "INV-0016", client: { name: "Test Client" } });
  });
});

describe("getInvoiceWithStatus", () => {
  it("returns the invoice with its derived status and total", async () => {
    const meadow = (await listInvoicesWithStatus()).find(
      (invoice) => invoice.client.name === "Meadow Bakery",
    );
    expect(meadow).toBeDefined();

    const invoice = await getInvoiceWithStatus(meadow!.id);
    expect(invoice).toEqual(meadow);
    expect(invoice?.displayStatus).toBe("overdue");
  });

  it("returns undefined for an unknown id", async () => {
    expect(await getInvoiceWithStatus("does-not-exist")).toBeUndefined();
  });
});

describe("getStatusSummary", () => {
  it("summarizes the seed invoices by display status", async () => {
    expect(await getStatusSummary()).toEqual({
      paid: { count: 7, totalCents: 839_990 },
      pending: { count: 4, totalCents: 731_240 },
      overdue: { count: 4, totalCents: 516_800 },
    });
  });

  it("counts every invoice exactly once", async () => {
    const summary = await getStatusSummary();
    const total = summary.paid.count + summary.pending.count + summary.overdue.count;
    expect(total).toBe(15);
  });

  it("includes newly created invoices", async () => {
    await createInvoice({
      client: { name: "Test Client", email: "test@client.example" },
      issueDate: "2026-06-15",
      dueDate: "2026-06-29",
      lineItems: [{ description: "Consulting", quantity: 2, unitPriceCents: 10_000 }],
    });

    expect((await getStatusSummary()).pending).toEqual({
      count: 5,
      totalCents: 751_240,
    });
  });

  it("moves pending invoices to overdue once the day after their due date arrives", async () => {
    await createInvoice({
      client: { name: "Test Client", email: "test@client.example" },
      issueDate: "2026-06-01",
      dueDate: "2026-06-14",
      lineItems: [{ description: "Consulting", quantity: 1, unitPriceCents: 5_000 }],
    });

    expect((await getStatusSummary()).overdue).toEqual({
      count: 5,
      totalCents: 521_800,
    });
  });
});
