import { Router } from 'express';
import { q } from '../db/pool.js';
import { HttpError } from '../services/errors.js';
import { SCENARIOS, buildSystemPrompt, sanitizeHistory, parseChatReply, makeLimiter } from '../services/chat.js';
import { chatTurn } from '../services/llm.js';
import { wrap, requireAuth } from '../middleware.js';

const r = Router();
r.use(requireAuth);
const allow = makeLimiter(40, 3600_000); // защита от лишних расходов: 40 реплик в час на человека

r.post('/chat', wrap(async (req, res) => {
  const { scenario, messages } = req.body || {};
  if (!SCENARIOS.includes(scenario)) throw new HttpError(400, 'chat.bad_scenario');
  if (!allow(req.userId)) throw new HttpError(429, 'llm.rate_limited');
  const { rows: [u] } = await q('SELECT language FROM users WHERE id=$1', [req.userId]);
  const { rows: [a] } = await q('SELECT result_level FROM level_assessments WHERE user_id=$1 ORDER BY id DESC LIMIT 1', [req.userId]);
  const level = a?.result_level === 'B2' ? 'B1' : a?.result_level || 'A1';
  const history = sanitizeHistory(messages);
  const reply = parseChatReply(await chatTurn({ system: buildSystemPrompt({ scenario, level, lang: u.language }), messages: history }));
  if (Array.isArray(messages) && messages.length) await q('INSERT INTO practice_log(user_id,scenario) VALUES($1,$2)', [req.userId, scenario]);
  res.json({ ...reply, level });
}));

export default r;
