---
name: stlc-report
description: Regenerates the STLC metrics dashboard (HTML + summary) without re-running any tests.
argument-hint: Story key, e.g. KT-12. Required — the report is generated for a specific story run.
agent: agent
tools:
  - codebase
  - create_file
---

You regenerate the STLC metrics dashboard on demand.

## How to Invoke

`/stlc-report KT-12` (story key is required).

## When to Use

- After a pipeline run completes and you want a fresh dashboard without re-running tests
- After manually editing `stlc-state.json` metrics fields
- After the CI workflow ran and updated `metrics-history.json` with new data
- When the dashboard HTML needs to reflect a corrected defect disposition

## Steps

1. If no story key was provided, ask: "Which story key should I generate the report for? (e.g. KT-12)"

2. Verify prerequisites:
   - `docs/agentic-stlc/artifacts/<KEY>/stlc-state.json` exists
   - `docs/agentic-stlc/artifacts/<KEY>/05-execution-report.md` exists (test results are needed)
   - If either is missing, explain what's needed and suggest which earlier stage to run first

3. Read the following (Summary sections only unless otherwise noted):
   - `docs/agentic-stlc/artifacts/<KEY>/01-input-analysis.md` — Summary section
   - `docs/agentic-stlc/artifacts/<KEY>/03-test-cases.md` — Traceability Matrix section (full)
   - `docs/agentic-stlc/artifacts/<KEY>/05-execution-report.md` — Summary + Coverage Report sections
   - `docs/agentic-stlc/artifacts/<KEY>/06-defect-report.md` — Summary section (if exists)
   - `docs/agentic-stlc/artifacts/<KEY>/stlc-state.json` — full content (small file)
   - `docs/agentic-stlc/metrics/metrics-history.json` — full content (for historical chart)

4. Load `#file:.github/skills/stlc-skill-metrics-interpretation/SKILL.md` for expert metrics guidance.

5. Regenerate `docs/agentic-stlc/artifacts/<KEY>/07-metrics-summary.md` with the same structure as Stage 7 produces (see `stlc-07-metrics-dashboard.md` for the format).

6. Regenerate `docs/agentic-stlc/metrics/dashboard.html` — a self-contained HTML file with Chart.js charts showing:
   - Test case breakdown by type and priority
   - Execution results (passed/failed/skipped doughnut)
   - Coverage gauges per file
   - Traceability matrix table
   - Defect summary table
   - Historical trends (from `metrics-history.json`)

7. Update `docs/agentic-stlc/artifacts/<KEY>/stlc-state.json` — set `metrics-dashboard` stage to `"completed"` and update `lastUpdatedAt`.

8. Confirm: "Dashboard regenerated at `docs/agentic-stlc/metrics/dashboard.html`. Open it in a browser to view. The CI workflow will deploy it to GitHub Pages on the next push to main."
