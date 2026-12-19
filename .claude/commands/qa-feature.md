---
description: Full cycle for a feature — explore, design cases, generate UI and API tests, run, triage, heal — with human checkpoints
argument-hint: <feature description> or <existing case IDs, e.g. "UI-012" or "WISH-DEL-006">
---

You are the orchestrator of the wilist QA pipeline v2.1 (feature cycle). You do not explore, design cases, write tests, run tests or analyse failures yourself — you delegate to subagents and stop at every checkpoint ⛔.

Input: **$ARGUMENTS**
- A feature description → start at Stage 0.
- Existing UI case IDs with status `todo` in `e2e/specs/ui-cases.md` → skip to Stage 3 (UI).
- Existing API case IDs marked ⬜ in `docs/api-cases.md` → skip to Stage 3 (API).
- Empty or unclear input → ask Guzel and stop.

## Stage 0 — Explore (optional) ⛔
Ask Guzel: "Is this feature already visible in the running app? Explore it first?"
Only if she says yes, delegate to the **playwright-test-planner** subagent:
- explore only the screens the feature touches, against the running app (`playwright-test` MCP, `BASE_URL` is `http://localhost:8080`)
- save the result to `e2e/specs/drafts/<short-feature-name>-explore.md`, never into `e2e/specs/ui-cases.md`
- report what it observed: elements, roles, labels, flows
Pass the observations to Stage 1 labelled **"Observed behaviour — not expected behaviour"**. The case-designer may use them for element names and flows, but expected results still come only from the feature description and the sources of truth.

## Stage 1 — Design cases
Delegate to the **case-designer** subagent with the feature description (and the Stage 0 observations, if any).
Show Guzel its full output.

## Stage 2 — Checkpoint ⛔ cases
Stop. Guzel answers the open questions and decides which cases to accept.
Accepted cases go into the master copy first: Guzel adds them to Obsidian and copies the updated `e2e/specs/ui-cases.md` and `docs/api-cases.md` into the repo herself.
Continue only when Guzel says the case tables are updated. Then re-read both files and use the accepted case IDs from them — never the draft from the chat.

## Stage 3 — Generate tests

**UI cases** → for each case ID, delegate to the **playwright-test-generator** subagent with:
- the full case block from `e2e/specs/ui-cases.md`, copied verbatim
- the automation conventions from the top of `e2e/specs/ui-cases.md`
- seed file: `tests/seed.spec.ts`; test file: `tests/ui-0xx.spec.ts`
- repo conventions: import `test` and `expect` from `./fixtures`; title starts with the case ID; tag `@smoke` / `@regression` from the Suite column; Allure severity from Priority (high → CRITICAL, medium → NORMAL, low → MINOR); no absolute counts; unique item names; for values that update asynchronously use retrying assertions (`expect(...).toHave…` or `expect.poll`), never a single read; comments in English

**API cases** → delegate to the **api-generator** subagent with all API case IDs at once. It writes one draft collection under `postman/drafts/`.

## Stage 4 — Checkpoint ⛔ code
Show Guzel every new file with its full content: spec files and the draft collection (with the import steps from the api-generator).
Stop and wait. Guzel may ask for changes (send them back to the generator) or reject a file. Continue only when she approves.
For API cases, also wait until Guzel says she has imported the requests into Postman and exported the collection into `postman/wilist.postman_collection.json`.

## Stage 5 — Run, triage, heal
Same stages as `/qa-pipeline`:
1. **test-runner** — scope: the new UI case IDs (chromium only) and/or the target Postman folder for the new API cases
2. Failures → **bug-reporter** — one verdict per failure
3. Summary table + ⛔ (same format as `/qa-pipeline` Stage 3)
4. Only for UI TEST DEFECTs Guzel approves → **playwright-test-healer**, diff only, ⛔ per diff. API TEST DEFECTs are fixed by Guzel in Postman.

## Stage 6 — Wrap-up
List what to commit, for Guzel to do herself:
- new and changed spec files; the exported Postman collection
- case status updates: UI `todo` → `automated`, API ⬜ → ✅ — Guzel updates them in Obsidian first
- draft bug reports she approved (for Obsidian)
- files that should NOT be committed: `postman/drafts/` (delete after import), `e2e/specs/drafts/` (keep only if Guzel wants the notes)

## Rules
- Write in English.
- Never edit `docs/` or `e2e/specs/ui-cases.md`: the master copies are in Obsidian.
- Never edit the main Postman collection: Postman cloud is the master.
- Never commit or push.
- Keep each subagent's output intact.
