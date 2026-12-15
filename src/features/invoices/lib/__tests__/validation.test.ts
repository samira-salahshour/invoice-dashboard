import { describe, expect, it } from "vitest";
import {
  defaultInvoiceDates,
  draftLineTotalCents,
  draftTotalCents,
  FIELD_NAMES,
  type InvoiceFormValues,
  LIMITS,
  lineItemErrorKey,
  parseQuantity,
  readInvoiceForm,
  validateInvoiceForm,
} from "../validation";

function validForm(overrides: Partial<InvoiceFormValues> = {}): InvoiceFormValues {
  return {
    clientName: "  Harbor & Pine ",
    clientEmail: " accounts@harbor.example ",
    issueDate: "2026-06-01",
    dueDate: "2026-06-15",
    notes: "  Thanks! ",
    lineItems: [
      { description: " Design ", quantity: "3", unitPrice: "250" },
      { description: "Hosting", quantity: "1", unitPrice: "49.99" },
    ],
    ...overrides,
  };
}

function errorsFor(values: InvoiceFormValues) {
  const result = validateInvoiceForm(values);
  if (result.ok) throw new Error("expected the form to be invalid");
  return result.errors;
}

describe("validateInvoiceForm", () => {
  it("turns a valid form into trimmed store input with amounts in cents", () => {
    expect(validateInvoiceForm(validForm())).toEqual({
      ok: true,
      value: {
        client: { name: "Harbor & Pine", email: "accounts@harbor.example" },
        issueDate: "2026-06-01",
        dueDate: "2026-06-15",
        notes: "Thanks!",
        lineItems: [
          { description: "Design", quantity: 3, unitPriceCents: 25_000 },
          { description: "Hosting", quantity: 1, unitPriceCents: 4_999 },
        ],
      },
    });
  });

  it("leaves out empty notes", () => {
    const result = validateInvoiceForm(validForm({ notes: "   " }));
    expect(result.ok && "notes" in result.value).toBe(false);
  });

  it("requires the client's name and keeps it to 100 characters", () => {
    expect(errorsFor(validForm({ clientName: " " })).clientName).toBe("Enter the client's name.");
    expect(errorsFor(validForm({ clientName: "x".repeat(101) })).clientName).toBe(
      "Use 100 characters or fewer.",
    );
    expect(validateInvoiceForm(validForm({ clientName: "x".repeat(100) })).ok).toBe(true);
  });

  it("requires a plausible email address", () => {
    expect(errorsFor(validForm({ clientEmail: "" })).clientEmail).toBe(
      "Enter the client's email address.",
    );
    for (const email of ["name", "name@example", "na me@example.com", "@example.com"]) {
      expect(errorsFor(validForm({ clientEmail: email })).clientEmail).toBe(
        "Enter an email address like name@example.com.",
      );
    }
  });

  it("requires real dates", () => {
    const errors = errorsFor(validForm({ issueDate: "2026-02-30", dueDate: "" }));
    expect(errors.issueDate).toBe("Enter a valid issue date.");
    expect(errors.dueDate).toBe("Enter a valid due date.");
  });

  it("allows the due date on the issue date, but not before it", () => {
    expect(validateInvoiceForm(validForm({ dueDate: "2026-06-01" })).ok).toBe(true);
    expect(errorsFor(validForm({ dueDate: "2026-05-31" })).dueDate).toBe(
      "The due date can't be before the issue date.",
    );
  });

  it("keeps notes to 1,000 characters", () => {
    expect(errorsFor(validForm({ notes: "x".repeat(1_001) })).notes).toBe(
      "Use 1,000 characters or fewer.",
    );
  });

  it("needs between 1 and 50 line items", () => {
    expect(errorsFor(validForm({ lineItems: [] })).lineItems).toBe("Add at least one line item.");

    const item = { description: "Work", quantity: "1", unitPrice: "1" };
    expect(validateInvoiceForm(validForm({ lineItems: Array(LIMITS.maxLineItems).fill(item) })).ok).toBe(
      true,
    );
    expect(errorsFor(validForm({ lineItems: Array(51).fill(item) })).lineItems).toBe(
      "An invoice can have at most 50 line items.",
    );
  });

  it("checks every field of every line item, keyed by its position", () => {
    const errors = errorsFor(
      validForm({
        lineItems: [
          { description: "Fine", quantity: "1", unitPrice: "10" },
          { description: " ", quantity: "", unitPrice: "" },
        ],
      }),
    );

    expect(errors).toEqual({
      [lineItemErrorKey(1, "description")]: "Enter a description.",
      [lineItemErrorKey(1, "quantity")]: "Enter a quantity.",
      [lineItemErrorKey(1, "unitPrice")]: "Enter a unit price.",
    });
  });

  it("accepts whole quantities from 1 to 10,000 only", () => {
    const message = "Enter a whole number from 1 to 10,000.";
    for (const quantity of ["0", "1.5", "-1", "10001", "abc"]) {
      const errors = errorsFor(
        validForm({ lineItems: [{ description: "Work", quantity, unitPrice: "1" }] }),
      );
      expect(errors[lineItemErrorKey(0, "quantity")]).toBe(message);
    }
    expect(
      validateInvoiceForm(
        validForm({ lineItems: [{ description: "Work", quantity: "10000", unitPrice: "1" }] }),
      ).ok,
    ).toBe(true);
  });

  it("accepts unit prices from €0 to €1,000,000 with at most two decimals", () => {
    const priceError = (unitPrice: string) =>
      errorsFor(validForm({ lineItems: [{ description: "Work", quantity: "1", unitPrice }] }))[
        lineItemErrorKey(0, "unitPrice")
      ];

    expect(priceError("1,50")).toBe("Enter an amount in euros, such as 120 or 120.50.");
    expect(priceError("-5")).toBe("Enter an amount in euros, such as 120 or 120.50.");
    expect(priceError("9.999")).toBe("Enter an amount in euros, such as 120 or 120.50.");
    expect(priceError("1000000.01")).toBe("Enter €1,000,000 or less.");
  });

  it("allows a free line but needs a total above zero", () => {
    expect(
      validateInvoiceForm(
        validForm({
          lineItems: [
            { description: "Free consultation", quantity: "1", unitPrice: "0" },
            { description: "Work", quantity: "1", unitPrice: "10" },
          ],
        }),
      ).ok,
    ).toBe(true);

    expect(
      errorsFor(
        validForm({ lineItems: [{ description: "Free", quantity: "2", unitPrice: "0.00" }] }),
      ).lineItems,
    ).toBe("The invoice total must be more than €0.00.");
  });
});

describe("parseQuantity", () => {
  it("parses whole numbers and rejects anything else", () => {
    expect(parseQuantity(" 12 ")).toBe(12);
    expect(parseQuantity("1e3")).toBeNull();
    expect(parseQuantity("")).toBeNull();
    expect(parseQuantity("9".repeat(20))).toBeNull();
  });
});

describe("draftLineTotalCents", () => {
  it("multiplies a valid line, and is null for anything the server would reject", () => {
    expect(draftLineTotalCents({ quantity: "3", unitPrice: "19.99" })).toBe(5_997);
    expect(draftLineTotalCents({ quantity: "0", unitPrice: "10" })).toBeNull();
    expect(draftLineTotalCents({ quantity: "20000", unitPrice: "1000" })).toBeNull();
    expect(draftLineTotalCents({ quantity: "1", unitPrice: "1000000.01" })).toBeNull();
    expect(draftLineTotalCents({ quantity: "1", unitPrice: "" })).toBeNull();
  });
});

describe("draftTotalCents", () => {
  it("ignores lines outside the limits, so it matches what the server accepts", () => {
    expect(
      draftTotalCents([
        { description: "", quantity: "1", unitPrice: "10" },
        { description: "", quantity: "20000", unitPrice: "1000" },
      ]),
    ).toBe(1_000);
  });

  it("adds up the valid lines and ignores the rest", () => {
    expect(
      draftTotalCents([
        { description: "", quantity: "2", unitPrice: "10.50" },
        { description: "", quantity: "x", unitPrice: "5" },
        { description: "", quantity: "1", unitPrice: "" },
      ]),
    ).toBe(2_100);
  });
});

describe("readInvoiceForm", () => {
  it("reads the fields and pairs up repeated line item fields in order", () => {
    const data = new FormData();
    data.set(FIELD_NAMES.clientName, "Harbor & Pine");
    data.set(FIELD_NAMES.clientEmail, "a@b.example");
    data.set(FIELD_NAMES.issueDate, "2026-06-01");
    data.set(FIELD_NAMES.dueDate, "2026-06-15");
    data.append(FIELD_NAMES.description, "Design");
    data.append(FIELD_NAMES.quantity, "3");
    data.append(FIELD_NAMES.unitPrice, "250");
    data.append(FIELD_NAMES.description, "Hosting");
    data.append(FIELD_NAMES.quantity, "1");
    data.append(FIELD_NAMES.unitPrice, "49.99");

    expect(readInvoiceForm(data)).toEqual({
      clientName: "Harbor & Pine",
      clientEmail: "a@b.example",
      issueDate: "2026-06-01",
      dueDate: "2026-06-15",
      notes: "",
      lineItems: [
        { description: "Design", quantity: "3", unitPrice: "250" },
        { description: "Hosting", quantity: "1", unitPrice: "49.99" },
      ],
    });
  });

  it("treats missing fields and files as empty text", () => {
    const data = new FormData();
    data.set(FIELD_NAMES.clientName, new Blob(["x"]));
    data.append(FIELD_NAMES.description, "Only a description");

    const values = readInvoiceForm(data);
    expect(values.clientName).toBe("");
    expect(values.lineItems).toEqual([
      { description: "Only a description", quantity: "", unitPrice: "" },
    ]);
  });
});

describe("defaultInvoiceDates", () => {
  it("issues today with a 14-day payment term, across month ends", () => {
    expect(defaultInvoiceDates("2026-12-25")).toEqual({
      issueDate: "2026-12-25",
      dueDate: "2027-01-08",
    });
  });
});
