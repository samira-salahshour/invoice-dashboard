import type { LineItem } from "../types";

type PricedItem = Pick<LineItem, "quantity" | "unitPriceCents">;

export function lineItemTotalCents(item: PricedItem): number {
  return item.quantity * item.unitPriceCents;
}

export function invoiceTotalCents(lineItems: readonly PricedItem[]): number {
  return lineItems.reduce((sum, item) => sum + lineItemTotalCents(item), 0);
}
