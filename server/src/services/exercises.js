import { shuffle } from './util.js';
const norm = (s) => String(s ?? '').trim().replace(/\s+/g, ' ');

export function isCorrect(ex, answer) {
  if (ex.type === 'choice' || ex.type === 'listen') return Number(answer) === ex.answer;
  if (ex.type === 'fill') return norm(answer).toLowerCase() === norm(ex.answer).toLowerCase();
  if (ex.type === 'build') return norm(answer) === norm(ex.answer);
  return false;
}
// Клиенту правильные ответы не отдаются; варианты и слова перемешиваются.
export function publicExercise(ex, tr, rng = Math.random) {
  return {
    id: ex.id, type: ex.type, prompt_fr: ex.prompt_fr || null,
    choices: ex.choices ? shuffle(ex.choices, rng) : null,
    tokens: ex.tokens ? shuffle(ex.tokens, rng) : null,
    options: tr?.options?.[ex.id] || null,
    prompt: tr?.explanation?.prompt?.[ex.id] || null,
  };
}
export const shownAnswer = (ex, tr) =>
  (ex.type === 'choice' || ex.type === 'listen') ? (tr?.options?.[ex.id]?.[ex.answer] ?? String(ex.answer)) : ex.answer;
export function scoreOf(total, mistakes) {
  if (!total) return 1;
  return Math.max(0, (total - Object.keys(mistakes || {}).length) / total);
}
