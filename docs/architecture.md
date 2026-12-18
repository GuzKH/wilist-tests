# Architecture — wilist-tests

How the app under test, the test suites and CI fit together. Details: [CI](../.github/workflows/ci_readme.md), [Docker](../DOCKER.md), [Postman fixtures](../postman/FIXTURES.md).

```mermaid
flowchart TB
    subgraph APP["ppeerr/wilist — app under test (private)"]
        A["Go API + React UI<br/>go:embed"]
    end

    subgraph TESTS["GuzKH/wilist-tests — tests (public)"]
        PM["postman/<br/>collection + environment"]
        PW["e2e/<br/>Playwright + TypeScript<br/>@smoke / @regression"]
        DOCS["docs/ + e2e/specs/<br/>case tables, bug reports"]
        CI["ci.yml<br/>push / PR to main, nightly, manual"]
        XP["cross-platform.yml<br/>manual only"]
        DC["docker-compose.yml<br/>app + e2e locally"]
    end

    CI -->|"checkout via secret PPEERR_PAT"| APP
    XP -->|"checkout via secret PPEERR_PAT"| APP

    CI --> J1["api-tests<br/>build + start app on :8081<br/>Newman"]
    CI --> J2["e2e-ui-tests<br/>build + start app on :8081<br/>Playwright, chromium"]
    J1 --> J3["allure-report<br/>one combined report"]
    J2 --> J3
    J3 --> GP["GitHub Pages<br/>/ci/ (from main)"]

    XP --> M["matrix: ubuntu × chromium/webkit/firefox,<br/>macOS × chromium, Windows × chromium"]
    M --> R["allure-reports<br/>one report per OS + browser"]
    R --> GP2["GitHub Pages<br/>/cross-platform/ (from main)"]

    DC -.local runs.-> A

    classDef app fill:#e8f4ff,stroke:#4a90d9,color:#1a1a1a;
    classDef tests fill:#fff4e6,stroke:#e0954f,color:#1a1a1a;
    classDef job fill:#eafaf1,stroke:#3fae6a,color:#1a1a1a;

    class A app;
    class PM,PW,DOCS,CI,XP,DC tests;
    class J1,J2,J3,GP,M,R,GP2 job;
```

## Key points

- **Two repositories.** The app lives in the private `ppeerr/wilist`; this repo holds only tests, CI and documentation. CI checks the app out with a personal access token stored as the `PPEERR_PAT` secret.
- **No shared binary.** Each test job builds and starts the app itself (composite action `.github/actions/build-and-start-wilist`), because artifacts of a public repo are downloadable by anyone and the app is private.
- **Ports.** CI runs the app on `:8081`; a local Postman instance uses `:8080`.
- **In-memory storage.** Every app start is a fresh state with a few default items. Tests create and clean up their own data.
- **Quality gate.** `main` is protected: changes go in only via pull request, and `api-tests` and `e2e-ui-tests` must be green.
- **Reports.** Allure reports from `main` are published to https://guzkh.github.io/wilist-tests/.
