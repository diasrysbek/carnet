import test from 'node:test';
import assert from 'node:assert/strict';
import { review } from '../src/services/srs.js';

const now = new Date('2026-11-25T10:00:00Z');
const fresh = { ease: 2.5, interval_days: 0, repetitions: 0 };

test('первый верный ответ: повтор через 1 день', () => {
  const r = review(fresh, 4, now);
  assert.equal(r.interval_days, 1);
  assert.equal(r.repetitions, 1);
  assert.equal(r.due_at.toISOString(), '2026-11-26T10:00:00.000Z');
});
test('второй верный ответ: 6 дней, третий растёт по ease', () => {
  const r2 = review(review(fresh, 5, now), 5, now);
  assert.equal(r2.interval_days, 6);
  const r3 = review(r2, 5, now);
  assert.equal(r3.interval_days, Math.round(6 * r2.ease));
});
test('ошибка сбрасывает серию, ease не меняется', () => {
  const good = review(review(fresh, 5, now), 5, now);
  const bad = review(good, 1, now);
  assert.equal(bad.repetitions, 0);
  assert.equal(bad.interval_days, 1);
  assert.equal(bad.ease, good.ease);
});
test('ease не падает ниже 1.3', () => {
  let c = fresh;
  for (let i = 0; i < 30; i++) c = review(c, 3, now);
  assert.ok(c.ease >= 1.3);
});
test('неверное качество отклоняется', () => {
  assert.throws(() => review(fresh, 6, now), RangeError);
});
