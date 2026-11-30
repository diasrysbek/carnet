import test from 'node:test';
import assert from 'node:assert/strict';
import { todayXp, DAILY_GOAL } from '../src/services/xp.js';
import { computeBadges } from '../src/services/badges.js';
import { checkDictation } from '../../client/src/lib/dictation.js';

test('очки за сегодня: урок 15, карточка 1', () => {
  assert.equal(todayXp({ lessons: 1, cards: 5 }), 20);
  assert.equal(todayXp({}), 0);
  assert.ok(todayXp({ lessons: 1, cards: 5 }) >= DAILY_GOAL);
});
test('значки считаются по статистике', () => {
  const none = computeBadges({ lessonsDone: 0, perfect: 0, a0Complete: false, cardsTotal: 0, cardsLearned: 0, activeDays: 0 });
  assert.equal(none.length, 8);
  assert.ok(none.every((b) => !b.earned));
  const some = Object.fromEntries(computeBadges({ lessonsDone: 6, perfect: 1, a0Complete: true, cardsTotal: 12, cardsLearned: 3, activeDays: 2 }).map((b) => [b.id, b.earned]));
  assert.deepEqual([some.first_lesson, some.five_lessons, some.ten_lessons, some.perfect, some.a0_done, some.ten_cards, some.learned_ten, some.week], [true, true, false, true, true, true, false, false]);
});
test('диктант: верно, почти (акценты), неверно', () => {
  assert.equal(checkDictation(' Merci ', 'merci'), 'ok');
  assert.equal(checkDictation("s’il vous plaît", "s'il vous plaît"), 'ok');
  assert.equal(checkDictation('ca va', 'ça va'), 'accent');
  assert.equal(checkDictation('oeuf', 'œuf'), 'accent');
  assert.equal(checkDictation('bonsoir', 'bonjour'), 'wrong');
  assert.equal(checkDictation('', 'bonjour'), 'wrong');
});
