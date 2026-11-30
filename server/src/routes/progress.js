import { Router } from 'express';
import { q } from '../db/pool.js';
import { getCurrentPath } from '../services/paths.js';
import { computeBadges } from '../services/badges.js';
import { todayXp, DAILY_GOAL } from '../services/xp.js';
import { wrap, requireAuth } from '../middleware.js';

const r = Router();
r.use(requireAuth);

async function xpToday(uid) {
  const { rows: [x] } = await q(`SELECT
    (SELECT count(*) FROM user_progress WHERE user_id=$1 AND status='done' AND completed_at::date = current_date)::int AS lessons,
    (SELECT count(*) FROM vocab_cards WHERE user_id=$1 AND last_reviewed_at::date = current_date)::int AS cards`, [uid]);
  return { xp: todayXp(x), goal: DAILY_GOAL };
}
r.get('/today', wrap(async (req, res) => res.json(await xpToday(req.userId))));

r.get('/progress', wrap(async (req, res) => {
  const uid = req.userId;
  const { rows: [u] } = await q('SELECT language FROM users WHERE id=$1', [uid]);
  const [levels, stats, cards, weak, days, today] = await Promise.all([
    q(`SELECT l.level, count(*)::int AS total, count(*) FILTER (WHERE up.status='done')::int AS done
       FROM lessons l LEFT JOIN user_progress up ON up.lesson_id=l.id AND up.user_id=$1
       WHERE l.owner_user_id IS NULL AND l.level IN ('A0','A1','A2','B1') GROUP BY l.level ORDER BY l.level`, [uid]),
    q(`SELECT count(*) FILTER (WHERE up.status='done')::int AS done,
         count(*) FILTER (WHERE up.status='done' AND up.score >= 1)::int AS perfect,
         COALESCE(round(avg(up.score) FILTER (WHERE up.status='done') * 100), 0)::int AS avg,
         COALESCE(sum(l.est_minutes) FILTER (WHERE up.status='done'), 0)::int AS minutes
       FROM user_progress up JOIN lessons l ON l.id=up.lesson_id WHERE up.user_id=$1`, [uid]),
    q(`SELECT count(*)::int AS total, count(*) FILTER (WHERE interval_days >= 21)::int AS learned,
         count(*) FILTER (WHERE due_at <= now())::int AS due FROM vocab_cards WHERE user_id=$1`, [uid]),
    q(`SELECT l.id, COALESCE(lt.title, len.title) AS title, round(up.score * 100)::int AS score
       FROM user_progress up JOIN lessons l ON l.id=up.lesson_id
       LEFT JOIN lesson_translations lt ON lt.lesson_id=l.id AND lt.lang=$2
       LEFT JOIN lesson_translations len ON len.lesson_id=l.id AND len.lang='en'
       WHERE up.user_id=$1 AND up.status='done' AND up.score < 0.6 ORDER BY up.completed_at DESC LIMIT 5`, [uid, u.language]),
    q(`SELECT to_char(g::date,'YYYY-MM-DD') AS date, COALESCE(a.n,0)::int AS n
       FROM generate_series(current_date - 13, current_date, '1 day'::interval) g
       LEFT JOIN (SELECT d::date AS day, count(*) AS n FROM (
           SELECT completed_at AS d FROM user_progress WHERE user_id=$1 AND completed_at IS NOT NULL
           UNION ALL SELECT last_reviewed_at FROM vocab_cards WHERE user_id=$1 AND last_reviewed_at IS NOT NULL) x GROUP BY 1) a ON a.day = g::date
       ORDER BY g`, [uid]),
    xpToday(uid),
  ]);
  let path = null;
  try { path = await getCurrentPath(uid, u.language); } catch { /* маршрута ещё нет */ }
  const s = stats.rows[0], c = cards.rows[0], a0 = levels.rows.find((l) => l.level === 'A0');
  res.json({
    percent: path?.percent ?? null, targetLevel: path?.targetLevel ?? null,
    levels: levels.rows, lessonsDone: s.done, avgScore: s.avg, minutes: s.minutes, cards: c, weak: weak.rows, days: days.rows, today,
    badges: computeBadges({ lessonsDone: s.done, perfect: s.perfect, a0Complete: !!a0 && a0.total > 0 && a0.done === a0.total, cardsTotal: c.total, cardsLearned: c.learned, activeDays: days.rows.filter((d) => d.n > 0).length }),
  });
}));

export default r;
