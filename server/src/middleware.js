import jwt from 'jsonwebtoken';
import { HttpError } from './services/errors.js';

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
export const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET не задан в .env');
  return process.env.JWT_SECRET;
};
export function requireAuth(req, res, next) {
  try { req.userId = jwt.verify(req.cookies.token || '', secret()).sub; next(); }
  catch { next(new HttpError(401, 'auth.required')); }
}
// Защита от CSRF: cookie SameSite=Lax плюс обязательный заголовок, который чужой сайт без CORS поставить не может.
export function csrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.get('x-requested-with') === 'fetch') return next();
  next(new HttpError(403, 'auth.csrf'));
}
export function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  const known = typeof err.code === 'string' && /^[a-z]+(\.[a-z_]+)+$/.test(err.code);
  if (!known) console.error(err);
  res.status(known ? err.status || 400 : 500).json({ error: known ? err.code : 'generic' });
}
export const LANGS = ['ru', 'kk', 'en'];
