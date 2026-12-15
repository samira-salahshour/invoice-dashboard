import { describe, expect, it } from "vitest";
import {
  describeResults,
  filterInvoices,
  filtersHref,
  hasActiveFilters,
  parseFilters,
} from "../filters";
import { makeInvoice } from "./fixtures";

const invoices = [
  makeInvoice({ id: "1", number: "INV-0001", displayStatus: "paid", client: { name: "Northwind Traders", email: "billing@northwind.example" } }),
  makeInvoice({ id: "2", number: "INV-0002", displayStatus: "pending", client: { name: "Bluebird Studio", email: "finance@bluebird.example" } }),
  makeInvoice({ id: "3", number: "INV-0013", displayStatus: "overdue", client: { name: "Meadow Bakery", email: "hello@meadow.example" } }),
];

const ids = (list: { id: string }[]) => list.map((invoice) => invoice.id);

describe("parseFilters", () => {
  it("defaults to no filters", () => {
    expect(parseFilters({})).toEqual({ query: "", status: "all" });
  });

  it("reads and trims the query and a known status", () => {
    expect(parseFilters({ q: "  acme ", status: "overdue" })).toEqual({ query: "acme", status: "overdue" });
  });

  it("treats an unknown status as all", () => {
    expect(parseFilters({ status: "archived" }).status).toBe("all");
    expect(parseFilters({ status: "PAID" }).status).toBe("all");
  });

  it("uses the first value of a repeated parameter", () => {
    expect(parseFilters({ q: ["first", "second"], status: ["pending", "paid"] })).toEqual({
      query: "first",
      status: "pending",
    });
  });

  it("caps very long queries", () => {
    expect(parseFilters({ q: "x".repeat(500) }).query).toHaveLength(100);
  });
});

describe("filterInvoices", () => {
  it("returns everything without filters", () => {
    expect(ids(filterInvoices(invoices, { query: "", status: "all" }))).toEqual(["1", "2", "3"]);
  });

  it("filters by status", () => {
    expect(ids(filterInvoices(invoices, { query: "", status: "overdue" }))).toEqual(["3"]);
  });

  it("matches client name case-insensitively", () => {
    expect(ids(filterInvoices(invoices, { query: "BLUEBIRD", status: "all" }))).toEqual(["2"]);
  });

  it("matches invoice number and email", () => {
    expect(ids(filterInvoices(invoices, { query: "inv-0013", status: "all" }))).toEqual(["3"]);
    expect(ids(filterInvoices(invoices, { query: "northwind.example", status: "all" }))).toEqual(["1"]);
  });

  it("ignores surrounding whitespace in the query", () => {
    expect(ids(filterInvoices(invoices, { query: "  meadow  ", status: "all" }))).toEqual(["3"]);
  });

  it("combines query and status", () => {
    expect(filterInvoices(invoices, { query: "bluebird", status: "paid" })).toEqual([]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(filterInvoices(invoices, { query: "zzz", status: "all" })).toEqual([]);
  });
});

describe("hasActiveFilters", () => {
  it("is true when a query or status is set", () => {
    expect(hasActiveFilters({ query: "", status: "all" })).toBe(false);
    expect(hasActiveFilters({ query: "  ", status: "all" })).toBe(false);
    expect(hasActiveFilters({ query: "a", status: "all" })).toBe(true);
    expect(hasActiveFilters({ query: "", status: "paid" })).toBe(true);
  });
});

describe("filtersHref", () => {
  it("is the plain list path without filters", () => {
    expect(filtersHref({ query: "", status: "all" })).toBe("/invoices");
    expect(filtersHref({ query: "   ", status: "all" })).toBe("/invoices");
  });

  it("keeps both the query and the status", () => {
    expect(filtersHref({ query: "acme", status: "overdue" })).toBe(
      "/invoices?q=acme&status=overdue",
    );
  });

  it("trims and encodes the query", () => {
    expect(filtersHref({ query: "  Harbor & Pine ", status: "all" })).toBe(
      "/invoices?q=Harbor+%26+Pine",
    );
  });

  it("round-trips through parseFilters", () => {
    const filters = { query: "Harbor & Pine", status: "paid" } as const;
    const params = Object.fromEntries(new URL(filtersHref(filters), "http://x").searchParams);
    expect(parseFilters(params)).toEqual(filters);
  });
});

describe("describeResults", () => {
  it("counts all invoices when no filter is active", () => {
    expect(describeResults(15, { query: "", status: "all" })).toBe("15 invoices");
    expect(describeResults(1, { query: "", status: "all" })).toBe("1 invoice");
  });

  it("mentions the search text when searching", () => {
    expect(describeResults(2, { query: " acme ", status: "all" })).toBe(
      "2 invoices found matching “acme”",
    );
    expect(describeResults(1, { query: "acme", status: "paid" })).toBe(
      "1 invoice found matching “acme”",
    );
  });

  it("says when a status filter matches", () => {
    expect(describeResults(4, { query: "", status: "overdue" })).toBe("4 invoices found");
  });

  it("says when nothing matches", () => {
    expect(describeResults(0, { query: "zzz", status: "all" })).toBe(
      "No invoices found matching “zzz”",
    );
    expect(describeResults(0, { query: "", status: "paid" })).toBe("No invoices found");
  });
});
