---
name: stlc-skill-context-efficiency
description: Smart context loading rules for the STLC pipeline. Use when reading more than 3 files in a single stage — provides summary-first loading, minimum file tables per stage, memory substitution, and the 5-file stop rule.
user-invocable: false
---

# STLC Skill: Context Efficiency — Smart Loading

Load this skill whenever you are about to read **more than 3 files** in a single STLC stage.

---

## 1 — Summary-First Loading

Every STLC artifact starts with a `## Summary` section of exactly 3 lines. These 3 lines are designed to carry the essential context forward — read them instead of the full artifact wherever possible.

**Default**: Read ONLY the Summary section of prior-stage artifacts.

**Exceptions** (must read full content):
- Stage 4 reading `03-test-cases.md` — needs every test case to implement them
- Stage 7 reading `03-test-cases.md` Traceability Matrix — needs the full table
- Stage 7 reading `05-execution-report.md` Coverage Report section
- Stage 8 reading `07-metrics-summary.md` — this IS the primary PR evidence

**All other cases**: Summary section only.

---

## 2 — Minimum Source Files Per Stage

Load only what the stage's task actually requires. Do not load files "just in case."

| Stage | Load these source files | Never load |
|---|---|---|
| Stage 1 — Input Analysis | `lib/types.ts` (types only, not implementation) | `lib/store.ts`, route files, components |
| Stage 2 — Test Plan | First 20 lines of each in-scope route file; `package.json` scripts | `lib/store.ts` internals, component files |
| Stage 3 — Test Case Design | Full content of in-scope route files; full `lib/types.ts` | `app/dashboard/page.tsx` (unless UI testing is in scope) |
| Stage 4 — Test Implementation | `lib/store.ts`, `lib/types.ts`; route files for the test type being implemented | Files not covered by the current test type |
| Stage 5 — Test Execution | No source files — run terminal commands, read test output | Any source file — not needed to run tests |
| Stage 6 — Defect Triage | `05-execution-report.md` failures section only | `lib/store.ts`, route files, component files |
| Stage 7 — Metrics Dashboard | `stlc-state.json`, `metrics-history.json` | Source files — data comes from prior artifacts |
| Stage 8 — PR | `07-metrics-summary.md` full; all other artifacts Summary only | Any source file |

**Reading only signatures (not full implementations):**
For Stage 2, the first 15–20 lines of a route file contain the exports and function signatures — that's enough to understand the API surface without loading the full implementation.

---

## 3 — Memory Before Re-reading

Before loading any source file, check `docs/agentic-stlc/memory/stlc-memory.md`.

If a RULE-NN or OBS-NN answers your question, use the memory entry and skip the file load.

**Decision rule**: Ask "Will the output of my stage change if I don't load this file?" If a memory entry captures the relevant fact, the answer is NO.

**Common substitutions:**

| You're about to load... | Check memory for... | Rule that may apply |
|---|---|---|
| `lib/store.ts` Redis connection section | Redis behavior in local dev | RULE-02 |
| `manual-tests/test-cases.md` deletion warnings | Which tasks can be deleted | RULE-01 |
| `lib/store.ts` token TTL constants | Token expiry behavior | RULE-03 |
| `lib/store.ts` `findUser` signature | Sync vs async behavior | RULE-04 |
| Any UI locator lookup | `data-testid` attribute locations | OBS-NN entries |

If the memory entry exists → skip the file load. If not → load the file; if you discover something new and non-obvious, consider appending to memory (see Stage 6 memory update instructions).

---

## 4 — The 5-File Stop Rule

If you have already loaded more than 5 files and still haven't found the specific fact you need, **stop and ask the user** rather than loading more files.

A well-designed STLC stage requires fewer than 5 source file reads. If you're at 5+ files and still searching:
1. The fact may not exist in the current codebase — check with the user
2. The fact may be in `stlc-memory.md` under a key you haven't tried yet
3. The stage's context budget may be exceeded

When context is exceeded, deliver what you can with available context and flag it explicitly:
```
[CONTEXT-LIMIT: could not load {file} — {section} of this output may be incomplete]
```

This flag is preferable to silently producing incomplete output or loading more files.
