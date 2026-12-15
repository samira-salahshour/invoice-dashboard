export type NavIcon = "dashboard" | "invoices" | "new-invoice";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIcon;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/invoices", label: "Invoices", icon: "invoices" },
  { href: "/invoices/new", label: "New invoice", icon: "new-invoice" },
];

/**
 * Whether a nav item is the current page. An item also covers the pages
 * below it (an invoice's details belong to "Invoices"), unless a more
 * specific item matches (the create form is "New invoice", not "Invoices").
 */
export function isActiveNavItem(
  href: string,
  pathname: string,
  items: readonly NavItem[] = NAV_ITEMS,
): boolean {
  const matches = (candidate: string) =>
    candidate === "/"
      ? pathname === "/"
      : pathname === candidate || pathname.startsWith(`${candidate}/`);

  if (!matches(href)) return false;
  // Lose to any other matching item with a longer, more specific href.
  return !items.some(
    (item) => item.href.length > href.length && matches(item.href),
  );
}
