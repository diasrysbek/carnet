import { readFileSync } from 'node:fs';
const dir = new URL('../client/src/i18n/locales/', import.meta.url);
const langs = ['ru', 'kk', 'en'];
// ключи множественных форм (_one/_few/_many/_other) сводим к базовому имени
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) =>
  typeof v === 'object' ? flat(v, p + k + '.') : [(p + k).replace(/_(zero|one|two|few|many|other)$/, '')]);
const sets = Object.fromEntries(langs.map(l => [l, new Set(flat(JSON.parse(readFileSync(new URL(`${l}.json`, dir)))))]));
let bad = 0;
for (const l of langs) for (const k of sets.en) if (!sets[l].has(k)) { console.error(`${l}: нет ключа ${k}`); bad++; }
for (const l of langs) for (const k of sets[l]) if (!sets.en.has(k)) { console.error(`${l}: лишний ключ ${k}`); bad++; }
if (bad) process.exit(1);
console.log(`Локализация: ${sets.en.size} ключей, ru/kk/en совпадают`);
