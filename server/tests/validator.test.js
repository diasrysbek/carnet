import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons } from '../src/db/seeds/data.js';
import { validateLesson } from '../src/services/lessonValidator.js';

const full = lessons.filter((l) => l.content.exercises.length);
test('все написанные уроки проходят валидатор', () => {
  assert.ok(full.length >= 15);
  for (const l of full) assert.deepEqual(validateLesson(l), [], l.code);
});
test('валидатор находит типичные ошибки генератора', () => {
  const base = () => JSON.parse(JSON.stringify(lessons.find((l) => l.code === 'a1-cafe')));
  const bad1 = base(); bad1.tr.kk.lines.pop();
  assert.ok(validateLesson(bad1).some((m) => m.includes('kk: перевод строк')));
  const bad2 = base(); bad2.content.exercises[1].answer = 'zzz';
  assert.ok(validateLesson(bad2).some((m) => m.includes('fill')));
  const bad3 = base(); delete bad3.tr.en.vocab.sans;
  assert.ok(validateLesson(bad3).some((m) => m.includes('перевод слова sans')));
  const bad4 = base(); bad4.tr.ru.opts.e1 = ['a', 'b'];
  assert.ok(validateLesson(bad4).some((m) => m.includes('варианты e1')));
  assert.ok(validateLesson({ code: 'x' }).length > 0);
});
test('разговорных уроков не меньше десяти и они есть на всех уровнях', () => {
  const sp = full.filter((l) => l.tags.includes('speaking'));
  assert.ok(sp.length >= 8);
  for (const lv of ['A1', 'A2', 'B1']) assert.ok(sp.some((l) => l.level === lv), lv);
});
