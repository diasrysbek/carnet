const LANGS = ['ru', 'kk', 'en'];
const LEVELS = ['A0', 'A1', 'A2', 'B1'];

// Возвращает список проблем урока (пустой список: урок корректен).
export function validateLesson(l) {
  const p = [];
  const add = (m) => p.push(`${l?.code || '?'}: ${m}`);
  if (!l?.code || !/^[a-z0-9-]+$/.test(l.code)) add('код урока');
  if (!LEVELS.includes(l?.level)) add('уровень');
  if (!Array.isArray(l?.tags) || !l.tags.length) add('теги');
  const c = l?.content || {};
  const { text, exercises: ex, vocab } = c;
  if (!Array.isArray(text) || text.length < 3 || text.length > 8) add('в тексте должно быть 3-8 строк');
  if (!Array.isArray(ex) || ex.length < 3 || ex.length > 6) add('упражнений должно быть 3-6');
  if (!Array.isArray(vocab) || vocab.length < 3) add('слов должно быть не меньше 3');
  if (p.length) return p;
  if (new Set(ex.map((e) => e.id)).size !== ex.length) add('повторяются id упражнений');
  for (const e of ex) {
    if (!['choice', 'fill', 'build', 'listen'].includes(e.type)) add(`${e.id}: тип`);
    if (e.type === 'fill' && (!Array.isArray(e.choices) || !e.choices.includes(e.answer) || !String(e.prompt_fr).includes('___'))) add(`${e.id}: fill`);
    if (e.type === 'build' && (!Array.isArray(e.tokens) || e.tokens.join(' ') !== e.answer)) add(`${e.id}: build`);
    if ((e.type === 'choice' || e.type === 'listen') && (!Number.isInteger(e.answer) || !e.prompt_fr)) add(`${e.id}: choice`);
  }
  for (const g of LANGS) {
    const t = l.tr?.[g];
    if (!t) { add(`${g}: нет перевода`); continue; }
    if (!t.title) add(`${g}: заголовок`);
    if (!t.intro) add(`${g}: вступление`);
    if (!Array.isArray(t.lines) || t.lines.length !== text.length) add(`${g}: перевод строк`);
    for (const e of ex) {
      if (!t.ex?.[e.id]) add(`${g}: объяснение ${e.id}`);
      if (e.type === 'choice' || e.type === 'listen') {
        const o = t.opts?.[e.id];
        if (!Array.isArray(o) || o.length !== l.tr.ru?.opts?.[e.id]?.length || e.answer >= o.length) add(`${g}: варианты ${e.id}`);
      }
      if (e.type === 'build' && !t.prompt?.[e.id]) add(`${g}: фраза ${e.id}`);
    }
    for (const w of vocab) if (!t.vocab?.[w]) add(`${g}: перевод слова ${w}`);
    if (l.level === 'A0') {
      if (!Array.isArray(t.pron) || t.pron.length !== text.length) add(`${g}: произношение строк`);
      for (const w of vocab) if (!t.vocabPron?.[w]) add(`${g}: произношение слова ${w}`);
    }
    const pr = [...(t.pron || []), ...Object.values(t.vocabPron || {})].join(' ');
    if ((g === 'ru' || g === 'kk') && /[a-z]/i.test(pr)) add(`${g}: латиница в произношении`);
    if (g === 'en' && /[а-яёәғқңөүұһі]/i.test(pr)) add(`${g}: кириллица в произношении`);
  }
  return p;
}
