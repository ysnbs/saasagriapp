// Shared test doubles. vi.mock calls live in each test file (they are hoisted).
import { vi } from 'vitest';

export const USER = '11111111-1111-1111-1111-111111111111';
export const AUTH = { Authorization: 'Bearer good-token' };

// Fake supabase.auth.getUser: only 'good-token' is valid.
export const getUser = vi.fn(async (token) =>
  token === 'good-token'
    ? { data: { user: { id: USER } }, error: null }
    : { data: { user: null }, error: { message: 'invalid JWT' } }
);

export const supabaseMock = () => ({ createClient: () => ({ auth: { getUser } }) });

// Scripted pg client: each call to client.query returns the next queued result.
export function scriptedClient(results) {
  const queue = [...results];
  return { query: vi.fn(async () => queue.shift() ?? { rows: [], rowCount: 0 }) };
}
