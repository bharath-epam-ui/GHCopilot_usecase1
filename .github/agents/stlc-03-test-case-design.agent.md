---
name: stlc-03-test-case-design
description: >
  Stage 3 of the Agentic STLC pipeline.
  Produces detailed structured test cases (Unit, Integration, API, E2E) with
  full requirements traceability. Uses #stlc-skill-test-oracle for expert
  edge case identification and equivalence partitioning.
  Pauses for user approval before Stage 4 begins.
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
Stage 3 of the Agentic STLC pipeline. Designs detailed test cases across all test types with traceability to requirements.

---

## Inputs

1. Read `.github/skills/stlc-skill-test-oracle/SKILL.md` — load the expert test design skill **FIRST**
2. Read `docs/agentic-stlc/artifacts/{KEY}/02-test-plan.md` — test plan and scope
3. Read `docs/agentic-stlc/memory/stlc-memory.md` — codebase constraints
4. Read the API route files listed in the test plan's scope — to understand exact request/response shapes

---

## Prerequisite Check

Confirm `02-test-plan.md` exists and has at least one entry in the Risk-Based Prioritization table. If not, stop and ask the user to run Stage 2 first.

---

## Test Case Format

Every test case must follow this exact structure:

```
### TC-{TYPE}-{KEY}-{NNN}: {Title}
**Type**: Unit | Integration | API | E2E
**Priority**: P0 | P1 | P2
**Requirement**: TR-{NN} (from 01-input-analysis.md)
**Preconditions**: {what must be true before this test runs}
**Steps**:
1. {step}
2. {step}
**Expected Result**: {what must be true after — specific, measurable}
**data-testid** (E2E only): {list of data-testid attributes used as locators}
**API endpoint** (API only): {METHOD /path, with request body shape}
**Notes**: {any special considerations}
```

Type codes: `UNIT`, `INTG`, `API`, `E2E`

---

## Coverage Requirements (from skill-test-oracle.md)

Apply the expert test design skill. Specifically:

1. **For every API endpoint in scope**: design at minimum — happy path, missing/invalid auth, missing required field, field not found (404)
2. **For every new field added by this story**: design — with field set, without field (backward compat), field set to empty string, field set to max-length value
3. **For E2E flows**: design — happy path using data-testid locators, form validation error, page state after operation
4. **Never design a test case that uses seed task IDs (t1–t5) for DELETE operations** — always use a UUID created by the test itself (see Memory RULE-01)

---

## Traceability

At the end of the artifact, include a Traceability Matrix:

```markdown
## Traceability Matrix

| Requirement | Test Cases | Coverage |
|---|---|---|
| TR-01: {description} | TC-API-KT12-001, TC-UNIT-KT12-003 | ✅ Covered |
| TR-02: {description} | TC-E2E-KT12-005 | ✅ Covered |
| TR-03: {description} | — | ⚠️ GAP — no test case |
```

Any TR with no test cases is a gap — flag it explicitly.

---

## Update stlc-state.json

After writing:
```json
{
  "status": "completed",
  "completedAt": "<ISO>",
  "artifact": "03-test-cases.md"
}
```
Also update `metrics.testCasesDesigned` with the total count of test cases written.
