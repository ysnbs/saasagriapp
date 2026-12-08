import { Router } from 'express';
import { z } from 'zod';
import { query, withTx } from '../db.js';
import { isoDate, id, httpError } from '../validation.js';

const router = Router();

const listQuery = z.object({ animal: id.optional() });

const createBody = z.object({
  date: isoDate,
  description: z.string().trim().min(1),
  animal_ids: z.array(z.number().int().positive()).min(1).optional(),
  all: z.literal(true).optional(),
}).refine((b) => b.all || b.animal_ids, { message: 'Provide animal_ids or all: true', path: ['animal_ids'] });

router.get('/', async (req, res) => {
  const { animal } = listQuery.parse(req.query);
  const { rows } = await query(
    `select v.id, v.date, v.description,
            coalesce(json_agg(json_build_object('id', a.id, 'description', a.description)
                              order by a.description) filter (where a.id is not null), '[]'::json) as animals
       from vaccination v
       left join vaccination_detailed vd on vd.id_vacc = v.id
       left join animals a on a.id = vd.id_animal
      where v.user_id = $1
        and ($2::bigint is null or exists (
              select 1 from vaccination_detailed x where x.id_vacc = v.id and x.id_animal = $2))
      group by v.id
      order by v.date desc, v.id desc`,
    [req.userId, animal ?? null]
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const body = createBody.parse(req.body);

  const created = await withTx(async (client) => {
    let animals;
    if (body.all) {
      ({ rows: animals } = await client.query(
        `select id, description from animals
          where user_id = $1 and etat not in ('vendu', 'mort') order by description`,
        [req.userId]
      ));
      if (!animals.length) throw httpError(400, 'No active animals to vaccinate');
    } else {
      const ids = [...new Set(body.animal_ids)];
      ({ rows: animals } = await client.query(
        'select id, description from animals where user_id = $1 and id = any($2::bigint[]) order by description',
        [req.userId, ids]
      ));
      if (animals.length !== ids.length) throw httpError(400, 'Unknown animal id');
    }

    const { rows: [vacc] } = await client.query(
      'insert into vaccination (user_id, date, description) values ($1, $2, $3) returning id, date, description',
      [req.userId, body.date, body.description]
    );
    await client.query(
      'insert into vaccination_detailed (id_vacc, id_animal) select $1, unnest($2::bigint[])',
      [vacc.id, animals.map((a) => a.id)]
    );
    return { ...vacc, animals };
  });

  res.status(201).json(created);
});

export default router;
