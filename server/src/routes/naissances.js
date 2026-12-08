import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { id } from '../validation.js';

const router = Router();

const listQuery = z.object({ mere: id.optional() });

router.get('/', async (req, res) => {
  const { mere } = listQuery.parse(req.query);
  const { rows } = await query(
    // nombre_descendants is counted from the linked children, so it stays right
    // when a child record is later deleted.
    `select n.id, n.date,
            (select count(*)::int from naissance_detailed nd where nd.id_naissance = n.id) as nombre_descendants,
            json_build_object('id', m.id, 'description', m.description) as mere,
            coalesce((
              select json_agg(json_build_object('id', c.id, 'description', c.description,
                                                'sex', c.sex, 'category', c.category)
                              order by c.description)
                from naissance_detailed nd
                join animals c on c.id = nd.id_fils
               where nd.id_naissance = n.id
            ), '[]'::json) as descendants
       from naissance n
       join animals m on m.id = n.id_animal
      where m.user_id = $1 and ($2::bigint is null or n.id_animal = $2)
      order by n.date desc, n.id desc`,
    [req.userId, mere ?? null]
  );
  res.json(rows);
});

export default router;
