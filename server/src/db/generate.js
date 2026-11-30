import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topics } from './seeds/topics.js';
import { generateLesson } from '../services/llm.js';
import { validateLesson } from '../services/lessonValidator.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'seeds/generated');
fs.mkdirSync(dir, { recursive: true });
const only = process.argv[2]; // например A2
for (const t of topics.filter((x) => !only || x.level === only)) {
  const file = path.join(dir, `${t.code}.json`);
  if (fs.existsSync(file)) { console.log('уже есть', t.code); continue; }
  let ok = false;
  for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
    try {
      const l = await generateLesson(t);
      Object.assign(l, { code: t.code, level: t.level, tags: t.tags, module: t.module, position: t.position, minutes: 12 });
      const problems = validateLesson(l);
      if (problems.length) { console.log(`попытка ${attempt}, ${t.code}: ${problems.slice(0, 3).join('; ')}`); continue; }
      fs.writeFileSync(file, JSON.stringify(l, null, 2));
      console.log('создан', t.code); ok = true;
    } catch (e) { console.log(`ошибка ${t.code}: ${e.message}`); }
  }
}
console.log('Дальше: npm run db:seed. Все новые уроки получают статус needs_review.');
