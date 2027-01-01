import { BASE_URL, loginAsAdmin, authHeaders } from '../helpers/api';

const ISO = /^\d{4}-\d{2}-\d{2}T/;
const FIELDS = ['id', 'title', 'description', 'status', 'priority', 'assignee', 'createdAt', 'updatedAt'];

async function loginAs(username: string, password: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const body = await res.json();
  return body.data.token as string;
}

describe('KT-3 GET /api/tasks', () => {
  // TC-API-KT3-001
  it('returns 200 with at least 5 tasks including t1–t5', async () => {
    // Arrange
    const token = await loginAsAdmin();
    // Act
    const res = await fetch(`${BASE_URL}/api/tasks`, { headers: authHeaders(token) });
    const body = await res.json();
    // Assert
    expect(res.status).toBe(200);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThanOrEqual(5);
    const ids = body.data.map((t: { id: string }) => t.id);
    expect(ids).toEqual(expect.arrayContaining(['t1', 't2', 't3', 't4', 't5']));
  });

  // TC-API-KT3-002
  it('each task has all eight fields with valid enums', async () => {
    const token = await loginAsAdmin();
    const res = await fetch(`${BASE_URL}/api/tasks`, { headers: authHeaders(token) });
    const body = await res.json();
    for (const task of body.data) {
      expect(Object.keys(task)).toEqual(expect.arrayContaining(FIELDS));
      expect(['todo', 'in-progress', 'done']).toContain(task.status);
      expect(['low', 'medium', 'high']).toContain(task.priority);
      expect(task.createdAt).toMatch(ISO);
      expect(task.updatedAt).toMatch(ISO);
    }
  });

  // TC-API-KT3-003
  it('returns 401 Unauthorized without an Authorization header', async () => {
    const res = await fetch(`${BASE_URL}/api/tasks`);
    const body = await res.json();
    expect(res.status).toBe(401);
    expect(body).toEqual({ error: 'Unauthorized' });
  });

  // TC-API-KT3-004
  it.each([
    ['unknown bearer token', 'Bearer not-a-real-token'],
    ['wrong prefix', 'token abc123'],
    ['empty bearer', 'Bearer '],
  ])('returns 401 for %s', async (_label, header) => {
    const res = await fetch(`${BASE_URL}/api/tasks`, { headers: { Authorization: header } });
    const body = await res.json();
    expect(res.status).toBe(401);
    expect(body.error).toBe('Unauthorized');
  });

  // TC-API-KT3-005
  it('rejects the token after logout', async () => {
    // Arrange
    const token = await loginAs('admin', 'password123');
    await fetch(`${BASE_URL}/api/auth/logout`, { method: 'POST', headers: authHeaders(token) });
    // Act
    const res = await fetch(`${BASE_URL}/api/tasks`, { headers: authHeaders(token) });
    // Assert
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('Unauthorized');
  });

  // TC-API-KT3-006
  it('ignores unknown query params and seeds user1 namespace [RULE-05]', async () => {
    const token = await loginAs('user1', 'test1234');
    const res = await fetch(`${BASE_URL}/api/tasks?foo=bar`, { headers: authHeaders(token) });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.length).toBeGreaterThanOrEqual(5);
    const ids = body.data.map((t: { id: string }) => t.id);
    expect(ids).toEqual(expect.arrayContaining(['t1', 't2', 't3', 't4', 't5']));
  });
});

