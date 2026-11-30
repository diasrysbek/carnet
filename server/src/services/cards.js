import { exampleFor } from './examples.js';

// Карточка хранит слово, а перевод, произношение и пример берутся из урока на ТЕКУЩЕМ языке ученика.
// Так карточки, созданные при другом языке интерфейса, сами переходят на нужный язык.
export function localizeCard(card, content, trs, lang) {
  const tr = trs.find((t) => t.lang === lang) || trs.find((t) => t.lang === 'en') || trs[0];
  const back = tr?.explanation?.vocab?.[card.front_fr];
  if (!back) return card; // перевода в уроке нет (например, слово из своего текста): оставляем сохранённый
  const fromText = exampleFor(content?.text, tr.explanation.lines, card.front_fr);
  return {
    ...card,
    back,
    back_lang: tr.lang,
    back_status: tr.status,
    pron: tr.explanation.vocabPron?.[card.front_fr] ?? null,
    example_fr: fromText.fr || card.example_fr,
    example_back: fromText.fr ? fromText.back : null,
  };
}
