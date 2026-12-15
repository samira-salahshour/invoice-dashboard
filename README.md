# Invoice Dashboard

[![CI](https://github.com/samira-salahshour/invoice-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/samira-salahshour/invoice-dashboard/actions/workflows/ci.yml)

A small invoicing app: see what has been paid, what is pending and what is overdue, find any invoice, and create new ones. Built with Next.js 16 (App Router, Cache Components), React 19, TypeScript and Tailwind CSS v4.

It was built with Claude Code using project skills, a review subagent, a quality-check hook and Playwright MCP. A human decides on architectural changes, open questions and every commit. [How that works](#agentic-development-workflow).

## Features

- **Dashboard:** paid, pending and overdue totals, plus the five newest invoices.
- **Invoice list:** an accessible table with search as you type (number, client or email) and a status filter. Both live in the URL, so you can share or bookmark a filtered view.
- **Invoice details:** client, dates, line items, total and notes. An unknown id shows a "not found" page.
- **Create invoice:** 1–50 line items with a live total. Validation runs on the server, with errors next to each field and in a summary that receives focus.
- **States:** a loading skeleton, an empty state and an error boundary with "Try again" for every data section.
- **Responsive, accessible, dark mode:** a sidebar or a menu button depending on screen size, works from 375 px wide, keyboard-friendly, color never the only signal, dark colors that follow the system setting.

The data is a seeded in-memory store that resets when the server restarts (see [Deployment](#deployment)).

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
| `npm run lint` | ESLint |
| `npm run typecheck` | Generates route types (`next typegen`), then `tsc --noEmit` |
| `npm test` | Vitest unit and component tests |
| `npm run test:e2e` | Playwright e2e tests (run `npx playwright install chromium` once first) |

## Architecture

| Route | Shows |
|---|---|
| `/` | Financial overview and recent invoices |
| `/invoices` | Searchable, filterable invoice table |
| `/invoices/[id]` | One invoice, or a "not found" page |
| `/invoices/new` | Create form |

```
src/
  app/                  Routes only: pages, layouts, error and not-found files
  features/
    invoices/
      types.ts          Domain types
      lib/              Pure logic: money, dates, status, totals, filters, validation
      data/             Server-only data access: in-memory store and queries
      actions.ts        Server Action that creates an invoice
      components/       Invoice UI
    shell/              App shell, navigation, page header, empty and error states
e2e/                    Playwright specs, one per user flow
```

Code is grouped by feature. Within a feature, components depend on `lib` and `types`; `data` and `actions` depend on `lib`. Routes compose them.

**Key decisions**

- **Server Components by default.** Only the search box, mobile menu, active nav link, create form and error fallbacks are Client Components. The status filter is plain links.
- **Cache Components and streaming.** Each page prerenders a static shell, and request-time data streams in behind `<Suspense>`. The store awaits `io()` on every read, so the build never captures a snapshot of the data.
- **Logic outside components.** Money is integer cents with no floating-point maths. "Overdue" is derived when an invoice is read (pending and past its due date, in Europe/Amsterdam time), never stored. Filters and validation are plain TypeScript with their own unit tests.
- **Server-only data.** `data/` imports `server-only`, so the store can't end up in a client bundle.
- **Mutations.** The form posts to a Server Action that validates, writes, calls `revalidatePath` and redirects. `useActionState` provides the pending state and errors.
- **State across navigations.** Cache Components keeps visited pages mounted but hidden (React `<Activity>`). The create form keeps an unfinished draft and starts fresh after a successful create.
- **Minimal dependencies.** The only runtime addition to the Next.js starter is `server-only`. No component or state library.

**Testing.** Vitest and Testing Library cover every `lib` module, the queries, the Server Action, and each component's states and interactions. Playwright covers each user flow. The e2e tests share one in-memory store and run in parallel, so they never depend on order or exact counts: tests that create invoices use unique client names.

**CI.** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push to `main` and every pull request: lint, typecheck and unit tests, then the e2e suite, which builds the app and tests it against the production server.

## Deployment

The app needs no environment variables and deploys to Vercel as a standard Next.js project. **The in-memory store is a demo backend, not a database.** On Vercel, server code runs in instances that start, scale out and stop on demand, and each instance has its own copy of the data. So:

- A new invoice exists only in the instance that created it. A later request served by another instance can miss it from the list, or show "not found" for its link.
- All changes disappear when an instance is recycled, after inactivity and on every deploy.
- Visitors on the same instance see each other's invoices, and nothing limits how many get created.

This project intentionally uses an in-memory store to keep the demo self-contained. Persistent storage is outside the current scope. The app reads and writes data only through `data/store.ts`.

## Agentic development workflow

The application was developed using Claude Code within a structured agentic workflow, with human oversight and engineering decisions. The agent does the routine work, each rule lives in one place, and a human makes the decisions listed below.

| Piece | Where | Role |
|---|---|---|
| Project instructions | [`CLAUDE.md`](CLAUDE.md), [`AGENTS.md`](AGENTS.md) | Engineering rules, commands and conventions. Read the bundled Next.js docs before using an API. Ask before architectural changes, and never commit without approval. |
| Skill: `implement-feature` | [`.claude/skills/implement-feature`](.claude/skills/implement-feature/SKILL.md) | The orchestrator: preflight, plan, implement, test, independent review, a bounded fix loop, browser verification and a final report. It coordinates the other pieces instead of repeating their rules. |
| Skill: `new-component` | [`.claude/skills/new-component`](.claude/skills/new-component/SKILL.md) | How to build one UI component: reuse first, Server or Client, typed props, accessibility checklist, responsive and dark-mode conventions, tests. |
| Subagent: `code-reviewer` | [`.claude/agents/code-reviewer.md`](.claude/agents/code-reviewer.md) | An independent, read-only reviewer with its own context. It gets the request, the acceptance criteria and the changed files, never the implementer's opinion, and reports findings as Critical, High, Medium or Low. |
| Hook: quality check | [`.claude/hooks/quality-check.sh`](.claude/hooks/quality-check.sh), [`.claude/settings.json`](.claude/settings.json) | A `Stop` hook that runs lint, typecheck and unit tests when a turn ends with changed source files. A failing check blocks the turn and sends the output back to the agent. After three blocked stops in a row it lets the turn end and warns the human. Needs `jq`. |
| MCP: Playwright | [`.mcp.json`](.mcp.json) | A real browser for checking the work: accessibility snapshots, screenshots at desktop and 375 px and in dark mode, keyboard flows and console errors. |
| Launch config | [`.claude/launch.json`](.claude/launch.json) | Starts or reuses the dev server for browser checks. |

```mermaid
flowchart TD
    A([Feature request]) --> P[Preflight, then plan:<br/>acceptance criteria, files by layer, tests]
    P --> Q{New library, data or state layer,<br/>auth, folder restructure, or an<br/>open question that changes scope?}
    Q -- yes --> H1{{Human approves the plan}}
    Q -- no --> I
    H1 --> I[Implement bottom-up:<br/>lib → data → components → routes → e2e]
    I -. each UI component .-> NC[[new-component skill]]
    I --> T[Checks: unit, lint, typecheck, e2e<br/>max 3 fix attempts per check]
    T --> R[[code-reviewer subagent]]
    R --> D{Critical, High or<br/>Medium findings?}
    D -- yes, max 3 rounds --> F[Fix and re-check] --> R
    D -- no --> B[Browser check via Playwright MCP]
    B --> REP[Final report:<br/>criteria, checks, review, risks]
    REP --> H2{{Human reviews and decides}}
    H2 -- changes --> I
    H2 -- explicit approval --> C([Commit and push])
    C --> CI[GitHub Actions CI]
    HOOK[/Stop hook at every turn end/] -. backstop .-> T
```

1. **Preflight and plan.** The orchestrator checks that every collaborator is available and records a fallback for any that isn't. It then reads the affected code and writes testable acceptance criteria.
2. **Implement.** Logic and data first, with tests, then components through `new-component`, then routes and e2e specs.
3. **Check.** It investigates and fixes the root cause of failures without weakening valid test assertions, and stops after three attempts on the same check.
4. **Review.** A fresh `code-reviewer` reviews the change. Critical, High and Medium findings get fixed. Small Low findings get fixed; larger ones become follow-ups. There are at most three rounds.
5. **Verify and report.** Playwright MCP checks each affected route. The run ends with a report, not a commit.

### Where humans decide

- **Before implementation.** The agent stops for approval only when the plan needs something `CLAUDE.md` puts behind approval (a new library, a data or state layer, auth, a restructured folder layout) or when an open question changes what gets built. Otherwise it shows the plan and continues. In this project, for example, adding `server-only` and splitting the Dashboard and Invoices pages were approved explicitly.
- **After implementation.** The human reads the final report. Disputed review findings, findings left open when the rounds run out, and unverified items are listed there for a decision. A feature with an open Critical or High finding is reported as not ready.
- **Commits, pushes and deployments.** Only after explicit approval. The workflow never does these on its own.

Every loop has a limit (fix attempts, review rounds, blocked stops), and whatever is left over goes into the report. After a commit, CI runs the same checks on a clean machine.

## License

[MIT](LICENSE)
