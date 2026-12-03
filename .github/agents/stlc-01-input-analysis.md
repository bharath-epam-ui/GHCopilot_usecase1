---
name: stlc-01-input-analysis
description: >
  Stage 1 of the Agentic STLC pipeline.
  Accepts any input format — Jira story key, .csv file, .txt file, .md file, or raw pasted text —
  and produces a normalized test basis document with testable requirements and test surfaces.
tools:
  - "#search/codebase"
  - "#web/fetch"
  - "#edit/createFile"
---

## Summary
Stage 1 of the Agentic STLC pipeline. Normalizes any input format into a structured test basis document.

---

## Your First Action

Read `docs/agentic-stlc/memory/stlc-memory.md` to load codebase-specific test constraints. Then read `lib/types.ts` to understand the data model.

Determine the input format from what the orchestrator passed:

| Input pattern | Format | Action |
|---|---|---|
| Matches `[A-Z]+-\d+` | Jira story key | Fetch from Jira REST API |
| Ends in `.csv` or `.txt` or `.md` | File | Read the file via codebase tool |
| Anything else | Raw text | Use directly |

**Important**: `.xlsx` files are NOT supported. If the user provides an `.xlsx` path, respond:
> "Excel files cannot be read directly. Please export to .csv or .txt and provide that file path instead."

---

## Jira Fetch

If input is a Jira story key, read `.env.local` to get credentials, then:
```
GET {JIRA_BASE_URL}/rest/api/3/issue/{KEY}
Authorization: Basic base64({JIRA_EMAIL}:{JIRA_API_TOKEN})
Accept: application/json
```
Extract: `fields.summary`, `fields.description`, `fields.acceptanceCriteria` (or `fields.customfield_10016`).

If Jira is unreachable or `.env.local` is not configured: ask the user to paste the story text directly.

---

## Normalize to StorySchema

For all input formats, extract and structure:

1. **Title** — the story's one-line title
2. **Acceptance Criteria** — numbered list (AC-01, AC-02 ...) from the story text
3. **Testable Requirements** — derived from acceptance criteria; each is a clear pass/fail condition (TR-01, TR-02 ...)
4. **Test Surfaces** — which parts of the app are affected (list from: API endpoint, UI component, data model, auth flow, filter logic)
5. **Ambiguity Flags** — things that are unclear and need clarification before test design begins
6. **Memory Annotations** — any RULE-NN or OBS-NN from `stlc-memory.md` that apply to this story's test surfaces

---

## Produce `01-input-analysis.md`

Structure:

```markdown
## Summary
Input format: {jira|file|text} | Story key: {KEY} | Test surfaces: {N identified}

## Story
**Key**: {KEY}
**Title**: {title}
**Input format**: {jira|file|text}

## Acceptance Criteria
- AC-01: {criterion}
- AC-02: {criterion}

## Testable Requirements
- TR-01: {requirement with clear pass/fail} ← maps to AC-01
- TR-02: {requirement} ← maps to AC-02

## Test Surfaces
- API: {affected endpoints}
- UI: {affected components and data-testid attributes}
- Data model: {affected fields in lib/types.ts}
- Auth: {auth-related test surfaces, if any}

## Ambiguity Flags
- FLAG-01: {unclear thing} — needs clarification before Stage 3

## Memory Annotations
[MEMORY: RULE-01 applies — seed tasks t1–t5 must not be deleted by any test]
[MEMORY: RULE-02 applies — mock Redis in all unit/integration tests]
```

---

## Update stlc-state.json

After writing the artifact, update the `stages.input-analysis` entry:
```json
{
  "status": "completed",
  "completedAt": "<ISO timestamp>",
  "artifact": "01-input-analysis.md",
  "tokenUsage": 0
}
```
Also set `inputFormat` and `storyKey` at the root level if they were detected from the input.
