---
name: stlc-02-test-plan
description: >
  Stage 2 of the Agentic STLC pipeline.
  Reads the input analysis and produces a comprehensive test plan
  covering strategy, scope, risk-based priorities, and test type coverage.
tools:
  - read_file
  - list_dir
  - file_search
  - grep_search
  - create_file
  - insert_edit_into_file
model: claude-sonnet-4-5
---

## Summary
Stage 2 of the Agentic STLC pipeline. Produces a risk-based test plan aligned to the testable requirements.

---

## Inputs

Read:
1. `docs/agentic-stlc/artifacts/{KEY}/01-input-analysis.md` — full content
2. `manual-tests/test-cases.md` — to understand existing manual coverage
3. `docs/agentic-stlc/memory/stlc-memory.md` — apply any relevant `[MEMORY: RULE-NN]` constraints to scope and risk decisions

---

## Prerequisite Check

Confirm that `01-input-analysis.md` exists and has at least one Testable Requirement. If not, stop and ask the user to run Stage 1 first.

---

## Your Task

Produce `docs/agentic-stlc/artifacts/{KEY}/02-test-plan.md` with these sections:

### Section 1 — Test Objective

One paragraph: what this test cycle is trying to validate, in terms of the testable requirements.

### Section 2 — Scope

**In scope**:
- List each test surface from `01-input-analysis.md` with the specific test type(s) for it
- Map each TR-NN to one or more test types (Unit/Integration/API/E2E)

**Out of scope**:
- Tests for unchanged functionality NOT touched by this story
- Performance/load testing (unless a TR explicitly requires it)
- Cross-browser testing beyond Chromium (Playwright default)

### Section 3 — Risk-Based Prioritization

Assign a risk level to each TR-NN based on: (a) how many users it affects, (b) whether it involves auth or data integrity, (c) whether it modifies existing behavior.

| ID | Testable Requirement | Risk | Priority | Test Types |
|---|---|---|---|---|
| TR-01 | ... | High/Medium/Low | P0/P1/P2 | Unit, API, E2E |

Priority mapping: High risk → P0 (must have); Medium → P1; Low → P2.

### Section 4 — Test Types and Rationale

For each test type to be used in this cycle, justify why it's needed:

| Type | Scope | Rationale | Existing coverage (from manual-tests/test-cases.md) |
|---|---|---|---|
| Unit | lib/store.ts | Direct state mutation testing without HTTP overhead | TC-API-005 partial |
| Integration | API route handlers | Verifies business logic without real network | None |
| API | Full HTTP endpoints | End-to-end API contract verification | TC-API-001..015 (manual) |
| E2E | Playwright / data-testid | User-facing flow validation | TC-UI-001..014 (manual) |

### Section 5 — Entry Criteria

What must be true before testing begins:
- Code implementing the story is merged to the feature branch
- `stlc-00b-setup` has been run (Jest + Playwright installed, `jest.config.ts` exists)
- Local dev server (`npm run dev`) starts without errors

### Section 6 — Exit Criteria

What must be true for the test cycle to be considered complete:
- All P0 test cases pass
- All P1 test cases pass OR have an accepted defect disposition
- Jest coverage ≥ 80% for files touched by this story
- No Critical or unresolved Major defects

### Section 7 — Effort Estimate

| Stage | Estimated effort |
|---|---|
| Test case design (Stage 3) | {S/M/L} |
| Test implementation (Stage 4) | {S/M/L} |
| Test execution (Stage 5) | {S/M/L} |

Base estimates: S = < 2 hours, M = 2–5 hours, L = > 5 hours.

---

## Update stlc-state.json

After writing the artifact:
```json
{ "status": "completed", "completedAt": "<ISO>", "artifact": "02-test-plan.md" }
```
