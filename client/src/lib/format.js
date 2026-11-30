// У казахской локали в браузерах бывают пустые названия месяцев («М11 27»), поэтому они заданы вручную.
const KK_MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
const KK_DAYS = ['жс', 'дс', 'сс', 'ср', 'бс', 'жм', 'сб'];
const toDate = (d) => (typeof d === 'string' && d.length === 10 ? new Date(`${d}T12:00:00`) : new Date(d));

export function fmtDate(d, lang) {
  const x = toDate(d);
  if (lang === 'kk') return `${x.getDate()} ${KK_MONTHS[x.getMonth()]}`;
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(x);
}
export function fmtWeekday(d, lang) {
  const x = toDate(d);
  if (lang === 'kk') return KK_DAYS[x.getDay()];
  return new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(x);
}
export const fmtNumber = (n, lang) => new Intl.NumberFormat(lang).format(n);
