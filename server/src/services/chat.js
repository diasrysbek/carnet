import { HttpError } from './errors.js';

export const SCENARIOS = ['cafe', 'introduce', 'directions', 'shopping', 'restaurant', 'hotel', 'doctor', 'phone', 'interview', 'free'];
const SCENE = {
  cafe: 'You are a waiter in a café in Paris. The learner is a customer.',
  introduce: 'You are a friendly person meeting the learner at a party for the first time.',
  directions: 'You are a local in Lyon. The learner is a tourist asking for directions.',
  shopping: 'You are a shop assistant in a clothes shop. The learner is a customer.',
  restaurant: 'You are a waiter in a restaurant. The learner is a guest.',
  hotel: 'You are a hotel receptionist. The learner is checking in.',
  doctor: 'You are a doctor. The learner is a patient describing a mild problem.',
  phone: 'You are a colleague on the phone. The learner calls to arrange a meeting.',
  interview: 'You are an interviewer for a simple job. The learner is a candidate.',
  free: 'You are a friendly French-speaking friend. Chat about everyday life.',
};
const LEVEL_RULES = {
  A0: 'Use only very simple words and sentences of at most 6 words. Present tense only.',
  A1: 'Use simple sentences, present tense and common words.',
  A2: 'Use short sentences: present, passé composé and near future. Common vocabulary.',
  B1: 'Use natural speech and a variety of tenses, but no rare words.',
};
const LANG = { ru: 'Russian', kk: 'Kazakh (Cyrillic script)', en: 'English' };

export function buildSystemPrompt({ scenario, level, lang }) {
  const lv = LEVEL_RULES[level] ? level : 'A1';
  return `You are a French conversation partner for a language learner.
Scene: ${SCENE[scenario]}
Learner level: ${lv}. ${LEVEL_RULES[lv]}
Rules: stay in the scene. "reply_fr" is French only, 1-3 short sentences, and ends with a simple question or prompt so the conversation continues.
If the learner's last message contains a mistake, fill "correction"; otherwise use null. Ignore missing accents and capital letters unless they change the meaning.
Write "reply_tr" and "correction.why" in ${LANG[lang] || 'English'}. Keep "why" to one short rule.
Output ONLY one JSON object: {"reply_fr":"...","reply_tr":"...","correction":null or {"better":"corrected French sentence","why":"..."},"hints":["up to 3 short French phrases the learner could say next"]}`;
}

export function sanitizeHistory(messages) {
  const out = (Array.isArray(messages) ? messages : []).slice(-10)
    .map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: String(m?.content ?? '').trim().slice(0, 500) }))
    .filter((m) => m.content);
  while (out.length && out[0].role !== 'user') out.shift();
  if (!out.length || out.at(-1).role !== 'user') return [{ role: 'user', content: 'Begin the scene with your first line.' }];
  // реплики ассистента возвращаем модели в том же JSON-формате, чтобы она не сбивалась
  return out.map((m) => (m.role === 'assistant' ? { role: 'assistant', content: JSON.stringify({ reply_fr: m.content }) } : m));
}

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
export function parseChatReply(text) {
  const m = String(text).match(/\{[\s\S]*\}/);
  let o;
  try { o = JSON.parse(m?.[0]); } catch { throw new HttpError(502, 'llm.failed'); }
  const reply_fr = str(o?.reply_fr, 400);
  if (!reply_fr) throw new HttpError(502, 'llm.failed');
  const better = str(o?.correction?.better, 300);
  return {
    reply_fr,
    reply_tr: str(o?.reply_tr, 400),
    correction: better ? { better, why: str(o.correction.why, 300) } : null,
    hints: (Array.isArray(o?.hints) ? o.hints : []).map((h) => str(h, 80)).filter(Boolean).slice(0, 3),
  };
}

export function makeLimiter(max, windowMs, now = () => Date.now()) {
  const hits = new Map();
  return (key) => {
    const t = now();
    const list = (hits.get(key) || []).filter((x) => t - x < windowMs);
    if (list.length >= max) { hits.set(key, list); return false; }
    list.push(t); hits.set(key, list); return true;
  };
}
