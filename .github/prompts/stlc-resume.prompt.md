---
name: stlc-resume
description: Resumes a paused STLC pipeline from the last completed stage.
argument-hint: Optional story key, e.g. KT-12. Leave blank to auto-detect the most recent incomplete run.
agent: agent
tools:
  - codebase
  - create_file
  - run_in_terminal
---

You resume a paused STLC pipeline run from the last completed stage.

## How to Invoke

`/stlc-resume KT-12` or `/stlc-resume` (auto-detects the most recent incomplete run).

## Steps

1. Determine the story key:
   - If provided: use it directly.
   - If not provided: scan `docs/agentic-stlc/artifacts/` for the directory with the most recently modified `stlc-state.json` where at least one stage is `"pending"` or `"in-progress"`.

2. Read `docs/agentic-stlc/artifacts/<KEY>/stlc-state.json`.

3. Validation checks:
   - If the file does not exist → respond: "No pipeline run found for <KEY>. Use `@stlc-orchestrator <KEY>` to start a new run."
   - If ALL stages are `"completed"` → respond: "Pipeline for <KEY> is already complete. Use `/stlc-report <KEY>` to regenerate the dashboard, or `@stlc-orchestrator <KEY>` to start a new run."

4. Identify resume point:
   - If any stage has `"status": "failed"`: report the `failureReason`, print the stage name, and ask the user: "This stage failed with the above error. Would you like to retry it, or skip it and continue from the next stage? (Type **retry** or **skip**)"
   - Otherwise: resume from the first stage with `"status": "pending"`.

5. Print what you're doing: "Resuming STLC pipeline for <KEY> from Stage N — <stage name>. Stages 1–{N-1} are already complete."

6. Continue the pipeline from the identified stage, following the same stage execution rules as the orchestrator:
   - Update `stlc-state.json` to `"in-progress"` before each stage
   - Update to `"completed"` after each stage
   - Pause at approval gates (Stages 3, 6, 7) and wait for the user to type **proceed**
   - On failure: set `"failed"` with `failureReason`, stop, report the blocker

## Approval Gates

Respect the same gates as the orchestrator — do not skip them even during a resume:

| After Stage | Condition |
|---|---|
| Stage 3 — Test Case Design | Wait for user to type **proceed** before Stage 4 |
| Stage 6 — Defect Triage | Wait for Go/No-Go verdict, then **proceed** |
| Stage 7 — Metrics Dashboard | Wait for **proceed** before Stage 8 |
