---
name: implement-feature
description: Take a feature in this Next.js invoice dashboard from request to a report ready for human approval. It plans, implements (using the new-component skill for UI), adds tests, runs the checks, gets an independent review from the code-reviewer subagent, fixes findings in a bounded loop, checks the result in a browser with Playwright MCP when the UI changed, and ends with a report. It never commits. Use when asked to implement, build or add a feature, page, flow or user-facing change that spans more than one component.
argument-hint: "<feature description>"
---

# Implement feature

Request: $ARGUMENTS

If the request doesn't say what the feature should do, or who it is for, ask before doing anything else.

This skill only coordinates. The rules live elsewhere, and you must follow them from there instead of restating them:

| Concern | Source of truth |
|---|---|
| Engineering rules, commands, test setup, "never commit", approval for architectural changes | `CLAUDE.md` and `AGENTS.md` (read the Next docs in `node_modules/next/dist/docs/` before using a Next API) |
| Building a UI component | the `new-component` skill (`.claude/skills/new-component/SKILL.md`) |
| Review scope, checklist, severity scale, report format | the `code-reviewer` subagent (`.claude/agents/code-reviewer.md`) |
| Lint, typecheck and unit tests at the end of every turn | the Stop hook `.claude/hooks/quality-check.sh` (wired in `.claude/settings.json`) |
| Browser checks | Playwright MCP (`.mcp.json`, tools named `mcp__playwright__*`) |

Work through the phases in order. Keep the task list current: one item per phase.

**Limits for the whole run** (the loops below use these):
- `MAX_CHECK_FIX_ATTEMPTS = 3` fix attempts per failing check.
- `MAX_REVIEW_ROUNDS = 3` code-reviewer runs in total (the first review plus up to two re-reviews).

When a limit runs out, stop that loop and carry what is left into the final report. Never widen a limit yourself.

## 0. Preflight: what is available

Check each collaborator once, before planning, and record the result. A missing piece changes how a later phase runs; it is not by itself a reason to stop.

| Collaborator | How to check | If unavailable |
|---|---|---|
| `new-component` skill | it appears in your skill list, or `.claude/skills/new-component/SKILL.md` exists | Read that file and follow its steps by hand. If the file is gone too, follow CLAUDE.md's guidelines and say so in the report. |
| `code-reviewer` subagent | it appears in the Agent tool's agent types, or `.claude/agents/code-reviewer.md` exists | If the file exists, start a `general-purpose` agent and tell it to read and follow that file exactly, read-only. If neither works, run the review yourself against that file's checklist, and mark the review **not independent** in the report. |
| Playwright MCP | `ToolSearch` with `+playwright` returns `mcp__playwright__browser_*` tools (the server can take a few seconds to connect; ToolSearch waits for it) | Use the built-in browser tools (`mcp__Claude_Browser__*`) for the same checks. If no browser is available, run `npm run test:e2e` and report that nothing was checked by eye. |
| Quality-check hook | `.claude/settings.json` has the Stop hook, the script is executable, and `jq` is installed | Nothing to work around: phase 3 runs the same checks by hand anyway. Note in the report that the end-of-turn backstop is not active. Don't edit the hook or the settings to make it work. |

## 1. Plan

1. Read the code the feature touches. Start from `src/features/<feature>/` (`types.ts`, `lib/`, `data/`, `components/`) and the routes in `src/app/`. Find what you can reuse.
2. Write a short plan:
   - the user-visible behaviour, as acceptance criteria you can test
   - the files to add or change, by layer: `lib/` logic, `data/` access, `components/`, `src/app/` routes
   - which components go through `new-component`
   - the tests: unit tests for logic and components, e2e specs for each new user flow
   - whether the feature changes anything visible in the browser (this decides phase 6)
   - open questions and assumptions
3. **Stop and ask for approval** if the plan needs anything CLAUDE.md puts behind approval (a new library, a state management or data layer, auth, a restructured folder layout), or if an open question changes what gets built. Otherwise show the plan in a few lines and continue.

## 2. Implement

Build from the bottom up, so each layer can be tested before the next one uses it:

1. **Logic and data.** Put calculations, validation and data access in `lib/` or `data/` as plain TypeScript, with Vitest tests next to them in `__tests__/`.
2. **Components.** For each UI component, invoke the `new-component` skill through the Skill tool. Pass the component name and what it should do as its arguments, for example `InvoiceFilters Filter the invoice list by status and date range`. Let it run its full workflow. Don't skip its steps because this skill also runs checks later.
3. **Routes.** Wire the components into `src/app/` pages and layouts, with the loading and error states CLAUDE.md asks for.
4. **E2E specs.** Add a Playwright spec in `e2e/` for every new user flow named in the plan.

Keep to the plan. If the plan turns out to be wrong, update it, and ask again if the change now needs approval.

## 3. Test and check

Run these and keep the output:

1. The new or changed test files on their own, so failures are easy to read: `npx vitest run <paths>`.
2. `npm run lint`
3. `npm run typecheck`
4. `npm test`
5. `npm run test:e2e` if the feature adds or changes a user flow. It reuses a running dev server, or starts one.

**If a check fails:**
- Read the failure and fix the cause in the code or the test. Never weaken a test, skip it, add `eslint-disable`, or use `any` or `@ts-ignore` just to get it to pass.
- Rerun only the failing check, then all checks once it passes.
- After `MAX_CHECK_FIX_ATTEMPTS` failed attempts on the same check, stop fixing it. Record the check, the last output (the relevant lines, not the whole log) and what you tried.
- If a failure comes from code outside this feature (it fails the same way on the starting code), don't fix it as part of this work. Record it as pre-existing.

Don't go to review with a failing check unless its attempts are used up. In that case, tell the reviewer which check is failing.

## 4. Independent review

1. Collect what changed: `git status --porcelain` and `git diff` against `HEAD`, plus new untracked files under `src/` and `e2e/`.
2. Start the `code-reviewer` subagent (or its fallback from phase 0). Give it:
   - the feature request and the acceptance criteria from the plan
   - the list of changed and new files
   - the check results, including any failing check
   
   Don't give it your own opinion of the code, and don't ask it to confirm the work is fine. It needs an unanchored read.
3. Keep its report as it is. Its severity scale and format are defined in its own file.

## 5. Feedback loop (bounded)

For each round, with the latest review report:

1. **Decide per finding.**
   - Critical, High and Medium: fix them.
   - Low: fix it if the fix is small and stays inside the feature. Otherwise list it as a follow-up.
   - If you think a finding is wrong, don't fix it and don't drop it silently. Check it against the code and the Next docs, and record your evidence in the report. The human decides.
   - Treat "Open questions" as questions: answer the ones the code can settle, and carry the rest into the report.
2. **Fix**, then rerun phase 3's checks. The same check-fix limit applies.
3. **Re-review** if you changed code in this round and rounds are left. Give the reviewer the files changed in this round and the findings they were meant to fix, and ask it to confirm each fix and look for regressions in those files.
4. **Stop** when the newest review has no Critical, High or Medium findings, or when `MAX_REVIEW_ROUNDS` is reached. On a stop at the limit, every finding still open goes into the report with its severity. If a Critical or High finding is still open, the report must say the feature is **not ready**.

## 6. Browser verification (when applicable)

Run this phase if the feature changes anything visible: a route, a component, styles or text. Skip it for logic-only or test-only changes, and say so in the report.

1. **Dev server.** Reuse one if `curl -sf http://localhost:3000 >/dev/null` succeeds. Otherwise start it with `preview_start` using the `dev` entry in `.claude/launch.json`. If that isn't possible, run `npm run dev` in the background. If the server won't start, record the error from its logs, skip the rest of this phase and report it.
2. **Open each affected route** with `mcp__playwright__browser_navigate`. Then, per route:
   - `browser_snapshot`: check that the acceptance criteria show up in the accessibility tree (headings, labels, roles, status text).
   - `browser_take_screenshot` with `filename: ".playwright-mcp/<feature>-<route>-desktop.png"`.
   - `browser_resize` to 375 × 812, screenshot again (`-mobile.png`), then resize back to 1280 × 800.
   - `browser_emulate_media` with `colorScheme: "dark"`, screenshot again (`-dark.png`), then set it back to `null`.
   - Walk through the main flow with `browser_click`, `browser_type` and `browser_press_key` (Tab, Enter, Escape for keyboard access), checking the snapshot after each step.
   - `browser_console_messages` at level `error`: any error counts as a failed check.
   - Look at each screenshot yourself with the Read tool.
3. **Problems found here** go back through phase 5's fix rules and use its rounds. Don't start a separate loop. If no rounds are left, report them.
4. Leave the dev server running and close the Playwright browser (`browser_close`).

If Playwright MCP was unavailable in preflight, run the same checks with the fallback recorded there, and name the tool you used in the report.

## 7. Final report for human approval

Finish with this report. Then stop: don't commit, push or open a PR (CLAUDE.md). The human decides what happens next.

```
## <Feature name>: ready for review | not ready

### What was built
<2–4 sentences, written for the user>
Acceptance criteria:
- [x] <criterion>: <how it was verified: test name, e2e spec or browser check>
- [ ] <criterion>: <why not verified>

### Files
- Added: <paths>
- Changed: <paths>

### Checks
| Check | Result |
|---|---|
| lint | pass / fail (<attempts>) |
| typecheck | pass / fail |
| unit tests | <n> passed, <n> failed |
| e2e | pass / fail / not run (<why>) |
| browser | checked desktop, 375 px and dark mode on <routes> / skipped (<why>) |

### Review
<n> rounds with code-reviewer (independent / not independent: <why>).
Fixed: <finding titles, one line each>
Still open: <severity, title, location, and why it is still open>
Disputed: <finding, your evidence>

### Not verified and risks
<anything not checked, pre-existing failures, unavailable tools and their fallback>

### Screenshots
<paths under .playwright-mcp/>

### Needs your decision
<approval of the change, disputed findings, follow-ups, whether to commit>
```

Fill every section. Write "none" rather than leaving a section out, so the reader can tell "nothing to report" from "forgot to check".

## How this fits with the Stop hook

`quality-check.sh` runs lint, typecheck and unit tests every time a turn ends with changed source files. It is a backstop, not a replacement for phase 3.
- If it blocks the stop, treat its output like a failed check in phase 3, with the same rules. It has its own limit (3 blocked stops in a row) and then lets the turn end with a warning. Mention that warning in the report.
- Never disable, edit or bypass the hook, and never change `QUALITY_HOOK_MAX_ATTEMPTS`, to get a run through.
- It doesn't run e2e tests or the review. Passing it doesn't mean phases 3 to 6 are done.
