import { Router } from 'express';
import { q, tx } from '../db/pool.js';
import { HttpError } from '../services/errors.js';
import { safeFetchText } from '../services/ssrf.js';
import { looksFrench, extractCandidates, buildSourceLesson } from '../services/sourceExtractor.js';
import * as llm from '../services/llm.js';
import { wrap, requireAuth } from '../middleware.js';

const r = Router();
r.use(requireAuth);

r.post('/sources', wrap(async (req, res) => {
  const { url, text } = req.body || {};
  const isLink = !!url;
  // Сырой текст живёт только в этой функции: в БД попадают слова, короткие фрагменты и ссылка.
  let raw = isLink ? await safeFetchText(String(url).trim()) : String(text || '');
  raw = raw.slice(0, 200_000);
  if (raw.trim().length < 200) throw new HttpError(422, 'sources.too_short');
  if (!looksFrench(raw)) throw new HttpError(422, 'sources.not_french');
  const cand = extractCandidates(raw);
  raw = null;
  const { rows: [u] } = await q('SELECT language FROM users WHERE id=$1', [req.userId]);
  const { rows: [a] } = await q('SELECT result_level FROM level_assessments WHERE user_id=$1 ORDER BY id DESC LIMIT 1', [req.userId]);
  const level = a?.result_level && a.result_level !== 'B2' ? a.result_level : 'A1';
  const ai = await llm.analyzeSource({ lang: u.language, level, words: cand.words, fragments: cand.fragments });
  if (ai.words.length < 3) throw new HttpError(422, 'sources.no_words');
  const lesson = buildSourceLesson({ fragments: cand.fragments, words: ai.words });

  const out = await tx(async (run) => {
    const { rows: [s] } = await run(`INSERT INTO user_sources(user_id,url,kind,status,detected_level,fragments) VALUES($1,$2,$3,'ready',$4,$5) RETURNING id`,
      [req.userId, isLink ? String(url).trim() : null, isLink ? 'link' : 'paste', ai.level, JSON.stringify({ fragments: cand.fragments, words: ai.words.map((w) => w.fr) })]);
    const { rows: [l] } = await run(`INSERT INTO lessons(code,level,est_minutes,content_fr,owner_user_id,user_source_id) VALUES($1,$2,10,$3,$4,$5) RETURNING id`,
      [`src-${s.id}`, ai.level, JSON.stringify({ text: lesson.text, vocab: lesson.vocab, examples: lesson.examples, exercises: lesson.exercises }), req.userId, s.id]);
    const vocab = Object.fromEntries(ai.words.map((w) => [w.fr, w.translation]));
    const ex = Object.fromEntries(lesson.exercises.map((e) => [e.id, ai.tip]));
    await run(`INSERT INTO lesson_translations(lesson_id,lang,title,explanation,options,status,origin) VALUES($1,$2,$3,$4,'{}','needs_review','ai')`,
      [l.id, u.language, ai.title, JSON.stringify({ ex, vocab, prompt: {} })]);
    await run('UPDATE user_sources SET lesson_id=$1 WHERE id=$2', [l.id, s.id]);
    let cards = 0;
    for (const w of ai.words) {
      const { rowCount } = await run(`INSERT INTO vocab_cards(user_id,front_fr,back,back_lang,example_fr,user_source_id,back_status)
        VALUES($1,$2,$3,$4,$5,$6,'needs_review') ON CONFLICT DO NOTHING`, [req.userId, w.fr, w.translation, u.language, lesson.examples[w.fr] || null, s.id]);
      cards += rowCount;
    }
    return { sourceId: s.id, lessonId: l.id, level: ai.level, cards, title: ai.title };
  });
  res.json(out);
}));

r.get('/sources', wrap(async (req, res) => {
  const { rows } = await q(`SELECT s.id,s.url,s.kind,s.detected_level,s.lesson_id,s.created_at,
      (SELECT title FROM lesson_translations t WHERE t.lesson_id=s.lesson_id LIMIT 1) AS title
    FROM user_sources s WHERE s.user_id=$1 ORDER BY s.id DESC LIMIT 50`, [req.userId]);
  res.json({ sources: rows });
}));
r.get('/sources/:id', wrap(async (req, res) => {
  const { rows: [s] } = await q('SELECT id,url,kind,status,detected_level,lesson_id,created_at FROM user_sources WHERE id=$1 AND user_id=$2', [Number(req.params.id) || 0, req.userId]);
  if (!s) throw new HttpError(404, 'lesson.not_found');
  res.json(s);
}));

export default r;
