import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons } from '../src/db/seeds/data.js';
import { localizeCard } from '../src/services/cards.js';
import { fmtDate, fmtWeekday } from '../../client/src/lib/format.js';

const polite = lessons.find((l) => l.code === 'a0-polite');
const trs = (langs) => langs.map((g) => ({ lang: g, status: 'needs_review', explanation: { vocab: polite.tr[g].vocab, vocabPron: polite.tr[g].vocabPron, lines: polite.tr[g].lines } }));
// карточка, созданная, когда интерфейс был на английском
const oldCard = { id: 1, front_fr: 'merci beaucoup', back: 'thank you very much', back_lang: 'en', pron: 'mair-SEE boh-KOO', example_fr: '— Voilà. — Merci beaucoup !', example_back: 'Here you are. — Thank you very much!', back_status: 'needs_review' };

test('карточка переходит на казахский: перевод, произношение, пример', () => {
  const c = localizeCard(oldCard, polite.content, trs(['ru', 'kk', 'en']), 'kk');
  assert.equal(c.back, 'көп рахмет');
  assert.equal(c.pron, 'мерси боку');
  assert.equal(c.back_lang, 'kk');
  assert.equal(c.example_back, 'Мінеки. — Көп рахмет!');
});
test('нужного языка нет: берётся английский', () => {
  const c = localizeCard(oldCard, polite.content, trs(['en']), 'kk');
  assert.equal(c.back, 'thank you very much');
  assert.equal(c.back_lang, 'en');
});
test('слова нет в уроке: сохранённая карточка не меняется', () => {
  const own = { id: 2, front_fr: 'fromage', back: 'сыр', back_lang: 'ru', pron: null, example_fr: 'x', example_back: null };
  assert.deepEqual(localizeCard(own, polite.content, trs(['ru', 'kk']), 'kk'), own);
});
test('казахские даты и дни недели не зависят от браузера', () => {
  assert.equal(fmtDate('2026-11-27', 'kk'), '27 қараша');
  assert.equal(fmtWeekday('2026-11-28', 'kk'), 'сб');
  assert.match(fmtDate('2026-11-27', 'en'), /27/);
});
