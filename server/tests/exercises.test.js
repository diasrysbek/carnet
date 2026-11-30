import test from 'node:test';
import assert from 'node:assert/strict';
import { isCorrect, publicExercise, scoreOf, shownAnswer } from '../src/services/exercises.js';

test('проверка трёх типов упражнений', () => {
  assert.equal(isCorrect({ type: 'choice', answer: 1 }, '1'), true);
  assert.equal(isCorrect({ type: 'choice', answer: 1 }, 0), false);
  assert.equal(isCorrect({ type: 'listen', answer: 1 }, '1'), true);
  assert.equal(isCorrect({ type: 'fill', answer: 'suis' }, ' Suis '), true);
  assert.equal(isCorrect({ type: 'build', answer: "Je m'appelle Karim" }, "Je  m'appelle Karim"), true);
  assert.equal(isCorrect({ type: 'build', answer: 'a b' }, 'b a'), false);
});
test('клиент не получает правильный ответ', () => {
  const p = publicExercise({ id: 'e1', type: 'fill', prompt_fr: 'x ___', choices: ['a', 'b'], answer: 'a' }, null);
  assert.equal('answer' in p, false);
});
test('оценка и показ ответа', () => {
  assert.equal(scoreOf(4, { e1: 1 }), 0.75);
  assert.equal(scoreOf(0, {}), 1);
  assert.equal(shownAnswer({ id: 'e1', type: 'choice', answer: 1 }, { options: { e1: ['x', 'y'] } }), 'y');
});
