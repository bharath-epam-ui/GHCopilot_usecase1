---
name: stlc-skill-test-oracle
description: Expert test case design for the kata-taskmanager STLC pipeline. Use when designing test cases in Stage 3 — provides risk scoring, hidden edge cases, equivalence partitioning, anti-patterns, and traceability rules.
user-invocable: false
---

# STLC Skill: Test Oracle — Expert Test Case Design

Load this skill at the start of **Stage 3 (Test Case Design)** before writing any test cases.

---

## 1 — Risk-Based Test Selection

Assign priority using this formula:

```
Priority = Frequency × Impact × Uncertainty

Frequency:   high=3, medium=2, low=1   (how often this path runs in production)
Impact:      critical=4, major=3, minor=2, cosmetic=1
Uncertainty: high=3, medium=2, low=1   (how well-understood the implementation is)

P0 = score ≥ 18   (must test, blocks release)
P1 = score 9–17   (should test)
P2 = score 4–8    (nice to test)
```

**Highest-risk paths in this codebase:**

| Path | Risk | Priority |
|---|---|---|
| Token validation after logout | Critical × low × medium = 8 → **P0** |
| Auth bypass (malformed header) | Critical × low × low = 4 → **P0** |
| Data consistency after update | Major × medium × medium = 12 → **P1** |
| Filter accuracy after status change | Major × medium × medium = 12 → **P1** |
| Boundary inputs on `title` | Major × medium × low = 6 → **P1** |
| Enum defaulting (invalid status/priority) | Minor × medium × low = 4 → **P2** |

**Coverage targets by path type:**

| Code area | Target | Reason |
|---|---|---|
| Auth routes (token validation, login, logout) | 100% branches | Security-critical |
| CRUD success paths | 100% functions | Core functionality |
| Validation logic (missing title, invalid fields) | 100% branches | Error paths are as important as happy paths |
| Enum defaulting | 70% | Well-understood, low risk |
| Redis/infrastructure | Mock only | Don't test third-party libraries |

---

## 2 — Hidden Edge Cases

These will NOT appear in a typical user story. Include P0/P1 items in every test cycle.

**Input edge cases:**
- `"title": ""` → POST should return 400 (empty string is falsy but not null — validation must catch it)
- `"title": "   "` → POST should return 400 (whitespace-only is not a valid title)
- `"title": "a".repeat(500)` → POST should return 201 (no max-length in spec; verify no crash)
- `"title": "🚀 Task テスト"` → POST then GET same ID; assert title returned unchanged (encoding test)
- `"status": null` in PUT → should NOT update status to null; silently ignored per spec
- POST with no body / no Content-Type → should return 400, not 500

**State transition edge cases:**
- DELETE then GET same ID → 200 then 404 (deletion is permanent)
- Filter after status change → after PUT status=done, `GET ?status=todo` must NOT return the task
- GET ?status=INVALID → test and document actual behavior (spec undefined)
- GET ?foo=bar → should be ignored; return 200 with all tasks

**Auth edge cases (P0 — must test every cycle):**
- Login → capture token → logout → use same token → expect 401
- `Authorization: token abc123` (not Bearer prefix) → 401
- `Authorization: Bearer ` (empty after Bearer) → 401
- POST /api/auth/logout with no Authorization header → 200 (spec: "always returns 200")

---

## 3 — Equivalence Partitioning Templates

Design at least one test case per partition:

**TaskStatus (`todo` | `in-progress` | `done`):**

| Partition | Example | Expected on POST | Expected on PUT |
|---|---|---|---|
| Valid | `"todo"`, `"in-progress"`, `"done"` | 201, stored as-is | 200, updated |
| Invalid case | `"TODO"`, `"In-Progress"` | 201, defaults to `"todo"` | 200, field unchanged |
| Invalid value | `"done!"`, `"complete"` | 201, defaults to `"todo"` | 200, field unchanged |
| Wrong type | `null`, `123`, `true` | 201, defaults to `"todo"` | 200, field unchanged |

**TaskPriority (`low` | `medium` | `high`):** same pattern — invalid values default to `"medium"`.

**`title` field:**

| Partition | Value | Expected |
|---|---|---|
| Empty string | `""` | 400 — title is required |
| Whitespace only | `"   "` | 400 |
| Single character | `"a"` | 201 |
| Typical | `"Fix login bug"` | 201 |
| 500 characters | `"a".repeat(500)` | 201 (no max-length in spec) |
| Unicode | `"🚀 Task テスト"` | 201, title preserved |
| Null | `null` | 400 |
| Omitted | (field not in body) | 400 |

**`token` (Authorization header):**

| Partition | Example | Expected |
|---|---|---|
| Valid fresh token | Returned from /api/auth/login | 200 on all protected endpoints |
| Invalidated (after logout) | Used after /api/auth/logout | 401 |
| Malformed format | `"not-a-real-token"` | 401 |
| Wrong prefix | `"token abc123"` | 401 |
| Missing header | (omit Authorization) | 401 |
| Empty Bearer | `"Bearer "` | 401 |

---

## 4 — Anti-Patterns to Avoid

**Testing implementation details instead of behavior:**
```typescript
// ❌ Tests that you called the function, not that the API works
expect(mockStore.createTask).toHaveBeenCalledWith({ title: 'Test', status: 'todo' });

// ✅ Tests the observable contract
expect(response.status).toBe(201);
expect(responseBody.data.title).toBe('Test');
```

**Over-testing happy paths:**
```
// ❌ 5 tests that all POST valid tasks and expect 201 — only 1 is needed
// ✅ 1 happy-path test + tests for missing title, invalid status, auth failure, unicode
```

**Non-deterministic timestamp assertions:**
```typescript
// ❌ Fails tomorrow
expect(task.createdAt).toBe('2026-01-01T00:00:00.000Z');

// ✅ Asserts shape, not exact value
expect(task.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
```

**Shared mutable state between tests:**
```typescript
// ❌ Delete in test 3 breaks test 5
const taskId = await createTask(); // in beforeAll — shared by all tests

// ✅ Fresh state per test
it('test A', async () => { const { id } = await createTask(); /* ... */ await deleteTask(id); });
it('test B', async () => { const { id } = await createTask(); /* ... */ await deleteTask(id); });
```

**Other anti-patterns:** snapshot tests for business logic; testing Redis/Upstash internals; `any` casts in assertions.

---

## 5 — Traceability Discipline

**Every test case must cite one TR-NN** from `01-input-analysis.md`.

**Orphan test cases** (no TR link) → flag as "ORPHAN" in the Traceability Matrix; remove unless you can link to a hidden requirement.

**Minimum test cases per TR:**
- 1 happy-path test (what happens when everything is correct)
- 1 negative test (what happens when the precondition is NOT met)
- N edge-case tests (what happens at the boundaries)

**Traceability Matrix format** (at the end of `03-test-cases.md`):

```markdown
| Requirement | Test Cases | Coverage |
|---|---|---|
| TR-01: User can create a task | TC-API-KT12-001, TC-API-KT12-002, TC-API-KT12-003 | ✅ Happy + Negative + Edge |
| TR-02: Title is required | TC-API-KT12-004, TC-API-KT12-005 | ✅ Happy + Negative |
| TR-03: Filters work correctly | TC-API-KT12-006 | ⚠️ Happy only — add negative |
| TR-04: User can filter by assignee | (none) | ❌ Planning gap |
```
