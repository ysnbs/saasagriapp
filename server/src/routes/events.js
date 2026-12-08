import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { isoDate } from '../validation.js';

const router = Router();

const eventBody = z.object({ date: isoDate, description: z.string().trim().min(1) });

router.get('/', async (req, res) => {
  const { rows } = await query(
    'select id, date, description from event where user_id = $1 order by date desc, id desc',
    [req.userId]
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { date, description } = eventBody.parse(req.body);
  const { rows } = await query(
    'insert into event (user_id, date, description) values ($1, $2, $3) returning id, date, description',
    [req.userId, date, description]
  );
  res.status(201).json(rows[0]);
});

export default router;
