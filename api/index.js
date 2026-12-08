// Vercel serverless entry. Vercel serves client/dist as static files and
// rewrites /api/* here (see vercel.json). req.url keeps the original path
// (e.g. /api/animals/3), so the Express routes mounted under /api match as-is.
import app from '../server/src/app.js';

export default app;
