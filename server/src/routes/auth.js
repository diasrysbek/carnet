import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { q } from '../db/pool.js';
import { HttpError } from '../services/errors.js';
import { wrap, requireAuth, secret, LANGS } from '../middleware.js';
import { getCurrentPath } from '../services/paths.js';

const r = Router();

const cookieOpts = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
});

const setCookie = (res, id) =>
  res.cookie('token', jwt.sign({ sub: id }, secret(), { expiresIn: '7d' }), {
    ...cookieOpts(),
    maxAge: 7 * 86400000,
  });

r.post('/register', wrap(async (req, res) => {
  const { email, password, language } = req.body || {};
  const e = String(email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(e)) throw new HttpError(400, 'auth.invalid_email');
  if (String(password || '').length < 8) throw new HttpError(400, 'auth.weak_password');
  const lang = LANGS.includes(language) ? language : 'ru';
  try {
    const { rows: [u] } = await q('INSERT INTO users(email,password_hash,language) VALUES($1,$2,$3) RETURNING id,email,language', [e, await bcrypt.hash(password, 10), lang]);
    setCookie(res, u.id);
    res.json({ user: u });
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'auth.email_taken');
    throw err;
  }
}));

r.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const { rows: [u] } = await q('SELECT id,email,language,password_hash FROM users WHERE email=$1', [String(email || '').trim().toLowerCase()]);
  if (!u || !(await bcrypt.compare(String(password || ''), u.password_hash))) throw new HttpError(401, 'auth.invalid_credentials');
  setCookie(res, u.id);
  res.json({ user: { id: u.id, email: u.email, language: u.language } });
}));

r.post('/logout', (req, res) => {
  res.clearCookie('token', cookieOpts());
  res.json({ ok: true });
});

r.get('/me', requireAuth, wrap(async (req, res) => {
  const { rows: [user] } = await q('SELECT id,email,language FROM users WHERE id=$1', [req.userId]);
  if (!user) throw new HttpError(401, 'auth.required');
  const { rows: [goal] } = await q('SELECT type,custom_text,target_level FROM goals WHERE user_id=$1 ORDER BY id DESC LIMIT 1', [req.userId]);
  const { rows: [a] } = await q('SELECT result_level FROM level_assessments WHERE user_id=$1 ORDER BY id DESC LIMIT 1', [req.userId]);
  const { rowCount } = await q('SELECT 1 FROM learning_paths WHERE user_id=$1 AND is_active', [req.userId]);
  let progress = null;
  if (rowCount > 0) {
    try {
      const p = await getCurrentPath(req.userId, user.language);
      const cur = p.items.find((i) => i.lessonId === p.currentLessonId);
      progress = { percent: p.percent, targetLevel: p.targetLevel, currentLevel: cur?.level || p.targetLevel };
    } catch { /* маршрут ещё не готов */ }
  }
  res.json({ user, goal: goal || null, level: a?.result_level || null, hasPath: rowCount > 0, progress });
}));

export default r;