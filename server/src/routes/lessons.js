import { Router } from 'express';
import { q } from '../db/pool.js';
import { HttpError } from '../services/errors.js';
import { isCorrect, publicExercise, shownAnswer, scoreOf } from '../services/exercises.js';
import { regeneratePath, getCurrentPath } from '../services/paths.js';
import { exampleFor } from '../services/examples.js';
import { wrap, requireAuth } from '../middleware.js';

const r = Router();
r.use(requireAuth);

async function load(userId, id) {
  const { rows: [lesson] } = await q('SELECT * FROM lessons WHERE id=$1 AND (owner_user_id IS NULL OR owner_user_id=$2)', [Number(id) || 0, userId]);
  if (!lesson) throw new HttpError(404, 'lesson.not_found');
  const { rows: trs } = await q('SELECT * FROM lesson_translations WHERE lesson_id=$1', [lesson.id]);
  const { rows: [u] } = await q('SELECT language FROM users WHERE id=$1', [userId]);
  const tr = trs.find((x) => x.lang === u.language) || trs.find((x) => x.lang === 'en') || trs[0] || null;
  return { lesson, tr, lang: u.language, exercises: lesson.content_fr.exercises || [] };
}
const getProgress = async (userId, lessonId) =>
  (await q('SELECT * FROM user_progress WHERE user_id=$1 AND lesson_id=$2', [userId, lessonId])).rows[0];

r.get('/lessons/:id', wrap(async (req, res) => {
  const { lesson, tr, lang, exercises } = await load(req.userId, req.params.id);
  res.json({
    id: lesson.id, level: lesson.level, minutes: lesson.est_minutes, title: tr?.title || lesson.code,
    translationStatus: tr?.status || 'needs_review', translationLang: tr?.lang || null, fallback: !!tr && tr.lang !== lang,
    text: lesson.content_fr.text || [], vocab: lesson.content_fr.vocab || [],
    lines: tr?.explanation?.lines || [], pron: tr?.explanation?.pron || [], intro: tr?.explanation?.intro || null,
    exercises: exercises.map((e) => publicExercise(e, tr)),
  });
}));

r.post('/lessons/:id/check', wrap(async (req, res) => {
  const { lesson, tr, exercises } = await load(req.userId, req.params.id);
  const ex = exercises.find((e) => e.id === req.body?.exerciseId);
  if (!ex) throw new HttpError(404, 'lesson.not_found');
  const correct = isCorrect(ex, req.body?.answer);
  const prev = await getProgress(req.userId, lesson.id);
  const mistakes = { ...(prev?.mistakes || {}) };
  if (!correct) mistakes[ex.id] = (mistakes[ex.id] || 0) + 1;
  await q(`INSERT INTO user_progress(user_id,lesson_id,status,attempts,mistakes) VALUES($1,$2,'in_progress',1,$3)
    ON CONFLICT (user_id,lesson_id) DO UPDATE SET attempts=user_progress.attempts+1, mistakes=$3`, [req.userId, lesson.id, JSON.stringify(mistakes)]);
  res.json({ correct, correctAnswer: correct ? null : shownAnswer(ex, tr), explanation: tr?.explanation?.ex?.[ex.id] || null });
}));

r.post('/lessons/:id/complete', wrap(async (req, res) => {
  const { lesson, tr, lang, exercises } = await load(req.userId, req.params.id);
  const prev = await getProgress(req.userId, lesson.id);
  const score = scoreOf(exercises.length, prev?.mistakes);
  await q(`INSERT INTO user_progress(user_id,lesson_id,status,score,attempts,mistakes,completed_at) VALUES($1,$2,'done',$3,0,'{}',now())
    ON CONFLICT (user_id,lesson_id) DO UPDATE SET status='done', score=$3, mistakes='{}', completed_at=now()`, [req.userId, lesson.id, score]);
  let cards = 0;
  for (const w of lesson.content_fr.vocab || []) {
    const back = tr?.explanation?.vocab?.[w];
    if (!back) continue;
    const exm = lesson.content_fr.examples?.[w]
      ? { fr: lesson.content_fr.examples[w], back: null }
      : exampleFor(lesson.content_fr.text, tr?.explanation?.lines, w);
    const { rows: [row] } = await q(`INSERT INTO vocab_cards(user_id,front_fr,back,back_lang,pron,example_fr,example_back,lesson_id,back_status)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)
      ON CONFLICT (user_id, lower(front_fr)) DO UPDATE SET back=EXCLUDED.back, back_lang=EXCLUDED.back_lang, back_status=EXCLUDED.back_status,
        pron=COALESCE(EXCLUDED.pron, vocab_cards.pron), example_fr=COALESCE(EXCLUDED.example_fr, vocab_cards.example_fr),
        example_back=COALESCE(EXCLUDED.example_back, vocab_cards.example_back)
      RETURNING (xmax = 0) AS inserted`,
    [req.userId, w, back, tr.lang || lang, tr?.explanation?.vocabPron?.[w] || null, exm.fr, exm.back, lesson.id, tr.status]);
    if (row?.inserted) cards += 1;
  }
  await regeneratePath(req.userId);
  const path = await getCurrentPath(req.userId, lang);
  res.json({ score, newCards: cards, percent: path.percent, nextLessonId: path.currentLessonId, inPath: path.items.some((i) => i.lessonId === lesson.id) });
}));

export default r;
