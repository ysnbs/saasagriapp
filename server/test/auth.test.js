import { describe, it, expect, vi, beforeAll } from 'vitest';
import request from 'supertest';
import { AUTH } from './mocks.js';

vi.mock('@supabase/supabase-js', async () => (await import('./mocks.js')).supabaseMock());
vi.mock('../src/db.js', () => ({ query: vi.fn(async () => ({ rows: [] })), withTx: vi.fn() }));

let app;
beforeAll(async () => {
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'anon';
  const { createApp } = await import('../src/app.js');
  app = createApp();
});

describe('auth and health', () => {
  it('GET /api/health is public', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('rejects /api calls without a token with 401', async () => {
    const res = await request(app).get('/api/stats');
    expect(res.status).toBe(401);
    expect(res.body.error).toBeTruthy();
  });

  it('rejects an invalid token with 401', async () => {
    const res = await request(app).get('/api/stats').set('Authorization', 'Bearer bad');
    expect(res.status).toBe(401);
  });

  it('returns 503, not 401, when Supabase Auth is unreachable', async () => {
    const res = await request(app).get('/api/stats').set('Authorization', 'Bearer auth-down');
    expect(res.status).toBe(503);
  });

  it('accepts a valid token', async () => {
    const res = await request(app).get('/api/events').set(AUTH);
    expect(res.status).toBe(200);
  });

  it('unknown /api route is 404 JSON', async () => {
    const res = await request(app).get('/api/nope').set(AUTH);
    expect(res.status).toBe(404);
    expect(res.body.error).toBeTruthy();
  });
});
