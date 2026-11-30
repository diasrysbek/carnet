import { Router } from 'express';
import { q } from '../db/pool.js';
import { HttpError } from '../services/errors.js';
import { review } from '../services/srs.js';
import { localizeCard } from '../services/cards.js';
import { looksFrench, extractCandidates, withExamples } from '../services/sourceExtractor.js';
import { wrap, requireAuth } from '../middleware.js';

const r = Router();
r.use(requireAuth);

r.get('/vocab/due', wrap(async (req, res) => {
  const { rows: [u] } = await q('SELECT language FROM users WHERE id=$1', [req.userId]);
  const { rows } = await q(`SELECT id,front_fr,back,back_lang,pron,example_fr,example_back,back_status,lesson_id FROM vocab_cards
    WHERE user_id=$1 AND due_at<=now() ORDER BY due_at LIMIT 50`, [req.userId]);
  const ids = [...new Set(rows.map((c) => c.lesson_id).filter(Boolean))];
  const content = {}, trs = {};
  if (ids.length) {
    for (const l of (await q('SELECT id,content_fr FROM lessons WHERE id = ANY($1::int[])', [ids])).rows) content[l.id] = l.content_fr;
    for (const x of (await q('SELECT lesson_id,lang,explanation,status FROM lesson_translations WHERE lesson_id = ANY($1::int[])', [ids])).rows) (trs[x.lesson_id] ||= []).push(x);
  }
  res.json({
    cards: rows.map((c) => { const out = localizeCard(c, content[c.lesson_id], trs[c.lesson_id] || [], u.language); delete out.lesson_id; return out; }),
  });
}));
r.get('/vocab/stats', wrap(async (req, res) => {
  const { rows: [s] } = await q(`SELECT count(*)::int AS total, count(*) FILTER (WHERE due_at<=now())::int AS due FROM vocab_cards WHERE user_id=$1`, [req.userId]);
  res.json(s);
}));
r.post('/vocab/:id/review', wrap(async (req, res) => {
  const { rows: [c] } = await q('SELECT * FROM vocab_cards WHERE id=$1 AND user_id=$2', [Number(req.params.id) || 0, req.userId]);
  if (!c) throw new HttpError(404, 'lesson.not_found');
  let n;
  try { n = review({ ease: Number(c.ease), interval_days: c.interval_days, repetitions: c.repetitions }, Number(req.body?.quality)); }
  catch { throw new HttpError(400, 'generic.bad_quality'); }
  await q('UPDATE vocab_cards SET ease=$1,interval_days=$2,repetitions=$3,due_at=$4,last_reviewed_at=$5 WHERE id=$6', [n.ease, n.interval_days, n.repetitions, n.due_at, n.last_reviewed_at, c.id]);
  res.json({ nextDue: n.due_at, intervalDays: n.interval_days });
}));
r.post('/vocab', wrap(async (req, res) => {
  const { front_fr, back, example_fr } = req.body || {};
  if (!front_fr || !back) throw new HttpError(400, 'generic.bad_card');
  const { rows: [u] } = await q('SELECT language FROM users WHERE id=$1', [req.userId]);
  await q(`INSERT INTO vocab_cards(user_id,front_fr,back,back_lang,example_fr,back_status) VALUES($1,$2,$3,$4,$5,'approved') ON CONFLICT DO NOTHING`,
    [req.userId, String(front_fr).slice(0, 80), String(back).slice(0, 120), u.language, example_fr ? String(example_fr).slice(0, 200) : null]);
  res.json({ ok: true });
}));

// Свои слова: текст обрабатывается на лету и нигде не сохраняется. В карточки попадают только слова и короткие примеры.
r.post('/vocab/extract', wrap(async (req, res) => {
  const text = String(req.body?.text || '').slice(0, 50000);
  if (text.trim().length < 120) throw new HttpError(422, 'sources.too_short');
  if (!looksFrench(text)) throw new HttpError(422, 'sources.not_french');
  const { words, fragments } = extractCandidates(text);
  const { rows: [u] } = await q('SELECT language FROM users WHERE id=$1', [req.userId]);
  const { rows } = await q(`SELECT lt.lang, lt.explanation->'vocab' AS v FROM lesson_translations lt JOIN lessons l ON l.id=lt.lesson_id
    WHERE l.owner_user_id IS NULL AND lt.lang IN ($1,'en')`, [u.language]);
  const dict = {}; // слова из наших уроков подставляются с готовым переводом; язык ученика важнее английского
  for (const lang of ['en', u.language]) for (const row of rows.filter((x) => x.lang === lang)) for (const [k, v] of Object.entries(row.v || {})) dict[k.toLowerCase()] = v;
  const { rows: have } = await q('SELECT lower(front_fr) AS w FROM vocab_cards WHERE user_id=$1', [req.userId]);
  const owned = new Set(have.map((x) => x.w));
  res.json({ words: withExamples(words, fragments).filter((w) => !owned.has(w.fr)).map((w) => ({ ...w, back: dict[w.fr] || '' })) });
}));

r.post('/vocab/bulk', wrap(async (req, res) => {
  const { rows: [u] } = await q('SELECT language FROM users WHERE id=$1', [req.userId]);
  const list = (Array.isArray(req.body?.cards) ? req.body.cards : []).slice(0, 40)
    .map((c) => ({ fr: String(c?.front_fr || '').trim().slice(0, 80), back: String(c?.back || '').trim().slice(0, 120), ex: c?.example_fr ? String(c.example_fr).trim().slice(0, 200) : null }))
    .filter((c) => c.fr && c.back);
  let added = 0;
  for (const c of list) {
    const { rowCount } = await q(`INSERT INTO vocab_cards(user_id,front_fr,back,back_lang,example_fr,back_status) VALUES($1,$2,$3,$4,$5,'approved') ON CONFLICT DO NOTHING`, [req.userId, c.fr, c.back, u.language, c.ex]);
    added += rowCount;
  }
  res.json({ added });
}));

r.get('/vocab/mine', wrap(async (req, res) => {
  const { rows } = await q('SELECT id,front_fr,back,example_fr FROM vocab_cards WHERE user_id=$1 AND lesson_id IS NULL ORDER BY id DESC LIMIT 200', [req.userId]);
  res.json({ cards: rows });
}));
r.delete('/vocab/:id', wrap(async (req, res) => {
  await q('DELETE FROM vocab_cards WHERE id=$1 AND user_id=$2 AND lesson_id IS NULL', [Number(req.params.id) || 0, req.userId]);
  res.json({ ok: true });
}));

export default r;
