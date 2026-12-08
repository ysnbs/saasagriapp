import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

router.get('/', async (req, res) => {
  const { rows } = await query(
    `select category, sex, etat, count(*)::int as n
       from animals
      where user_id = $1 and etat not in ('vendu', 'mort')
      group by category, sex, etat`,
    [req.userId]
  );
  const stats = {
    total: 0,
    byCategory: { brebis: 0, veau: 0 },
    byCategorySex: { brebis: { M: 0, F: 0 }, veau: { M: 0, F: 0 } },
    enceinte: 0,
    allaitante: 0,
  };
  for (const { category, sex, etat, n } of rows) {
    stats.total += n;
    stats.byCategory[category] += n;
    stats.byCategorySex[category][sex] += n;
    if (etat === 'enceinte' || etat === 'allaitante') stats[etat] += n;
  }
  res.json(stats);
});

router.get('/archive', async (req, res) => {
  const { rows } = await query(
    `select category, etat, count(*)::int as n
       from animals
      where user_id = $1 and etat in ('vendu', 'mort')
      group by category, etat`,
    [req.userId]
  );
  const stats = {
    total: 0,
    byCategory: { brebis: 0, veau: 0 },
    byEtat: { vendu: 0, mort: 0 },
    byCategoryEtat: { brebis: { vendu: 0, mort: 0 }, veau: { vendu: 0, mort: 0 } },
  };
  for (const { category, etat, n } of rows) {
    stats.total += n;
    stats.byCategory[category] += n;
    stats.byEtat[etat] += n;
    stats.byCategoryEtat[category][etat] += n;
  }
  res.json(stats);
});

export default router;
