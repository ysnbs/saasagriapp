import pg from 'pg';

// bigint (ids, counts) and numeric (prix_achat) as JSON numbers; date as 'YYYY-MM-DD'.
pg.types.setTypeParser(20, Number);
pg.types.setTypeParser(1700, parseFloat);
pg.types.setTypeParser(1082, (v) => v);

let pool;

// pg lets `sslmode` in the URL override the `ssl` option below, and recent pg treats
// sslmode=require as verify-full, which fails on Supabase's certificate chain. Drop it.
function withoutSslMode(url) {
  try {
    const u = new URL(url);
    u.searchParams.delete('sslmode');
    return u.toString();
  } catch {
    return url;
  }
}

// Created lazily so importing the app without env vars does not crash.
// Unnamed queries only: safe behind the Supabase transaction pooler (port 6543).
export function getPool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
    pool = new pg.Pool({
      connectionString: withoutSslMode(process.env.DATABASE_URL),
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: Number(process.env.PG_POOL_MAX) || 3,
    });
  }
  return pool;
}

export const query = (text, params) => getPool().query(text, params);

export async function withTx(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
