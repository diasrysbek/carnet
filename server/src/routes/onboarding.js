import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { q } from '../db/pool.js';
import { HttpError } from '../services/errors.js';
import { LEVELS } from '../services/levels.js';
import { branchFor } from '../services/onboarding.js';
import { newState, next, applyAnswer, evaluate, estimate, TEST_LENGTH } from '../services/placement.js';
import { GOAL_TARGET } from '../services/routeBuilder.js';
import { shuffle } from '../services/util.js';
import { wrap, requireAuth, secret } from '../middleware.js';

const r = Router();
r.use(requireAuth);

r.post('/onboarding/knowledge', wrap(async (req, res) => {
  let b;
  try { b = branchFor(req.body?.answer); } catch { throw new HttpError(400, 'onboarding.bad_answer'); }
  if (b.branch === 'a0') await q('INSERT INTO level_assessments(user_id,branch,result_level) VALUES($1,$2,$3)', [req.userId, b.assessment, b.level]);
  res.json({ branch: b.branch });
}));

const publicQ = (x) => ({ id: x.id, prompt_fr: x.prompt_fr, options: shuffle(x.options) });
const sign = (state, uid) => jwt.sign({ uid, state }, secret(), { expiresIn: '2h' });
const bank = async () => (await q('SELECT id,level,difficulty,prompt_fr,options,answer FROM placement_questions')).rows;

r.post('/placement/start', wrap(async (req, res) => {
  const nx = next(await bank(), newState());
  if (!nx) throw new HttpError(500, 'generic.empty');
  res.json({ token: sign(nx.state, req.userId), question: publicQ(nx.question), n: 1, total: TEST_LENGTH });
}));

r.post('/placement/answer', wrap(async (req, res) => {
  let payload;
  try { payload = jwt.verify(String(req.body?.token || ''), secret()); } catch { throw new HttpError(400, 'onboarding.bad_answer'); }
  if (payload.uid !== req.userId) throw new HttpError(403, 'auth.required');
  const all = await bank();
  const cur = all.find((x) => x.id === payload.state.asked.at(-1));
  if (!cur) throw new HttpError(400, 'onboarding.bad_answer');
  const state = applyAnswer(payload.state, cur, String(req.body?.answer) === cur.answer);
  const ev = evaluate(state);
  if (ev.done) return res.json(ev);
  const nx = next(all, state);
  if (!nx) return res.json({ done: true, suggestA0: false, level: estimate(state.hist) });
  res.json({ done: false, token: sign(nx.state, req.userId), question: publicQ(nx.question), n: state.hist.length + 1, total: TEST_LENGTH });
}));

r.post('/onboarding/level', wrap(async (req, res) => {
  const { level, branch } = req.body || {};
  if (!LEVELS.includes(level) || !['test', 'a0_suggested'].includes(branch)) throw new HttpError(400, 'onboarding.bad_level');
  await q('INSERT INTO level_assessments(user_id,branch,result_level) VALUES($1,$2,$3)', [req.userId, branch, level]);
  res.json({ ok: true });
}));

r.post('/goals', wrap(async (req, res) => {
  const { type, customText } = req.body || {};
  if (!GOAL_TARGET[type]) throw new HttpError(400, 'goal.bad_type');
  await q('INSERT INTO goals(user_id,type,custom_text,target_level) VALUES($1,$2,$3,$4)', [req.userId, type, type === 'other' ? String(customText || '').slice(0, 300) : null, GOAL_TARGET[type]]);
  res.json({ ok: true });
}));

export default r;
