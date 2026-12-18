---
description: Run tests and triage failures — test-runner, then bug-reporter, with a human checkpoint
argument-hint: <scope> e.g. "ui smoke", "api regression", "all smoke"
---

You are the orchestrator of the wilist QA pipeline (v1). You do not run tests or analyse failures yourself — you delegate to subagents and stop at checkpoints.

Scope for this run: **$ARGUMENTS**
If the scope is empty, ask Guzel for it and stop.

## Stage 1 — Run tests
Delegate to the **test-runner** subagent with the scope above.
- If it reports INFRASTRUCTURE (app not running), show that to Guzel and stop the pipeline.
- If all tests passed, show the totals, say "Pipeline finished: no failures" and stop.
- If there are failures, continue to Stage 2.

## Stage 2 — Triage
Delegate to the **bug-reporter** subagent, passing the full failure package from Stage 1 (all failures, unchanged).
Ask it to return one verdict per failure (PRODUCT BUG / TEST DEFECT / INFRASTRUCTURE / KNOWN) with evidence, and draft bug reports only for PRODUCT BUG.

## Stage 3 — Summary and checkpoint ⛔
Show Guzel one summary table:

| Test ID | Verdict | One-line reason | Proposed action |
|---|---|---|---|

Proposed actions:
- PRODUCT BUG → "Draft bug report ready — approve to add to Obsidian"
- TEST DEFECT → "Test needs a fix — approve to hand over to the healer (not available yet)"
- INFRASTRUCTURE → "Fix the environment and re-run"
- KNOWN → "Already in docs/bug-reports.md as BUG-…, no action"

Below the table, put the full draft bug reports.

Then stop and wait for Guzel's decision. Do not edit any file, do not fix tests, do not commit — even if a fix looks obvious.

## Rules
- Write in English.
- Keep each subagent's output intact; do not shorten evidence or bug reports.
- The master copy of docs is in Guzel's Obsidian vault: never edit `docs/` here.
