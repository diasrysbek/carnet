import { q } from '../db/pool.js';
import { HttpError } from './errors.js';
import { buildRoute, percentOf, PASS } from './routeBuilder.js';

async function loadLessons() {
  const { rows } = await q(`SELECT l.id,l.code,l.level,l.est_minutes AS minutes,l.topic_tags,(m.position*100+l.position) AS position
    FROM lessons l JOIN modules m ON m.id=l.module_id WHERE l.owner_user_id IS NULL`);
  return rows.map((r) => ({ ...r, position: Number(r.position) }));
}
async function progressMap(userId) {
  const { rows } = await q('SELECT lesson_id,status,score FROM user_progress WHERE user_id=$1', [userId]);
  return Object.fromEntries(rows.map((r) => [r.lesson_id, { status: r.status, score: r.score == null ? null : Number(r.score) }]));
}

async function writeItems(path, userId) {
  const [lessons, progress, pri, goal] = await Promise.all([
    loadLessons(), progressMap(userId),
    q('SELECT goal_type,topic_tag,tier FROM goal_topic_priority'),
    q('SELECT type FROM goals WHERE id=$1', [path.goal_id]),
  ]);
  const { items } = buildRoute({
    lessons, priorities: pri.rows, startLevel: path.start_level, goalType: goal.rows[0].type, targetLevel: path.target_level, progress,
  });
  await q('DELETE FROM learning_path_items WHERE path_id=$1', [path.id]);
  if (items.length) {
    await q(`INSERT INTO learning_path_items(path_id,lesson_id,position,tier,est_minutes)
      SELECT $1,* FROM unnest($2::int[],$3::int[],$4::text[],$5::int[])`,
    [path.id, items.map((i) => i.lessonId), items.map((i) => i.position), items.map((i) => i.tier), items.map((i) => i.minutes)]);
  }
}

export async function generatePath(userId) {
  const { rows: [a] } = await q('SELECT result_level FROM level_assessments WHERE user_id=$1 ORDER BY id DESC LIMIT 1', [userId]);
  const { rows: [g] } = await q('SELECT id,target_level FROM goals WHERE user_id=$1 ORDER BY id DESC LIMIT 1', [userId]);
  if (!a || !g) throw new HttpError(400, 'onboarding.incomplete');
  await q('UPDATE learning_paths SET is_active=false WHERE user_id=$1', [userId]);
  const { rows: [p] } = await q('INSERT INTO learning_paths(user_id,goal_id,start_level,target_level) VALUES($1,$2,$3,$4) RETURNING *', [userId, g.id, a.result_level, g.target_level]);
  await writeItems(p, userId);
}

export async function regeneratePath(userId) {
  const { rows: [p] } = await q('SELECT * FROM learning_paths WHERE user_id=$1 AND is_active', [userId]);
  if (p) await writeItems(p, userId);
}

export async function getCurrentPath(userId, lang) {
  const { rows: [p] } = await q('SELECT * FROM learning_paths WHERE user_id=$1 AND is_active', [userId]);
  if (!p) throw new HttpError(404, 'onboarding.incomplete');
  const { rows } = await q(`
    SELECT i.lesson_id,i.position,i.tier,i.est_minutes,l.level,
      COALESCE(mt.title,men.title) AS module_title,
      COALESCE(lt.title,len.title) AS title, COALESCE(lt.status,len.status) AS tstatus,
      up.status AS pstatus, up.score, up.completed_at
    FROM learning_path_items i
    JOIN lessons l ON l.id=i.lesson_id
    LEFT JOIN module_translations mt ON mt.module_id=l.module_id AND mt.lang=$2
    LEFT JOIN module_translations men ON men.module_id=l.module_id AND men.lang='en'
    LEFT JOIN lesson_translations lt ON lt.lesson_id=l.id AND lt.lang=$2
    LEFT JOIN lesson_translations len ON len.lesson_id=l.id AND len.lang='en'
    LEFT JOIN user_progress up ON up.lesson_id=l.id AND up.user_id=$3
    WHERE i.path_id=$1 ORDER BY i.position`, [p.id, lang, userId]);
  const items = rows.map((r) => ({
    lessonId: r.lesson_id, position: r.position, tier: r.tier, minutes: r.est_minutes, level: r.level,
    title: r.title, moduleTitle: r.module_title, translationStatus: r.tstatus,
    status: r.pstatus === 'done' ? (r.score != null && Number(r.score) < PASS ? 'retry' : 'done') : 'todo',
    completedAt: r.pstatus === 'done' ? r.completed_at : null,
  }));
  const todo = items.filter((i) => i.status !== 'done');
  const today = []; let sum = 0;
  for (const i of todo) { if (today.length && sum + i.minutes > 25) break; today.push(i); sum += i.minutes; if (today.length === 2) break; }
  const { rows: [due] } = await q('SELECT count(*)::int AS n FROM vocab_cards WHERE user_id=$1 AND due_at<=now()', [userId]);
  return {
    pathId: p.id, startLevel: p.start_level, targetLevel: p.target_level,
    percent: percentOf(items, p.target_level),
    minutesLeft: items.filter((i) => i.status !== 'done' && i.level <= p.target_level).reduce((s, i) => s + i.minutes, 0),
    currentLessonId: todo[0]?.lessonId ?? null, items, today, cardsDue: due.n,
  };
}
