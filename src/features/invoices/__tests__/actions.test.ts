import { beforeEach, describe, expect, it, vi } from "vitest";
import { listInvoices, resetStore } from "../data/store";
import { createInvoiceAction } from "../actions";
import { FIELD_NAMES } from "../lib/validation";

const revalidatePath = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
);

// Keep the rest of next/cache (the store awaits its io()).
vi.mock("next/cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/cache")>()),
  revalidatePath,
}));
vi.mock("next/navigation", () => ({ redirect }));

function formData(fields: Record<string, string | string[]>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(name, item);
  }
  return data;
}

const VALID = {
  [FIELD_NAMES.clientName]: "Harbor & Pine",
  [FIELD_NAMES.clientEmail]: "accounts@harbor.example",
  [FIELD_NAMES.issueDate]: "2026-06-01",
  [FIELD_NAMES.dueDate]: "2026-06-15",
  [FIELD_NAMES.notes]: "",
  [FIELD_NAMES.description]: ["Design", "Hosting"],
  [FIELD_NAMES.quantity]: ["3", "1"],
  [FIELD_NAMES.unitPrice]: ["250", "49.99"],
};

beforeEach(() => {
  resetStore();
  revalidatePath.mockClear();
  redirect.mockClear();
});

describe("createInvoiceAction", () => {
  it("returns field errors and stores nothing when the form is invalid", async () => {
    const before = (await listInvoices()).length;

    const state = await createInvoiceAction(
      { errors: {}, attempt: 2 },
      formData({ ...VALID, [FIELD_NAMES.clientEmail]: "nope" }),
    );

    expect(state).toEqual({
      errors: { clientEmail: "Enter an email address like name@example.com." },
      attempt: 3,
    });
    expect(await listInvoices()).toHaveLength(before);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("stores a valid invoice, refreshes the pages and opens it", async () => {
    await expect(createInvoiceAction({ errors: {}, attempt: 0 }, formData(VALID))).rejects.toThrow(
      /^NEXT_REDIRECT:\/invoices\//,
    );

    const [created] = await listInvoices();
    expect(created).toMatchObject({
      number: "INV-0016",
      client: { name: "Harbor & Pine", email: "accounts@harbor.example" },
      status: "pending",
      lineItems: [
        { description: "Design", quantity: 3, unitPriceCents: 25_000 },
        { description: "Hosting", quantity: 1, unitPriceCents: 4_999 },
      ],
    });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(redirect).toHaveBeenCalledWith(`/invoices/${created.id}`);
  });
});
