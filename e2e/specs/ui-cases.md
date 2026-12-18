# wilist UI — test cases

Source of truth for expected UI behaviour. Tests: `e2e/tests/ui-*.spec.ts` (Playwright + TypeScript). This file is also the input for the Playwright planner and generator agents.

App: React UI at `/`, served on `http://localhost:8081` for Playwright runs. Storage is in-memory — data lives only while the process runs.

## Automation conventions

The rules below apply to all cases during test generation.

1. The app starts with pre-seeded items and the store is in-memory and shared across the whole run, so items created by previous tests remain in the list. Never assume an empty list and never assert absolute counts: capture the current count before the action and compare after. The list loads asynchronously and shows "Loading…" until it is ready — the shared `page` fixture in `e2e/tests/fixtures.ts` opens `/` and waits for "Loading…" to disappear before every test. Import `test` and `expect` from `./fixtures`, not from `@playwright/test`.
2. In negative cases, assert the reason for rejection first (message, error, field state), then assert that the item count is unchanged.
3. Native browser validation is verified through the field's validity flag, not the message text: the text depends on the browser and locale.
4. Item names must be unique within a run: append a timestamp or a similar unique suffix. The store persists between local runs, so fixed names produce indistinguishable duplicates.
5. When an expectation is about an exact string value (trimming, casing, formatting), compare the full text, not a substring.
6. Scope form locators to the form container: a State dropdown also exists in every list row, otherwise Playwright hits a strict mode violation.
7. Find list items by name (`filter({ hasText: name })`), not by position, when several items may have close `createdDate` values.

**Common assertion for every list-related case:** a newly created item always appears at the top of "Your list"; changing an item's state and removing an item do not reorder the remaining items.

**KNOWN BUG marker:** a bullet marked `KNOWN BUG` describes current broken behaviour, not a requirement. Do not generate assertions that lock this behaviour in.

## Case index

| ID | Scenario | Suite | Priority | Status | Playwright |
|---|---|---|---|---|---|
| UI-000 | Default state of the add form | smoke | high | automated | `ui-000.spec.ts` |
| UI-001 | Create item with Name only | smoke | high | automated | `ui-001.spec.ts` |
| UI-002 | Create item with Name + Link | regression | high | automated | `ui-002.spec.ts` |
| UI-003 | Submit with empty Name | regression | high | automated | `ui-003.spec.ts` |
| UI-004 | Name containing only whitespace | regression | medium | automated | `ui-004.spec.ts` |
| UI-005 | Long values and special characters | regression | low | automated | `ui-005.spec.ts` |
| UI-006 | Link is not a valid URL | regression | medium | automated | `ui-006.spec.ts` |
| UI-007 | Two items with the same Name | regression | low | automated | `ui-007.spec.ts` |
| UI-008 | Leading and trailing spaces in Name | regression | medium | automated | `ui-008.spec.ts` |
| UI-010 | List survives a page reload | regression | high | automated | `ui-010.spec.ts` |
| UI-011 | Empty state of the list | regression | medium | todo | — |
| UI-012 | Item counter in the list | smoke | high | todo | — |
| UI-013 | Item ordering in the list | regression | high | automated | `ui-013.spec.ts` |
| UI-014 | Enter in the Name field submits the form | regression | medium | automated | `ui-014.spec.ts` |
| UI-015 | Double click on Add item | regression | medium | automated | `ui-015.spec.ts` |
| UI-020 | Active state transitions (wanted ↔ purchased) | smoke | high | automated | `ui-020.spec.ts` |
| UI-021 | Editing the Name of an existing item | regression | high | automated | `ui-021.spec.ts` |
| UI-022 | Archived state transitions | regression | high | automated | `ui-022.spec.ts` |
| UI-030 | Remove an item | smoke | high | automated | `ui-030.spec.ts` |
| UI-031 | Remove the last item | regression | medium | todo | — |

17 of 20 automated. Not automated yet: UI-011, UI-012, UI-031.

Besides the cases, `e2e/tests/` contains `seed.spec.ts` (data setup for the planner agent), `smoke.spec.ts` (UI opens + `/health` returns 200) and `fixtures.ts` (shared `page` fixture).

---

## UI-000 — Default state of the add form

**Precondition:** the app is open at `/`

**Steps**
1. Open the app at `/`

**Expected**
- The add form is displayed with two text fields (Name, Link), a State dropdown and an Add item button
- The State dropdown defaults to `wanted`
- Name and Link are empty by default
- Placeholders — Name: `Mechanical keyboard`, Link: `https://…` (a single ellipsis character, not three dots)
- Above the form there are three separate text elements, not one line: `wilist` / `Things you want, in one place.` / `Add links, track what you still want, and archive the rest.`
- Below the form there is the list of created items, titled "Your list"

**Automation notes**
- Find `wilist` with `exact: true` or by heading role, otherwise it matches as a substring

## UI-001 — Create item with Name only

**Precondition:** the app is open at `/`

**Steps**
1. Fill Name with a unique value
2. Click Add item

**Expected**
- The new item appears first in "Your list" with the entered name
- Its state is `wanted`, and the state can be changed
- A clickable Remove button is displayed for the item
- Link shows the text `No link`; it is not a link element
- The Name field is cleared in the add form after submission

## UI-002 — Create item with Name + Link

**Steps**
1. Fill Name with a unique value
2. Fill Link with a valid URL
3. Click Add item

**Expected**
- The new item appears first in "Your list" with the entered name
- Its state is `wanted`
- The entered Link is rendered as a link
- The link `href` exactly matches the entered URL

## UI-003 — Submit with empty Name

**Steps**
1. Capture the current item count in "Your list"
2. Leave Name empty
3. Fill Link with `https://test.com`
4. Click Add item

**Expected**
- The Name field fails native browser validation because it is required
- The item is not created and the list count is unchanged

## UI-004 — Name containing only whitespace

**Steps**
1. Capture the current item count in "Your list"
2. Fill Name with spaces only
3. Click Add item

**Expected**
- Submission is rejected with the exact error `name is required`, shown in a red error block below the form
- No new item is created and the list count is unchanged

## UI-005 — Long values and special characters

**Steps**
1. Fill Name with `!@#$%^&45678ERTYUIO. &*()FGHJKL VBNM<45678-<unique>`
2. Fill Link with a long URL (200+ characters)
3. Click Add item

**Expected**
- The item is created with the exact entered Name
- The long URL is rendered as a link and its `href` exactly matches the entered URL
- The layout does not break: the long link stays inside the list container

## UI-006 — Link is not a valid URL

**Steps**
1. Fill Name with a unique value, fill Link with `not-a-url`
2. Click Add item

**Expected**
- The item is created
- KNOWN BUG: the client performs no URL validation on Link (see BUG-03 in `docs/bug-reports.md`)
- KNOWN BUG: the rendered link resolves to the app's own page instead of an external URL

## UI-007 — Two items with the same Name

**Steps**
1. Fill Name with a unique value, click Add item
2. Wait until the first item is rendered
3. Fill Name with the same value again, click Add item

**Expected**
- Two items with the same Name can be created (uniqueness is by id, not by name)
- The list count increases by exactly 2
- Both new items appear separately at the top of the list

## UI-008 — Leading and trailing spaces in Name

Difference from UI-004: there the value is whitespace only; here it is a valid value padded with spaces.

**Steps**
1. Fill Name with a value surrounded by spaces, e.g. `  test-<unique>  `
2. Click Add item

**Expected**
- Leading and trailing whitespace in Name is removed
- The new item displays the trimmed value exactly

## UI-010 — List survives a page reload

**Note:** storage is in-memory; data persists only while the process keeps running.

**Steps**
1. Create an item
2. Reload the page

**Expected**
- The created item is present before the reload
- After the reload, the item is still present with the same Name

## UI-011 — Empty state of the list

**Precondition:** a running process with no items

**Expected**
- The list is empty
- The UI shows a clear empty state, not an error: `No wish items yet. Add your first one above.`

**Automation note:** the shared instance always has items, so this case needs a separate clean app instance.

## UI-012 — Item counter in the list

**Steps**
1. Capture the current counter value
2. Add an item
3. Add a second item
4. Remove one item with Remove

**Expected**
- After each add, the counter increases by 1
- After Remove, the counter decreases by 1
- The counter always matches the actual number of rows in "Your list"
- All items are counted regardless of state (`wanted`, `purchased`, `archived`)

## UI-013 — Item ordering in the list

**Steps**
1. Create three items in a row with distinguishable unique names (A, B, C)
2. Change the state of the middle item
3. Remove the middle item

**Expected**
- Items are inserted at the top of the list: creating A → B → C results in C → B → A
- Existing items remain below newly created items
- Changing the state does not change the order
- Removing an item does not change the order of the remaining items

## UI-014 — Enter in the Name field submits the form

**Steps**
1. Fill Name with a unique value
2. Press Enter without clicking Add item

**Expected**
- Pressing Enter in Name submits the form
- Exactly one new item is created and appears first with the entered Name
- The Name field is cleared

## UI-015 — Double click on Add item

**Steps**
1. Capture the current item count in "Your list"
2. Fill Name with a unique value
3. Click Add item twice in rapid succession

**Expected**
- Exactly one item is created: the count increases by 1 relative to step 1
- The counter next to "Your list" matches the number of rows

**Found defect (BUG-01, fixed):** a double click used to create two identical items. Details in `docs/bug-reports.md`.

## UI-020 — Active state transitions (wanted ↔ purchased)

**Steps**
1. Create an item with state `wanted` and change it to `purchased`
2. Create an item directly with state `purchased` and change it back to `wanted`
3. Reload the page

**Expected**
- An item can be created with `wanted` and with `purchased` state
- An item can move from `wanted` to `purchased` and from `purchased` back to `wanted`
- State changes persist after the page reload

## UI-021 — Editing the Name of an existing item

**Steps**
1. Click the name of an existing item in the list

**Expected**
- The Name is displayed as non-editable text
- Clicking it does not turn it into an editable control
- The Name remains unchanged

## UI-022 — Archived state transitions

**Steps**
1. Capture the current item count in "Your list"
2. Change the state of a `wanted` item to `archived`
3. Change the state of a `purchased` item to `archived`
4. Reload the page

**Expected**
- An item can move from `wanted` to `archived` and from `purchased` to `archived`
- Archiving does not remove or hide the item from the list
- Archived items are included in the counter
- The archived state persists after the reload
- The order of the other items does not change

## UI-030 — Remove an item

**Steps**
1. Capture the current item count in "Your list"
2. Create two items
3. Click Remove on one of them

**Expected**
- The selected item is removed from the list
- The other item stays in the list
- The counter decreases by exactly 1 after the removal
- The order of the remaining items does not change

## UI-031 — Remove the last item

**Expected**
- The list switches to the empty state (see UI-011)

**Automation note:** needs a clean app instance, same as UI-011.
