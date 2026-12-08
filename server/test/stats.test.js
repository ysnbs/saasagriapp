import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { AUTH, USER } from './mocks.js';
import { query } from '../src/db.js';

vi.mock('@supabase/supabase-js', async () => (await import('./mocks.js')).supabaseMock());
vi.mock('../src/db.js', () => ({ query: vi.fn(), withTx: vi.fn() }));

let app;
beforeAll(async () => {
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'anon';
  app = (await import('../src/app.js')).createApp();
});
beforeEach(() => query.mockReset());

describe('GET /api/stats', () => {
  it('shapes grouped rows into totals, with 0 for missing groups', async () => {
    // rows grouped by category, sex, etat over the active herd
    query.mockResolvedValue({ rows: [
      { category: 'brebis', sex: 'F', etat: 'enceinte', n: 3 },
      { category: 'brebis', sex: 'F', etat: 'allaitante', n: 2 },
      { category: 'brebis', sex: 'M', etat: 'nouveau', n: 1 },
      { category: 'veau', sex: 'M', etat: 'achete', n: 4 },
    ] });

    const res = await request(app).get('/api/stats').set(AUTH);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      total: 10,
      byCategory: { brebis: 6, veau: 4 },
      byCategorySex: { brebis: { M: 1, F: 5 }, veau: { M: 4, F: 0 } },
      enceinte: 3,
      allaitante: 2,
    });
    expect(query.mock.calls[0][1]).toEqual([USER]);
  });

  it('returns all keys with zeros for an empty herd', async () => {
    query.mockResolvedValue({ rows: [] });
    const res = await request(app).get('/api/stats').set(AUTH);
    expect(res.body).toEqual({
      total: 0,
      byCategory: { brebis: 0, veau: 0 },
      byCategorySex: { brebis: { M: 0, F: 0 }, veau: { M: 0, F: 0 } },
      enceinte: 0,
      allaitante: 0,
    });
  });
});

describe('GET /api/stats/archive', () => {
  it('shapes sold and dead animals by category and etat', async () => {
    query.mockResolvedValue({ rows: [
      { category: 'brebis', etat: 'vendu', n: 2 },
      { category: 'veau', etat: 'mort', n: 1 },
      { category: 'veau', etat: 'vendu', n: 5 },
    ] });

    const res = await request(app).get('/api/stats/archive').set(AUTH);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      total: 8,
      byCategory: { brebis: 2, veau: 6 },
      byEtat: { vendu: 7, mort: 1 },
      byCategoryEtat: { brebis: { vendu: 2, mort: 0 }, veau: { vendu: 5, mort: 1 } },
    });
  });
});
