import { Router } from 'express';
import { z } from 'zod';
import { query, withTx } from '../db.js';
import { isoDate, sex, category, etat, id, httpError, FEMALE_ONLY_ETATS, femaleOnlyMessage } from '../validation.js';

const router = Router();

const COLUMNS = 'id, description, sex, category, etat, prix_achat, created_at';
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
});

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

router.post('/', async (req, res) => {
  const a = animalFields.parse(req.body);
  if (a.sex === 'M' && FEMALE_ONLY_ETATS.includes(a.etat)) throw httpError(400, femaleOnlyMessage);
  const { rows } = await query(
    `insert into animals (user_id, description, sex, category, etat, prix_achat)
     values ($1, $2, $3, $4, $5, $6) returning ${COLUMNS}`,
    [req.userId, a.description, a.sex, a.category, a.etat, a.prix_achat ?? null]
  );
  res.status(201).json(rows[0]);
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
      throw httpError(400, 'A birth can only be recorded for a female whose etat is allaitante');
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

    const { descendants } = naissance;
    const { rows: [birth] } = await client.query(
      `insert into naissance (id_animal, date, nombre_descendants) values ($1, $2, $3)
       returning id, date, nombre_descendants`,
      [animalId, naissance.date, descendants.length]
    );
    const { rows: children } = await client.query(
      `insert into animals (user_id, description, sex, category, etat)
       select $1, d, s::sex_t, c::category_t, 'nouveau'
         from unnest($2::text[], $3::text[], $4::text[]) as t(d, s, c)
       returning id, description, sex, category`,
      [req.userId, descendants.map((d) => d.description), descendants.map((d) => d.sex),
        descendants.map((d) => d.category)]
    );
    await client.query(
      'insert into naissance_detailed (id_naissance, id_fils) select $1, unnest($2::bigint[])',
      [birth.id, children.map((c) => c.id)]
    );
    return { animal, naissance: { ...birth, descendants: children } };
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
