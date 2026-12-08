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

describe('GET /api/bilan', () => {
  it('returns achats, ventes, evenements and resultat for all time, this year and this month', async () => {
    // One row of sums and counts, one column per (measure, period).
    query.mockResolvedValue({ rows: [{
      achats_all: 5000, achats_year: 3000, achats_month: 1000,
      ventes_all: 8000, ventes_year: 4000, ventes_month: 0,
      evenements_all: 700, evenements_year: 500, evenements_month: 200,
      n_achats_all: 5, n_achats_year: 3, n_achats_month: 1,
      n_ventes_all: 4, n_ventes_year: 2, n_ventes_month: 0,
      n_evenements_all: 6, n_evenements_year: 4, n_evenements_month: 2,
    }] });

    const res = await request(app).get('/api/bilan').set(AUTH);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      all: { achats: 5000, ventes: 8000, evenements: 700, resultat: 2300,
        counts: { achats: 5, ventes: 4, evenements: 6 } },
      year: { achats: 3000, ventes: 4000, evenements: 500, resultat: 500,
        counts: { achats: 3, ventes: 2, evenements: 4 } },
      month: { achats: 1000, ventes: 0, evenements: 200, resultat: -1200,
        counts: { achats: 1, ventes: 0, evenements: 2 } },
    });
    expect(query.mock.calls[0][1]).toEqual([USER]);
  });

  it('is scoped to the user and only counts sold animals as ventes', async () => {
    query.mockResolvedValue({ rows: [{}] });
    await request(app).get('/api/bilan').set(AUTH);
    const sql = query.mock.calls[0][0].replace(/\s+/g, ' ');
    expect(sql).toMatch(/user_id = \$1/);
    expect(sql).toMatch(/etat = 'vendu'/);
  });

  it('returns zeros when there is no data', async () => {
    query.mockResolvedValue({ rows: [{}] });
    const res = await request(app).get('/api/bilan').set(AUTH);
    expect(res.body.month).toEqual({ achats: 0, ventes: 0, evenements: 0, resultat: 0,
      counts: { achats: 0, ventes: 0, evenements: 0 } });
  });

  it('requires a login', async () => {
    const res = await request(app).get('/api/bilan');
    expect(res.status).toBe(401);
  });
});
