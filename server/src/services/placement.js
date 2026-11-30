// Адаптивный тест: верно, значит следующий вопрос сложнее; неверно, значит проще.
export const TEST_LENGTH = 12;
export const MIN_D = 1, MAX_D = 8, START_D = 3;

export const newState = () => ({ asked: [], hist: [], diff: START_D });

export function next(bank, state) {
  const used = new Set(state.asked);
  const free = bank.filter((q) => !used.has(q.id));
  if (!free.length) return null;
  free.sort((a, b) => Math.abs(a.difficulty - state.diff) - Math.abs(b.difficulty - state.diff) || a.id - b.id);
  const question = free[0];
  return { question, state: { ...state, asked: [...state.asked, question.id] } };
}

export function applyAnswer(state, q, correct) {
  const diff = Math.min(MAX_D, Math.max(MIN_D, q.difficulty + (correct ? 1 : -1)));
  return { ...state, hist: [...state.hist, { d: q.difficulty, ok: correct }], diff };
}

export const levelOf = (ability) => (ability <= 2.5 ? 'A1' : ability <= 4.5 ? 'A2' : ability <= 6.5 ? 'B1' : 'B2');

export function estimate(hist) {
  if (!hist.length) return 'A1';
  const body = hist.length > 3 ? hist.slice(3) : hist; // первые ответы только «разгоняют» тест
  const mean = body.reduce((s, x) => s + x.d, 0) / body.length;
  return levelOf(mean + (hist[hist.length - 1].ok ? 0.5 : -0.5));
}

export function evaluate(state) {
  const h = state.hist;
  if (h.length >= 3 && h.slice(0, 3).every((x) => !x.ok)) return { done: true, suggestA0: true, level: 'A1' };
  if (h.length < TEST_LENGTH) return { done: false };
  return { done: true, suggestA0: false, level: estimate(h) };
}
