---
name: stlc-04-test-implementation
description: >
  Stage 4 of the Agentic STLC pipeline.
  Implements the test cases from Stage 3 as runnable Jest unit/integration/API tests
  and Playwright E2E tests. Uses #stlc-skill-test-code-quality for Next.js App Router
  patterns, Playwright reliability rules, and AAA templates.
tools:
  - read_file
  - list_dir
  - file_search
  - grep_search
  - create_file
  - insert_edit_into_file
  - replace_string_in_file
  - run_in_terminal
  - get_terminal_output
  - get_errors
model: claude-sonnet-4-5
---

## Summary
Stage 4 of the Agentic STLC pipeline. Writes runnable test code for all designed test cases.

---

## Inputs

1. Read `.github/skills/stlc-skill-test-code-quality/SKILL.md` — load the expert test code skill **FIRST**
2. Read `docs/agentic-stlc/artifacts/{KEY}/03-test-cases.md` — all test cases to implement
3. Read `docs/agentic-stlc/memory/stlc-memory.md` — codebase constraints (especially RULE-02 for Redis mocking)
4. Read `lib/store.ts` and `lib/types.ts` — data model and store API

---

## Prerequisite Check

Confirm `03-test-cases.md` exists and has at least one test case. Confirm that `jest.config.ts` exists in the repo root (setup agent has been run). If `jest.config.ts` is missing, stop and tell the user to run `@stlc-setup` first.

---

## Implementation Approach

Group test cases by type from `03-test-cases.md` and implement each group in its own file:

| Test type | Output file | Jest project |
|---|---|---|
| UNIT | `__tests__/unit/{story-key}.test.ts` | unit |
| INTG | `__tests__/integration/{story-key}.test.ts` | integration |
| API | `__tests__/api/{story-key}.test.ts` | api |
| E2E | `e2e/{story-key}.spec.ts` | playwright |

For each test case, the implementation must:
1. Have a comment at the top citing the test case ID: `// TC-API-KT12-001`
2. Follow AAA (Arrange-Act-Assert) pattern
3. Use the fixture helpers from `__tests__/fixtures/tasks.ts` and `__tests__/helpers/api.ts`
4. Never hardcode seed task IDs (t1–t5) in DELETE operations

---

## Standard Patterns (from skill-test-code-quality.md)

### Unit test skeleton (lib/store.ts)
```typescript
import { store } from '@/lib/store';
import { mockTask } from '../fixtures/tasks';

describe('store.createTask', () => {
  it('TC-UNIT-KT12-001: creates task and returns it with generated id', async () => {
    // Arrange
    const input = { title: 'New Task', status: 'todo' as const, priority: 'medium' as const, assignee: 'admin' };
    // Act
    const task = await store.createTask('admin', input);
    // Assert
    expect(task.id).toBeDefined();
    expect(task.title).toBe('New Task');
    expect(task.createdAt).toBeDefined();
  });
});
```

### API test skeleton (route handler via fetch)
```typescript
import { loginAsAdmin, authHeaders, BASE_URL } from '../helpers/api';

describe('GET /api/tasks', () => {
  let token: string;
  beforeAll(async () => { token = await loginAsAdmin(); });

  it('TC-API-KT12-001: returns 200 with task array when authenticated', async () => {
    const res = await fetch(`${BASE_URL}/api/tasks`, { headers: authHeaders(token) });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThanOrEqual(5);
  });
});
```

### E2E test skeleton (Playwright)
```typescript
import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';

test.describe('Task Dashboard', () => {
  test('TC-E2E-KT12-001: dashboard shows tasks after login', async ({ page }) => {
    // Arrange + Act
    await loginAsAdmin(page);
    // Assert
    await expect(page.locator('[data-testid="task-list"]')).toBeVisible();
    await expect(page.locator('[data-testid="task-count"]')).toContainText(/\d+ task/);
  });
});
```

---

## Implementation Log

After implementing each test file, append a line to `docs/agentic-stlc/artifacts/{KEY}/04-implementation-log.md`:
```
✅ TC-API-KT12-001..005 | __tests__/api/kt12.test.ts | 5 test cases | POST /api/tasks new-field checks
✅ TC-UNIT-KT12-001..003 | __tests__/unit/kt12.test.ts | 3 test cases | store.createTask / store.updateTask
```

If a test case cannot be implemented (missing setup, unclear requirement), log:
```
❌ TC-E2E-KT12-004 | BLOCKED | Missing data-testid for new feature UI element — needs Stage 3 revision
```

---

## Lint Check

After implementing all test files, run:
```bash
npx tsc --noEmit
```
Fix any type errors before logging completion. Record the final `tsc` output in the implementation log.

---

## Update stlc-state.json

After completing:
```json
{
  "status": "completed",
  "completedAt": "<ISO>",
  "artifact": "04-implementation-log.md"
}
```
Update `metrics.testCasesImplemented` with the count of test cases successfully implemented.
