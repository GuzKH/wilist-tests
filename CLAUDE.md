# CLAUDE.md — wilist-tests

## What this repo is
Test suite for **wilist** — a small wishlist web app (Go API + React UI).
- App under test lives in a separate repo: `ppeerr/wilist` (local: `~/projects/wilist`).
- This repo (`GuzKH/wilist-tests`) contains ONLY tests, CI and test documentation.

## Repo structure
- `postman/` — Postman collection + environment, run via Newman (API tests)
- `e2e/` — Playwright + TypeScript (UI tests), tags `@smoke` / `@regression`
- `e2e/specs/ui-cases.md` — UI case table (source of truth for UI tests)
- `docs/` — test plan, retrospective, bug reports (TODO: check actual paths)
- `.github/workflows/ci.yml` — CI: api-tests, e2e-ui-tests, allure-report

## App under test
- API on :8080 — `GET /health`, CRUD on `/wish-items`
  (fields: `name` required, `webLink`, `state` = wanted | purchased | archived)
- Storage is in-memory: every app restart = empty database
- The app is started separately (manually or in CI), NOT from Playwright config

## Hard rules
1. Never modify anything in `ppeerr/wilist`. All testing work stays in this repo.
2. Never commit or push. Prepare changes; Guzel reviews, commits and pushes herself.
3. Expected results come from the case tables, NOT from current app behavior.
   If the app behaves differently from the table — that is a potential bug, report it, do not "fix" the test.
4. Do not invent new test cases or restructure folders unless explicitly asked.
5. All files and code comments in English. Every script must have clear comments.
6. After any change, report: what changed — in which file — at what path.

## Bug report format
Title with [UI]/[API] + where and what is wrong → Severity → Priority →
Linked case → Preconditions → Steps (for API: curl) → Expected → Actual →
Logs/artifacts → Notes
