# Bug reports — wilist

**Project:** GuzKH/wilist-tests (app under test: ppeerr/wilist)
**Last updated:** December 2026
**Author / QA:** Guzel

Reproducible bug reports with severity and priority, API validation, Playwright-based UI findings, root-cause analysis, regression verification and test-quality observations.

## Summary

| ID | Title | Severity | Priority | Status |
|---|---|---|---|---|
| BUG-01 | [UI] Add item form: double-clicking Add item creates a duplicate item | Major | High | Closed |
| BUG-02 | [API] POST /wish-items accepts any string as `webLink` | Minor | Medium | Open |
| BUG-03 | [UI] Item list: a link that isn't a URL opens the app's own page | Minor | Medium | Open |
| BUG-04 | [API] POST /wish-items accepts a JSON body sent as `text/plain` | Minor | Low | Open |
| BUG-05 | [API] POST /wish-items: no length limit on `name`, a 1 MB name is accepted and stored | Major | Medium | Open |
| BUG-06 | [API] POST /wish-items: no request body size limit, a 10 MB body is accepted with 201 | Major | Medium | Open |
| BUG-07 | [API] GET /wish-items: response is missing the `X-Content-Type-Options: nosniff` header | Minor | Low | Open |

## BUG-01: [UI] Add item form: double-clicking Add item creates a duplicate item

- **Severity:** Major
- **Priority:** High
- **Status:** Closed
- **Test case:** UI-015 in [ui-cases.md](../e2e/specs/ui-cases.md)
- **Environment:** `ppeerr/wilist` built from `main`, found on 20.09 by the Playwright e2e test (chromium)

**Preconditions**
- The app is open in the browser

**Steps**
1. Fill Name, for example `Coffee grinder`. Leave Link empty and State as `wanted` (default).
2. Double-click Add item.
3. Look at "Your list".

**Expected result:** one `Coffee grinder` item appears at the top of the list.

**Actual result (before the fix):** two identical `Coffee grinder` items appear. The e2e test failed with "expected 3, received 4" items.

**Attachments**
- Playwright failure of UI-015: expected 3, received 4

**Notes**
- **Root cause:** the button was disabled with `disabled={isPending}`, but `isPending` from `useTransition` only became `true` after the server responded. While the request was in flight, the button stayed clickable.
- **Fix:** `ppeerr/wilist`, branch `fix/duplicate-item-on-double-submit`, merged to `main`.
- **Verification:** UI-015 fails without the fix and passed 5 runs in a row with it. It now runs on every commit as a regression check.

---

## BUG-02: [API] POST /wish-items accepts any string as `webLink`

- **Severity:** Minor
- **Priority:** Medium
- **Status:** Open
- **Test case:** WISH-POST-002 in [api-cases.md](./api-cases.md)
- **Environment:** `ppeerr/wilist` built from `main`, binary run locally on macOS, port 8080

**Preconditions**
- The app is running on `http://localhost:8080`

**Steps**
```bash
curl -i -X POST http://localhost:8080/wish-items \
  -H "Content-Type: application/json" \
  -d '{"name": "purchased item state", "webLink": "not a link", "state": "purchased"}'
```

**Expected result:** `400 Bad Request` (or `422`) with an error saying `webLink` must be a valid URL. The item is not created.

**Actual result:** `201 Created`. The item is stored, and `webLink` in the response is `"not a link"`, exactly as sent.

**Attachments**
- WISH-POST-002 in the Postman collection asserts the current behaviour (201, `webLink` stored unchanged)
- Allure report: https://guzkh.github.io/wilist-tests/ci/

**Notes**
- `PUT /wish-items/{id}` accepts any `webLink` in the same way.
- The UI doesn't validate the field either (BUG-03), so invalid links get in through both the API and the UI.

---

## BUG-03: [UI] Item list: a link that isn't a URL opens the app's own page

- **Severity:** Minor
- **Priority:** Medium
- **Status:** Open
- **Test case:** UI-006 in [ui-cases.md](../e2e/specs/ui-cases.md)
- **Environment:** `ppeerr/wilist` built from `main`, run locally on macOS, Chrome

**Preconditions**
- The app is open in the browser at `http://localhost:8080`

**Steps**
1. Fill Name, for example `Wireless headphones`.
2. Fill Link with a value that isn't a URL, for example `not-a-url`.
3. Leave State as `wanted` (default) and click Add item.
4. In "Your list", click the link of the created `Wireless headphones` item.

**Expected result:** after clicking Add item in step 3, the form shows a validation message under Link (for example, "Enter a valid URL") and the item is not added to the list.

**Actual result:** after step 3, `Wireless headphones` is added without any validation message. In step 4 the link opens a page of the app itself instead of an external site.

**Notes**
- Probably caused by missing validation on both sides (see BUG-02): a value without a scheme is treated by the browser as a relative path.
- Invalid links can also get in through the API (BUG-02). For such items, the list shouldn't render the value as a clickable link.

---

## BUG-04: [API] POST /wish-items accepts a JSON body sent as `text/plain`

- **Severity:** Minor
- **Priority:** Low
- **Status:** Open
- **Test case:** WISH-SEC-001 in [api-cases.md](./api-cases.md) (security draft folder; expected to stay red until fixed)
- **Environment:** `ppeerr/wilist` built from `main`, binary run locally on macOS, port 8080. Re-verified on 18.12.2026

**Preconditions**
- The app is running on `http://localhost:8080`

**Steps**
```bash
curl -i -X POST http://localhost:8080/wish-items \
  -H "Content-Type: text/plain" \
  -d '{"name":"sec-001 text/plain","state":"wanted"}'
```

**Expected result:** `415 Unsupported Media Type`, and the item is not created (WISH-SEC-001).

**Actual result:** `201 Created`. The body is parsed as JSON regardless of the header, and the item is created.
```
HTTP/1.1 201 Created
Content-Type: application/json

{"id":"3","name":"sec-001 text/plain","webLink":"","createdDate":"2026-12-18T21:24:18.464852Z","updatedDate":"2026-12-18T21:24:18.464852Z","state":"wanted"}
```

**Attachments**
- Live curl repro on 18.12.2026, 21:24 UTC (output above)
- WISH-SEC-001 asserts the expected behaviour (415) and fails against the current app. It is not yet in the committed collection (`postman/wilist.postman_collection.json`), which still contains the removed WISH-POST-017 asserting 201
- Newman report / CI run link: to be attached

**Notes**
- Low impact for the current UI, which always sends JSON. Also a CSRF risk: a `text/plain` POST is a "simple request" that skips the CORS preflight. Listed so the API contract can be agreed with the developer.

---

## BUG-05: [API] POST /wish-items: no length limit on `name`, a 1 MB name is accepted and stored

- **Severity:** Major
- **Priority:** Medium
- **Status:** Open
- **Test case:** WISH-SEC-004 in [api-cases.md](./api-cases.md) (security draft folder)
- **Environment:** `ppeerr/wilist` built from `main`, binary run locally on macOS, port 8080. Found on 18.12.2026 by the AI pipeline (`/qa-pipeline api security`)

**Preconditions**
- The app is running on `http://localhost:8080`, `GET /health` returns 200

**Steps** (creates an item if the bug is present; delete it afterwards with `DELETE /wish-items/{id}`)
```bash
python3 -c 'import json; print(json.dumps({"name": "a"*1048576, "state": "wanted"}))' \
| curl -s -o /dev/null -w "%{http_code} %{size_download}\n" \
    -X POST http://localhost:8080/wish-items \
    -H 'Content-Type: application/json' --data-binary @-
```

**Expected result:** `400 Bad Request` or `413 Payload Too Large`. The item is not created (WISH-SEC-004).

**Actual result:** `201 Created`. The response is about 1.05 MB and echoes the full 1 048 576-character name. The item is stored; while it exists, every `GET /wish-items` returns over 1 MB.

**Attachments**
- Local Newman 6.2.2 run, 18.12.2026 23:16 CET, folder "security api tests (draft)": assertion `Status 400 or 413: oversized name is rejected` failed with `expected 201 to be one of [ 400, 413 ]`
- CI run link: not available, the security folder is not in CI yet

**Notes**
- Risk: OWASP API4:2023 Unrestricted Resource Consumption. The store is in memory and there is no auth, so anyone can make the list response grow to megabytes.
- WISH-POST-009 shows that 256-character names are accepted, but no maximum length is defined. The limit needs to be agreed with the developer and then added to the case table.
- Related to BUG-06 (body size limit), but a different check: a field length limit versus a whole-body size limit.

---

## BUG-06: [API] POST /wish-items: no request body size limit, a 10 MB body is accepted with 201

- **Severity:** Major
- **Priority:** Medium
- **Status:** Open
- **Test case:** WISH-SEC-005 in [api-cases.md](./api-cases.md) (security draft folder)
- **Environment:** `ppeerr/wilist` built from `main`, binary run locally on macOS, port 8080. Found on 18.12.2026 by the AI pipeline (`/qa-pipeline api security`)

**Preconditions**
- The app is running on `http://localhost:8080`

**Steps** (creates an item if the bug is present; delete it afterwards)
```bash
python3 -c 'import json; print(json.dumps({"name": "sec-005 oversized body", "state": "wanted", "padding": "x"*10485760}))' \
| curl -i -X POST http://localhost:8080/wish-items \
    -H 'Content-Type: application/json' --data-binary @-
```

**Expected result:** `413 Payload Too Large`. The body is rejected because of its size (WISH-SEC-005).

**Actual result:** `201 Created`, 274 B response, the item is created. The unknown `padding` field is dropped (matches the documented behaviour of ignoring unknown fields), but the ~10 MB body itself is accepted.

**Attachments**
- Local Newman 6.2.2 run, 18.12.2026 23:16 CET: assertion `Status 413: oversized body is rejected` failed with `expected response to have status code 413 but got 201`

**Notes**
- Risk: the server reads an unbounded body before validating it — a memory / CPU exhaustion path with no auth (OWASP API4:2023).
- The maximum body size is not defined anywhere and needs to be agreed with the developer. Only 10 MB was tested.
- In Go such a limit is usually added with `http.MaxBytesReader` (a suggestion, not verified in the app code).
- Related to BUG-05.

---

## BUG-07: [API] GET /wish-items: response is missing the `X-Content-Type-Options: nosniff` header

- **Severity:** Minor
- **Priority:** Low
- **Status:** Open
- **Test case:** WISH-SEC-008 in [api-cases.md](./api-cases.md) (security draft folder)
- **Environment:** `ppeerr/wilist` built from `main`, binary run locally on macOS, port 8080. Found on 18.12.2026 by the AI pipeline (`/qa-pipeline api security`)

**Preconditions**
- The app is running on `http://localhost:8080`

**Steps** (read-only)
```bash
curl -s -D - -o /dev/null http://localhost:8080/wish-items
```

**Expected result:** the response headers include `Content-Type: application/json` and `X-Content-Type-Options: nosniff` (WISH-SEC-008).

**Actual result:** `Content-Type: application/json` is present, `X-Content-Type-Options` is missing.
```
HTTP/1.1 200 OK
Content-Type: application/json
Date: Fri, 18 Dec 2026 22:18:03 GMT
Content-Length: 1029
```

**Attachments**
- Local Newman 6.2.2 run, 18.12.2026 23:16 CET: assertion `X-Content-Type-Options: nosniff` failed with `expected '' to deeply equal 'nosniff'`
- Confirmed with curl twice (22:16:36 and 22:18:03 GMT)

**Notes**
- `Content-Type` is set correctly, so this is a defence-in-depth gap against MIME sniffing, not an exploit.
- Only `GET /wish-items` was checked. Other endpoints and the UI static files are probably the same (no shared header middleware), not verified. Per the OWASP HTTP Headers Cheat Sheet the header should be set on every response.

---
## Open questions about behaviour

Not bugs yet: behaviour that works consistently but should be agreed with the developer. Each one is covered by a test that asserts the current behaviour.

| Behaviour | Test | Question |
|---|---|---|
| PUT is a full replace: an omitted `webLink` is wiped to `""`, a missing `state` is rejected with 400 | WISH-PUT-011, WISH-PUT-002 | Is full replace intended, or should there be a partial update (PATCH)? |
| `"webLink": null` is stored as `""` | WISH-PUT-004 | Fine for the UI, which always sends `""`; is it intended for API clients? |
| Unknown and read-only fields (`id`, `createdDate`, `updatedDate`) in the request body are ignored, including malformed dates | WISH-POST-010 | Should the API return an error instead of ignoring them? |
| An XSS payload in `name` is stored as is | WISH-POST-011 | The API doesn't sanitize input; whether the UI renders it safely is not verified yet (planned with security testing) |
| Any invalid or non-existing `id` (`0`, `-1`, `abc`, a very long number) returns 404 | WISH-GET-ID, WISH-DEL-ID | Should a malformed `id` return 400 instead? |
| Validation errors: 400 or 422 is not defined | negative cases in regression | Which code is the contract? The tests currently accept both |
| Leading and trailing spaces in `name`: trimming is unclear. A whitespace-only name is rejected with 400 | UI-008, WISH-POST-010b | Should the name be trimmed before saving? |

---

## Defects in the tests themselves

Found while building the suite; the app was not affected.

| ID | Title | Status |
|---|---|---|
| TD-01 | UI-007 failed because its second submit landed while Add item was still disabled | Fixed (27.09) |
| TD-02 | Item count read as 0 while the list was still showing "Loading…" | Fixed (27.09) |

**TD-01:** UI-007 submits the same name twice on purpose. After the BUG-01 fix, Add item stays disabled while the first request is in flight, so the second click could be dropped (`expected N, got N-1`). Seen on the `cross-platform.yml` macOS job on 24.09 and reproduced locally on 27.09 (5 failures out of 5 with `--repeat-each=5`). Fixed in `wilist-tests` only: the test now waits for the first item to appear before the second submit and finds the duplicates with `filter({ hasText: name })` instead of their position. 25/25 locally, then green in CI (`8c47e6f`).

**TD-02:** the list loads asynchronously and shows "Loading…" until it is ready; during that time `page.locator('li').count()` returns 0 regardless of the real number of items. It became visible as the shared store grew between runs. Fixed for the whole suite: `e2e/tests/fixtures.ts` provides a `page` fixture that opens `/` and waits for "Loading…" to disappear before every test.
