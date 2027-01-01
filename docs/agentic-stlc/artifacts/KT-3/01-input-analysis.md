## Summary
Input format: jira | Story key: KT-3 | Test surfaces: 4 identified (API, UI, Data model, Auth)

## Story
**Key**: KT-3
**Title**: As a logged-in user, I want to see all my tasks on the dashboard so I can review my workload at a glance
**Input format**: jira

## Acceptance Criteria
- AC-01: Navigating to /dashboard while authenticated renders the task card list
- AC-02: At least 5 seed tasks are visible (t1–t5 seeded on first login)
- AC-03: Each task card displays a status badge (To Do, In Progress, or Done)
- AC-04: Each task card displays a priority badge (Low, Medium, or High)
- AC-05: A task count is shown at the bottom of the list
- AC-06: GET /api/tasks returns 200 OK with a `data` array containing at least 5 tasks
- AC-07: Each task in the response has fields: id, title, description, status, priority, assignee, createdAt, updatedAt
- AC-08: GET /api/tasks without a token returns 401 with `error: "Unauthorized"`

## Testable Requirements
- TR-01: Authenticated visit to /dashboard shows `[data-testid="task-list"]` containing task cards ← AC-01
- TR-02: After first login, `[data-testid="task-card"]` count is >= 5 and seed ids t1–t5 are present ← AC-02
- TR-03: Each card's `[data-testid="task-status"]` text is one of "To Do" / "In Progress" / "Done" ← AC-03
- TR-04: Each card's `[data-testid="task-priority"]` text is one of "low" / "medium" / "high" (rendered capitalized via CSS) ← AC-04
- TR-05: `[data-testid="task-count"]` is visible after load and reads "N tasks total" with N equal to number of cards ← AC-05
- TR-06: GET /api/tasks with valid Bearer token returns HTTP 200 and `data.length >= 5` ← AC-06
- TR-07: Every task object contains all 8 fields with correct types; status ∈ {todo, in-progress, done}, priority ∈ {low, medium, high} ← AC-07
- TR-08: GET /api/tasks with no token (and with invalid token) returns HTTP 401 and body `{ "error": "Unauthorized" }` ← AC-08

## Test Surfaces
- API: GET /api/tasks (`app/api/tasks/route.ts`) — Bearer auth, optional `status` / `assignee` query params
- UI: `app/dashboard/page.tsx` (`task-list`, `task-count`, `empty-state`, `loading-indicator`, `status-filter`) and `components/TaskCard.tsx` (`task-card`, `task-title`, `task-status`, `task-priority`, `task-assignee`, `task-id`, `task-description`)
- Data model: `Task` in `lib/types.ts` — id, title, description, status, priority, assignee, createdAt, updatedAt
- Auth: Bearer token via `store.validateToken`; dashboard redirects to `/` when no token in localStorage or API returns 401

## Ambiguity Flags
- FLAG-01: AC-04 says priority badge shows "Low / Medium / High" but TaskCard renders the raw lowercase value with CSS `capitalize`; DOM text is "low". Tests should assert case-insensitively or via computed text — confirm intended.
- FLAG-02: AC-05 "task count at the bottom" — the count renders as "{N} tasks total" (or `with status "x"` when filtered); exact wording is not specified.
- FLAG-03: "At least 5 seed tasks" — seed happens on first login per user (RULE-05 separate namespaces); unclear whether user1 also gets t1–t5 or only admin. Verify in `lib/store.ts` during Stage 3.
- FLAG-04: Dashboard shows a loading state then either list or empty state; no AC covers error state when the fetch fails (non-401 errors leave `loading` true).
- FLAG-05: Unauthenticated browser access to /dashboard is redirected client-side to `/`; not in AC, but adjacent to AC-08.

## Memory Annotations
[MEMORY: RULE-01 applies — seed tasks t1–t5 must not be deleted by any test]
[MEMORY: RULE-02 applies — set KV_REST_API_URL=undefined in jest.setup.ts to force in-memory store]
[MEMORY: RULE-03 applies — mock token lifecycle; never wait for 24h TTL]
[MEMORY: RULE-04 applies — findUser is synchronous; do not await it]
[MEMORY: RULE-05 applies — admin and user1 have separate task namespaces; assert tasks per user]

