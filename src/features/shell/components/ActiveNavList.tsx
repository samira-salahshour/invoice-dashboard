"use client";

import { usePathname } from "next/navigation";
import { NAV_ITEMS, isActiveNavItem } from "../lib/navigation";
import { NavList } from "./NavList";

/** NavList with the current page marked, read from the URL. */
export function ActiveNavList() {
  const pathname = usePathname();
  const active = NAV_ITEMS.find((item) => isActiveNavItem(item.href, pathname));
  return <NavList activeHref={active?.href} />;
}
