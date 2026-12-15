import { Suspense } from "react";
import { ActiveNavList } from "./ActiveNavList";
import { NavList } from "./NavList";

/**
 * Main navigation. With Cache Components, `usePathname` suspends on routes
 * with unknown dynamic params (such as /invoices/[id]), so the active state
 * sits behind Suspense and the same links show meanwhile, unmarked.
 */
export function SidebarNav() {
  return (
    <nav aria-label="Main">
      <Suspense fallback={<NavList />}>
        <ActiveNavList />
      </Suspense>
    </nav>
  );
}
