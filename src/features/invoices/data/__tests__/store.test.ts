import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NewInvoiceInput } from "../../types";
import { createInvoice, getInvoice, listInvoices, resetStore } from "../store";

// io() only matters during Next prerendering; outside Next it's a no-op.
vi.mock("next/cache", () => ({ io: async () => {} }));

const input: NewInvoiceInput = {
  client: { name: "Test Client", email: "test@client.example" },
  issueDate: "2026-06-01",
  dueDate: "2026-06-15",
  lineItems: [{ description: "Consulting", quantity: 2, unitPriceCents: 10000 }],
};

beforeEach(() => {
  resetStore();
});

describe("invoice store", () => {
  it("starts with the seed invoices", async () => {
    const invoices = await listInvoices();
    expect(invoices).toHaveLength(15);
    expect(invoices[0].number).toBe("INV-0015");
  });

  it("finds an invoice by id and returns undefined for unknown ids", async () => {
    const [first] = await listInvoices();
    expect((await getInvoice(first.id))?.number).toBe(first.number);
    expect(await getInvoice("does-not-exist")).toBeUndefined();
  });

  it("creates pending invoices with sequential numbers at the top of the list", async () => {
    const first = await createInvoice(input);
    const second = await createInvoice(input);

    expect(first.number).toBe("INV-0016");
    expect(second.number).toBe("INV-0017");
    expect(first.status).toBe("pending");
    expect(first.id).not.toBe(second.id);
    expect(first.lineItems[0].id).toEqual(expect.any(String));

    const invoices = await listInvoices();
    expect(invoices).toHaveLength(17);
    expect(invoices[0].id).toBe(second.id);
    expect(await getInvoice(first.id)).toEqual(first);
  });

  it("returns copies, so callers can't change stored data", async () => {
    const [first] = await listInvoices();
    first.client.name = "Changed";
    first.lineItems.push({ id: "x", description: "x", quantity: 1, unitPriceCents: 1 });

    const stored = await getInvoice(first.id);
    expect(stored?.client.name).not.toBe("Changed");
    expect(stored?.lineItems).toHaveLength(1);
  });

  it("doesn't keep a reference to the input", async () => {
    const ownInput = structuredClone(input);
    const created = await createInvoice(ownInput);
    ownInput.client.name = "Mutated";
    ownInput.lineItems[0].quantity = 99;

    const stored = await getInvoice(created.id);
    expect(stored?.client.name).toBe("Test Client");
    expect(stored?.lineItems[0].quantity).toBe(2);
  });

  it("resetStore restores the seed data", async () => {
    await createInvoice(input);
    resetStore();
    expect(await listInvoices()).toHaveLength(15);
  });
});
