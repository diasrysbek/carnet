import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const load = (l) => JSON.parse(fs.readFileSync(new URL(`../../client/src/i18n/locales/${l}.json`, import.meta.url), 'utf8')).grammar;
const g = { ru: load('ru'), kk: load('kk'), en: load('en') };

test('справочник: одинаковое число тем, у каждой есть заголовок, текст и примеры', () => {
  assert.equal(g.ru.topics.length, 6);
  for (const l of ['ru', 'kk', 'en']) {
    assert.equal(g[l].topics.length, g.ru.topics.length, l);
    for (const t of g[l].topics) { assert.ok(t.title && t.text, l); assert.ok(t.examples.length >= 2, l); }
  }
});
test('французские примеры одинаковы на всех языках, перевод есть везде', () => {
  g.ru.topics.forEach((t, i) => t.examples.forEach((e, k) => {
    for (const l of ['kk', 'en']) { assert.equal(g[l].topics[i].examples[k].fr, e.fr); assert.ok(g[l].topics[i].examples[k].tr); }
  }));
});
