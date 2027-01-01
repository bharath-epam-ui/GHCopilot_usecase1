---
name: stlc-05-test-execution
description: >
  Stage 5 of the Agentic STLC pipeline.
  Runs the full Jest test suite and Playwright E2E tests,
  captures results and coverage, and produces a structured execution report.
tools:
  - read_file
  - list_dir
  - file_search
  - grep_search
  - create_file
  - insert_edit_into_file
  - run_in_terminal
  - get_terminal_output
  - get_errors
model: claude-sonnet-4-5
---

## Summary
Stage 5 of the Agentic STLC pipeline. Runs all tests and produces a structured execution report.

---

## Prerequisite Check

Read `docs/agentic-stlc/artifacts/{KEY}/04-implementation-log.md`. Confirm it has at least one `✅` entry (at least one test file implemented). If only `❌ BLOCKED` entries exist, stop and ask the user to fix Stage 4 blockers before proceeding.

---

## Execution Steps

### Step 1 — Run Jest (all projects)

```bash
npm test -- --coverage --json --outputFile=test-results.json 2>&1
```

If the command fails with "command not found" or "no test suites found", run `npm install` first.

Capture exact terminal output. Record total time.

### Step 2 — Parse Jest results

From `test-results.json` (if created) or from terminal output, extract:
- Number of test suites: total, passed, failed
- Number of tests: total, passed, failed, skipped
- Coverage: statements%, branches%, functions%, lines% (global + per file)
- Failed test names and their error messages

### Step 3 — Run Playwright E2E tests (if e2e/ directory exists)

```bash
npx playwright test --reporter=json --output=e2e/results 2>&1
```

If `e2e/*.spec.ts` files don't exist yet, skip this step and note it in the report.

Capture results: passed, failed, test names.

### Step 4 — Kill any background processes

If a dev server was started by Playwright (via webServer config), confirm it has been cleaned up.

---

## Produce `05-execution-report.md`

Write to `docs/agentic-stlc/artifacts/{KEY}/05-execution-report.md` using this structure:

```
## Summary
Jest: {N passed} / {N total} | E2E: {N passed} / {N total} | Coverage: {N}%

## Jest Results

**Run timestamp**: {ISO}
**Duration**: {Ns}
**Node version**: {output of node --version}

| Suite | Tests | Passed | Failed | Skipped |
|---|---|---|---|---|
| unit | N | N | N | N |
| integration | N | N | N | N |
| api | N | N | N | N |
| **Total** | **N** | **N** | **N** | **N** |

## Coverage Report

| File | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| lib/store.ts | N% | N% | N% | N% |
| app/api/tasks/route.ts | N% | N% | N% | N% |
| {other changed files} | ... | ... | ... | ... |
| **Global** | **N%** | **N%** | **N%** | **N%** |

Coverage threshold met: ✅ / ❌

## Failed Tests

(List each failed test: name, suite, error message, line number if available)

## Playwright E2E Results

**Tests**: N passed / N total
(List any failures with screenshot paths if captured)

## Verdict

✅ All tests passed — ready for defect triage
OR
❌ {N} test(s) failed — see Failed Tests section above
```

---

## Update stlc-state.json

Read `docs/agentic-stlc/artifacts/{KEY}/stlc-state.json` and update:

```json
{
  "stages": {
    "execution": {
      "status": "completed",
      "completedAt": "<current ISO timestamp>",
      "artifact": "05-execution-report.md"
    }
  },
  "metrics": {
    "testCasesPassed": <N from Jest results>,
    "testCasesFailed": <N from Jest results>,
    "coveragePercent": <global lines% from coverage>
  }
}
```
