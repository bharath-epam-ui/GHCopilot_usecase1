import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';

async function loginAsUser1(page: Page): Promise<void> {
  await page.goto('/');
  await page.fill('[data-testid="username-input"]', 'user1');
  await page.fill('[data-testid="password-input"]', 'test1234');
  await page.click('[data-testid="login-button"]');
  await page.waitForURL('**/dashboard');
}

async function waitForList(page: Page): Promise<void> {
  await expect(page.locator('[data-testid="loading-indicator"]')).toHaveCount(0);
  await expect(page.locator('[data-testid="task-list"]')).toBeVisible();
}

test.describe('KT-3 Dashboard task list', () => {
  // TC-E2E-KT3-001
  test('authenticated user sees the task list', async ({ page }) => {
    await loginAsAdmin(page);
    await waitForList(page);
    await expect(page.locator('[data-testid="task-card"]').first()).toBeVisible();
    await expect(page.locator('[data-testid="empty-state"]')).toHaveCount(0);
  });

  // TC-E2E-KT3-002
  test('at least five seed tasks are visible', async ({ page }) => {
    await loginAsAdmin(page);
    await waitForList(page);
    expect(await page.locator('[data-testid="task-card"]').count()).toBeGreaterThanOrEqual(5);
    const ids = await page.locator('[data-testid="task-id"]').allTextContents();
    for (const id of ['t1', 't2', 't3', 't4', 't5']) {
      expect(ids.map((s) => s.trim())).toContain(`ID: ${id}`);
    }
  });

  // TC-E2E-KT3-003
  test('each card shows a valid status badge', async ({ page }) => {
    await loginAsAdmin(page);
    await waitForList(page);
    const cards = page.locator('[data-testid="task-card"]');
    const n = await cards.count();
    for (let i = 0; i < n; i++) {
      const text = (await cards.nth(i).locator('[data-testid="task-status"]').innerText()).trim();
      expect(['To Do', 'In Progress', 'Done']).toContain(text);
    }
    await expect(page.locator('[data-task-id="t1"] [data-testid="task-status"]')).toHaveText('Done');
    await expect(page.locator('[data-task-id="t2"] [data-testid="task-status"]')).toHaveText('In Progress');
    await expect(page.locator('[data-task-id="t3"] [data-testid="task-status"]')).toHaveText('To Do');
  });

  // TC-E2E-KT3-004
  test('each card shows a valid priority badge', async ({ page }) => {
    await loginAsAdmin(page);
    await waitForList(page);
    const cards = page.locator('[data-testid="task-card"]');
    const n = await cards.count();
    for (let i = 0; i < n; i++) {
      const text = (await cards.nth(i).locator('[data-testid="task-priority"]').textContent())?.trim().toLowerCase();
      expect(['low', 'medium', 'high']).toContain(text);
    }
    await expect(page.locator('[data-task-id="t1"] [data-testid="task-priority"]')).toHaveText(/^high$/i);
    await expect(page.locator('[data-task-id="t3"] [data-testid="task-priority"]')).toHaveText(/^medium$/i);
    await expect(page.locator('[data-task-id="t5"] [data-testid="task-priority"]')).toHaveText(/^low$/i);
  });

  // TC-E2E-KT3-005
  test('task count is shown below the list and matches the card count', async ({ page }) => {
    await loginAsAdmin(page);
    await waitForList(page);
    const countEl = page.locator('[data-testid="task-count"]');
    await expect(countEl).toBeVisible();
    const match = (await countEl.innerText()).trim().match(/^(\d+) tasks? total$/);
    expect(match).not.toBeNull();
    expect(Number(match![1])).toBe(await page.locator('[data-testid="task-card"]').count());
    const listBox = await page.locator('[data-testid="task-list"]').boundingBox();
    const countBox = await countEl.boundingBox();
    expect(countBox!.y).toBeGreaterThanOrEqual(listBox!.y + listBox!.height);
  });

  // TC-E2E-KT3-006
  test('unauthenticated visit redirects to login', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForURL((url) => url.pathname === '/');
    await expect(page.locator('[data-testid="task-list"]')).toHaveCount(0);
  });

  // TC-E2E-KT3-007
  test('invalid token redirects to login', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('token', 'bogus-token');
    });
    await page.goto('/dashboard');
    await page.waitForURL((url) => url.pathname === '/');
    await expect(page.locator('[data-testid="task-card"]')).toHaveCount(0);
  });

  // TC-E2E-KT3-008
  test('count and list stay consistent after adding a task', async ({ page }) => {
    // Arrange
    await loginAsUser1(page);
    await waitForList(page);
    const before = await page.locator('[data-testid="task-card"]').count();
    const title = `KT3 task ${Date.now()}`;
    // Act
    await page.click('[data-testid="add-task-button"]');
    await page.fill('[data-testid="task-title-input"]', title);
    await page.click('[data-testid="task-submit-button"]');
    await expect(page.locator('[data-testid="task-modal"]')).toHaveCount(0);
    await waitForList(page);
    // Assert
    await expect(page.locator('[data-testid="task-count"]')).toHaveText(`${before + 1} tasks total`);
    await expect(page.locator('[data-testid="task-card"]')).toHaveCount(before + 1);
    await expect(page.locator('[data-testid="task-title"]', { hasText: title })).toBeVisible();
    // Cleanup — delete only the created task (never t1–t5) [RULE-01]
    page.on('dialog', (d) => d.accept());
    const card = page.locator('[data-testid="task-card"]', { hasText: title });
    await card.locator('[data-testid="delete-task-button"]').click();
    await expect(page.locator('[data-testid="task-card"]')).toHaveCount(before);
  });
});

