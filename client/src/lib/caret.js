// Вставляет символ (например, é) в позицию курсора в поле ввода.
export function insertAtCaret(el, value, setValue, text) {
  const s = el?.selectionStart ?? value.length;
  const e = el?.selectionEnd ?? s;
  setValue(value.slice(0, s) + text + value.slice(e));
  requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(s + text.length, s + text.length); });
}
