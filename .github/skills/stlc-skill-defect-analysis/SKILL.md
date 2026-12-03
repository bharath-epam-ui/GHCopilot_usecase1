---
name: stlc-skill-defect-analysis
description: Expert defect triage for kata-taskmanager. Use when triaging test failures in Stage 6 — provides severity rubric, root cause framework, Go/No-Go release matrix, and defect deduplication rules.
user-invocable: false
---

# STLC Skill: Defect Analysis — Expert Triage

Load this skill at the start of **Stage 6 (Defect Triage)** before classifying any failures.

---

## 1 — Severity Classification Rubric

Assign severity based on the **worst realistic impact in production**, not on how easy the fix is.

### Critical — Automatic No-Go, cannot be deferred

A Critical defect causes data loss, security compromise, or complete authentication failure.

| Defect | Test to reproduce |
|---|---|
| Auth token accepted after logout | Login → capture token → logout → use token → expect 401. If 200: Critical. |
| POST /api/tasks persists to wrong user's namespace | Create as admin, fetch as user1 → task must NOT appear. If it does: Critical. |
| DELETE returns 200 but GET still returns the task | Delete → GET same ID → expect 404. If 200: Critical. |
| Login accepts any password | POST /api/auth/login with wrong password → expect 401. If 200: Critical. |

**Verdict**: Do not create the PR. Fix the production code and re-run from Stage 5.

### Major — No-Go by default; override requires written justification

A Major defect breaks a core feature but the app remains partially usable.

| Defect | Example |
|---|---|
| GET ?status=todo returns wrong-status tasks | Filter is broken — incorrect data shown |
| POST returns 201 but response is missing `id` or `createdAt` | Client can't navigate to or display the new task |
| PUT ignores a field the story requires to be updatable | Feature doesn't work as specified |
| Task created with invalid status/priority returns 500 | Should default silently, not crash |

**Override format** (must appear in `06-defect-report.md` if deferring):
```
**Action**: Defer with justification
**Deferral reason**: {business reason — e.g., "feature not released to users yet"}
**Rollback plan**: Revert PR #{number} if impact discovered
**Follow-up ticket**: {Jira URL or "TODO: create ticket"}
```

### Minor — Go with logged known limitation

A Minor defect means the feature works but diverges from spec in a low-impact way.

| Defect | Example |
|---|---|
| Wrong error message text | Returns `"Title required"` vs spec `"title is required"` |
| Response includes extra fields | Has `internalId` alongside `id` — benign addition |
| `null` returned instead of field omitted | Minor contract difference |

**Action**: Go. Document in PR description under "Known Limitations". Add a comment in the test: `// MINOR: message text differs from spec — see DEF-00N`.

### Cosmetic — Go, no PR documentation needed

Purely visual or editorial differences. Examples: wrong Tailwind color class, spinner text mismatch, task count phrasing.

---

## 2 — Root Cause Framework

Every failure falls into exactly one of three categories. The category determines who fixes it.

| Category | Definition | Fix owner | Fix action |
|---|---|---|---|
| **A: Code Defect** | Production code is wrong — doesn't match the spec | Developer | Change production code, re-run Stage 5 |
| **B: Test Defect** | Test has wrong assumption — expects something the spec doesn't require | QA (this pipeline) | Revise test case in Stage 3, re-implement in Stage 4, re-run Stage 5 |
| **C: Environment Issue** | Infrastructure misconfigured — wrong env vars, port conflict, Redis state | Infrastructure | Re-run setup, check `.env.local`, verify port 3000 is free |

### Decision tree

```
Test failed. Classify:

1. Can you reproduce with a manual API call (curl)?
   YES → Category A (Code Defect): code is wrong regardless of test code
   NO  → go to 2

2. Does the test pass when run in isolation (single file, fresh env)?
   YES + manual call passes → Category B (Test Defect): state leakage or wrong assumption
   YES + manual call fails  → Category A (Code Defect): test is correct, code is wrong
   NO                       → go to 3

3. Does the test pass on a completely clean checkout?
   YES → Category C (Environment Issue): local env is misconfigured
   NO  → Category A or B — investigate further
```

### Classification examples

| Failure | Classification | Reasoning |
|---|---|---|
| GET /api/tasks returns 500 | Code Defect | Curl also returns 500 |
| `expect(task.createdAt).toBe('2026-01-01')` fails | Test Defect | Time-based assertion — always wrong |
| Test passes locally, fails in CI | Environment Issue | Missing env var in CI config |
| Delete seed task `t1` → test expected 404, got 200 | Test Defect | RULE-01 in stlc-memory.md: seed tasks CAN be deleted; fix the test, not the code |

---

## 3 — Go/No-Go Release Matrix

| Severity | Default Verdict | Override? | Requirements |
|---|---|---|---|
| Critical | **No-Go** | No | Fix before PR, no exceptions |
| Major | **No-Go** | Yes | Business reason + rollback plan + follow-up ticket |
| Minor | **Go** | N/A | Log in PR "Known Limitations" |
| Cosmetic | **Go** | N/A | No documentation needed |

**Multiple defects**: Overall verdict = most severe individual verdict. One Critical = No-Go, regardless of how many Minor exist.

---

## 4 — Defect Deduplication

Before logging a defect, perform these three checks:

### Check 1: stlc-memory.md permanent rules

Read `docs/agentic-stlc/memory/stlc-memory.md`. If a RULE-NN covers the failure, it is NOT a defect — it is a known constraint that should have been handled in Stage 3.

| Common false positive | Memory rule | Correct action |
|---|---|---|
| DELETE seed task → test expected protection, got 200 | RULE-01: seed tasks can be deleted by design | Test Defect — rewrite test to use a UUID, not `t1`–`t5` |
| `store.getAllTasks` times out | RULE-02: mock Redis in tests | Environment Issue — `jest.setup.ts` must delete `KV_REST_API_URL` |
| Token doesn't expire in 24h test | RULE-03: 24h TTL in production | Test Defect — mock `generateToken`, don't wait for real expiry |
| `findUser` async error | RULE-04: `findUser` is synchronous | Test Defect — don't await `findUser()` |

### Check 2: Prior entries in this session

Check `06-defect-report.md` for existing entries before adding a new one. Do not log the same failure twice.

### Check 3: Time-based assertions

If the failure shows:
```
Expected: "2026-01-01T00:00:00.000Z"
Received: "2026-12-01T14:23:11.000Z"
```
This is ALWAYS a **Test Defect** — not a code bug. The test used an exact timestamp assertion, which violates the test code quality rules (see `stlc-skill-test-code-quality`). Log as Test Defect; fix the assertion to use `toMatch(/^\d{4}-/)`.
