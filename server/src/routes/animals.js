import { Router } from 'express';
import { z } from 'zod';
import { query, withTx } from '../db.js';
import { isoDate, sex, category, etat, id, httpError, FEMALE_ONLY_ETATS, femaleOnlyMessage } from '../validation.js';

const router = Router();

const COLUMNS = 'id, description, sex, category, etat, etat_changed_at, prix_achat, prix_vente, date_vente, created_at';
const SCOPES = {
  active: "and etat not in ('vendu', 'mort')",
  archive: "and etat in ('vendu', 'mort')",
  all: '',
};

const animalFields = z.object({
  description: z.string().trim().min(1),
  sex,
  category,
  etat: etat.default('nouveau'),
  prix_achat: z.number().nonnegative().nullable().optional(),
  prix_vente: z.number().nonnegative().nullable().optional(),
  date_vente: isoDate.nullable().optional(),
});

const todayISO = () => new Date().toISOString().slice(0, 10);

/**
 * Sale fields only exist for a sold animal: when the resulting etat is not "vendu" they are
 * cleared, and a sold animal without a sale date gets today's date.
 */
function saleFields(etat, given, current = {}) {
  if (etat !== 'vendu') return { prix_vente: null, date_vente: null };
  return {
    prix_vente: given.prix_vente !== undefined ? given.prix_vente : current.prix_vente ?? null,
    date_vente: given.date_vente ?? current.date_vente ?? todayISO(),
  };
}

const naissanceBody = z.object({
  date: isoDate,
  descendants: z.array(z.object({ description: z.string().trim().min(1), sex, category })).min(1),
});

// PUT: every animal field optional (only given ones are updated), plus an optional birth.
const updateBody = animalFields
  .extend({ etat })
  .partial()
  .extend({ naissance: naissanceBody.optional() });

const listQuery = z.object({ scope: z.enum(['active', 'archive', 'all']).default('active') });

router.get('/', async (req, res) => {
  const { scope } = listQuery.parse(req.query);
  const { rows } = await query(
    `select ${COLUMNS} from animals where user_id = $1 ${SCOPES[scope]} order by description, id`,
    [req.userId]
  );
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const { rows } = await query(`select ${COLUMNS} from animals where id = $1 and user_id = $2`,
    [id.parse(req.params.id), req.userId]);
  if (!rows[0]) throw httpError(404, 'Animal not found');
  res.json(rows[0]);
});

// A day of slack so a farmer ahead of UTC can still pick their own "today".
const notFuture = isoDate.refine((s) => Date.parse(s) <= Date.now() + 86_400_000, 'Date cannot be in the future');

// Body for POST: the animal, the date its etat started (default: now; afterwards the
// database trigger keeps it up to date), plus an optional birth when it arrives allaitante.
const createBody = animalFields.extend({
  etat_changed_at: notFuture.nullable().optional(),
  naissance: naissanceBody.optional(),
});

const birthNotAllowed = 'A birth can only be recorded for a female whose etat is allaitante';

/** Inserts the naissance, the newborn animals and the links; returns the naissance with its children. */
async function recordBirth(client, userId, motherId, { date, descendants }) {
  const { rows: [birth] } = await client.query(
    `insert into naissance (id_animal, date, nombre_descendants) values ($1, $2, $3)
     returning id, date, nombre_descendants`,
    [motherId, date, descendants.length]
  );
  const { rows: children } = await client.query(
    `insert into animals (user_id, description, sex, category, etat)
     select $1, d, s::sex_t, c::category_t, 'nouveau'
       from unnest($2::text[], $3::text[], $4::text[]) as t(d, s, c)
     returning id, description, sex, category`,
    [userId, descendants.map((d) => d.description), descendants.map((d) => d.sex),
      descendants.map((d) => d.category)]
  );
  await client.query(
    'insert into naissance_detailed (id_naissance, id_fils) select $1, unnest($2::bigint[])',
    [birth.id, children.map((c) => c.id)]
  );
  return { ...birth, descendants: children };
}

router.post('/', async (req, res) => {
  const { naissance, ...a } = createBody.parse(req.body);
  if (a.sex === 'M' && FEMALE_ONLY_ETATS.includes(a.etat)) throw httpError(400, femaleOnlyMessage);
  if (naissance && (a.sex !== 'F' || a.etat !== 'allaitante')) throw httpError(400, birthNotAllowed);

  const sale = saleFields(a.etat, a);
  const insert = (run) => run(
    `insert into animals (user_id, description, sex, category, etat, prix_achat, prix_vente, date_vente, etat_changed_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, coalesce($9::date::timestamptz, now())) returning ${COLUMNS}`,
    [req.userId, a.description, a.sex, a.category, a.etat, a.prix_achat ?? null, sale.prix_vente, sale.date_vente,
      a.etat_changed_at ?? null]
  );

  if (!naissance) {
    const { rows } = await insert(query);
    return res.status(201).json(rows[0]);
  }

  // Mother + birth + children together: all saved or nothing.
  const created = await withTx(async (client) => {
    const { rows: [animal] } = await insert((text, params) => client.query(text, params));
    return { ...animal, naissance: await recordBirth(client, req.userId, animal.id, naissance) };
  });
  res.status(201).json(created);
});

router.put('/:id', async (req, res) => {
  const animalId = id.parse(req.params.id);
  const { naissance, ...fields } = updateBody.parse(req.body);

  const result = await withTx(async (client) => {
    const { rows: [current] } = await client.query(
      `select ${COLUMNS} from animals where id = $1 and user_id = $2 for update`, [animalId, req.userId]);
    if (!current) throw httpError(404, 'Animal not found');

    if ((fields.sex ?? current.sex) === 'M' && FEMALE_ONLY_ETATS.includes(fields.etat ?? current.etat)) {
      throw httpError(400, femaleOnlyMessage);
    }

    if (naissance && ((fields.sex ?? current.sex) !== 'F' || (fields.etat ?? current.etat) !== 'allaitante')) {
      throw httpError(400, birthNotAllowed);
    }

    // Keep the sale fields consistent with the resulting etat.
    const etatAfter = fields.etat ?? current.etat;
    if (fields.etat !== undefined || fields.prix_vente !== undefined || fields.date_vente !== undefined) {
      Object.assign(fields, saleFields(etatAfter, fields, current.etat === 'vendu' ? current : {}));
    }

    let animal = current;
    // Keys come from the zod schema, so they are a fixed whitelist of column names.
    const keys = Object.keys(fields);
    if (keys.length) {
      const set = keys.map((k, i) => `${k} = $${i + 3}`).join(', ');
      ({ rows: [animal] } = await client.query(
        `update animals set ${set} where id = $1 and user_id = $2 returning ${COLUMNS}`,
        [animalId, req.userId, ...keys.map((k) => fields[k])]
      ));
    }
    if (!naissance) return { animal };

    return { animal, naissance: await recordBirth(client, req.userId, animalId, naissance) };
  });

  res.json(result);
});

router.delete('/:id', async (req, res) => {
  const { rowCount } = await query('delete from animals where id = $1 and user_id = $2',
    [id.parse(req.params.id), req.userId]);
  if (!rowCount) throw httpError(404, 'Animal not found');
  res.status(204).end();
});

export default router;
