## Summary
KT-3 test cases: 22 designed (6 UNIT, 6 API, 2 INTG, 8 E2E) | P0: 14, P1: 8 | All 8 TRs covered | No seed-task deletions (RULE-01)

> Resolved during design: `lib/store.ts` seeds **all five** SEED_TASKS (t1–t5) for **any** user on first read (FLAG-03 resolved: user1 also gets t1–t5; the `assignee` field varies per task, not per user). FLAG-01: DOM text of the priority badge is lowercase (`low|medium|high`); tests assert case-insensitively. FLAG-02: count text is `"{N} tasks total"`.

Common setup: `KV_REST_API_URL=undefined` to force in-memory store [RULE-02]; tokens obtained via `store.generateToken` / login, no expiry waits [RULE-03]; `findUser` not awaited [RULE-04]; assertions per user namespace [RULE-05]. Reset `globalThis.__kata_tasks_map` / `__kata_tokens` between unit tests.

---

## Unit (lib/store.ts)

### TC-UNIT-KT3-001: getAllTasks seeds five tasks on first read
**Type**: Unit
**Priority**: P0
**Requirement**: TR-02
**Preconditions**: In-memory mode; `globalThis.__kata_tasks_map` cleared
**Steps**:
1. Call `store.getAllTasks("admin")`
**Expected Result**: Returns array of length 5 with ids exactly t1, t2, t3, t4, t5
**Notes**: Read-only; no delete [RULE-01]

### TC-UNIT-KT3-002: Every seeded task has the full Task contract
**Type**: Unit
**Priority**: P0
**Requirement**: TR-07
**Preconditions**: As above
**Steps**:
1. `store.getAllTasks("admin")`
2. Inspect each task
**Expected Result**: Each has string id, title, description, assignee; status ∈ {todo, in-progress, done}; priority ∈ {low, medium, high}; createdAt/updatedAt match `/^\d{4}-\d{2}-\d{2}T/`

### TC-UNIT-KT3-003: Seeding is per-user namespace
**Type**: Unit
**Priority**: P1
**Requirement**: TR-02
**Preconditions**: As above
**Steps**:
1. Create a task via `store.createTask("admin", {...})`
2. `store.getAllTasks("user1")`
**Expected Result**: user1 returns exactly 5 seed tasks and does not contain the admin-created task [RULE-05]
**Notes**: Creates its own task; deletes only that UUID if cleanup is needed

### TC-UNIT-KT3-004: validateToken returns username for valid token
**Type**: Unit
**Priority**: P0
**Requirement**: TR-08
**Preconditions**: In-memory mode
**Steps**:
1. `token = await store.generateToken("admin")`
2. `await store.validateToken(token)`
**Expected Result**: Resolves to `"admin"`

### TC-UNIT-KT3-005: validateToken returns null for unknown, empty, and invalidated tokens
**Type**: Unit
**Priority**: P0
**Requirement**: TR-08
**Preconditions**: In-memory mode
**Steps**:
1. `validateToken("not-a-real-token")`, `validateToken("")`
2. Generate token, `invalidateToken(token)`, then `validateToken(token)`
**Expected Result**: All three resolve to `null`

### TC-UNIT-KT3-006: getAllTasks with unmatched status filter returns empty array
**Type**: Unit
**Priority**: P1
**Requirement**: TR-06
**Preconditions**: In-memory mode, fresh user
**Steps**:
1. `store.getAllTasks("admin", "INVALID")`
**Expected Result**: Returns `[]` (documented behavior; not an error)

---

## API (GET /api/tasks)

### TC-API-KT3-001: Authenticated GET returns 200 and at least 5 tasks
**Type**: API
**Priority**: P0
**Requirement**: TR-06
**Preconditions**: Login as admin; token captured
**Steps**:
1. `GET /api/tasks` with `Authorization: Bearer <token>`
**Expected Result**: HTTP 200; body `data` is an array with length >= 5; ids t1–t5 present
**API endpoint**: `GET /api/tasks`

### TC-API-KT3-002: Each task has all eight fields with valid types/enums
**Type**: API
**Priority**: P0
**Requirement**: TR-07
**Preconditions**: As API-001
**Steps**:
1. `GET /api/tasks`
2. Validate every element of `data`
**Expected Result**: Keys id, title, description, status, priority, assignee, createdAt, updatedAt all present; status and priority within enums; timestamps ISO-shaped (shape only, not exact values)
**API endpoint**: `GET /api/tasks`

### TC-API-KT3-003: No Authorization header returns 401
**Type**: API
**Priority**: P0
**Requirement**: TR-08
**Preconditions**: None
**Steps**:
1. `GET /api/tasks` with no Authorization header
**Expected Result**: HTTP 401; body equals `{ "error": "Unauthorized" }`; no `data` key
**API endpoint**: `GET /api/tasks`

### TC-API-KT3-004: Malformed or invalid credentials return 401
**Type**: API
**Priority**: P0
**Requirement**: TR-08
**Preconditions**: None
**Steps**:
1. Send `Authorization: Bearer not-a-real-token`
2. Send `Authorization: token abc123`
3. Send `Authorization: Bearer ` (empty)
**Expected Result**: Each returns 401 with `error: "Unauthorized"`
**API endpoint**: `GET /api/tasks`

### TC-API-KT3-005: Token is rejected after logout
**Type**: API
**Priority**: P0
**Requirement**: TR-08
**Preconditions**: Login as admin
**Steps**:
1. `POST /api/auth/logout` with the token
2. `GET /api/tasks` with the same token
**Expected Result**: Second call returns 401 "Unauthorized"
**API endpoint**: `GET /api/tasks`

### TC-API-KT3-006: Unknown query param is ignored; second user sees own seeded list
**Type**: API
**Priority**: P1
**Requirement**: TR-06
**Preconditions**: Login as user1
**Steps**:
1. `GET /api/tasks?foo=bar` as user1
**Expected Result**: HTTP 200; `data.length >= 5`; contains t1–t5 (user1 namespace seeded) [RULE-05]
**API endpoint**: `GET /api/tasks?foo=bar`

---

## Integration (route handler, in-memory store)

### TC-INTG-KT3-001: GET handler returns stored tasks for token owner only
**Type**: Integration
**Priority**: P1
**Requirement**: TR-06
**Preconditions**: Tokens generated for admin and user1 via `store.generateToken`; admin creates one extra task via store
**Steps**:
1. Invoke `GET` handler with `NextRequest` carrying admin token
2. Invoke with user1 token
**Expected Result**: Admin response has 6 tasks, user1 response has 5; both 200 [RULE-05]
**Notes**: Assert on response body, not on mock call args

### TC-INTG-KT3-002: GET handler returns 401 JSON for missing token
**Type**: Integration
**Priority**: P0
**Requirement**: TR-08
**Preconditions**: None
**Steps**:
1. Invoke `GET` handler with `NextRequest` without Authorization
**Expected Result**: `response.status === 401`; `await response.json()` equals `{ error: "Unauthorized" }`

---

## E2E (Playwright, Chromium)

### TC-E2E-KT3-001: Authenticated user sees the task list on /dashboard
**Type**: E2E
**Priority**: P0
**Requirement**: TR-01
**Preconditions**: Login as admin via `e2e/helpers/auth.ts`
**Steps**:
1. Navigate to `/dashboard`
2. Wait for `loading-indicator` to disappear
**Expected Result**: `task-list` is visible and contains task cards; `empty-state` not present
**data-testid**: task-list, task-card, loading-indicator, empty-state

### TC-E2E-KT3-002: At least five seed tasks are visible
**Type**: E2E
**Priority**: P0
**Requirement**: TR-02
**Preconditions**: Logged in as admin (fresh namespace)
**Steps**:
1. Open `/dashboard`
2. Count `task-card` elements; read `task-id` texts
**Expected Result**: Count >= 5; ids "ID: t1" … "ID: t5" all present
**data-testid**: task-card, task-id, task-title

### TC-E2E-KT3-003: Each card shows a valid status badge
**Type**: E2E
**Priority**: P1
**Requirement**: TR-03
**Preconditions**: As E2E-002
**Steps**:
1. For every `task-card`, read `task-status` text
**Expected Result**: Each text ∈ {"To Do", "In Progress", "Done"}; t1 = "Done", t2 = "In Progress", t3 = "To Do"
**data-testid**: task-card, task-status

### TC-E2E-KT3-004: Each card shows a valid priority badge
**Type**: E2E
**Priority**: P1
**Requirement**: TR-04
**Preconditions**: As E2E-002
**Steps**:
1. For every `task-card`, read `task-priority` text
**Expected Result**: Lowercased text ∈ {low, medium, high}; t1 = high, t3 = medium, t5 = low
**data-testid**: task-card, task-priority
**Notes**: Case-insensitive because CSS `capitalize` is visual only (FLAG-01)

### TC-E2E-KT3-005: Task count is displayed below the list and matches card count
**Type**: E2E
**Priority**: P1
**Requirement**: TR-05
**Preconditions**: As E2E-002
**Steps**:
1. Read `task-count` text
2. Count `task-card` elements
**Expected Result**: Text matches `/^(\d+) tasks? total$/`; N equals card count; element's bounding box is below the `task-list`
**data-testid**: task-count, task-list, task-card

### TC-E2E-KT3-006: Unauthenticated visit to /dashboard redirects to login
**Type**: E2E
**Priority**: P0
**Requirement**: TR-08
**Preconditions**: Empty localStorage (no token)
**Steps**:
1. Navigate to `/dashboard`
**Expected Result**: URL becomes `/`; `task-list` not present

### TC-E2E-KT3-007: Invalid/expired token on dashboard redirects to login
**Type**: E2E
**Priority**: P0
**Requirement**: TR-08
**Preconditions**: Set localStorage `token` to `"bogus-token"` before load (no real expiry wait) [RULE-03]
**Steps**:
1. Navigate to `/dashboard`
**Expected Result**: API returns 401 and page redirects to `/`; no task cards rendered

### TC-E2E-KT3-008: Count and list remain consistent after adding a task
**Type**: E2E
**Priority**: P1
**Requirement**: TR-05
**Preconditions**: Logged in as user1 (keeps admin namespace clean)
**Steps**:
1. Note initial count N
2. Create a task via `add-task-button` form with unique title
3. Re-read `task-count` and cards
**Expected Result**: Count becomes N+1 and equals card count; new task visible
**data-testid**: add-task-button, task-count, task-card, task-title
**Notes**: Cleanup deletes only the created UUID task, never t1–t5 [RULE-01]

---

## Traceability Matrix

| Requirement | Test Cases | Coverage |
|---|---|---|
| TR-01: /dashboard renders task list | TC-E2E-KT3-001 | ✅ Happy (negative via TR-08 E2E cases) |
| TR-02: >= 5 seed tasks visible | TC-UNIT-KT3-001, TC-UNIT-KT3-003, TC-E2E-KT3-002 | ✅ Happy + Edge (per-user namespace) |
| TR-03: Status badge | TC-E2E-KT3-003 | ✅ Happy + enum value checks |
| TR-04: Priority badge | TC-E2E-KT3-004 | ✅ Happy + enum value checks |
| TR-05: Task count | TC-E2E-KT3-005, TC-E2E-KT3-008 | ✅ Happy + Edge (after add) |
| TR-06: GET 200 with >= 5 tasks | TC-API-KT3-001, TC-API-KT3-006, TC-UNIT-KT3-006, TC-INTG-KT3-001 | ✅ Happy + Edge |
| TR-07: Task field contract | TC-API-KT3-002, TC-UNIT-KT3-002 | ✅ Happy (field and enum validation) |
| TR-08: 401 Unauthorized | TC-API-KT3-003, TC-API-KT3-004, TC-API-KT3-005, TC-UNIT-KT3-004, TC-UNIT-KT3-005, TC-INTG-KT3-002, TC-E2E-KT3-006, TC-E2E-KT3-007 | ✅ Happy + Negative + Edge |

Orphan test cases: none. Gaps: none. Known unspecified behavior (FLAG-04: non-401 fetch failure leaves dashboard in loading state) is not tested; recommend a defect/enhancement note if confirmed.


