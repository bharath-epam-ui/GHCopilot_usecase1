---
name: stlc-status
description: Shows the current stage-by-stage status of an STLC pipeline run.
argument-hint: Optional story key, e.g. KT-12. Leave blank to auto-detect the most recent run.
agent: ask
tools:
  - codebase
---

You display the current status of an STLC pipeline run.

## How to Invoke

`/stlc-status KT-12` or `/stlc-status` (auto-detects the most recent run).

## Steps

1. If a story key was provided, read `docs/agentic-stlc/artifacts/<KEY>/stlc-state.json`.

2. If no story key was provided, list the directories inside `docs/agentic-stlc/artifacts/` and pick the one with the most recently modified `stlc-state.json`.

3. If no state file exists anywhere, respond: "No STLC pipeline runs found. Use `@stlc-orchestrator KT-12` to start a new run."

4. Read the state file and print the status table:

```
STLC Pipeline — <storyKey>
Started: <startedAt date>  |  Last updated: <lastUpdatedAt date>  |  v<pipelineVersion>

Stage                    Status          Artifact
──────────────────────────────────────────────────────────────
1 — Input Analysis       ✅ completed    01-input-analysis.md
2 — Test Plan            ✅ completed    02-test-plan.md
3 — Test Case Design     🔄 in-progress  —
4 — Test Implementation  ⏳ pending      —
5 — Test Execution       ⏳ pending      —
6 — Defect Triage        ⏳ pending      —
7 — Metrics Dashboard    ⏳ pending      —
8 — PR                   ⏳ pending      —

Metrics: <testCasesDesigned> designed | <testCasesImplemented> implemented | <testCasesPassed> passed | <testCasesFailed> failed | <defectsFound> defects

Approval gates:
  Test cases approved:         <yes/no>
  Defect disposition approved: <yes/no>
  Metrics approved:            <yes/no>
```

Status icons: ✅ completed | 🔄 in-progress | ❌ failed | ⏳ pending

5. If any stage has `"status": "failed"`, print its `failureReason` below the table in a **Blockers** section.

6. End with: "To continue: `/stlc-resume <KEY>` | To restart: `@stlc-orchestrator <KEY>`"
