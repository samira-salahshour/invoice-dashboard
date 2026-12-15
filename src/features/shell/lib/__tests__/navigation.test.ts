import { describe, expect, it } from "vitest";
import { NAV_ITEMS, isActiveNavItem } from "../navigation";

function activeLabels(pathname: string): string[] {
  return NAV_ITEMS.filter((item) => isActiveNavItem(item.href, pathname)).map(
    (item) => item.label,
  );
}

describe("isActiveNavItem", () => {
  it.each([
    ["/", ["Dashboard"]],
    ["/invoices", ["Invoices"]],
    ["/invoices/seed-01", ["Invoices"]],
    ["/invoices/new", ["New invoice"]],
    ["/invoices/new/extra", ["New invoice"]],
    ["/settings", []],
    ["/invoicesx", []],
  ])("marks the right item for %s", (pathname, expected) => {
    expect(activeLabels(pathname)).toEqual(expected);
  });

  it("marks exactly one item on every known page", () => {
    for (const path of ["/", "/invoices", "/invoices/abc", "/invoices/new"]) {
      expect(activeLabels(path)).toHaveLength(1);
    }
  });
});
