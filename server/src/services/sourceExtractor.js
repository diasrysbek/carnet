const STOP = new Set(('le la les un une des du de d l et ou mais donc or ni car que qui quoi dont où je tu il elle on nous vous ils elles ' +
  'me te se lui leur leurs mon ma mes ton ta tes son sa ses ce cet cette ces à au aux en dans sur sous avec sans pour par plus ne pas ' +
  'est sont suis es être avoir ai as avons avez ont été très aussi comme si y n s c j m t qu').split(' '));
const WORD = /\p{L}+(?:['’]\p{L}+)*/gu;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const tokenize = (text) => text.match(WORD) || [];

export function looksFrench(text) {
  const t = tokenize(text.toLowerCase());
  if (t.length < 30) return false;
  const hits = t.filter((w) => STOP.has(w) || STOP.has(w.split(/['’]/)[0])).length;
  return hits / t.length >= 0.2;
}

export const splitSentences = (text) =>
  text.replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+/).map((s) => s.trim()).filter(Boolean);

// Сырой текст дальше этой функции не живёт: наружу идут только слова и короткие фрагменты.
export function extractCandidates(text, { maxWords = 30, maxFragments = 20, maxFragWords = 12 } = {}) {
  const freq = new Map();
  for (const raw of tokenize(text)) {
    const w = raw.toLowerCase().replace(/’/g, "'");
    if (w.length < 4 || w.length > 14 || w.includes("'") || STOP.has(w)) continue;
    freq.set(w, (freq.get(w) || 0) + 1);
  }
  const words = [...freq].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, maxWords).map(([w]) => w);
  const short = splitSentences(text).filter((s) => { const n = tokenize(s).length; return n >= 4 && n <= maxFragWords; });
  const step = Math.max(1, Math.floor(short.length / maxFragments));
  const fragments = short.filter((_, i) => i % step === 0).slice(0, maxFragments);
  return { words, fragments };
}

// Для каждого слова ищет короткий пример-фрагмент, где оно встречается.
export function withExamples(words, fragments) {
  return words.map((fr) => {
    const re = new RegExp(`(^|[^\\p{L}])${esc(fr)}(?=$|[^\\p{L}])`, 'iu');
    return { fr, example: fragments.find((f) => re.test(f)) || null };
  });
}
