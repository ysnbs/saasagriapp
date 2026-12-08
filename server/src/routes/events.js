import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { isoDate } from '../validation.js';

const router = Router();

const COLUMNS = 'id, date, description, prix';
const eventBody = z.object({
  date: isoDate,
  description: z.string().trim().min(1),
  prix: z.number().nonnegative().nullable().optional(),
});

router.get('/', async (req, res) => {
  const { rows } = await query(
    `select ${COLUMNS} from event where user_id = $1 order by date desc, id desc`,
    [req.userId]
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { date, description, prix } = eventBody.parse(req.body);
  const { rows } = await query(
    `insert into event (user_id, date, description, prix) values ($1, $2, $3, $4) returning ${COLUMNS}`,
    [req.userId, date, description, prix ?? null]
  );
  res.status(201).json(rows[0]);
});

export default router;
