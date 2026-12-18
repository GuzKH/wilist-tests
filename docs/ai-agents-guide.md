# AI agents guide — wilist-tests

How the AI agent pipeline in this repo works: which agents exist, what each one does, and how to run them. Agents run in Claude Code, started from the repo root.

**Status:** pipeline v1 (run → triage). Updated as new agents are added.

## Quick start

```bash
# 1. Start the app (separate terminal tab)
cd ~/projects/wilist && ./wilist
curl http://localhost:8080/health          # must answer

# 2. Start Claude Code in the test repo
cd ~/projects/wilist-tests
claude

# 3. Run the pipeline
/qa-pipeline ui smoke
```

## Commands

| Command | What it does | Example |
|---|---|---|
| `/qa-pipeline <scope>` | Orchestrator: runs tests, triages failures, stops for your decision | `/qa-pipeline ui smoke` |

**Scopes:** `ui smoke`, `ui regression`, `ui UI-015`, `api smoke`, `api regression`, `api id validation`, `all smoke`, `all`. The security draft folder runs only when asked explicitly (`api security`).

## Agents

| Agent | File | Role | Changes files? |
|---|---|---|---|
| test-runner | `.claude/agents/test-runner.md` | Checks the app is up, runs Playwright (UI) or Newman (API), returns a failure package | No |
| bug-reporter | `.claude/agents/bug-reporter.md` | Compares each failure with the sources of truth, gives a verdict, drafts bug reports | No |

Agents can also be called directly, without the orchestrator:
- `Use the test-runner agent: run api smoke.`
- `Use the bug-reporter agent. <paste a failing test output>`

## How the orchestrator works

```
/qa-pipeline <scope>
   ↓
Stage 1  test-runner
   ├─ app not running → stop (INFRASTRUCTURE)
   ├─ all green       → stop ("no failures")
   └─ failures        ↓
Stage 2  bug-reporter — one verdict per failure
   ↓
Stage 3  summary table + draft bug reports
   ⛔ stop — Guzel decides
```

**Verdicts:**

| Verdict | Meaning | Next action |
|---|---|---|
| PRODUCT BUG | The app contradicts the sources of truth | Approve the draft → add to Obsidian → copy to `docs/bug-reports.md` |
| TEST DEFECT | The test is wrong or flaky | Fix the test (healer agent — planned) |
| INFRASTRUCTURE | App down, network, CI, dependencies | Fix the environment, re-run |
| KNOWN | Already in `docs/bug-reports.md` | No action |

## Rules every agent follows

- Expected behaviour comes only from the sources of truth (`docs/api-cases.md`, `e2e/specs/ui-cases.md`), never from the test code or the current app.
- No agent edits files, commits or pushes. Drafts go into the chat; Guzel decides.
- `docs/` is a copy: the master is in Obsidian. Changes go to Obsidian first, then get copied to the repo.
- Full rules: `CLAUDE.md`.

## Human checkpoints (⛔)

| Where | What you approve |
|---|---|
| After triage | Which bug reports to keep, which tests to fix |
| Planned: after case design | New test cases before they go into the case tables |
| Planned: after test generation | Generated test code before it is committed |
| Planned: after healing | Each test fix |

## Roadmap

- [x] bug-reporter
- [x] test-runner
- [x] `/qa-pipeline` v1: run → triage → ⛔
- [ ] Playwright agents (planner / generator / healer) visible from the repo root; healer connected to TEST DEFECT
- [ ] case-designer: requirement → draft test cases ⛔
- [ ] API generator: approved cases → Postman requests ⛔
- [ ] `/qa-pipeline` v2: full cycle from requirement to bug report
