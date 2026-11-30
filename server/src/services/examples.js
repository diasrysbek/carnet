const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Пример для карточки: строка урока, где встречается слово, и её перевод.
export function exampleFor(text, lines, word) {
  const re = new RegExp(`(^|[^\\p{L}])${esc(word)}(?=$|[^\\p{L}])`, 'iu');
  const i = (text || []).findIndex((l) => re.test(l));
  return i < 0 ? { fr: null, back: null } : { fr: text[i], back: lines?.[i] || null };
}
