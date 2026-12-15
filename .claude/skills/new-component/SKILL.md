---
name: new-component
description: Create a React component in this Next.js invoice dashboard by following the project's workflow. It explores existing code first, chooses a Server or Client Component, types the props strictly, builds accessible and responsive Tailwind v4 markup, adds Vitest tests, then runs lint and type checking. Use when asked to add, build or create a UI component, page section, card, table, filter or form.
argument-hint: "<ComponentName> [what it should do]"
---

# New component

Request: $ARGUMENTS

If no component name or purpose was given, ask for them before doing anything else.

CLAUDE.md's engineering guidelines still apply in full. This skill adds the component-specific steps on top of them. Work through the steps in order.

## 1. Explore before writing

- Look for something to reuse or extend. Search `src/features/*/components/` and `src/app/` for similar names, markup and patterns. If a close match exists, propose extending it instead of adding a new component.
- Use the domain logic that already exists in `src/features/<feature>/lib/` and the types in `src/features/<feature>/types.ts`. For example, use `formatCurrency`, `formatDate` and `STATUS_LABELS` rather than re-implementing them.
- Pick the location:
  - Feature UI goes in `src/features/<feature>/components/<Name>.tsx`.
  - Route files stay in `src/app/`.
  - Don't create a shared `src/components/` folder until a second feature needs the component.
- If the component uses a Next.js API (`Link`, `Image`, navigation hooks, Server Actions, `Suspense` with runtime data), read the matching guide in `node_modules/next/dist/docs/` first, as AGENTS.md requires.

## 2. Choose Server or Client

Default to a Server Component. Add `"use client"` only if the component needs at least one of:
- state or effects: `useState`, `useReducer`, `useEffect`, `useLayoutEffect`
- event handlers: `onClick`, `onChange`, `onSubmit`
- browser-only APIs: `window`, `localStorage`, `IntersectionObserver`
- client hooks: `useRouter`, `useSearchParams`, `usePathname`, `useActionState`, `useTransition`

Rules:
- **Keep the client part small.** Put `"use client"` on the smallest leaf that needs it, and keep the parent a Server Component. A server parent can pass Server Components to a client child as `children`.
- **Props from server to client must be serializable.** Plain data only: no functions, class instances or `Date` objects. The one exception is a Server Action.
- **Fetch data in a thin wrapper.** An async wrapper fetches the data, then renders a presentational component that takes plain props. That keeps the UI testable and reusable.
- **Cache Components is on.** Anything reading `searchParams`, `params` or the invoice store (which awaits `io()`) must sit inside `<Suspense>` with a meaningful fallback.
- **Hidden routes keep their state.** Activity keeps visited routes mounted but hidden, so client state survives navigation. Reset transient state where that would confuse the user, such as a submitted form or stale messages. See `node_modules/next/dist/docs/app/guides/preserving-ui-state.md`.

State the choice and the reason in one line before you implement.

## 3. Props and types

- **Declare props as an interface.** Use `interface <Name>Props`, and export it only if another module needs it. Use a named function export (`export function Name(props: NameProps)`) and don't use `React.FC`. Pages and layouts are the exception: Next requires a default export.
- **Reuse domain types.** Take them from `types.ts` (for example `InvoiceStatus` or `InvoiceWithStatus`) instead of redefining shapes.
- **Keep props minimal.** Ask for what the component renders. Give optional props their defaults in the destructuring.
- **Use React's types where they fit.** Use `React.ReactNode` for `children`. When wrapping a native element, extend its props with `ComponentProps<"button">` (or similar), and pass `...rest` through.
- **Model variants as a union.** Use a union such as `"paid" | "pending" | "overdue"`, not a loose `string`. Map variants to classes with a typed `Record<Variant, string>`.

## 4. Accessibility checklist

- Use semantic elements:
  - `<button>` for actions, `<Link>` or `<a>` for navigation, never a clickable `<div>`
  - lists as `<ul>` or `<ol>`
  - tabular data as `<table>` with a `<caption>` and `<th scope>`
- Give every form control a `<label htmlFor>`. Link errors to their field with `aria-describedby`, and set `aria-invalid` when the field is invalid.
- Never show status with color alone. Always include text.
- Give icon-only buttons an `aria-label`. Mark decorative SVGs `aria-hidden="true"`.
- Use one `<h1>` per page, and don't skip heading levels.
- Announce content that changes, such as result counts or saved messages, with `role="status"` (polite).
- Make everything keyboard operable, with a visible `focus-visible:` style.
- Check text contrast in both light and dark mode.

## 5. Responsive design and Tailwind conventions

- **Tailwind is v4.** There's no `tailwind.config.*`. Theme tokens are in `src/app/globals.css` under `@theme inline`: `background`, `foreground`, `font-sans` and `font-mono`. Prefer those tokens and Tailwind's built-in palette. Add a token there rather than repeating arbitrary hex values.
- **Design mobile-first.** Base classes are for small screens. Add `sm:`, `md:` and `lg:` for larger ones. The design must work at 375 px wide.
- **Support dark mode.** Add `dark:` variants for every color you set. Dark mode follows `prefers-color-scheme`.
- **Style with utility classes.** Use them in `className`: no CSS modules, inline `style` or class-merging libraries (that would be a new dependency).
- **Handle wide and long content:**
  - Wide tables go in an `overflow-x-auto` wrapper with `role="region"`, an `aria-label` and `tabIndex={0}`, so keyboard users can scroll them.
  - Long text uses `truncate` together with `min-w-0`. The full text must still be available somewhere, such as the details page.

## 6. Unit tests

- **Where they go:** `__tests__/<Name>.test.tsx` next to the component. Vitest and Testing Library run in jsdom, with globals and jest-dom matchers set up in `src/test/setup.ts`.
- **How to query:** by role or label (`getByRole`, `getByLabelText`). That tests what users and screen readers get. Use `@testing-library/user-event` for interactions.
- **What to cover:** the main content, each variant, and the empty, loading and error states where relevant. For Client Components, also cover the interactions and their results.
- **Async Server Components:** Testing Library can't render them. Test the presentational component with plain props, and leave the async wrapper to Playwright.
- **Next APIs in Client Components:** mock them with `vi.mock("next/navigation", …)`. Mock modules that export Server Actions.
- **Pure logic:** it belongs in `lib/` with its own tests, not tested through the component.
- **New user flows:** if the component adds one, say an e2e test is needed in `e2e/`. Playwright locators should use `getByRole`, because Activity keeps hidden routes in the DOM.

## 7. Verify and report

1. Run the new test file: `npx vitest run <path-to-test>`.
2. Run `npm run lint`, `npm run typecheck` and `npm test`. Fix every failure before finishing.
3. Report:
   - the files created or changed
   - the Server or Client choice and why
   - the tests and their results
   - anything not verified, such as not checked in a browser or no e2e coverage yet

Don't commit (see CLAUDE.md).
