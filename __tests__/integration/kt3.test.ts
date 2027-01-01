import { NextRequest } from 'next/server';
import { GET } from '@/app/api/tasks/route';
import { store } from '@/lib/store';

function makeRequest(token?: string): NextRequest {
  return new NextRequest(new URL('http://localhost:3000/api/tasks'), {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

beforeEach(() => {
  globalThis.__kata_tasks_map = undefined;
  globalThis.__kata_tokens = undefined;
});

describe('KT-3 GET /api/tasks handler (in-memory store)', () => {
  // TC-INTG-KT3-001
  it('returns stored tasks for the token owner only [RULE-05]', async () => {
    // Arrange
    const adminToken = await store.generateToken('admin');
    const user1Token = await store.generateToken('user1');
    await store.createTask('admin', {
      title: 'KT3 integration task',
      description: '',
      status: 'todo',
      priority: 'medium',
      assignee: 'admin',
    });
    // Act
    const adminRes = await GET(makeRequest(adminToken));
    const user1Res = await GET(makeRequest(user1Token));
    const adminBody = await adminRes.json();
    const user1Body = await user1Res.json();
    // Assert
    expect(adminRes.status).toBe(200);
    expect(user1Res.status).toBe(200);
    expect(adminBody.data).toHaveLength(6);
    expect(user1Body.data).toHaveLength(5);
  });

  // TC-INTG-KT3-002
  it('returns 401 JSON when the token is missing', async () => {
    const res = await GET(makeRequest());
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
  });
});

