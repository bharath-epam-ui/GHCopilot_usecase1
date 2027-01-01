## Summary
Test plan for KT-3 (dashboard task list) | 8 TRs: 5 P0, 3 P1 | Types: Unit, API/Integration, E2E | Exit: all P0 pass, coverage >= 80%

## 1. Test Objective
Validate that an authenticated user sees their task list on `/dashboard` (TR-01..TR-05) and that `GET /api/tasks` returns the seeded tasks with the full Task contract (TR-06, TR-07) and rejects unauthenticated calls with 401 "Unauthorized" (TR-08).

## 2. Scope

**In scope**
| Surface | Test types |
|---|---|
| API `GET /api/tasks` (`app/api/tasks/route.ts`) | Integration (route handler with in-memory store), API (HTTP) |
| Store `getAllTasks`, seeding, `validateToken` (`lib/store.ts`) | Unit |
| UI `app/dashboard/page.tsx`, `components/TaskCard.tsx` | E2E (Playwright, data-testid) |
| Data model `Task` (`lib/types.ts`) | Contract assertions in API tests |

**TR to test type mapping**
| TR | Unit | Integration/API | E2E |
|---|---|---|---|
| TR-01 | | | ✔ |
| TR-02 | ✔ (seeding) | ✔ | ✔ |
| TR-03 | | | ✔ |
| TR-04 | | | ✔ |
| TR-05 | | | ✔ |
| TR-06 | ✔ | ✔ | |
| TR-07 | | ✔ | |
| TR-08 | ✔ | ✔ | ✔ (redirect) |

**Out of scope**
- Create/edit/delete flows and status filtering (unchanged by this story; covered by manual TC-UI-006..014)
- Performance/load testing
- Cross-browser testing beyond Chromium
- Real Redis behaviour [MEMORY: RULE-02]

## 3. Risk-Based Prioritization
| ID | Testable Requirement | Risk | Priority | Test Types |
|---|---|---|---|---|
| TR-01 | Authenticated /dashboard renders task list | High | P0 | E2E |
| TR-02 | >= 5 seed tasks (t1–t5) visible | High | P0 | Unit, API, E2E |
| TR-03 | Status badge on each card | Medium | P1 | E2E |
| TR-04 | Priority badge on each card (case per FLAG-01) | Medium | P1 | E2E |
| TR-05 | Task count shown below list | Medium | P1 | E2E |
| TR-06 | GET /api/tasks 200 with data >= 5 | High | P0 | Unit, API |
| TR-07 | All 8 task fields present and valid | High | P0 | API |
| TR-08 | 401 "Unauthorized" without/invalid token | High | P0 | Unit, API, E2E |

## 4. Test Types and Rationale
| Type | Scope | Rationale | Existing coverage |
|---|---|---|---|
| Unit | `lib/store.ts` | Verify seeding and token validation without HTTP; force in-memory via KV_REST_API_URL=undefined [RULE-02] | None automated |
| Integration/API | `GET /api/tasks` handler | Verifies auth gate and response contract | TC-API-005 (manual) |
| E2E | Dashboard UI via data-testid | Verifies rendering of cards, badges, count | TC-UI-005 (manual) |

Constraints: never delete seed tasks t1–t5 [RULE-01]; mock/avoid token expiry [RULE-03]; do not `await findUser` [RULE-04]; assert per-user task namespaces [RULE-05]. Store seeds `SEED_TASKS` for any user's first read, which partly resolves FLAG-03 (confirm in Stage 3 whether user1 also receives t1–t5).

## 5. Entry Criteria
- Story code present on the feature branch
- Jest and Playwright installed; `jest.config.ts` and `playwright.config.ts` exist
- `npm run dev` starts without errors

## 6. Exit Criteria
- All P0 test cases pass
- All P1 test cases pass or have an accepted defect disposition
- Jest coverage >= 80% for files touched by this story
- No Critical or unresolved Major defects

## 7. Effort Estimate
| Stage | Estimated effort |
|---|---|
| Test case design (Stage 3) | S |
| Test implementation (Stage 4) | M |
| Test execution (Stage 5) | S |

## Open Items for Stage 3
FLAG-01 (priority text case), FLAG-02 (count wording), FLAG-03 (user1 seeding), FLAG-04 (fetch error state).

