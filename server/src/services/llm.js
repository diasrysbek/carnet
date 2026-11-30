import { HttpError } from './errors.js';
import { pickProvider, buildRequest, extractText, pickFlashModels, GEMINI_DEFAULT_MODEL } from './llmProviders.js';

const LANG = { ru: 'Russian', kk: 'Kazakh (Cyrillic script)', en: 'English' };

let preferred = { model: null, until: 0 }; // модель, которая недавно ответила, пока основная была занята
let discovered = { at: 0, models: [] };
export const _resetLlmState = () => { preferred = { model: null, until: 0 }; discovered = { at: 0, models: [] }; };

async function attempt(provider, env, model, { system, messages, maxTokens, json }, fetchImpl) {
  const req = buildRequest(provider, model ? { ...env, GEMINI_MODEL: model } : env, { system, messages, maxTokens, json });
  if (!req) return { fatal: true, text: '' };
  const label = model ? `${provider}/${model}` : provider;
  let r;
  try {
    r = await fetchImpl(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(req.body), signal: AbortSignal.timeout(provider === 'gemini' ? 15000 : 25000) });
  } catch (e) {
    console.error(`[llm] ${label}: запрос не прошёл:`, e.cause?.code || e.message);
    return { retryable: true, status: 0, timeout: e.name === 'TimeoutError' || e.name === 'AbortError', text: '' };
  }
  if (!r.ok) {
    const body = typeof r.text === 'function' ? (await r.text().catch(() => '')).slice(0, 300) : '';
    console.error(`[llm] ${label}: HTTP ${r.status} ${body}`);
    return { retryable: ![401, 403].includes(r.status), status: r.status, text: '' };
  }
  const text = extractText(provider, await r.json().catch(() => null));
  if (!text) { console.error(`[llm] ${label}: пустой ответ`); return { retryable: true, status: 200, text: '' }; }
  return { text };
}

// Запасные модели: из GEMINI_FALLBACK_MODELS или, если не заданы, из списка моделей самого Google.
async function geminiFallbacks(env, fetchImpl, primary) {
  const list = (env.GEMINI_FALLBACK_MODELS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!list.length) {
    if (Date.now() - discovered.at > 3600_000) {
      try {
        const r = await fetchImpl('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': env.GEMINI_API_KEY }, signal: AbortSignal.timeout(8000) });
        discovered = { at: Date.now(), models: r.ok ? pickFlashModels(await r.json()) : [] };
      } catch { discovered = { at: Date.now(), models: [] }; }
    }
    list.push(...discovered.models);
  }
  return [...new Set(list)].filter((m) => m !== primary).slice(0, 2);
}

async function call({ system, user, messages, maxTokens = 900, json = false, env = process.env, fetchImpl = fetch }) {
  const provider = pickProvider(env);
  if (!provider) throw new HttpError(503, 'llm.unavailable');
  const a = { system, messages: messages || [{ role: 'user', content: user }], maxTokens, json };
  const model = provider === 'gemini' ? (Date.now() < preferred.until ? preferred.model : env.GEMINI_MODEL || GEMINI_DEFAULT_MODEL) : null;
  let res = await attempt(provider, env, model, a, fetchImpl);
  if (!res.text && res.retryable && provider === 'gemini') {
    for (const m of await geminiFallbacks(env, fetchImpl, model)) {
      res = await attempt(provider, env, m, a, fetchImpl);
      if (res.text) { preferred = { model: m, until: Date.now() + 10 * 60_000 }; break; }
      if (!res.retryable) break;
    }
  }
  if (res.text) return res.text;
  if (res.fatal) throw new HttpError(503, 'llm.unavailable');
  const busy = res.status === 503 || res.timeout;
  throw new HttpError(res.status === 429 ? 429 : busy ? 503 : 502, res.status === 429 ? 'llm.rate_limited' : busy ? 'llm.busy' : 'llm.failed');
}
export { call as callLLM };

export function parseJson(text) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new HttpError(502, 'llm.failed');
  try { return JSON.parse(m[0]); } catch { throw new HttpError(502, 'llm.failed'); }
}

// В модель уходят только отобранные слова и короткие фрагменты, не весь текст.
export async function analyzeSource({ lang, level, words, fragments }) {
  const out = parseJson(await call({
    system: 'You help learners of French. Reply with one JSON object and nothing else.',
    json: true,
    user: `Learner level: ${level}. Explanation language: ${LANG[lang]}.
Candidate French words: ${JSON.stringify(words)}
Short fragments from the learner's text: ${JSON.stringify(fragments.slice(0, 8))}
Pick up to 10 words suitable for this level (skip proper names and words that are too hard).
Return JSON: {"level":"A0|A1|A2|B1","title":"short lesson title in ${LANG[lang]}","tip":"one usage or grammar tip in ${LANG[lang]}, max 2 sentences","words":[{"fr":"word from the list","translation":"in ${LANG[lang]}"}]}`,
  }));
  const set = new Set(words);
  return {
    level: ['A0', 'A1', 'A2', 'B1'].includes(out.level) ? out.level : level,
    title: String(out.title || '').slice(0, 80) || 'Mini-lesson',
    tip: String(out.tip || '').slice(0, 400),
    words: (out.words || []).filter((w) => w && set.has(String(w.fr).toLowerCase()) && w.translation)
      .map((w) => ({ fr: String(w.fr).toLowerCase(), translation: String(w.translation).slice(0, 80) })).slice(0, 10),
  };
}

export async function feedback({ lang, promptFr, userAnswer, correctAnswer }) {
  return (await call({
    system: `You are a kind French tutor. Always answer in ${LANG[lang]}. Max 3 short sentences. Explain exactly one rule.`,
    user: `Exercise: ${promptFr || ''}\nStudent answered: ${userAnswer}\nCorrect answer: ${correctAnswer}\nWhy is the student's answer wrong?`,
    maxTokens: 300,
  })).trim();
}

export async function chatTurn({ system, messages }) {
  return call({ system, messages, maxTokens: 600, json: true });
}

// Разовая генерация урока для сидов. Результат всегда проходит validateLesson и получает needs_review.
export async function generateLesson({ level, topic }) {
  return parseJson(await call({
    system: 'You are an expert French teacher and course author. Reply with one JSON object and nothing else.',
    user: `Create a French lesson for level ${level} on the topic "${topic}". Return ONE JSON object:
{"content":{"text":[4 short French lines of a natural dialogue],"vocab":[4-5 lowercase French words or phrases that literally appear in the text],"exercises":[4 exercises]},"tr":{"ru":{...},"kk":{...},"en":{...}}}
Exercise formats (ids e1..e4):
{"id":"e1","type":"choice","prompt_fr":"French phrase","answer":0}  (answer is the index in tr.<lang>.opts.e1; 3 options, same order in all languages)
{"id":"e2","type":"fill","prompt_fr":"sentence with ___","choices":["a","b","c"],"answer":"a"}
{"id":"e3","type":"build","tokens":["words","in","order"],"answer":"tokens joined by single spaces"}
Each tr.<lang> has: "title", "intro" (1-2 sentences), "lines" (translation of EVERY text line, same count), "opts" {id:[3 options]} for choice exercises, "prompt" {id:"sentence to assemble in that language"} for build exercises, "ex" {id:"one short rule"} for EVERY exercise, "vocab" {word:translation} for EVERY vocab word.
ru is Russian, kk is Kazakh in Cyrillic, en is English. Use simple natural language for the level.`,
    maxTokens: 4500,
    json: true,
  }));
}
