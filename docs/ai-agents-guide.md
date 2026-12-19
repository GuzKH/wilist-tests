# AI agents guide — wilist-tests

How the AI agent pipeline in this repo works: which agents exist, what each one does, and how to run them. Agents run in Claude Code (terminal `claude` or the Claude desktop app → Code tab), opened on the repo root.

**Status:** `/qa-pipeline` v1.1 (run → triage → heal) and `/qa-feature` v2 (feature → cases → tests → run → triage → heal). Updated as new agents are added.

## Quick start

```bash
# 1. Start the app (terminal)
cd ~/projects/wilist && ./wilist
curl http://localhost:8080/health          # must answer
```

2. Open Claude Code on `~/projects/wilist-tests` (terminal: `claude`; desktop app: Code tab → new session → this folder). Wait ~10 seconds for the `playwright-test` MCP server to connect.
3. Run the pipeline: `/qa-pipeline ui smoke`

## Commands

| Command | What it does | Example |
|---|---|---|
| `/qa-pipeline <scope>` | Daily run: runs tests, triages failures, sends approved UI test defects to the healer, stops for your decision at every step | `/qa-pipeline ui smoke` |
| `/qa-feature <feature or case IDs>` | Full cycle: designs cases from a feature description, generates UI tests, runs, triages, heals — with a checkpoint after every stage. With existing `todo` case IDs it skips case design | `/qa-feature UI-012` |

**Scopes for `/qa-pipeline`:** `ui smoke`, `ui regression`, `ui UI-015`, `api smoke`, `api regression`, `api id validation`, `all smoke`, `all`. The security draft folder runs only when asked explicitly (`api security`).

##### `/qa-feature` stages

```
feature description            existing case IDs (status todo)
   ↓                               │
Stage 1  case-designer             │
Stage 2  ⛔ Guzel accepts cases,   │
         updates Obsidian → repo   │
   ↓ ←─────────────────────────────┘
Stage 3  playwright-test-generator → tests/ui-0xx.spec.ts
Stage 4  ⛔ Guzel reviews the code
Stage 5  test-runner → bug-reporter → ⛔ → healer → ⛔ per diff
Stage 6  wrap-up: what to commit, which case statuses to update
```

First real run: `/qa-feature UI-012` (19.12.2026) — the generator wrote `ui-012.spec.ts`, review replaced single counter reads with `expect.poll` (retrying), the test passed on the first run.

## Agents

| Agent | File | Role | Changes files? |
|---|---|---|---|
| case-designer | `.claude/agents/case-designer.md` | Turns a feature description into draft API / UI cases, finds conflicts with existing cases, lists open questions | No |
| playwright-test-planner | `.claude/agents/playwright-test-planner.md` | Explores a new screen in the running app before case design (`/qa-feature` Stage 0, optional) | Writes notes to `e2e/specs/drafts/` |
| playwright-test-generator | `.claude/agents/playwright-test-generator.md` | Turns an approved UI case into a Playwright spec | Writes `e2e/tests/ui-0xx.spec.ts` (reviewed at ⛔) |
| api-generator | `.claude/agents/api-generator.md` | Turns approved API cases into a draft Postman collection to import | Writes `postman/drafts/*.postman_collection.json` (reviewed at ⛔) |
| test-runner | `.claude/agents/test-runner.md` | Checks the app is up, runs Playwright (UI) or Newman (API), returns a failure package | No |
| bug-reporter | `.claude/agents/bug-reporter.md` | Compares each failure with the sources of truth, gives a verdict, drafts bug reports | No |
| playwright-test-healer | `.claude/agents/playwright-test-healer.md` | Debugs a failing UI test in a real browser and proposes a fix | Only an approved diff |

The three Playwright agents come from Playwright (`npx playwright init-agents`) and use the `playwright-test` MCP server configured in `.mcp.json`. It runs from `e2e/` with `e2e/playwright.config.ts` and points the tests at `http://localhost:8080`.

Agents can also be called directly, without the orchestrator:
- `Use the test-runner agent: run api smoke.`
- `Use the bug-reporter agent. <paste a failing test output>`
- `Use the playwright-test-healer agent to run UI-001 only. Do not edit any files.`

## How the orchestrator works

```
/qa-pipeline <scope>
   ↓
Stage 1  test-runner
   ├─ app not running   → stop (INFRASTRUCTURE)
   ├─ no tests in scope → stop (says what is missing)
   ├─ all green         → stop ("no failures")
   └─ failures          ↓
Stage 2  bug-reporter — one verdict per failure
   ↓
Stage 3  summary table + draft bug reports
   ⛔ stop — Guzel decides
   ↓ (only for UI TEST DEFECTs Guzel approves)
Stage 4  playwright-test-healer — proposes a diff, chromium only
   ⛔ stop — Guzel approves each diff → applied → test re-run
```

**Verdicts:**

| Verdict | Meaning | Next action |
|---|---|---|
| PRODUCT BUG | The app contradicts the sources of truth | Approve the draft → add to Obsidian → copy to `docs/bug-reports.md` |
| TEST DEFECT | The test is wrong or flaky | UI: approve → healer proposes a fix. API: fix in Postman by hand |
| INFRASTRUCTURE | App down, browser won't start, network, CI | Fix the environment, re-run |
| KNOWN | Already in `docs/bug-reports.md` | No action |

## Rules every agent follows

- Expected behaviour comes only from the sources of truth (`docs/api-cases.md`, `e2e/specs/ui-cases.md`), never from the test code or the current app.
- If the app contradicts the case table, the healer must not change the test to match the app — that is a possible product bug.
- No change is applied, committed or pushed without Guzel's approval. Drafts and diffs go into the chat first.
- `docs/` is a copy: the master is in Obsidian. Changes go to Obsidian first, then get copied to the repo.
- Full rules: `CLAUDE.md`.

## Human checkpoints (⛔)

| Where | What you approve |
|---|---|
| After triage (Stage 3) | Which bug reports to keep, which UI tests to send to the healer |
| After healing (Stage 4) | Each proposed diff before it is applied |
| Planned: after case design | New test cases before they go into the case tables |
| Planned: after test generation | Generated test code before it is committed |

## Known limitations

- Firefox does not start in the local Playwright install (`Could not find profile folder`). The pipeline runs UI tests on chromium only.
- The security draft folder is not in the repo collection yet; to run it, export the latest collection from Postman and point the pipeline at that file.

## Roadmap

- [x] bug-reporter
- [x] test-runner
- [x] `/qa-pipeline` v1: run → triage → ⛔
- [x] Playwright agents (planner / generator / healer) available from the repo root
- [x] `/qa-pipeline` v1.1: healer connected to UI TEST DEFECT ⛔
- [x] case-designer: requirement → draft test cases, conflicts, open questions
- [x] `/qa-feature` v2: feature → cases ⛔ → generated UI tests ⛔ → run → triage → heal ⛔
- [x] `/qa-feature` v2.1: optional exploration with the planner (Stage 0) + api-generator for API cases (draft Postman collection)
