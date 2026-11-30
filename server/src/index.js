import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { csrf, errorHandler } from './middleware.js';
import auth from './routes/auth.js';
import onboarding from './routes/onboarding.js';
import paths from './routes/paths.js';
import lessons from './routes/lessons.js';
import vocab from './routes/vocab.js';
import progress from './routes/progress.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '400kb' }));
app.use(cookieParser());
app.use('/api', csrf);
app.use('/api/auth', auth);
for (const r of [onboarding, paths, lessons, vocab, progress]) app.use('/api', r);
app.use('/api', (req, res) => res.status(404).json({ error: 'generic' }));

// В production сервер сам отдаёт собранный клиент.
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}
app.use(errorHandler);

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`API: http://localhost:${port}`));