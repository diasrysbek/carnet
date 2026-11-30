// Упрощённый SM-2. quality: 0..5. Возвращает новое состояние карточки.
export function review(card, quality, now = new Date()) {
  if (!Number.isInteger(quality) || quality < 0 || quality > 5) throw new RangeError('quality 0-5');
  let { ease = 2.5, interval_days = 0, repetitions = 0 } = card;
  if (quality < 3) {
    repetitions = 0;
    interval_days = 1;
  } else {
    repetitions += 1;
    interval_days = repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.round(interval_days * ease);
    ease = Math.max(1.3, ease + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  }
  const due_at = new Date(now.getTime() + interval_days * 86400000);
  return { ease: +ease.toFixed(2), interval_days, repetitions, due_at, last_reviewed_at: now };
}
