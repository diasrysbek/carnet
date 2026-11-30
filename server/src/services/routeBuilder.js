import { idx, MAX_ROUTE_LEVEL } from './levels.js';

export const PASS = 0.6;
const RANK = { first: 0, later: 1, full: 2 };
export const GOAL_TARGET = {
  travel: 'A2', work: 'B1', study: 'B1', move: 'B1', family: 'A2',
  media: 'B1', fluent: 'B1', interest: 'A2', other: 'A2',
};
export const targetFor = (goalType) => GOAL_TARGET[goalType] || 'A2';

export function tierOf(lesson, rows, goalType) {
  let best = 'full';
  for (const r of rows) {
    if (r.goal_type === goalType && lesson.topic_tags.includes(r.topic_tag) && RANK[r.tier] < RANK[best]) best = r.tier;
  }
  return best;
}

export function percentOf(items, targetLevel) {
  const set = items.filter((i) => idx(i.level) <= idx(targetLevel));
  if (!set.length) return 0;
  return Math.round((set.filter((i) => i.status === 'done').length / set.length) * 100);
}

/**
 * Ничего не исключается: в маршрут попадают все уроки от стартового уровня до B1.
 * Цель меняет только порядок (уровень, затем приоритет темы, затем позиция).
 * Пройденные уроки идут первыми; слабо пройденные (score < 0.6) возвращаются через два урока.
 */
export function buildRoute({ lessons, priorities, startLevel, goalType, targetLevel, progress = {} }) {
  const cap = idx(MAX_ROUTE_LEVEL);
  const start = Math.min(idx(startLevel), cap);
  const target = idx(targetLevel);
  const tiered = lessons
    .filter((l) => idx(l.level) >= start && idx(l.level) <= cap)
    .map((l) => ({ ...l, tier: idx(l.level) > target ? 'full' : tierOf(l, priorities, goalType) }));
  const key = (l) => [idx(l.level) > target ? 1 : 0, idx(l.level), RANK[l.tier], l.position];
  const base = tiered.sort((a, b) => {
    const ka = key(a), kb = key(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  });
  const stat = (l) => {
    const p = progress[l.id];
    if (!p || p.status !== 'done') return 'todo';
    return p.score != null && p.score < PASS ? 'retry' : 'done';
  };
  const done = base.filter((l) => stat(l) === 'done');
  const retry = base.filter((l) => stat(l) === 'retry');
  const upcoming = base.filter((l) => stat(l) === 'todo');
  upcoming.splice(Math.min(2, upcoming.length), 0, ...retry);
  const items = [...done, ...upcoming].map((l, i) => ({
    lessonId: l.id, code: l.code, level: l.level, tier: l.tier, minutes: l.minutes,
    status: stat(l), position: i + 1,
  }));
  const minutesLeft = items
    .filter((i) => i.status !== 'done' && idx(i.level) <= target)
    .reduce((s, i) => s + i.minutes, 0);
  return { items, percent: percentOf(items, targetLevel), minutesLeft };
}
