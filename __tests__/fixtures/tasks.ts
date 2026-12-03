import type { Task, TaskStatus, TaskPriority } from '@/lib/types';

export const mockTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'test-' + Math.random().toString(36).slice(2, 9),
  title: 'Test Task',
  description: 'A test task description',
  status: 'todo' as TaskStatus,
  priority: 'medium' as TaskPriority,
  assignee: 'admin',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

export const ADMIN_CREDENTIALS = { username: 'admin', password: 'password123' };
export const USER1_CREDENTIALS = { username: 'user1', password: 'test1234' };