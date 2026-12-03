---
name: stlc-skill-test-code-quality
description: Expert test code patterns for kata-taskmanager. Use when implementing tests in Stage 4 — covers Next.js App Router patterns, store mocking, Playwright reliability rules, and AAA templates.
user-invocable: false
---

# STLC Skill: Test Code Quality — Expert Implementation Patterns

Load this skill at the start of **Stage 4 (Test Implementation)** before writing any test code.

---

## 1 — Next.js App Router Test Patterns

### The challenge
App Router route handlers use the **Web API** (`NextRequest`, `NextResponse`) — not Node.js `http`. Standard Supertest won't work. Use these three patterns instead.

### Pattern A: Direct route handler import (unit/integration tests)

```typescript
// __tests__/api/tasks.test.ts
import { GET, POST } from '@/app/api/tasks/route';
import { NextRequest } from 'next/server';

function makeRequest(
  method: string,
  url: string,
  options: { body?: object; token?: string } = {}
): NextRequest {
  return new NextRequest(new URL(url, 'http://localhost:3000'), {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
}

it('returns 200 with tasks array when authenticated', async () => {
  // Arrange
  const req = makeRequest('GET', 'http://localhost:3000/api/tasks', { token: 'mock-token' });
  // Act
  const res = await GET(req);
  const body = await res.json();
  // Assert
  expect(res.status).toBe(200);
  expect(Array.isArray(body.data)).toBe(true);
});
```

### Pattern B: Dynamic route handler with params

```typescript
import { GET, PUT, DELETE } from '@/app/api/tasks/[id]/route';

it('returns 404 for unknown task id', async () => {
  const req = makeRequest('GET', 'http://localhost:3000/api/tasks/nonexistent', { token: 'mock-token' });
  // Second arg is the route context — {params: {id: '...'}}
  const res = await GET(req, { params: { id: 'nonexistent' } });
  expect(res.status).toBe(404);
  expect((await res.json()).error).toBe('Task not found');
});
```

### Pattern C: HTTP tests against a running server (API project)

```typescript
// For tests that need real HTTP semantics — use the api project in jest.config.ts
// which starts the Next.js dev server via globalSetup

export async function loginAsAdmin(): Promise<string> {
  const BASE = process.env.TEST_BASE_URL ?? 'http://localhost:3000';
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'password123' }),
  });
  return (await res.json()).data.token as string;
}
```

---

## 2 — Mocking the Store

### Why in-memory mode is usually enough

`jest.setup.ts` already does `delete process.env.KV_REST_API_URL` which forces the store to use in-memory mode. Most tests get a real in-memory store with no network calls — **no additional mocking needed** for integration tests.

### When to use jest.mock

Only for unit tests that need to isolate route handler logic from store logic:

```typescript
jest.mock('@/lib/store', () => ({
  store: {
    validateToken: jest.fn(),
    getAllTasks: jest.fn(),
    getTaskById: jest.fn(),
    createTask: jest.fn(),
    updateTask: jest.fn(),
    deleteTask: jest.fn(),
    generateToken: jest.fn(),
    invalidateToken: jest.fn(),
    findUser: jest.fn(),
  },
}));

import { store } from '@/lib/store';

afterEach(() => jest.clearAllMocks()); // ALWAYS — prevents state leakage

it('returns 401 when token is invalid', async () => {
  (store.validateToken as jest.Mock).mockResolvedValue(null); // null = invalid token
  const req = makeRequest('GET', 'http://localhost:3000/api/tasks', { token: 'bad-token' });
  const res = await GET(req);
  expect(res.status).toBe(401);
});
```

**Critical**: `jest.clearAllMocks()` in `afterEach` is non-negotiable. Missing it causes tests to pass in isolation but fail in suite — the classic "passes locally, fails in CI" bug.

---

## 3 — Playwright Reliability Rules

### Rule 1: Always use `data-testid` locators

This app has `data-testid` on every interactive element. Use them exclusively.

```typescript
// ✅ Correct — stable, refactor-safe
await page.locator('[data-testid="add-task-button"]').click();
await page.locator('[data-testid="task-title-input"]').fill('My Task');

// ❌ Wrong — breaks on Tailwind class renames
await page.locator('.btn-primary').click();

// ❌ Wrong — breaks on copy changes or i18n
await page.getByText('Add Task').click();
```

### Rule 2: Wait for navigation after route changes

```typescript
await page.locator('[data-testid="login-button"]').click();
await page.waitForURL('**/dashboard');  // not waitForTimeout
// Now safe to assert dashboard elements
```

### Rule 3: Wait for network after API-triggering clicks

```typescript
await page.locator('[data-testid="task-submit-button"]').click();
await page.waitForLoadState('networkidle');  // not a fixed sleep
await expect(page.locator('[data-testid="task-list"]')).toContainText('My Task');
```

### Rule 4: Register dialog handler BEFORE the click that triggers it

```typescript
page.on('dialog', dialog => dialog.accept()); // register FIRST
await page.locator('[data-testid="delete-task-button"]').first().click();
await page.waitForLoadState('networkidle');
```

### Rule 5: Use a shared auth fixture

```typescript
// e2e/fixtures/auth.ts
import { test as base, Page } from '@playwright/test';

export const test = base.extend<{ authenticatedPage: Page }>({
  authenticatedPage: async ({ page }, use) => {
    await page.goto('/');
    await page.locator('[data-testid="username-input"]').fill('admin');
    await page.locator('[data-testid="password-input"]').fill('password123');
    await page.locator('[data-testid="login-button"]').click();
    await page.waitForURL('**/dashboard');
    await use(page);
  },
});

// In every E2E test file — import this, not the base test
import { test, expect } from '../fixtures/auth';

test('shows task list after login', async ({ authenticatedPage: page }) => {
  await expect(page.locator('[data-testid="task-list"]')).toBeVisible();
});
```

### Rule 6: Mock API responses for predictable UI state

```typescript
await page.route('**/api/tasks', route => route.fulfill({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify({ data: [
    { id: 't1', title: 'Seed Task 1', status: 'todo', priority: 'medium',
      assignee: 'admin', createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z', description: '' }
  ]}),
}));
```

---

## 4 — AAA Template

Every test must follow **Arrange → Act → Assert**. The `// TC-{TYPE}-{KEY}-{NNN}` comment is mandatory — it links the test to Stage 3's test case.

```typescript
describe('{component or endpoint} — {area under test}', () => {
  beforeEach(() => jest.clearAllMocks()); // reset between tests

  // TC-API-KT12-001 — Authenticated GET returns task list
  it('returns 200 with task array when valid token provided', async () => {
    // Arrange: set up preconditions
    (store.validateToken as jest.Mock).mockResolvedValue('admin');
    (store.getAllTasks as jest.Mock).mockResolvedValue([mockTask()]);
    const req = makeRequest('GET', 'http://localhost:3000/api/tasks', { token: 'valid-token' });

    // Act: perform the operation
    const res = await GET(req);
    const body = await res.json();

    // Assert: verify the expected outcome
    expect(res.status).toBe(200);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data[0].id).toBeDefined();
  });
});
```

**Integration test cleanup pattern** — always clean up test-created tasks:
```typescript
it('creates task and returns 201', async () => {
  // Act
  const res = await fetch(`${BASE}/api/tasks`, { method: 'POST', headers: authHeaders(token), body: JSON.stringify({ title: 'Test Task' }) });
  const body = await res.json();
  // Assert
  expect(res.status).toBe(201);
  expect(body.data.id).toBeDefined();
  // Cleanup — ALWAYS delete test-created tasks (use the UUID, NEVER seed IDs t1–t5)
  await fetch(`${BASE}/api/tasks/${body.data.id}`, { method: 'DELETE', headers: authHeaders(token) });
});
```

---

## 5 — What NOT to Do

| Pattern | Why it's wrong | What to do instead |
|---|---|---|
| `(task as any).field` | Hides type errors | `expect(task).toMatchObject({ field: 'value' })` |
| `console.log('DEBUG:', res)` left in tests | Pollutes CI output | Remove before committing; use `--verbose` flag |
| `it.skip(...)` or `xit(...)` committed | Skipped = invisible debt | Fix the test before committing |
| Real network calls to Jira/Vercel/Redis in unit tests | Slow, flaky, external state | Mock everything; E2E tests cover real network |
| `await page.waitForTimeout(2000)` | Slow and still flaky | `waitForLoadState` or `waitForURL` or `expect(locator).toBeVisible()` |
| `expect(task.createdAt).toBe('2026-01-01T12:00:00Z')` | Fails in 1 millisecond | `expect(task.createdAt).toMatch(/^\d{4}-/)` |
| Delete seed task `t1`–`t5` in tests | RULE-01: seed tasks must not be deleted by tests | Create a new task, capture its UUID, delete that UUID |
