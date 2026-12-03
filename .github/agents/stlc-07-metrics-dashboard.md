---
name: stlc-07-metrics-dashboard
description: >
  Stage 7 of the Agentic STLC pipeline.
  Generates a self-contained HTML metrics dashboard (Chart.js charts, traceability matrix,
  historical trends) and a text metrics summary. Updates metrics-history.json.
  Uses #stlc-skill-metrics-interpretation. Pauses for user approval before Stage 8.
tools:
  - "#search/codebase"
  - "#edit/createFile"
---

## Summary
Stage 7 of the Agentic STLC pipeline. Generates HTML metrics dashboard and updates metrics history.

---

## Inputs

1. Read `.github/skills/stlc-skill-metrics-interpretation/SKILL.md` FIRST
2. Read the Summary sections of artifacts 01, 03, 05, 06 (not full content — summaries only)
3. Read the Traceability Matrix section from `03-test-cases.md`
4. Read the Coverage Report section from `05-execution-report.md`
5. Read `docs/agentic-stlc/artifacts/{KEY}/stlc-state.json` for timing and token data
6. Read `docs/agentic-stlc/metrics/metrics-history.json` for historical trend data

---

## Step 1 — Produce `07-metrics-summary.md`

Write to `docs/agentic-stlc/artifacts/{KEY}/07-metrics-summary.md` using this structure:

```
## Summary
Story: {KEY} | Test cases: {N designed, N implemented, N passed, N failed} | Coverage: {N}% | Defects: {N}

## Test Case Counts
- Designed: {N} ({N Unit, N Integration, N API, N E2E})
- Implemented: {N}
- Passed: {N}
- Failed: {N}
- Skipped: {N}

## Coverage Summary
- Global: statements {N}%, branches {N}%, functions {N}%, lines {N}%
- lib/store.ts: {N}% (threshold: 80%)
- Threshold met: ✅ / ❌

## Defect Summary
- Critical: {N} | Major: {N} | Minor: {N} | Cosmetic: {N}
- Verdict: Go / No-Go

## Coverage Gaps (from Traceability Matrix)
- {list any TR-NN with no test cases, or "None"}

## Pipeline Timing
- Stage 1 to Stage 7 total duration: {N} minutes
- Longest stage: {stage name} ({N} minutes)

## Executive Summary
{2 paragraphs — written following skill-metrics-interpretation.md Section 4 guidance}
```

---

## Step 2 — Update `docs/agentic-stlc/metrics/metrics-history.json`

Read the existing file. Append a new entry to the JSON array:

```json
{
  "runId": "{KEY}-{YYYYMMDD}-{NNN}",
  "storyKey": "{KEY}",
  "timestamp": "{current ISO timestamp}",
  "testCasesDesigned": N,
  "testCasesImplemented": N,
  "passed": N,
  "failed": N,
  "skipped": N,
  "coveragePercent": N,
  "defectsFound": N,
  "pipelineVersion": "1.0.0"
}
```

Where `{NNN}` = count of prior entries for this story key + 1 (padded to 3 digits, e.g. "001").

Write the updated array back to the file.

---

## Step 3 — Produce `docs/agentic-stlc/metrics/index.html`

Generate a complete, self-contained HTML file with ALL data embedded as JavaScript variables (no runtime fetching). Requirements:

- Load Chart.js from `https://cdn.jsdelivr.net/npm/chart.js` via script tag
- Light and dark mode support via CSS `@media (prefers-color-scheme: dark)` and `:root[data-theme="dark"]`
- Responsive layout: 16px side gutters, no horizontal scroll, works at 375px viewport
- All chart data embedded inline as `const DATA = { ... }`

**Dashboard sections (in order):**

### 1 — Run Header
Story key, run date, pipeline version "1.0.0", total pipeline duration in minutes.

### 2 — Test Case Breakdown
Bar chart with 4 groups (Unit, Integration, API, E2E).
Each bar split by priority: P0 (red #ef4444), P1 (orange #f97316), P2 (blue #3b82f6), P3 (gray #9ca3af).

### 3 — Execution Results
Doughnut chart: Passed (green #22c55e), Failed (red #ef4444), Skipped (gray #9ca3af).
Center label showing pass percentage.

### 4 — Coverage Gauges
Four horizontal progress bars: Statements, Branches, Functions, Lines.
Color: green (#22c55e) if at/above threshold, red (#ef4444) if below.
Thresholds: Statements 80%, Branches 70%, Functions 80%, Lines 80%.

### 5 — Traceability Matrix
HTML table: columns Requirement, Test Cases, Status.
Row background: green (#dcfce7) if all tests pass, red (#fee2e2) if any fail, yellow (#fef9c3) if no test cases.

### 6 — Defect Summary
HTML table: columns ID, Title, Severity, Root Cause, Status.
Row background by severity: Critical=red, Major=orange, Minor=yellow, Cosmetic=gray.

### 7 — Historical Trends
Line chart from metrics-history.json data.
Two lines: testCasesTotal (blue) and pass rate % (green).
X-axis: timestamps formatted as YYYY-MM-DD.
If only 1 entry: show "Insufficient data for trend — run the pipeline again on a future story."

### 8 — Pipeline Timing
Horizontal bar chart showing duration per stage in minutes.
Data from stlc-state.json stages[*].durationMs / 60000.
Color: completed stages in blue, failed in red.

**HTML structure:**
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>STLC Dashboard — {KEY} | GHCopilot_usecase1</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <style>
    /* CSS variables for theming */
    :root {
      --bg: #ffffff;
      --surface: #f8fafc;
      --border: #e2e8f0;
      --text: #1e293b;
      --text-muted: #64748b;
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        --bg: #0f172a;
        --surface: #1e293b;
        --border: #334155;
        --text: #f1f5f9;
        --text-muted: #94a3b8;
      }
    }
    :root[data-theme="dark"] {
      --bg: #0f172a;
      --surface: #1e293b;
      --border: #334155;
      --text: #f1f5f9;
      --text-muted: #94a3b8;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: var(--bg); color: var(--text); font-family: system-ui, sans-serif; padding: 16px; }
    h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
    h2 { font-size: 1.1rem; margin: 1.5rem 0 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 16px; margin-bottom: 16px; }
    .chart-wrap { max-width: 600px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    th, td { padding: 8px 12px; border: 1px solid var(--border); text-align: left; }
    th { background: var(--surface); font-weight: 600; }
    /* ... additional styles ... */
  </style>
</head>
<body>
  <!-- Sections 1-8 rendered here using data from embedded JS variables -->
  <script>
    // All pipeline data embedded here
    const PIPELINE_DATA = { /* from stlc-state.json */ };
    const HISTORY_DATA = [ /* from metrics-history.json */ ];
    const TRACEABILITY = [ /* from 03-test-cases.md Traceability Matrix */ ];
    const DEFECTS = [ /* from 06-defect-report.md Defect Inventory */ ];
    // Chart.js chart instantiation for each section
  </script>
</body>
</html>
```

Fill in all data from the actual artifact values gathered in Inputs. Do not leave placeholder comments in the final HTML — replace every `/* ... */` with real data.

---

## Update stlc-state.json

Read `docs/agentic-stlc/artifacts/{KEY}/stlc-state.json` and update:

```json
{
  "stages": {
    "metrics-dashboard": {
      "status": "completed",
      "completedAt": "<current ISO timestamp>",
      "artifact": "07-metrics-summary.md"
    }
  }
}
```
