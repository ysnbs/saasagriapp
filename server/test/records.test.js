import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { AUTH, USER, scriptedClient } from './mocks.js';
import { query, withTx } from '../src/db.js';

vi.mock('@supabase/supabase-js', async () => (await import('./mocks.js')).supabaseMock());
vi.mock('../src/db.js', () => ({ query: vi.fn(), withTx: vi.fn() }));

let app;
beforeAll(async () => {
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'anon';
  app = (await import('../src/app.js')).createApp();
});
beforeEach(() => { query.mockReset(); withTx.mockReset(); });

function txWith(results) {
  const client = scriptedClient(results);
  withTx.mockImplementation((fn) => fn(client));
  return client;
}

describe('GET /api/naissances', () => {
  it('lists births scoped to the user, optionally filtered by mother', async () => {
    const row = { id: 3, date: '2026-03-02', nombre_descendants: 1, mere: { id: 7, description: 'Blanchette' },
      descendants: [{ id: 20, description: 'Agneau', sex: 'M', category: 'brebis' }] };
    query.mockResolvedValue({ rows: [row] });

    const res = await request(app).get('/api/naissances?mere=7').set(AUTH);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([row]);
    expect(query.mock.calls[0][1]).toEqual([USER, 7]);
  });

  it('rejects a non-numeric mere with 400', async () => {
    const res = await request(app).get('/api/naissances?mere=abc').set(AUTH);
    expect(res.status).toBe(400);
  });
});

describe('GET /api/vaccinations', () => {
  it('passes the animal filter and returns rows as-is', async () => {
    query.mockResolvedValue({ rows: [] });
    const res = await request(app).get('/api/vaccinations?animal=5').set(AUTH);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
    expect(query.mock.calls[0][1]).toEqual([USER, 5]);
  });

  it('without filter passes null', async () => {
    query.mockResolvedValue({ rows: [] });
    await request(app).get('/api/vaccinations').set(AUTH);
    expect(query.mock.calls[0][1]).toEqual([USER, null]);
  });
});

describe('POST /api/vaccinations', () => {
  const created = { id: 9, date: '2026-04-01', description: 'Enterotoxemie' };

  it('creates a vaccination for owned animals in one transaction', async () => {
    const client = txWith([
      { rows: [{ id: 1, description: 'A' }, { id: 2, description: 'B' }] }, // owned animals
      { rows: [created] },                                                  // insert vaccination
      { rows: [], rowCount: 2 },                                            // insert details
    ]);

    const res = await request(app).post('/api/vaccinations').set(AUTH)
      .send({ date: '2026-04-01', description: 'Enterotoxemie', animal_ids: [1, 2, 2] });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ ...created, animals: [{ id: 1, description: 'A' }, { id: 2, description: 'B' }] });
    expect(client.query.mock.calls[0][1]).toEqual([USER, [1, 2]]);
    expect(client.query.mock.calls[2][1]).toEqual([9, [1, 2]]);
  });

  it('rejects ids that are not the user\'s with 400 and inserts nothing', async () => {
    const client = txWith([{ rows: [{ id: 1, description: 'A' }] }]);
    const res = await request(app).post('/api/vaccinations').set(AUTH)
      .send({ date: '2026-04-01', description: 'x', animal_ids: [1, 99] });
    expect(res.status).toBe(400);
    expect(client.query).toHaveBeenCalledTimes(1);
  });

  it('all:true selects every active animal of the user', async () => {
    const client = txWith([
      { rows: [{ id: 1, description: 'A' }] },
      { rows: [created] },
      { rows: [], rowCount: 1 },
    ]);
    const res = await request(app).post('/api/vaccinations').set(AUTH)
      .send({ date: '2026-04-01', description: 'Enterotoxemie', all: true });
    expect(res.status).toBe(201);
    expect(client.query.mock.calls[0][1]).toEqual([USER]);
    expect(client.query.mock.calls[0][0]).toMatch(/etat not in \('vendu', 'mort'\)/);
  });

  it.each([
    [{ date: '2026-04-01', description: 'x' }],
    [{ date: '2026-04-01', description: 'x', animal_ids: [] }],
    [{ date: '01/04/2026', description: 'x', animal_ids: [1] }],
    [{ date: '2026-04-01', description: '', animal_ids: [1] }],
  ])('rejects invalid body with 400 (%#)', async (body) => {
    const res = await request(app).post('/api/vaccinations').set(AUTH).send(body);
    expect(res.status).toBe(400);
    expect(withTx).not.toHaveBeenCalled();
  });
});

describe('events', () => {
  it('POST /api/events creates an event (201)', async () => {
    query.mockResolvedValue({ rows: [{ id: 1, date: '2026-05-01', description: 'Tonte' }] });
    const res = await request(app).post('/api/events').set(AUTH).send({ date: '2026-05-01', description: 'Tonte' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 1, date: '2026-05-01', description: 'Tonte' });
    expect(query.mock.calls[0][1]).toEqual([USER, '2026-05-01', 'Tonte', null]);
  });

  it('POST /api/events stores an optional price', async () => {
    query.mockResolvedValue({ rows: [{ id: 2, date: '2026-05-02', description: 'Foin', prix: 350 }] });
    const res = await request(app).post('/api/events').set(AUTH)
      .send({ date: '2026-05-02', description: 'Foin', prix: 350 });
    expect(res.status).toBe(201);
    expect(query.mock.calls[0][1]).toEqual([USER, '2026-05-02', 'Foin', 350]);
  });

  it('POST /api/events rejects a negative price', async () => {
    const res = await request(app).post('/api/events').set(AUTH)
      .send({ date: '2026-05-02', description: 'Foin', prix: -5 });
    expect(res.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });

  it('POST /api/events rejects a bad date with 400', async () => {
    const res = await request(app).post('/api/events').set(AUTH).send({ date: 'hier', description: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.details).toBeInstanceOf(Array);
  });

  it('malformed JSON is a 400, not a 500', async () => {
    const res = await request(app).post('/api/events').set(AUTH)
      .set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
});
