import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, next, applyAnswer, evaluate, estimate, TEST_LENGTH } from '../src/services/placement.js';
import { questions } from '../src/db/seeds/data.js';

const bank = questions.map((q, i) => ({ ...q, id: i + 1 }));
function run(policy) {
  let st = newState();
  for (;;) {
    const nx = next(bank, st);
    if (!nx) return { level: estimate(st.hist), st };
    const ok = policy(nx.question);
    st = applyAnswer(nx.state, nx.question, ok);
    const ev = evaluate(st);
    if (ev.done) return { ...ev, st };
  }
}

test('верный ответ усложняет, неверный упрощает следующий вопрос', () => {
  const s0 = newState();
  const q = next(bank, s0).question;
  assert.ok(applyAnswer(s0, q, true).diff > q.difficulty);
  assert.ok(applyAnswer(s0, q, false).diff < q.difficulty);
});
test('тест длится 12 вопросов, вопросы не повторяются', () => {
  const r = run(() => true);
  assert.equal(r.st.hist.length, TEST_LENGTH);
  assert.equal(new Set(r.st.asked).size, r.st.asked.length);
});
test('все ответы верные: уровень B1 или B2', () => {
  assert.ok(['B1', 'B2'].includes(run(() => true).level));
});
test('все ответы неверные: A0 предлагается после трёх вопросов', () => {
  const r = run(() => false);
  assert.equal(r.suggestA0, true);
  assert.equal(r.st.hist.length, 3);
});
test('ученик уровня A2 получает A2 или B1', () => {
  const r = run((q) => q.difficulty <= 4);
  assert.ok(['A2', 'B1'].includes(r.level), r.level);
});
test('ученик уровня A1 не получает B-уровень', () => {
  const r = run((q) => q.difficulty <= 2);
  assert.ok(['A1', 'A2'].includes(r.level), r.level);
});
