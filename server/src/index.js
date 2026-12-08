// Container entry (Docker / Render / Azure): API + built React app on one port.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import app from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const staticDir = process.env.STATIC_DIR || path.resolve(__dirname, '../../client/dist');
const indexHtml = path.join(staticDir, 'index.html');

if (fs.existsSync(indexHtml)) {
  app.use(express.static(staticDir, { index: false, maxAge: '1h' }));
  // SPA fallback: any non-API GET returns index.html.
  app.get(/^(?!\/api(\/|$)).*/, (req, res) => res.sendFile(indexHtml));
} else {
  console.warn(`No client build at ${staticDir}; serving the API only.`);
}

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Listening on :${port}`));
