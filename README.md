# wilist-tests

QA setup for **wilist**, a small wishlist web app (Go API + React UI): API and UI test suites, CI with published Allure reports, and a human-in-the-loop AI agent pipeline that designs test cases, generates tests, runs them, and triages failures.

The app lives in a separate private repository; this repo contains only tests, CI, and test documentation.

**Test reports:** https://guzkh.github.io/wilist-tests/

## At a glance

| Area | What's here |
|---|---|
| API tests | Postman + Newman: smoke (16), regression (18), data-driven id validation; self-contained fixtures with automatic cleanup |
| Security | Draft suite of 12 checks based on the OWASP API Security Top 10 (2023) |
| UI tests | Playwright + TypeScript: 18 of 20 UI cases automated, `@smoke` / `@regression` tags |
| CI | GitHub Actions: parallel API and UI jobs as required PR checks, nightly run, combined Allure report on GitHub Pages |
| Cross-platform | Manual workflow: Ubuntu, macOS, Windows × Chromium, WebKit, Firefox |
| Docs | Case tables (source of truth), bug reports, architecture, CI and AI agents guides |
| AI pipeline | 7 Claude Code subagents + 2 orchestrators, with a human checkpoint after every stage |

## Structure

- `postman/` — API tests: collection and environment; fixtures explained in [postman/FIXTURES.md](./postman/FIXTURES.md)
- `e2e/` — UI tests: Playwright + TypeScript
  - `e2e/specs/ui-cases.md` — UI case table
- `docs/` — test documentation:
  - [api-cases.md](./docs/api-cases.md) — API case table and known API behaviour
  - [bug-reports.md](./docs/bug-reports.md) — bug reports, open questions, test defects
  - [architecture.md](./docs/architecture.md) — how the app, tests and CI fit together
  - [ai-agents-guide.md](./docs/ai-agents-guide.md) — the AI agent pipeline
- `.claude/` — AI agents (`agents/`) and orchestrator commands (`commands/`); rules in [CLAUDE.md](./CLAUDE.md)
- `.mcp.json` — Playwright test server used by the Playwright agents
- `docker-compose.yml` — app + e2e suite in containers, see [DOCKER.md](./DOCKER.md)
- `.github/workflows/ci.yml` — per-commit CI; `cross-platform.yml` — manual OS/browser matrix; both explained in [ci_readme.md](./.github/workflows/ci_readme.md)

## Prerequisites

The `wilist` app must be running before any test run (unless you use Docker Compose). Locally it runs on `http://localhost:8080`; CI starts it on `:8081`.

## Running API tests

In Postman: import `postman/wilist.postman_collection.json` and `postman/wilist.postman_environment.json`, select the `wilist local` environment and run the collection.

With Newman (same folders as CI):

    npx newman run postman/wilist.postman_collection.json \
      -e postman/wilist.postman_environment.json \
      --env-var baseUrl=http://localhost:8080 \
      --folder "smoke" --folder "regression" \
      --folder "id validation (data-driven)" \
      --folder "Teardown — cleanup fixtures"

The `security api tests (draft)` folder is not part of CI: most of its checks fail on purpose and are documented as bugs.

## Running UI tests

    cd e2e
    npm install
    BASE_URL=http://localhost:8080 npx playwright test --project=chromium

All specs import `test` / `expect` from `./fixtures`: a shared fixture waits for the item list to finish loading before each test.

## AI agent pipeline

Agents run in Claude Code opened on this repo. Two commands:

- `/qa-pipeline <scope>` — daily run: runs tests, triages each failure (product bug/test defect/infrastructure / known), drafts bug reports, and sends approved UI test defects to the healer
- `/qa-feature <feature or case IDs>` — full cycle: designs test cases from a feature description, generates UI (Playwright) and API (Postman) tests, runs them, triages and heals

Every stage stops for human review. Expected results come only from the case tables in `docs/` and `e2e/specs/`, never from the current app behaviour, and agents never commit.

First results: 3 new security bugs found in one run (BUG-05..07), and two tests generated end-to-end and reviewed (UI-012, WISH-DEL-006), green in CI.

Details: [docs/ai-agents-guide.md](./docs/ai-agents-guide.md).

## CI and reports

Main CI report (API + UI, published from `main` after every run): https://guzkh.github.io/wilist-tests/ci/
- results of both suites in one place
- **Trend** — previous runs, to see when a test started failing
- **Environment** — app commit, test commit and trigger
- **Executors** — link back to the CI run
- **Categories** — failures grouped by cause

Cross-platform reports (one per OS + browser, after manual runs): https://guzkh.github.io/wilist-tests/cross-platform/

`main` is protected: changes go in only through pull requests, and both `api-tests` and `e2e-ui-tests` must pass. Reports from pull requests are available as workflow artifacts.

## Test documentation

The documents in `docs/` and `e2e/specs/ui-cases.md` are copies; the master versions are kept in the author's Obsidian vault and copied here after each change.
