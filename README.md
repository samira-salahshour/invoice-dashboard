# Invoice Dashboard

[![CI](https://github.com/samira-salahshour/invoice-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/samira-salahshour/invoice-dashboard/actions/workflows/ci.yml)

A small invoicing app: see what has been paid, what is pending and what is overdue, find any invoice, and create new ones. It is built with Next.js 16 (App Router, Cache Components), React 19, TypeScript and Tailwind CSS v4.

It was built with Claude Code through a structured agentic workflow. Project skills, a review subagent, a quality-check hook and Playwright MCP do the routine work, and a human approves every plan and every change. The [second half of this README](#agentic-development-workflow) explains how that works.

## Features

- **Dashboard.** Totals and counts for paid, pending and overdue invoices, plus the five most recently created invoices.
- **Invoice list.** Every invoice in an accessible table. Search by invoice number, client name or email (it searches as you type), and filter by status. Both the search and the filter live in the URL, so a filtered view can be shared or bookmarked.
- **Invoice details.** Client, dates, line items with amounts, total and notes. An unknown id shows a "not found" page.
- **Create invoice.** Client, dates, any number of line items (1–50) with a live total, and notes. Validation runs on the server; errors appear next to each field and in a summary that receives focus.
- **Loading, empty and error states.** Every data-driven section streams in behind a skeleton. Each one has an empty state ("No invoices yet", or "No invoices found" with Clear filters), and its own error boundary with "Try again".
- **Responsive and accessible.** A sidebar on large screens and a menu button on small ones. Semantic landmarks and headings, a skip link, labelled controls, visible focus, status shown with text (never color alone), and live regions for result counts. Works from 375 px wide.
- **Dark mode.** Follows the system setting. Every color has a dark variant.

The data is a seeded in-memory store on the server. It resets when the server restarts, and the app says so in the sidebar. See [Deployment](#deployment) for what that means on Vercel.

## Screenshots

| Dashboard | Invoice list |
|---|---|
| ![Dashboard with paid, pending and overdue totals and the five newest invoices](docs/screenshots/dashboard.png) | ![Invoice list filtered to pending invoices](docs/screenshots/invoices.png) |

| Invoice details | Create form with validation errors |
|---|---|
| ![Details of one invoice with its line items and total](docs/screenshots/invoice-details.png) | ![New invoice form showing an error summary and field errors](docs/screenshots/new-invoice-errors.png) |

<p align="center">
  <img src="docs/screenshots/mobile-dark.png" alt="Invoice list on a 375 px wide phone screen in dark mode" width="300">
</p>

## Getting started

Requires Node.js 20.9 or later (CI uses Node.js 24).

```bash
npm install
npm run dev            # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint (Next core-web-vitals + TypeScript rules) |
| `npm run typecheck` | Generates route types (`next typegen`), then `tsc --noEmit` |
| `npm test` | Vitest unit and component tests |
| `npm run test:e2e` | Playwright end-to-end tests (Chromium). Run `npx playwright install chromium` once first. |

## Architecture

### Routes

| Route | Shows | Request-time data |
|---|---|---|
| `/` | Financial overview and recent invoices | Store reads, in two Suspense boundaries |
| `/invoices` | Searchable, filterable invoice table | `searchParams` and the store, in Suspense |
| `/invoices/[id]` | One invoice; `not-found.tsx` for unknown ids | `params` and the store, in Suspense |
| `/invoices/new` | Create form | Today's date (`connection()`), in Suspense |

The layout renders the app shell (sidebar, mobile header, skip link and `<main>`). `error.tsx` and `not-found.tsx` cover the rest.

### Folder structure

```
src/
  app/                    Routes only: pages, layouts, error and not-found files
  features/
    invoices/
      types.ts            Domain types (Invoice, LineItem, InvoiceStatus, …)
      lib/                Pure logic: money, dates, status, totals, filters, validation
      data/               Server-only data access: store.ts (in-memory) and queries.ts
      actions.ts          Server Action: create an invoice
      components/         Invoice UI: table, filters, search, details, form, …
    shell/
      lib/                Navigation config, button styles
      components/         App shell, navigation, page header, empty and error states
  test/setup.ts           Vitest setup (jest-dom, cleanup)
e2e/                      Playwright specs, one per user flow
```

Code is grouped by feature, not by file type. Within a feature, the layers depend in one direction only: `components` → `lib` and `types`; `data` and `actions` → `lib`. Routes in `src/app` compose them.

### Key decisions

- **Server Components by default.** Only the parts that need state or browser events are Client Components: the search box, the mobile menu, the active nav link, the create form and the error fallbacks. The table, filters, details and summary cards render on the server, and the status filter is plain links.
- **Cache Components and streaming.** With `cacheComponents` on, each page prerenders a static shell (header, navigation and skeletons). Data that is only known at request time streams in behind `<Suspense>`. The store awaits `io()` on every read, so the build never bakes in a snapshot of the data.
- **Logic outside components.** Money is stored and calculated in integer cents, parsed from user input without floating-point maths. The rule that an invoice is "overdue" (still pending after its due date, judged in Europe/Amsterdam time) is derived when the invoice is read, never stored. Filtering and validation are plain TypeScript modules with their own unit tests.
- **Server-only data.** `data/` imports `server-only`, so the store can never end up in a client bundle.
- **Mutations.** The create form posts to a Server Action. The action validates the form, writes to the store, calls `revalidatePath` so the dashboard and list are up to date, and redirects to the new invoice. React's `useActionState` gives the form its pending state and the returned errors.
- **State across navigations.** Cache Components keeps recently visited pages mounted but hidden (React `<Activity>`). The search box cancels a pending search when hidden. The create form keeps an unfinished draft but starts fresh after a successful create.
- **Errors stay local.** Each data section has its own `catchError` boundary, so a failed read replaces that section, not the page.
- **No extra dependencies.** The only runtime addition to the starter is `server-only`. Search uses `next/form`, and the UI is Tailwind utility classes with no component library.

### Testing

- **Unit and component tests** (Vitest, Testing Library, jsdom) cover every `lib` module, the data queries, the Server Action, and each component's states and interactions, querying by role and label.
- **End-to-end tests** (Playwright) cover each user flow: the dashboard, navigation (desktop and mobile), list search and filters, invoice details, and creating an invoice. The in-memory store is shared and tests run in parallel, so specs never depend on order or exact counts. Each test that creates an invoice uses its own unique client name, and tests that read seed data pick invoices nothing else can match.
- **Continuous integration.** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push to `main` and every pull request: lint, typecheck, unit tests, a production build, then the e2e suite against the production server (`next start`) instead of the dev server.

## Deployment

The app needs no environment variables and deploys to Vercel as a standard Next.js project.

**The in-memory store is a demo backend, not a database.** On Vercel, the server code runs in functions that start, scale out and stop on demand. Each running instance builds its own copy of the seed data in memory. That has visible effects:

- Invoices you create live only in the instance that handled the request. A later request can be served by another instance that doesn't have them, so a new invoice can be missing from the list, or its link can show "Invoice not found".
- All data, including created invoices, disappears whenever an instance is recycled, which happens after inactivity and on every deploy.
- Visitors served by the same instance share its data, so they can see each other's test invoices. Nothing limits how many invoices someone can create, so one instance's memory can grow until that instance is recycled.

For a portfolio demo this is acceptable: the seed data is always there, and the sidebar says that changes reset. Persistent data would need a real database (for example Postgres or Redis through the Vercel Marketplace) behind the same `data/store.ts` functions. The rest of the app reads and writes only through those functions, so the change stays inside `data/`.

## Agentic development workflow

All features were built by Claude Code using project-level configuration that is checked into this repository. The workflow is designed so that the agent does the routine work, the rules live in one place each, and a human approves every decision that matters.

### Building blocks

| Piece | Where | Role |
|---|---|---|
| **Project instructions** | [`CLAUDE.md`](CLAUDE.md), [`AGENTS.md`](AGENTS.md) | Engineering rules, commands and conventions. The agent must read the bundled Next.js docs before using an API, and must never commit or make an architectural change without approval. |
| **Skill: `implement-feature`** | [`.claude/skills/implement-feature`](.claude/skills/implement-feature/SKILL.md) | The orchestrator. It takes a feature from request to a report for human approval: preflight, plan, implement, test, independent review, a bounded fix loop, browser verification and a final report. It coordinates the pieces below rather than repeating their rules. |
| **Skill: `new-component`** | [`.claude/skills/new-component`](.claude/skills/new-component/SKILL.md) | How to build one UI component here: look for something to reuse, choose Server or Client, type the props, run an accessibility checklist, follow responsive and dark-mode conventions, write tests, then verify. |
| **Subagent: `code-reviewer`** | [`.claude/agents/code-reviewer.md`](.claude/agents/code-reviewer.md) | An independent, read-only reviewer with its own context. It gets the request, the acceptance criteria and the changed files, never the implementer's opinion, and reports findings by severity (Critical, High, Medium, Low). |
| **Hook: quality check** | [`.claude/hooks/quality-check.sh`](.claude/hooks/quality-check.sh), wired in [`.claude/settings.json`](.claude/settings.json) | A `Stop` hook that runs lint, typecheck and unit tests whenever the agent tries to finish a turn with changed source files. If a check fails, the turn is blocked and the output goes back to the agent. After three blocked stops in a row it gives up and warns the human. Needs `jq`. |
| **MCP: Playwright** | [`.mcp.json`](.mcp.json) | A real browser the agent drives to check its work: accessibility snapshots, screenshots at desktop and 375 px sizes and in dark mode, keyboard flows and console errors. |
| **Launch config** | [`.claude/launch.json`](.claude/launch.json) | Lets the agent start (or reuse) the dev server for browser checks. |

### How a feature gets built

```mermaid
flowchart TD
    A([Feature request]) --> P0[Preflight:<br/>check skills, subagent,<br/>MCP and hook are available]
    P0 --> P1[Plan:<br/>acceptance criteria, files by layer,<br/>tests, open questions]
    P1 --> Q{Needs a new library,<br/>data layer or<br/>restructure?}
    Q -- yes --> H1{{Human approves plan}}
    Q -- no --> I
    H1 --> I[Implement bottom-up:<br/>lib → data → components → routes → e2e]
    I -. each UI component .-> NC[[new-component skill]]
    NC -.-> I
    I --> T[Checks: unit tests, lint,<br/>typecheck, e2e]
    T -- failing --> F1[Fix the cause<br/>max 3 attempts per check]
    F1 --> T
    T -- passing --> R[[code-reviewer subagent<br/>independent, read-only]]
    R --> D{Critical, High or<br/>Medium findings?}
    D -- yes, rounds left --> F2[Fix findings,<br/>re-run checks]
    F2 --> R
    D -- no, or 3 rounds used --> B[Browser verification<br/>via Playwright MCP:<br/>desktop, 375 px, dark mode,<br/>keyboard, console]
    B -- problem found --> F2
    B --> REP[Final report:<br/>criteria, checks, review,<br/>risks, screenshots]
    REP --> H2{{Human reviews<br/>and decides}}
    H2 -- changes --> I
    H2 -- approve --> C([Human approves the commit])

    HOOK[/Stop hook: lint, typecheck,<br/>unit tests at every turn end/] -. backstop .-> T
```

1. **Preflight.** The orchestrator checks that each collaborator is available, and records a fallback for any that isn't. For example, if Playwright MCP is missing it uses the built-in browser; if no browser is available it runs only the e2e suite and says nothing was checked by eye.
2. **Plan.** It reads the code the feature touches, writes testable acceptance criteria, and lists the files by layer. Anything `CLAUDE.md` puts behind approval stops here for a human decision.
3. **Implement.** It builds logic and data first, with tests, then components (each through `new-component`), then routes, then e2e specs.
4. **Check.** It runs the targeted tests, lint, typecheck, all unit tests and e2e. It fixes the cause of a failure, never the test, and stops after three attempts on the same check.
5. **Review.** A fresh `code-reviewer` subagent reviews the change without the implementer's framing. Critical, High and Medium findings get fixed. A Low finding is fixed if the fix is small, and otherwise recorded as a follow-up. A disputed finding is checked against the code and the Next docs, and the evidence goes to the human. Re-reviews confirm each fix. There are at most three rounds.
6. **Verify in a browser.** Playwright MCP opens each affected route: accessibility snapshot, screenshots at desktop, 375 px and dark mode, the main flow by keyboard, and console errors. Problems found here go back through the fix loop.
7. **Report.** It summarises what was built, each acceptance criterion and how it was verified, check results, review findings (fixed, open, disputed), risks and screenshots, and stops.

### Where humans decide

The agent never decides these on its own:

- **Plans.** A human approves the overall plan before work starts, and any change that `CLAUDE.md` marks as architectural: a new dependency, a data or state layer, auth, a restructured folder layout. For example, adding `server-only` and splitting the Dashboard and Invoices pages were both approved explicitly.
- **Disputed review findings and open risks.** These go into the report for a human decision. They aren't silently dropped.
- **Commits, pushes and deployments.** These happen only after explicit approval. The orchestrator ends with a report, not a commit.

The limits (three fix attempts per check, three review rounds, three blocked stops for the hook) keep every loop finite. Anything left over goes into the report rather than being retried forever.

After a human approves a change, the GitHub Actions pipeline runs the same checks again on a clean machine. It's the last gate, and it doesn't depend on any local tooling or on the agent.

## License

[MIT](LICENSE)
