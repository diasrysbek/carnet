import test from 'node:test';
import assert from 'node:assert/strict';
import { branchFor } from '../src/services/onboarding.js';
import { newState, next, applyAnswer, evaluate } from '../src/services/placement.js';
import { questions } from '../src/db/seeds/data.js';

const bank = questions.map((q, i) => ({ ...q, id: i + 1 }));

test('«Ничего не знаю» и «Несколько слов» сразу дают A0 без теста', () => {
  for (const a of ['none', 'few']) {
    const r = branchFor(a);
    assert.equal(r.branch, 'a0');
    assert.equal(r.level, 'A0');
    assert.equal(r.assessment, 'a0_direct');
  }
});
test('«Простые фразы» и «Тест» ведут к тесту', () => {
  assert.equal(branchFor('simple').branch, 'test');
  assert.equal(branchFor('test').branch, 'test');
});
test('неизвестный ответ отклоняется', () => assert.throws(() => branchFor('x'), RangeError));

test('три ошибки подряд в начале теста: предлагается A0', () => {
  let st = newState();
  for (let i = 0; i < 3; i++) {
    const n = next(bank, st);
    st = applyAnswer(n.state, n.question, false);
  }
  const ev = evaluate(st);
  assert.equal(ev.done, true);
  assert.equal(ev.suggestA0, true);
});
test('две ошибки подряд ещё не останавливают тест', () => {
  let st = newState();
  for (let i = 0; i < 2; i++) { const n = next(bank, st); st = applyAnswer(n.state, n.question, false); }
  assert.equal(evaluate(st).done, false);
});
