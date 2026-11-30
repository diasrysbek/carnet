import test from 'node:test';
import assert from 'node:assert/strict';
import { looksFrench, extractCandidates, withExamples } from '../src/services/sourceExtractor.js';

const FR = `Hier, nous sommes allés au marché avec ma sœur. Le marché était très grand et les légumes étaient frais.
Elle a acheté des pommes et du fromage pour le dîner. Ensuite, nous avons bu un café dans une petite rue calme.
Le serveur était gentil, et il nous a parlé du fromage de sa région. Nous avons beaucoup ri pendant la journée.
Après le café, nous sommes rentrés à la maison avec les pommes, le fromage et un grand sourire sur le visage.`;
const EN = 'Yesterday we went to the market with my sister and the vegetables were fresh and the weather was great so we stayed there for a long time and then we had coffee in a quiet street near the old church where the waiter told us about the region.';

test('французский текст распознаётся, английский нет', () => {
  assert.equal(looksFrench(FR), true);
  assert.equal(looksFrench(EN), false);
});
test('фрагменты короткие (до 12 слов), не более 20, слова без служебных', () => {
  const { words, fragments } = extractCandidates(FR);
  assert.ok(fragments.length > 0 && fragments.length <= 20);
  assert.ok(fragments.every((f) => f.split(/\s+/).length <= 12));
  assert.ok(words.includes('fromage'));
  assert.ok(!words.includes('avec'));
});
test('весь исходный текст не возвращается', () => {
  const { fragments } = extractCandidates(FR);
  assert.ok(fragments.join(' ').length < FR.length);
});
test('к словам подбираются примеры из текста, лишних слов нет', () => {
  const { words, fragments } = extractCandidates(FR);
  const ex = withExamples(words, fragments);
  assert.equal(ex.length, words.length);
  const f = ex.find((x) => x.fr === 'fromage');
  assert.ok(f.example.toLowerCase().includes('fromage'));
  assert.ok(ex.every((x) => x.example === null || fragments.includes(x.example)));
});
