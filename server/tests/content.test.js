import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons } from '../src/db/seeds/data.js';
import { exampleFor } from '../src/services/examples.js';

const LANGS = ['ru', 'kk', 'en'];
const full = lessons.filter((l) => l.content.exercises.length);
const a0 = full.filter((l) => l.level === 'A0');

test('у каждого урока есть заголовок на трёх языках', () => {
  for (const l of lessons) for (const g of LANGS) assert.ok(l.tr[g]?.title, `${l.code} ${g}`);
});
test('упражнения: объяснения, варианты и подсказки есть во всех языках', () => {
  for (const l of full) for (const g of LANGS) {
    const t = l.tr[g];
    for (const ex of l.content.exercises) {
      assert.ok(t.ex?.[ex.id], `${l.code} ${g} ${ex.id} объяснение`);
      if (ex.type === 'choice' || ex.type === 'listen') {
        assert.equal(t.opts?.[ex.id]?.length, l.tr.ru.opts[ex.id].length, `${l.code} ${g} ${ex.id} варианты`);
        assert.ok(ex.answer < t.opts[ex.id].length);
      }
      if (ex.type === 'listen') assert.ok(ex.prompt_fr);
      if (ex.type === 'build') { assert.ok(t.prompt?.[ex.id], `${l.code} ${g} ${ex.id} фраза`); assert.equal(ex.tokens.join(' '), ex.answer); }
      if (ex.type === 'fill') { assert.ok(ex.choices.includes(ex.answer)); assert.ok(ex.prompt_fr.includes('___')); }
    }
  }
});
test('A0: у каждой строки есть перевод и произношение на каждом языке, есть вступление', () => {
  for (const l of a0) for (const g of LANGS) {
    const t = l.tr[g];
    assert.equal(t.lines.length, l.content.text.length, `${l.code} ${g} перевод строк`);
    assert.equal(t.pron.length, l.content.text.length, `${l.code} ${g} произношение`);
    assert.ok(t.intro, `${l.code} ${g} вступление`);
  }
});
test('все диалоги, включая A1, переведены построчно', () => {
  for (const l of full) for (const g of LANGS) assert.equal(l.tr[g].lines.length, l.content.text.length, `${l.code} ${g}`);
});
test('слова: перевод на всех языках, произношение у уроков A0', () => {
  for (const l of full) for (const g of LANGS) for (const w of l.content.vocab) {
    assert.ok(l.tr[g].vocab[w], `${l.code} ${g} ${w}`);
    if (l.level === 'A0') assert.ok(l.tr[g].vocabPron?.[w], `${l.code} ${g} ${w} произношение`);
  }
});
test('произношение: русские и казахские буквы без латиницы, английское без кириллицы', () => {
  for (const l of full) {
    for (const g of ['ru', 'kk']) {
      const all = [...(l.tr[g].pron || []), ...Object.values(l.tr[g].vocabPron || {})].join(' ');
      assert.ok(!/[a-z]/i.test(all), `${l.code} ${g}: ${all.match(/[a-z]+/i)}`);
    }
    const en = [...(l.tr.en.pron || []), ...Object.values(l.tr.en.vocabPron || {})].join(' ');
    assert.ok(!/[а-яёәғқңөүұһі]/i.test(en), `${l.code} en`);
  }
});
test('пример для карточки берётся из строки урока вместе с переводом', () => {
  const g = lessons.find((l) => l.code === 'a0-greetings');
  const ex = exampleFor(g.content.text, g.tr.ru.lines, 'merci');
  assert.ok(ex.fr.includes('merci'));
  assert.equal(ex.back, g.tr.ru.lines[2]);
  assert.deepEqual(exampleFor(g.content.text, g.tr.ru.lines, 'absent'), { fr: null, back: null });
});
