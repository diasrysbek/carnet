import { pool, q } from './pool.js';
import { modules, lessons, questions, priorityRows } from './seeds/data.js';

const allLessons = lessons;

const LANGS = ['ru', 'kk', 'en'];
const modId = {};
for (const m of modules) {
  const { rows: [r] } = await q(
    'INSERT INTO modules(code,level,position) VALUES($1,$2,$3) ON CONFLICT (code) DO UPDATE SET level=EXCLUDED.level, position=EXCLUDED.position RETURNING id',
    [m.code, m.level, m.position]);
  modId[m.code] = r.id;
  for (const l of LANGS) {
    // approved-переводы не перезаписываются
    await q(`INSERT INTO module_translations(module_id,lang,title,status,origin) VALUES($1,$2,$3,'needs_review','ai')
      ON CONFLICT (module_id,lang) DO UPDATE SET title=EXCLUDED.title WHERE module_translations.status='needs_review'`, [r.id, l, m.title[l]]);
  }
}
for (const l of allLessons) {
  const { rows: [r] } = await q(
    `INSERT INTO lessons(module_id,code,level,position,est_minutes,topic_tags,content_fr) VALUES($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (code) DO UPDATE SET module_id=EXCLUDED.module_id, level=EXCLUDED.level, position=EXCLUDED.position,
       est_minutes=EXCLUDED.est_minutes, topic_tags=EXCLUDED.topic_tags, content_fr=EXCLUDED.content_fr RETURNING id`,
    [modId[l.module], l.code, l.level, l.position, l.minutes, l.tags, JSON.stringify(l.content)]);
  for (const lang of LANGS) {
    const t = l.tr[lang];
    await q(`INSERT INTO lesson_translations(lesson_id,lang,title,explanation,options,status,origin) VALUES($1,$2,$3,$4,$5,'needs_review','ai')
      ON CONFLICT (lesson_id,lang) DO UPDATE SET title=EXCLUDED.title, explanation=EXCLUDED.explanation, options=EXCLUDED.options
      WHERE lesson_translations.status='needs_review'`,
    [r.id, lang, t.title, JSON.stringify({ ex: t.ex || {}, vocab: t.vocab || {}, vocabPron: t.vocabPron || {}, prompt: t.prompt || {}, lines: t.lines || [], pron: t.pron || [], intro: t.intro || null }), JSON.stringify(t.opts || {})]);
  }
}
for (const x of questions) {
  await q('INSERT INTO placement_questions(level,difficulty,type,prompt_fr,options,answer) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING',
    [x.level, x.difficulty, x.type, x.prompt_fr, JSON.stringify(x.options), x.answer]);
}
await q('DELETE FROM goal_topic_priority');
for (const p of priorityRows()) await q('INSERT INTO goal_topic_priority(goal_type,topic_tag,tier) VALUES($1,$2,$3)', [p.goal_type, p.topic_tag, p.tier]);
console.log(`Загружено: модулей ${modules.length}, уроков ${allLessons.length}, вопросов теста ${questions.length}`);
await pool.end();
