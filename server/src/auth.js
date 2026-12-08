import { createClient } from '@supabase/supabase-js';

let supabase;

function client() {
  if (!supabase) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY) must be set');
    supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return supabase;
}

// Verifies the Supabase access token and sets req.userId.
export async function requireAuth(req, res, next) {
  const match = /^Bearer (.+)$/i.exec(req.get('authorization') || '');
  if (!match) return res.status(401).json({ error: 'Missing bearer token' });
  try {
    const { data, error } = await client().auth.getUser(match[1]);
    if (error) {
      // Only a rejected token is a 401; network/5xx failures from Supabase Auth are a 503
      // so the client does not sign the user out during a temporary outage.
      const rejected = error.status === 401 || error.status === 403 || error.name === 'AuthApiError';
      return rejected
        ? res.status(401).json({ error: 'Invalid or expired token' })
        : res.status(503).json({ error: 'Authentication service unavailable' });
    }
    if (!data?.user) return res.status(401).json({ error: 'Invalid or expired token' });
    req.userId = data.user.id;
    next();
  } catch (err) {
    next(err);
  }
}
