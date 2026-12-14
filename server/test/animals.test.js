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

const mother = { id: 7, description: 'Blanchette', sex: 'F', category: 'brebis', etat: 'enceinte',
  prix_achat: 120.5, created_at: '2026-01-01T00:00:00.000Z' };

/** Runs withTx against a scripted client and returns that client. */
function txWith(results) {
  const client = scriptedClient(results);
  withTx.mockImplementation((fn) => fn(client));
  return client;
}
const sqlOf = (client) => client.query.mock.calls.map(([sql]) => sql.replace(/\s+/g, ' ').trim());

describe('POST /api/animals', () => {
  it('creates an animal for the current user and returns 201', async () => {
    query.mockResolvedValue({ rows: [{ ...mother, etat: 'nouveau' }] });
    const res = await request(app).post('/api/animals').set(AUTH)
      .send({ description: 'Blanchette', sex: 'F', category: 'brebis', prix_achat: 120.5 });
    expect(res.status).toBe(201);
    expect(res.body.description).toBe('Blanchette');
    expect(query.mock.calls[0][1]).toContain(USER);
  });

  it.each([
    [{ sex: 'F', category: 'brebis' }, 'missing description'],
    [{ description: 'x', sex: 'X', category: 'brebis' }, 'bad sex'],
    [{ description: 'x', sex: 'F', category: 'chevre' }, 'bad category'],
    [{ description: 'x', sex: 'F', category: 'veau', etat: 'perdu' }, 'bad etat'],
    [{ description: 'x', sex: 'F', category: 'veau', prix_achat: 'cher' }, 'bad price'],
  ])('rejects invalid body with 400 (%#: %s)', async (body) => {
    const res = await request(app).post('/api/animals').set(AUTH).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
    expect(res.body.details).toBeInstanceOf(Array);
    expect(query).not.toHaveBeenCalled();
  });
});

describe('POST /api/animals with naissance', () => {
  const newMother = { description: 'Noiraude', sex: 'F', category: 'brebis', etat: 'allaitante' };
  const naissance = { date: '2026-11-20', descendants: [
    { description: 'Agneau A', sex: 'M', category: 'brebis' },
    { description: 'Agneau B', sex: 'F', category: 'brebis' },
  ] };

  it('creates the mother, the birth and the children in one transaction', async () => {
    const client = txWith([
      { rows: [{ ...mother, id: 30, ...newMother }] },                  // insert mother
      { rows: [{ id: 5, date: '2026-11-20', nombre_descendants: 2 }] },  // insert naissance
      { rows: [{ id: 31, description: 'Agneau A', sex: 'M', category: 'brebis' },
               { id: 32, description: 'Agneau B', sex: 'F', category: 'brebis' }] }, // children
      { rows: [], rowCount: 2 },                                        // naissance_detailed
    ]);

    const res = await request(app).post('/api/animals').set(AUTH).send({ ...newMother, naissance });

    expect(res.status).toBe(201);
    expect(query).not.toHaveBeenCalled();
    const sql = sqlOf(client);
    expect(sql[0]).toMatch(/^insert into animals \(user_id, description/i);
    expect(sql[1]).toMatch(/^insert into naissance /i);
    expect(client.query.mock.calls[1][1]).toEqual([30, '2026-11-20', 2]);
    expect(sql[2]).toMatch(/^insert into animals /i);
    expect(sql[3]).toMatch(/^insert into naissance_detailed /i);
    expect(res.body.description).toBe('Noiraude');
    expect(res.body.naissance.descendants).toHaveLength(2);
  });

  it('keeps the chosen birth date (not today)', async () => {
    const client = txWith([
      { rows: [{ ...mother, id: 30, ...newMother }] },
      { rows: [{ id: 5, date: '2025-04-01', nombre_descendants: 1 }] },
      { rows: [{ id: 31, description: 'Agneau A', sex: 'M', category: 'brebis' }] },
      { rows: [], rowCount: 1 },
    ]);
    await request(app).post('/api/animals').set(AUTH)
      .send({ ...newMother, naissance: { date: '2025-04-01', descendants: [naissance.descendants[0]] } });
    expect(client.query.mock.calls[1][1][1]).toBe('2025-04-01');
  });

  it('refuses a birth for a new animal that is not a female allaitante', async () => {
    const res = await request(app).post('/api/animals').set(AUTH)
      .send({ ...newMother, etat: 'nouveau', naissance });
    expect(res.status).toBe(400);
    expect(withTx).not.toHaveBeenCalled();
    expect(query).not.toHaveBeenCalled();
  });

  it('creates a plain animal without a transaction when there is no birth', async () => {
    query.mockResolvedValue({ rows: [{ ...mother, id: 30, ...newMother }] });
    const res = await request(app).post('/api/animals').set(AUTH).send(newMother);
    expect(res.status).toBe(201);
    expect(res.body.naissance).toBeUndefined();
    expect(withTx).not.toHaveBeenCalled();
  });
});

describe('sale price and date', () => {
  const today = new Date().toISOString().slice(0, 10);

  it('POST a sold animal keeps its sale price and defaults the sale date to today', async () => {
    query.mockResolvedValue({ rows: [{ ...mother, etat: 'vendu' }] });
    await request(app).post('/api/animals').set(AUTH)
      .send({ description: 'B', sex: 'M', category: 'brebis', etat: 'vendu', prix_vente: 900 });
    const params = query.mock.calls[0][1];
    expect(params).toContain(900);
    expect(params).toContain(today);
  });

  it('POST a non-sold animal drops any sale price', async () => {
    query.mockResolvedValue({ rows: [mother] });
    await request(app).post('/api/animals').set(AUTH)
      .send({ description: 'B', sex: 'F', category: 'brebis', etat: 'nouveau', prix_vente: 900, date_vente: '2026-01-01' });
    const params = query.mock.calls[0][1];
    expect(params).not.toContain(900);
    expect(params).not.toContain('2026-01-01');
  });

  it('PUT etat vendu with a chosen date and price saves them', async () => {
    const client = txWith([{ rows: [mother] }, { rows: [{ ...mother, etat: 'vendu' }] }]);
    const res = await request(app).put('/api/animals/7').set(AUTH)
      .send({ etat: 'vendu', prix_vente: 1200, date_vente: '2026-10-03' });
    expect(res.status).toBe(200);
    const [sql, params] = client.query.mock.calls[1];
    expect(sql).toMatch(/prix_vente = \$\d+/);
    expect(sql).toMatch(/date_vente = \$\d+/);
    expect(params).toEqual(expect.arrayContaining([1200, '2026-10-03']));
  });

  it('PUT leaving vendu clears the sale price and date', async () => {
    const client = txWith([{ rows: [{ ...mother, etat: 'vendu', prix_vente: 1200, date_vente: '2026-10-03' }] },
      { rows: [mother] }]);
    await request(app).put('/api/animals/7').set(AUTH).send({ etat: 'nouveau' });
    const [sql, params] = client.query.mock.calls[1];
    expect(sql).toMatch(/prix_vente = \$\d+/);
    expect(params.filter((v) => v === null).length).toBeGreaterThanOrEqual(2);
  });

  it('rejects a negative sale price', async () => {
    const res = await request(app).post('/api/animals').set(AUTH)
      .send({ description: 'B', sex: 'M', category: 'brebis', etat: 'vendu', prix_vente: -1 });
    expect(res.status).toBe(400);
  });
});

describe('female-only états', () => {
  it('rejects creating a male that is enceinte', async () => {
    const res = await request(app).post('/api/animals').set(AUTH)
      .send({ description: 'Bélier', sex: 'M', category: 'brebis', etat: 'enceinte' });
    expect(res.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });

  it('rejects switching a pregnant ewe to male without changing its etat', async () => {
    const client = txWith([{ rows: [{ ...mother, etat: 'enceinte' }] }]);
    const res = await request(app).put('/api/animals/7').set(AUTH).send({ sex: 'M' });
    expect(res.status).toBe(400);
    expect(sqlOf(client).some((s) => /^update/i.test(s))).toBe(false);
  });
});

describe('GET /api/animals', () => {
  it('rejects an unknown scope with 400', async () => {
    const res = await request(app).get('/api/animals?scope=bogus').set(AUTH);
    expect(res.status).toBe(400);
  });

  it('returns 404 for an animal that is not the user\'s', async () => {
    query.mockResolvedValue({ rows: [] });
    const res = await request(app).get('/api/animals/99').set(AUTH);
    expect(res.status).toBe(404);
    expect(query.mock.calls[0][1]).toEqual([99, USER]);
  });
});

describe('PUT /api/animals/:id with naissance', () => {
  const body = {
    ...mother, etat: 'allaitante',
    naissance: { date: '2026-03-02', descendants: [
      { description: 'Agneau 1', sex: 'M', category: 'brebis' },
      { description: 'Agneau 2', sex: 'F', category: 'brebis' },
    ] },
  };

  it('updates the mother and records the birth and children in one transaction', async () => {
    const client = txWith([
      { rows: [mother] },                                            // select mother (owned)
      { rows: [{ ...mother, etat: 'allaitante' }] },                 // update mother
      { rows: [{ id: 3, date: '2026-03-02', nombre_descendants: 2 }] }, // insert naissance
      { rows: [{ id: 20, description: 'Agneau 1', sex: 'M', category: 'brebis' },
               { id: 21, description: 'Agneau 2', sex: 'F', category: 'brebis' }] }, // insert children
      { rows: [], rowCount: 2 },                                     // insert naissance_detailed
    ]);

    const res = await request(app).put('/api/animals/7').set(AUTH).send(body);

    expect(res.status).toBe(200);
    expect(withTx).toHaveBeenCalledTimes(1);
    expect(query).not.toHaveBeenCalled();
    const sql = sqlOf(client);
    expect(sql[0]).toMatch(/^select .* from animals where id = \$1 and user_id = \$2 for update$/i);
    expect(sql[1]).toMatch(/^update animals set/i);
    expect(sql[2]).toMatch(/^insert into naissance /i);
    expect(sql[3]).toMatch(/^insert into animals /i);
    expect(sql[4]).toMatch(/^insert into naissance_detailed /i);

    expect(client.query.mock.calls[2][1]).toEqual([7, '2026-03-02', 2]);
    expect(client.query.mock.calls[3][1]).toEqual(
      [USER, ['Agneau 1', 'Agneau 2'], ['M', 'F'], ['brebis', 'brebis']]);
    expect(client.query.mock.calls[4][1]).toEqual([3, [20, 21]]);

    expect(res.body).toEqual({
      animal: { ...mother, etat: 'allaitante' },
      naissance: { id: 3, date: '2026-03-02', nombre_descendants: 2, descendants: [
        { id: 20, description: 'Agneau 1', sex: 'M', category: 'brebis' },
        { id: 21, description: 'Agneau 2', sex: 'F', category: 'brebis' },
      ] },
    });
  });

  it('rejects a birth for a male with 400 and inserts nothing', async () => {
    const client = txWith([{ rows: [{ ...mother, sex: 'M' }] }]);
    const { sex, ...noSex } = body;
    const res = await request(app).put('/api/animals/7').set(AUTH).send(noSex);
    expect(res.status).toBe(400);
    expect(sqlOf(client).some((s) => /^insert/i.test(s))).toBe(false);
  });

  it('rejects a birth when the resulting etat is not allaitante', async () => {
    const client = txWith([{ rows: [mother] }]);
    const res = await request(app).put('/api/animals/7').set(AUTH).send({ ...body, etat: 'enceinte' });
    expect(res.status).toBe(400);
    expect(sqlOf(client).some((s) => /^insert/i.test(s))).toBe(false);
  });

  it('rejects a birth with no descendants', async () => {
    const res = await request(app).put('/api/animals/7').set(AUTH)
      .send({ ...body, naissance: { date: '2026-03-02', descendants: [] } });
    expect(res.status).toBe(400);
    expect(withTx).not.toHaveBeenCalled();
  });

  it('returns 404 when the animal is not the user\'s', async () => {
    txWith([{ rows: [] }]);
    const res = await request(app).put('/api/animals/7').set(AUTH).send(body);
    expect(res.status).toBe(404);
  });

  it('plain update returns { animal } without naissance', async () => {
    txWith([{ rows: [mother] }, { rows: [{ ...mother, description: 'Neige' }] }]);
    const res = await request(app).put('/api/animals/7').set(AUTH).send({ description: 'Neige' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ animal: { ...mother, description: 'Neige' } });
  });
});

describe('DELETE /api/animals/:id', () => {
  it('returns 204 when deleted, 404 otherwise', async () => {
    query.mockResolvedValueOnce({ rowCount: 1, rows: [] }).mockResolvedValueOnce({ rowCount: 0, rows: [] });
    expect((await request(app).delete('/api/animals/7').set(AUTH)).status).toBe(204);
    expect((await request(app).delete('/api/animals/7').set(AUTH)).status).toBe(404);
  });
});

describe('etat_changed_at', () => {
  it('is returned with the animals list (set by a database trigger)', async () => {
    query.mockResolvedValue({ rows: [{ ...mother, etat_changed_at: '2026-12-01T08:00:00.000Z' }] });
    const res = await request(app).get('/api/animals?scope=active').set(AUTH);
    expect(res.status).toBe(200);
    expect(query.mock.calls[0][0]).toContain('etat_changed_at');
    expect(res.body[0].etat_changed_at).toBe('2026-12-01T08:00:00.000Z');
  });

  it('can be set when the animal is added', async () => {
    query.mockResolvedValue({ rows: [{ ...mother, etat: 'nouveau' }] });
    const res = await request(app).post('/api/animals').set(AUTH)
      .send({ description: 'x', sex: 'F', category: 'brebis', etat_changed_at: '2026-01-15' });
    expect(res.status).toBe(201);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/coalesce\(\$9::date::timestamptz, now\(\)\)/);
    expect(params[8]).toBe('2026-01-15');
  });

  it('defaults to now when the animal is added without it', async () => {
    query.mockResolvedValue({ rows: [{ ...mother, etat: 'nouveau' }] });
    await request(app).post('/api/animals').set(AUTH).send({ description: 'x', sex: 'F', category: 'brebis' });
    expect(query.mock.calls[0][1][8]).toBeNull();
  });

  it('rejects a date in the future or badly formed', async () => {
    for (const etat_changed_at of ['2999-01-01', '15/01/2026']) {
      const res = await request(app).post('/api/animals').set(AUTH)
        .send({ description: 'x', sex: 'F', category: 'brebis', etat_changed_at });
      expect(res.status).toBe(400);
    }
    expect(query).not.toHaveBeenCalled();
  });

  it('is never written by an update: the database trigger keeps it', async () => {
    query.mockResolvedValue({ rowCount: 1, rows: [{ ...mother, etat: 'nouveau' }] });
    await request(app).put('/api/animals/7').set(AUTH).send({ description: 'y', etat_changed_at: '2000-01-01' });
    for (const [sql, params] of query.mock.calls) {
      expect(sql).not.toMatch(/etat_changed_at\s*=/i);
      expect(params ?? []).not.toContain('2000-01-01');
    }
  });
});
