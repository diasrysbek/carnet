// Диктант: точное совпадение, «почти» (ошибка только в акцентах) или неверно.
const norm = (s) => String(s ?? '').normalize('NFC').trim().toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ');
const strip = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe');
export function checkDictation(input, answer) {
  const i = norm(input), a = norm(answer);
  if (!i) return 'wrong';
  if (i === a) return 'ok';
  return strip(i) === strip(a) ? 'accent' : 'wrong';
}
