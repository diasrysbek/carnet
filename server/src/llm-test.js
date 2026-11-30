// Проверка ИИ отдельно от сайта: npm run llm:test
import { pickProvider, buildRequest, extractText } from './services/llmProviders.js';

const env = process.env;
const provider = pickProvider(env);
console.log('Поставщик ИИ:', provider || 'не выбран');
if (!provider) {
  console.log('Ключ не найден. Откройте .env и впишите GEMINI_API_KEY=ваш_ключ (без кавычек и пробелов), сохраните и запустите проверку снова.');
  process.exit(1);
}
const key = (provider === 'gemini' ? env.GEMINI_API_KEY : provider === 'anthropic' ? env.ANTHROPIC_API_KEY : env.LLM_API_KEY) || '';
console.log('Длина ключа:', key.length);
if (/\s|["']/.test(key)) console.log('ВНИМАНИЕ: в ключе есть пробел или кавычка. Уберите их в .env.');
if (provider === 'gemini') console.log('Модель:', env.GEMINI_MODEL || 'gemini-3.8-flash');

if (process.argv[2] === 'models') {
  if (provider !== 'gemini') { console.log('Список моделей показывается только для Gemini.'); process.exit(0); }
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': env.GEMINI_API_KEY }, signal: AbortSignal.timeout(30000) });
    const d = await r.json();
    if (!r.ok) { console.log('Ошибка:', JSON.stringify(d).slice(0, 500)); process.exit(1); }
    const names = (d.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => m.name.replace('models/', '')).filter((n) => /gemini|gemma/.test(n) && !/embedding|tts|image|live|audio|robotics|computer/.test(n));
    console.log('Модели, доступные вашему ключу (впишите одну в .env как GEMINI_MODEL=...):');
    console.log(names.join('\n') || '(список пуст)');
  } catch (e) { console.log('Запрос не дошёл до сервиса:', e.cause?.code || e.message); }
  process.exit(0);
}

const t0 = Date.now();
const req = buildRequest(provider, env, {
  system: 'Reply with one JSON object and nothing else.',
  messages: [{ role: 'user', content: 'Return {"ok":true,"hello":"bonjour"}' }],
  maxTokens: 100, json: true,
});
try {
  const r = await fetch(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(req.body), signal: AbortSignal.timeout(60000) });
  const raw = await r.text();
  console.log('HTTP-статус:', r.status, `(ответ за ${Date.now() - t0} мс)`);
  let data; try { data = JSON.parse(raw); } catch { /* не JSON */ }
  console.log(r.ok ? `Ответ ИИ: ${extractText(provider, data)}\nВсё работает.` : `Ошибка от сервиса: ${raw.slice(0, 700)}`);
} catch (e) {
  console.log(`Запрос не дошёл до сервиса (прошло ${Date.now() - t0} мс):`, e.cause?.code || e.message);
}
