import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { ZodError } from 'zod';
import { requireAuth } from './auth.js';
import animals from './routes/animals.js';
import stats from './routes/stats.js';
import naissances from './routes/naissances.js';
import vaccinations from './routes/vaccinations.js';
import events from './routes/events.js';
import bilan from './routes/bilan.js';

// Origins the browser may call for Supabase Auth: *.supabase.co plus the configured
// project URL, so a custom domain or a local/self-hosted Supabase also works.
function supabaseOrigins() {
  const origins = new Set(['https://*.supabase.co', 'wss://*.supabase.co']);
  for (const raw of [process.env.SUPABASE_URL, process.env.VITE_SUPABASE_URL]) {
    try {
      const url = new URL(raw);
      origins.add(url.origin);
      origins.add(`${url.protocol === 'http:' ? 'ws' : 'wss'}://${url.host}`);
    } catch {
      // unset or invalid: keep the defaults
    }
  }
  return [...origins];
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        'connect-src': ["'self'", ...supabaseOrigins()],
        'img-src': ["'self'", 'data:', 'blob:'],
      },
    },
  }));
  if (process.env.CORS_ORIGIN) app.use(cors({ origin: process.env.CORS_ORIGIN.split(',') }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan('tiny'));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.use('/api', requireAuth);
  app.use('/api/stats', stats);
  app.use('/api/animals', animals);
  app.use('/api/naissances', naissances);
  app.use('/api/vaccinations', vaccinations);
  app.use('/api/events', events);
  app.use('/api/bilan', bilan);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: err.issues });
    }
    if (err.status && err.status < 500) {
      return res.status(err.status).json({ error: err.expose === false ? 'Bad request' : err.message });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

export default createApp();
