/**
 * @jest-environment node
 */
import { store } from '@/lib/store';

const ISO = /^\d{4}-\d{2}-\d{2}T/;
const STATUSES = ['todo', 'in-progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

beforeEach(() => {
  // Fresh in-memory state per test [RULE-02]
  globalThis.__kata_tasks_map = undefined;
  globalThis.__kata_tokens = undefined;
});

describe('KT-3 store — seeding and task contract', () => {
  // TC-UNIT-KT3-001
  it('seeds five tasks t1–t5 on first read', async () => {
    // Act
    const tasks = await store.getAllTasks('admin');
    // Assert
    expect(tasks.map((t) => t.id)).toEqual(['t1', 't2', 't3', 't4', 't5']);
  });

  // TC-UNIT-KT3-002
  it('every seeded task satisfies the Task contract', async () => {
    const tasks = await store.getAllTasks('admin');
    for (const t of tasks) {
      expect(typeof t.id).toBe('string');
      expect(typeof t.title).toBe('string');
      expect(typeof t.description).toBe('string');
      expect(typeof t.assignee).toBe('string');
      expect(STATUSES).toContain(t.status);
      expect(PRIORITIES).toContain(t.priority);
      expect(t.createdAt).toMatch(ISO);
      expect(t.updatedAt).toMatch(ISO);
    }
  });

  // TC-UNIT-KT3-003
  it('seeds per-user namespaces independently [RULE-05]', async () => {
    // Arrange
    const created = await store.createTask('admin', {
      title: 'KT3 admin-only task',
      description: '',
      status: 'todo',
      priority: 'low',
      assignee: 'admin',
    });
    // Act
    const user1Tasks = await store.getAllTasks('user1');
    const adminTasks = await store.getAllTasks('admin');
    // Assert
    expect(user1Tasks).toHaveLength(5);
    expect(user1Tasks.find((t) => t.id === created.id)).toBeUndefined();
    expect(adminTasks).toHaveLength(6);
  });

  // TC-UNIT-KT3-006
  it('returns an empty array for an unmatched status filter', async () => {
    const tasks = await store.getAllTasks('admin', 'INVALID');
    expect(tasks).toEqual([]);
  });
});

describe('KT-3 store — token validation', () => {
  // TC-UNIT-KT3-004
  it('validateToken returns the username for a valid token', async () => {
    const token = await store.generateToken('admin');
    await expect(store.validateToken(token)).resolves.toBe('admin');
  });

  // TC-UNIT-KT3-005
  it('validateToken returns null for unknown, empty and invalidated tokens', async () => {
    // Arrange
    const token = await store.generateToken('admin');
    await store.invalidateToken(token);
    // Act + Assert
    await expect(store.validateToken('not-a-real-token')).resolves.toBeNull();
    await expect(store.validateToken('')).resolves.toBeNull();
    await expect(store.validateToken(token)).resolves.toBeNull();
  });
});
