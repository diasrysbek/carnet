// Значки считаются по уже имеющимся данным, отдельной таблицы не нужно.
export const BADGES = [
  ['first_lesson', (s) => s.lessonsDone >= 1],
  ['five_lessons', (s) => s.lessonsDone >= 5],
  ['ten_lessons', (s) => s.lessonsDone >= 10],
  ['perfect', (s) => s.perfect >= 1],
  ['a0_done', (s) => !!s.a0Complete],
  ['ten_cards', (s) => s.cardsTotal >= 10],
  ['learned_ten', (s) => s.cardsLearned >= 10],
  ['week', (s) => s.activeDays >= 5],
];
export const computeBadges = (stats) => BADGES.map(([id, test]) => ({ id, earned: !!test(stats) }));
