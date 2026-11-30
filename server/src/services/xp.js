// Дневная цель в очках: урок даёт 15, повторённая за сегодня карточка даёт 1.
export const DAILY_GOAL = 20;
export const LESSON_XP = 15;
export const todayXp = ({ lessons = 0, cards = 0 }) => lessons * LESSON_XP + cards;
