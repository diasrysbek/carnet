import { Router } from 'express';
import { q } from '../db/pool.js';
import { HttpError } from '../services/errors.js';
import { generatePath, getCurrentPath } from '../services/paths.js';
import { GOAL_TARGET } from '../services/routeBuilder.js';
import { wrap, requireAuth, LANGS } from '../middleware.js';

const r = Router();
r.use(requireAuth);
const langOf = async (id) => (await q('SELECT language FROM users WHERE id=$1', [id])).rows[0].language;

r.post('/paths/generate', wrap(async (req, res) => {
  await generatePath(req.userId);
  res.json(await getCurrentPath(req.userId, await langOf(req.userId)));
}));
r.get('/paths/current', wrap(async (req, res) => res.json(await getCurrentPath(req.userId, await langOf(req.userId)))));

r.patch('/me', wrap(async (req, res) => {
  if (!LANGS.includes(req.body?.language)) throw new HttpError(400, 'generic.bad_language');
  await q('UPDATE users SET language=$1 WHERE id=$2', [req.body.language, req.userId]);
  res.json({ ok: true });
}));

r.patch('/profile/goal', wrap(async (req, res) => {
  const { type, customText } = req.body || {};
  if (!GOAL_TARGET[type]) throw new HttpError(400, 'goal.bad_type');
  await q('INSERT INTO goals(user_id,type,custom_text,target_level) VALUES($1,$2,$3,$4)', [req.userId, type, type === 'other' ? String(customText || '').slice(0, 300) : null, GOAL_TARGET[type]]);
  await generatePath(req.userId); // пройденные уроки сохраняются, меняется порядок
  res.json(await getCurrentPath(req.userId, await langOf(req.userId)));
}));

export default r;
