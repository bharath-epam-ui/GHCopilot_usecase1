---
name: stlc-06-defect-triage
description: >
  Stage 6 of the Agentic STLC pipeline.
  Analyzes test failures, classifies defects by severity (Critical/Major/Minor/Cosmetic)
  and root cause (code/test/environment), and issues a Go/No-Go verdict.
  Uses #stlc-skill-defect-analysis. Pauses for user approval before Stage 7.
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
Stage 6 of the Agentic STLC pipeline. Triages failures into classified defects with a Go/No-Go verdict.

---

## Inputs

1. Read `.github/skills/stlc-skill-defect-analysis/SKILL.md` FIRST — load the expert defect triage skill
2. Read `docs/agentic-stlc/artifacts/{KEY}/05-execution-report.md` — test execution results (focus on Failed Tests section)
3. Read `docs/agentic-stlc/artifacts/{KEY}/03-test-cases.md` — Traceability Matrix section only
4. Read `docs/agentic-stlc/memory/stlc-memory.md` — to check if any failure matches a known constraint (RULE/OBS)

---

## Prerequisite Check

If `05-execution-report.md` Verdict shows "✅ All tests passed", write a minimal defect report with "No defects found — Go" and complete the stage.

If there are failures, proceed with full triage.

---

## Defect Classification (from skill-defect-analysis.md)

For each failed test:

1. **Identify root cause type**:
   - **Code defect**: the implementation is wrong (fix = change production code)
   - **Test defect**: the test assumption is wrong (fix = change the test)
   - **Environment issue**: Redis down, port conflict, missing env var (fix = environment)

2. **Assign severity** (use the rubric from skill-defect-analysis.md):
   - **Critical**: auth bypass, data corruption, security vulnerability
   - **Major**: incorrect API response shape, filter returning wrong data, task not persisted
   - **Minor**: wrong error message text, missing optional field
   - **Cosmetic**: UI label mismatch, wrong color

3. **Check against stlc-memory.md**: if the failure matches a known RULE-NN or OBS-NN, it is NOT a defect — it is a known constraint. Document it as such.

---

## Produce `06-defect-report.md`

Write to `docs/agentic-stlc/artifacts/{KEY}/06-defect-report.md` using this structure:

```
## Summary
{N} defect(s) found: {N} Critical, {N} Major, {N} Minor, {N} Cosmetic | Known constraints: {N} | Verdict: Go / No-Go

## Defect Inventory

### DEF-001: {short title}
**Failed test**: TC-API-KT12-003
**Severity**: Major
**Root cause**: Code defect
**Description**: {what went wrong}
**Expected**: {what should happen}
**Actual**: {what actually happens}
**Recommendation**: {fix suggestion}
**Action**: Fix before merge / Defer with justification / Accept (Cosmetic)

(repeat for each defect)

## Known Constraints (not defects)

| Failure | Constraint | Source |
|---|---|---|
| {test name} | RULE-01: seed tasks must not be deleted | stlc-memory.md |

## Traceability Impact

| Requirement | Defect | Severity | Impact on release |
|---|---|---|---|
| TR-01 | DEF-001 | Major | No-Go unless deferred |

## Go / No-Go Verdict

**Verdict**: Go / No-Go

Blocking issues (No-Go only):
- DEF-001 (Major): {title} — must be fixed before PR

Accepted with known limitations (Go path):
- {list any Minor/Cosmetic defects being accepted}
```

---

## Update stlc-memory.md (conditional)

If this run revealed a NEW non-obvious codebase constraint (not already in memory), append one entry to `docs/agentic-stlc/memory/stlc-memory.md`. Format:
```
OBS-NN [YYYY-MM-DD]: {the constraint — max 1 line}
         → {why it matters for future tests — max 1 line}
         → {where it was discovered — file or test name}
```
Only write if the memory file has fewer than 20 total entries. Never write if the fact is already captured.

---

## Update stlc-state.json

Read `docs/agentic-stlc/artifacts/{KEY}/stlc-state.json` and update:

```json
{
  "stages": {
    "defect-triage": {
      "status": "completed",
      "completedAt": "<current ISO timestamp>",
      "artifact": "06-defect-report.md"
    }
  },
  "metrics": {
    "defectsFound": <count of Code defect entries only>
  }
}
```
