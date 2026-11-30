import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRoute, percentOf } from '../src/services/routeBuilder.js';
import { flatLessons, priorityRows } from '../src/db/seeds/data.js';

const lessons = flatLessons();
const priorities = priorityRows();
const route = (o) => buildRoute({ lessons, priorities, progress: {}, ...o });
const code = (r, c) => r.items.findIndex((i) => i.code === c);

test('новичок с A0: маршрут начинается с алфавита и звуков', () => {
  const r = route({ startLevel: 'A0', goalType: 'travel', targetLevel: 'A2' });
  assert.equal(r.items[0].code, 'a0-sounds');
  assert.deepEqual(r.items.slice(0, 3).map((i) => i.level), ['A0', 'A0', 'A0']);
});
test('цель «работа» ставит профессии раньше семьи, цель «семья» наоборот', () => {
  const work = route({ startLevel: 'A1', goalType: 'work', targetLevel: 'B1' });
  const fam = route({ startLevel: 'A1', goalType: 'family', targetLevel: 'A2' });
  assert.ok(code(work, 'a1-work') < code(work, 'a1-family'));
  assert.ok(code(fam, 'a1-family') < code(fam, 'a1-work'));
});
test('ничего не исключается: все уроки от стартового уровня до B1 в маршруте', () => {
  const r = route({ startLevel: 'A1', goalType: 'travel', targetLevel: 'A2' });
  assert.equal(r.items.length, lessons.filter((l) => l.level !== 'A0').length);
});
test('уроки выше целевого уровня помечены full и стоят в конце', () => {
  const r = route({ startLevel: 'A0', goalType: 'travel', targetLevel: 'A2' });
  const b1 = r.items.filter((i) => i.level === 'B1');
  assert.ok(b1.every((i) => i.tier === 'full'));
  assert.equal(r.items.at(-1).level, 'B1');
});
test('пройденный урок меняет прогресс и процент', () => {
  const base = route({ startLevel: 'A0', goalType: 'travel', targetLevel: 'A2' });
  assert.equal(base.percent, 0);
  const id = base.items[0].lessonId;
  const r = route({ startLevel: 'A0', goalType: 'travel', targetLevel: 'A2', progress: { [id]: { status: 'done', score: 1 } } });
  assert.equal(r.items[0].status, 'done');
  assert.ok(r.percent > 0);
  assert.ok(r.minutesLeft < base.minutesLeft);
});
test('слабо пройденный урок возвращается в маршрут через два урока', () => {
  const base = route({ startLevel: 'A0', goalType: 'travel', targetLevel: 'A2' });
  const id = base.items[0].lessonId;
  const r = route({ startLevel: 'A0', goalType: 'travel', targetLevel: 'A2', progress: { [id]: { status: 'done', score: 0.4 } } });
  assert.equal(r.items[2].lessonId, id);
  assert.equal(r.items[2].status, 'retry');
  assert.equal(r.percent, 0);
});
test('все уроки цели пройдены: 100%', () => {
  const base = route({ startLevel: 'A0', goalType: 'travel', targetLevel: 'A2' });
  const progress = Object.fromEntries(base.items.map((i) => [i.lessonId, { status: 'done', score: 1 }]));
  assert.equal(route({ startLevel: 'A0', goalType: 'travel', targetLevel: 'A2', progress }).percent, 100);
});
test('старт с B2 не даёт пустой маршрут (контент до B1)', () => {
  assert.ok(route({ startLevel: 'B2', goalType: 'fluent', targetLevel: 'B1' }).items.length > 0);
});
test('percentOf считает только уроки до целевого уровня', () => {
  const items = [{ level: 'A1', status: 'done' }, { level: 'A2', status: 'todo' }, { level: 'B1', status: 'todo' }];
  assert.equal(percentOf(items, 'A2'), 50);
});
