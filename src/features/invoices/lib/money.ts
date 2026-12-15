const currencyFormatter = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
});

// Whole euros with an optional 1–2 digit decimal part, using "." as separator.
const EURO_AMOUNT_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/;

/** Formats euro cents for display, such as 125000 → "€1,250.00". */
export function formatCurrency(cents: number): string {
  return currencyFormatter.format(cents / 100);
}

/**
 * Parses a euro amount typed by a user into whole cents without
 * floating-point math. Returns null for anything that isn't a
 * non-negative amount with at most two decimals ("1,5", "-3", "19.999").
 */
export function parseEurosToCents(input: string): number | null {
  const match = EURO_AMOUNT_PATTERN.exec(input.trim());
  if (!match) return null;

  const [, euros, fraction = ""] = match;
  const cents = Number(euros) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}
