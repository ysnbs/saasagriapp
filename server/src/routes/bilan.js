import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

const PERIODS = { all: 'true', year: "date_trunc('year', current_date)", month: "date_trunc('month', current_date)" };

/** sum + count of `value` over rows whose `day` falls in each period. */
function measure(name, value, day) {
  return Object.entries(PERIODS).flatMap(([period, start]) => {
    const inPeriod = period === 'all' ? 'true' : `${day} >= ${start}`;
    return [
      `coalesce(sum(${value}) filter (where ${inPeriod}), 0) as ${name}_${period}`,
      `count(${value}) filter (where ${inPeriod})::int as n_${name}_${period}`,
    ];
  }).join(', ');
}

// Achats: purchase prices, by the day the animal was added.
// Ventes: sale prices of sold animals, by sale date.
// Evenements: event prices, by event date.
const SQL = `
  select a.*, v.*, e.*
    from (select ${measure('achats', 'prix_achat', 'created_at::date')}
            from animals where user_id = $1 and prix_achat is not null) a,
         (select ${measure('ventes', 'prix_vente', 'date_vente')}
            from animals where user_id = $1 and etat = 'vendu' and prix_vente is not null) v,
         (select ${measure('evenements', 'prix', 'date')}
            from event where user_id = $1 and prix is not null) e`;

router.get('/', async (req, res) => {
  const { rows: [row = {}] } = await query(SQL, [req.userId]);
  const n = (key) => Number(row[key] ?? 0);
  const bilan = {};
  for (const period of Object.keys(PERIODS)) {
    const achats = n(`achats_${period}`);
    const ventes = n(`ventes_${period}`);
    const evenements = n(`evenements_${period}`);
    bilan[period] = {
      achats,
      ventes,
      evenements,
      resultat: Math.round((ventes - achats - evenements) * 100) / 100,
      counts: { achats: n(`n_achats_${period}`), ventes: n(`n_ventes_${period}`), evenements: n(`n_evenements_${period}`) },
    };
  }
  res.json(bilan);
});

export default router;
