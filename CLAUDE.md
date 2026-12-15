# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Status

Invoice Dashboard is built (Next.js 16.5, React 19.3, Tailwind CSS v4, TypeScript strict): dashboard `/`, invoice list `/invoices`, details `/invoices/[id]` and create form `/invoices/new`, backed by a seeded in-memory store. Routes live in `src/app/`; feature code lives in `src/features/<feature>/` (`types.ts`, `lib/`, `data/`, `actions.ts`, `components/`). The README describes the architecture and the agentic workflow.

## Commands

```bash
npm run dev            # dev server on http://localhost:3000
npm run build          # production build
npm run lint           # ESLint (flat config, eslint-config-next core-web-vitals + typescript)
npm run typecheck      # next typegen (route types) + tsc --noEmit
npm test               # Vitest unit tests, single run
npm run test:watch     # Vitest in watch mode
npm run test:e2e       # Playwright e2e tests
npm run test:e2e:ui    # Playwright UI mode
```

Run a single test:

```bash
npx vitest run src/features/invoices/lib/__tests__/validation.test.ts   # one unit test file
npx vitest run -t "validateInvoiceForm"                                 # by test name
npx playwright test e2e/create-invoice.spec.ts                         # one e2e spec
npx playwright test -g "home page shows the invoice dashboard"         # e2e by title
```

## Architecture and conventions

- **App Router under `src/app/`.** The import alias `@/*` maps to `src/*`. It's set in both `tsconfig.json` and `vitest.config.mts`, so keep the two in sync if you change it.
- **`cacheComponents: true` and `partialPrefetching: true`** are on in `next.config.ts`. This changes how rendering and data fetching work: uncached dynamic data has to be wrapped in `<Suspense>`, or cached with the `"use cache"` directive, or prerendering fails. Read `node_modules/next/dist/docs/app/api-reference/config/next-config-js/cacheComponents.md` and `.../directives/use-cache.md` before writing data-fetching code.
- **Typed route props.** Layouts and pages use Next's global generated types (`LayoutProps<"/">`, `PageProps<...>`) instead of hand-written prop types.
- **Tailwind v4** is wired through a Turbopack CSS loader rule (`@tailwindcss/turbopack`) in `next.config.ts`; there is no `tailwind.config.*` and no PostCSS config. Theme tokens are defined with `@theme inline` in `src/app/globals.css`.

## Testing

- **Unit tests (Vitest + Testing Library, jsdom).** Only files matching `src/**/*.{test,spec}.{ts,tsx}` are picked up, by convention in `__tests__/` folders next to the code. Globals are enabled. `src/test/setup.ts` loads the jest-dom matchers and runs cleanup after each test. CSS is not processed.
- **E2E tests (Playwright, Chromium only)** live in `e2e/`. Locally Playwright reuses a running dev server, or starts `npm run dev` itself. With `CI` set it runs `npm run build && npm run start` against the production build, with 2 retries and a single worker. Set `PORT` to override the port 3000 default.

## Engineering guidelines

**Code**
- Strict TypeScript; no `any`. Use `unknown` and narrow it, or write a proper type.
- Default to Server Components. Add `"use client"` only for state, effects, event handlers or browser APIs, and keep that boundary as low in the tree as you can.
- Keep business logic (invoice calculations, data access, validation) in plain TypeScript modules outside the components, so it can be tested without rendering. Components handle presentation.
- Build small, reusable, accessible components: semantic HTML, labelled controls, keyboard support.
- Reuse what already exists before adding an abstraction. Don't add a dependency when the platform, React or Next already covers the need.
- Handle loading, empty and error states where they apply. With `cacheComponents` this usually means `<Suspense>` fallbacks, `loading.tsx` and `error.tsx`.
- Keep secrets in server-only code and `.env*` files (gitignored). Never pass them to Client Components and never use a `NEXT_PUBLIC_` variable for them.

**Workflow**
- Add meaningful tests with each new feature: Vitest for logic and components, Playwright for user flows.
- Before calling a task done, run `npm run lint`, `npm run typecheck` and the relevant tests, and report the results.
- Never commit or push without explicit approval from the user.
- Ask for approval before major architectural changes, such as new libraries, a state management or data layer, auth, or a restructured folder layout.
