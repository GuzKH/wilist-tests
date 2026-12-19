# API test cases — wilist

Source of truth for expected API behaviour. Tests: Postman collection `postman/wilist.postman_collection.json`, run in CI via Newman.

**Base URL:** `{{baseUrl}}` — environment variable, `http://localhost:8080` locally (with scheme, no trailing slash).
**Fixtures:** every run creates its own items in Pre-request (`{{fixtureId}}`) and deletes them in Teardown. No pre-seeded data is needed. Details: [postman/FIXTURES.md](../postman/FIXTURES.md).

**Status legend:** ✅ request + tests in Postman · 🟨 manual / other tool · ⬜ not implemented

## Known API behaviour (verified manually)

| Property | Fact | Consequence |
|---|---|---|
| `name` and `state` in PUT | required | **PUT is a full replace, not a partial update.** A body without them fails validation |
| `webLink` | not validated as a URL | Any string is accepted |
| Unknown fields in the body | ignored | Not returned in the response |
| Invalid date format | ignored | Dates are always set by the server |
| `Content-Type` | not checked | The body is parsed with any header — potential defect, the standard would expect 415 |
| `id` in `GET /wish-items/{id}` | the server does not parse id as a number and does not distinguish "invalid format" from "no such item" | **Any id without a match — valid format, invalid format, negative, int64 overflow — always returns 404. There is no separate 400 for id format.** Verified manually on 6 values (`0`, `-1`, `abc`, `^&`, `999999`, `99999999999999999999`) |

Open question: whether the same rule (always 404, never 400) applies to id in PUT and DELETE. Currently assumed by analogy with GET, not verified separately.

---

## 1. Health

| ID | Name | Description | URL | Headers | Body | Expected result | Postman |
|---|---|---|---|---|---|---|---|
| WISH-HLT-001 | Health check | Service is up | `GET /health` | — | — | 200; body not empty | ✅ smoke |
| WISH-HLT-002 | Health — HEAD | Monitoring can use HEAD | `HEAD /health` | — | — | 200, no body | ✅ regression |
| WISH-HLT-003 | Health — POST | Method not supported | `POST /health` | `Content-Type: application/json` | `{}` | 405 + `Allow` header | ✅ regression |

## 2. GET

| ID | Name | Description | URL | Headers | Body | Expected result | Postman |
|---|---|---|---|---|---|---|---|
| WISH-GET-001 | Get all wish-items | Full list + object contract | `GET /wish-items` | — | — | 200; JSON; array is not `null`; every item has all 6 fields, `state` from enum | ✅ smoke |
| WISH-GET-002 | Get by id — existing | Item by existing id (fixture) | `GET /wish-items/{{fixtureId}}` | — | — | 200; same id as the fixture; all 6 fields; valid dates | ✅ smoke |
| WISH-GET-003 | Get by id = 0 | Boundary value | `GET /wish-items/0` | — | — | 404 (see known behaviour) | ✅ merged into WISH-GET-ID |
| WISH-GET-004 | Get by id — symbols | Invalid format | `GET /wish-items/^&` | — | — | 404 | ✅ merged into WISH-GET-ID |
| WISH-GET-005 | Get all — empty database | No items at all | `GET /wish-items` | — | — | 200; `[]`, not `null` | 🟨 needs a clean instance |
| WISH-GET-006 | Get by id — non-existing | Valid format, no item | `GET /wish-items/999999` | — | — | 404 | ✅ merged into WISH-GET-ID |
| WISH-GET-007 | Get by id — letters | Invalid format | `GET /wish-items/abc` | — | — | 404 | ✅ merged into WISH-GET-ID |
| WISH-GET-008a | Get by id — negative | Boundary | `GET /wish-items/-1` | — | — | 404 | ✅ merged into WISH-GET-ID |
| WISH-GET-008b | Get by id — int64 overflow | Overflow is also 404, no separate parsing branch | `GET /wish-items/99999999999999999999` | — | — | 404 | ✅ merged into WISH-GET-ID |
| WISH-GET-009 | Get all — trailing slash | URL normalization | `GET /wish-items/` | — | — | Record the fact: 200 / 301 / 404 (logged to console) | ✅ smoke |

**WISH-GET-ID** replaces GET-003, 004, 006, 007, 008a, 008b as separate requests. It is a loop in the Pre-request Script of one request (`pm.sendRequest` over an array of ids), because uploading data files to Postman Runner is paid-only. All 6 values return **404** (some rows originally expected 400 — the hypothesis was not confirmed).

Newman already runs in CI and supports CSV via `--iteration-data`, so WISH-GET-ID can later move to a real data-driven run with this file:

```
id,expectedCode
0,404
-1,404
abc,404
^&,404
999999,404
99999999999999999999,404
```

## 3. POST

All requests: `Content-Type: application/json` unless stated otherwise.

| ID | Name | Description | URL | Body | Expected result | Postman |
|---|---|---|---|---|---|---|
| WISH-POST-001 | Create — wanted | Valid item | `POST /wish-items` | `{"name":"Power bank","webLink":"https://...","state":"wanted"}` | 201; id from server; fields match; dates = server time, `createdDate` = `updatedDate` | ✅ smoke |
| WISH-POST-002 | Create — purchased + webLink is not a URL | Merged with WISH-POST-020: link is not validated | `POST /wish-items` | `{"name":"purchased item state","webLink":"not a link","state":"purchased"}` | 201; `state = purchased`; `webLink` stored as sent | ✅ smoke |
| WISH-POST-003 | Create — archived | State archived | `POST /wish-items` | `{"name":"archived item state","webLink":"","state":"archived"}` | 201; `state = archived` | ✅ smoke |
| WISH-POST-004 | Create — empty name | Empty string is not allowed | `POST /wish-items` | `{"name":"","state":"wanted"}` | 400; message not empty; item not created | ✅ smoke |
| WISH-POST-005 | Create — invalid state | State outside enum | `POST /wish-items` | `{"name":"wrong item state","state":"test"}` | 400; item not created | ✅ smoke |
| WISH-POST-006 | Create — empty body | No body | `POST /wish-items` | *(empty)* | 400, not 500 | ✅ smoke |
| WISH-POST-007 | Create — state casing | Enum case sensitivity | `POST /wish-items` | `{"name":"case sensitivity check","state":"Wanted"}` | 400; not lowercased | ✅ regression |
| WISH-POST-008 | Create — no name field | Field missing | `POST /wish-items` | `{"state":"wanted"}` | 400 | ✅ smoke |
| WISH-POST-009 | Create — name and webLink of 256 chars | Length boundary (256 × "a") | `POST /wish-items` | `{"name":"aaa…(256)","webLink":"aaa…(256)","state":"wanted"}` | 201 without truncation, or 400; not 500; same for `webLink` | ✅ regression |
| WISH-POST-010 | Create — unicode + read-only fields + unknown field | Merges POST-010, 012, 013, 014: all parts expect 201, checks are independent | `POST /wish-items` | `{"id":"999","name":"<non-Latin text + emoji 🎧>","webLink":"https://example.com","state":"wanted","createdDate":"not-a-date","updatedDate":"2000-01-01T00:00:00Z","foo":"bar"}` | 201; unicode intact; id ≠ 999; dates = server time; invalid date does not break the request; `foo` not in response | ✅ security (draft) |
| WISH-POST-010b | Create — whitespace only | Is there trimming | `POST /wish-items` | `{"name":"   ","state":"wanted"}` | Record the fact: 201 or 400 | ✅ regression |
| WISH-POST-011 | Create — XSS in name | Escaping | `POST /wish-items` | `{"name":"<script>alert(1)</script>","state":"wanted"}` | 201; stored as is. Rendering is checked in Playwright | ✅ security (draft) |
| WISH-POST-015 | Create — malformed JSON | Invalid syntax | `POST /wish-items` | `{"name": "broken"` | 400, not 500 | ✅ regression |
| WISH-POST-016 | Create — array instead of object | Wrong structure | `POST /wish-items` | `[{"name":"array body","state":"wanted"}]` | 400 | ✅ regression |
| WISH-POST-018 | POST to item URL | Creation is allowed only on the collection URL. Catches wildcard routing: 201 = undocumented second way to create | `POST /wish-items/{{fixtureId}}` | `{"name":"post to item url","state":"wanted"}` | 405; item not created | ✅ regression |
| WISH-POST-019 | Create — two identical bodies | Duplicates are allowed | `POST /wish-items` ×2 | `{"name":"duplicate body check","state":"wanted"}` | 201 twice; different ids | ✅ regression |

Merged and removed: **POST-012, 013, 014** → POST-010. **POST-020** → POST-002. **POST-017** (`text/plain` → 201) removed on 18.12: replaced by WISH-SEC-001, which asserts the secure behaviour (415).

## 4. PUT

All bodies below include `name` and `state` — they are required, otherwise the request never reaches the logic under test. All PUT requests on an existing item use the fixture `{{fixtureId}}` created in the folder's Pre-request. Header: `Content-Type: application/json`.

| ID | Name | Description | URL | Body | Expected result | Postman |
|---|---|---|---|---|---|---|
| WISH-PUT-001 | Update — full body, id in body ignored | Merged with WISH-PUT-010 | `PUT /wish-items/{{fixtureId}}` | `{"id":"99","name":"Power bank updated","webLink":"https://example.com/updated","state":"purchased"}` | 200; fields updated; `updatedDate` ≥ `createdDate`; id unchanged; no item 99 created | ✅ smoke |
| WISH-PUT-002 | Update — required field missing | Name only, no state | `PUT /wish-items/{{fixtureId}}` | `{"name":"only name changed"}` | 400; item unchanged | ✅ smoke |
| WISH-PUT-003 | Update — clear webLink explicitly | Empty string in an optional field | `PUT /wish-items/{{fixtureId}}` | `{"name":"weblink cleared","webLink":"","state":"wanted"}` | 200; `webLink = ""`; name and state applied | ✅ regression |
| WISH-PUT-004 | Update — webLink null | Null handling | `PUT /wish-items/{{fixtureId}}` | `{"name":"weblink null","webLink":null,"state":"wanted"}` | 200; null is stored as an empty string; not reachable from the UI — the UI always sends `""` | ✅ regression |
| WISH-PUT-005 | Update — empty object | Body `{}` | `PUT /wish-items/{{fixtureId}}` | `{}` | 400; item not wiped | ✅ regression |
| WISH-PUT-006 | Update — non-existing id | No item; 404 expected by analogy with GET, not verified separately | `PUT /wish-items/999999` | `{"name":"ghost item","webLink":"","state":"wanted"}` | 404; PUT does not create an item | ✅ regression |
| WISH-PUT-007 | Update — no id in URL | Method not supported on the collection | `PUT /wish-items` | `{"name":"no id","webLink":"","state":"wanted"}` | 405 | ✅ regression |
| WISH-PUT-008 | Update — invalid state | Enum validation | `PUT /wish-items/{{fixtureId}}` | `{"name":"invalid state check","webLink":"","state":"test"}` | 400; item not corrupted | ✅ smoke |
| WISH-PUT-009 | Update — idempotency | Two identical PUTs in a row | `PUT /wish-items/{{fixtureId}}` ×2 | `{"name":"idempotency check","webLink":"https://example.com","state":"wanted"}` | 200 both times; identical data; `createdDate` unchanged | ✅ regression |
| WISH-PUT-011 | Update — full replace wipes an omitted field | Follows from name/state being required | `PUT /wish-items/{{fixtureId}}` | `{"name":"full replace check","state":"wanted"}` | 200; `webLink` wiped to `""` — confirms full-replace semantics | ✅ regression |

Merged and removed: **PUT-010** → PUT-001.

## 5. DELETE

| ID | Name | Description | URL | Body | Expected result | Postman |
|---|---|---|---|---|---|---|
| WISH-DEL-001 | Delete existing item | Delete by existing id (fixture) | `DELETE /wish-items/{{fixtureId}}` | — | 204; empty body | ✅ smoke |
| WISH-DEL-002 | Delete — consequences | Item is really gone | `DELETE` → `GET /wish-items/{{fixtureId}}` | — | 204, then 404 | 🟨 covered by DEL-003 and DEL-006 |
| WISH-DEL-003 | Delete — repeated delete | Idempotency: deletes its own fixture twice in one request (first DELETE in Pre-request); does not depend on DEL-001 | `DELETE /wish-items/{{fixtureId}}` | — | 404, not 204 | ✅ regression |
| WISH-DEL-004 | Delete — non-existing id | No item; 404 expected by analogy with GET, not verified separately | `DELETE /wish-items/999999` | — | 404 | ✅ merged into WISH-DEL-ID |
| WISH-DEL-005 | Delete — no id | Method not supported on the collection | `DELETE /wish-items` | — | 405; list not empty | ✅ smoke |
| WISH-DEL-006 | Delete — with body | Body in DELETE (`Content-Type: application/json`) is ignored; a follow-up GET confirms the item is gone | `DELETE /wish-items/{{fixtureId}}` | `{"name":"test"}` | 204; empty body; follow-up GET returns 404 | ✅ regression (generated by the AI pipeline, 19.12) |

## 6. Common

| ID | Name | Description | Scope | Expected result | Postman |
|---|---|---|---|---|---|
| WISH-CMN-001 | Unsupported methods | Endpoint × method matrix | all endpoints | 405 + `Allow` | 🟨 partly: HLT-003, POST-018, PUT-007, DEL-005 |
| WISH-CMN-002 | Response schema | Object contract | `GET /wish-items`, `/wish-items/{{fixtureId}}` | Fields, types, RFC3339, unique ids | 🟨 inside GET-001 and GET-002 |
| WISH-CMN-003 | Concurrent changes | Race conditions | two PUTs / PUT + DELETE | No 500 and no data corruption | ⬜ needs a load tool |

---

## 6a. Security (draft)

Postman folder **security api tests (draft)**, placed above Teardown. Based on OWASP API Security Top 10 (2023), OWASP Top 10:2025 and the OWASP REST Security Cheat Sheet.

**Status:** most cases are expected to be red. They record real gaps in the current API (no 415, no size limits, no `nosniff`), not missing auth. They turn green only after fixes in the API. Auth-dependent cases (BOLA, broken authentication, BFLA) are out of scope until wilist has users and tokens.

**No folder-level scripts.** Each request has its own "No server error (5xx)" check and registers created ids in `createdIds` for Teardown. Only SEC-003 creates its own fixture (in Pre-request).

| ID | Name | Risk / source | URL | Headers | Body | Expected result | Postman |
|---|---|---|---|---|---|---|---|
| WISH-SEC-001 | Reject text/plain Content-Type | CSRF via "simple request" — REST Security Cheat Sheet; FastAPI CVE-2021-32677 | `POST /wish-items` | `Content-Type: text/plain` | `{"name":"sec-001 text/plain","state":"wanted"}` | 415; item not created | ✅ security (draft) |
| WISH-SEC-002 | CORS preflight from foreign origin | CORS policy — REST Security Cheat Sheet | `OPTIONS /wish-items` | `Origin: https://evil.example`, `Access-Control-Request-Method: DELETE` | — | `Access-Control-Allow-Origin` absent, or neither `*` nor the foreign origin | ✅ security (draft) |
| WISH-SEC-003 | Dates from body ignored on PUT | Mass assignment — API3:2023 BOPLA | `PUT /wish-items/{id}` | `Content-Type: application/json` | `{"name":"...","state":"wanted","createdDate":"2000-01-01T00:00:00Z","updatedDate":"2000-01-01T00:00:00Z"}` | 200; `createdDate` unchanged; `updatedDate` set by server | ✅ security (draft) |
| WISH-SEC-004 | 1 MB name | Field size limit — API4:2023 | `POST /wish-items` | `Content-Type: application/json` | name = 1 048 576 × "a" (generated in Pre-request) | 400 or 413; item not created | ✅ security (draft) |
| WISH-SEC-005 | 10 MB request body | Body size limit — API4:2023 | `POST /wish-items` | `Content-Type: application/json` | valid item + unknown field `padding` of 10 MB | 413 | ✅ security (draft) |
| WISH-SEC-006 | Wrong field type, no internals in error | Error handling — A10:2025 | `POST /wish-items` | `Content-Type: application/json` | `{"name":123,"state":"wanted"}` | 400; body has no `Go struct`, `cannot unmarshal`, `panic`, `goroutine`, `*.go:line` | ✅ security (draft) |
| WISH-SEC-007 | Unsupported methods | Attack surface — REST Security Cheat Sheet | `PATCH /wish-items/{id}` + Pre-request: `TRACE` on both endpoints, `PATCH /wish-items` | — | — | 405 for every combination | ✅ security (draft) |
| WISH-SEC-008 | Security response headers | Content sniffing — REST / HTTP Headers Cheat Sheets | `GET /wish-items` | — | — | `Content-Type: application/json`; `X-Content-Type-Options: nosniff` | ✅ security (draft) |
| WISH-SEC-009 | Go debug endpoints not exposed | Improper inventory — API9:2023 | `GET /debug/pprof/` + `GET /debug/vars` | — | — | No pprof / expvar content (content is checked, not status — SPA fallback may return 200) | ✅ security (draft) |
| WISH-SEC-010 | UI source maps not served | Improper inventory — API9:2023 | `GET /` → each `<bundle>.js.map` | — | — | No `.map` file served | ✅ security (draft) |

Also in this folder: **WISH-POST-010** (read-only and unknown fields ignored — mass assignment) and **WISH-POST-011** (XSS payload stored as is).

**CI:** before the collection with this folder is exported into `postman/`, the Newman step in `ci.yml` must be limited to the smoke / regression / id validation folders, otherwise `api-tests` turns red on every push.

**Sources:**
- [OWASP API Security Top 10 – 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10)
- [API3:2023 Broken Object Property Level Authorization](https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/)
- [API4:2023 Unrestricted Resource Consumption](https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/)
- [OWASP REST Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
- [OWASP HTTP Headers Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html)
- [FastAPI CSRF advisory, CVE-2021-32677](https://github.com/advisories/GHSA-8h2j-cgx8-6xv7)

## 7. Collection structure

```
smoke
  HLT-001, GET-001, GET-002, GET-009,
  POST-001, POST-002, POST-003, POST-004, POST-005, POST-006, POST-008,
  PUT-001, PUT-002, PUT-008,
  DEL-001, DEL-005

regression
  HLT-002, HLT-003, POST-007, POST-009, POST-010b,
  POST-015, POST-016, POST-018, POST-019,
  PUT-003, PUT-004, PUT-005, PUT-006, PUT-007, PUT-009, PUT-011,
  DEL-003, DEL-006

id validation (data-driven)
  WISH-GET-ID — replaces GET-003, 004, 006, 007, 008a, 008b
  WISH-DEL-ID — same id loop with DELETE; replaces DEL-004

security api tests (draft) — not part of the regular run
  SEC-001 … SEC-010, POST-010, POST-011

Teardown — cleanup fixtures — always last
```

16 requests in smoke, 18 in regression, 2 in id validation, 12 in security (draft). Folder order does not matter: each folder creates its own fixtures.

**CI runs only** `smoke`, `regression`, `id validation (data-driven)` and `Teardown — cleanup fixtures` (`--folder` flags in `ci.yml`). The security draft folder does not run in CI.

## 8. Open items

- The rule "id without a match → always 404" is confirmed only for GET. Verify for PUT-006 and DEL-004.
- Data-driven candidates: the three states in POST-001..003, name lengths in POST-009, WISH-GET-ID via Newman `--iteration-data`.
- Not implemented: CMN-003, GET-005 (needs a clean instance).
- Security: first run on 18.12.2026 — SEC-001 fails (BUG-04), SEC-004 fails (BUG-05), SEC-005 fails (BUG-06), SEC-008 fails (BUG-07); the other cases pass.
- POST-010 and POST-011 in the security folder have no per-request 5xx check and do not register their items for Teardown.
