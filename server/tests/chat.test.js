import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENARIOS, buildSystemPrompt, sanitizeHistory, parseChatReply, makeLimiter } from '../src/services/chat.js';

test('промпт содержит сцену, уровень и язык объяснений', () => {
  const p = buildSystemPrompt({ scenario: 'cafe', level: 'A0', lang: 'kk' });
  assert.match(p, /waiter in a café/);
  assert.match(p, /Learner level: A0/);
  assert.match(p, /Kazakh/);
  assert.match(buildSystemPrompt({ scenario: 'free', level: 'XX', lang: 'en' }), /Learner level: A1/);
});
test('все сценарии имеют описание', () => {
  for (const s of SCENARIOS) assert.doesNotMatch(buildSystemPrompt({ scenario: s, level: 'A1', lang: 'ru' }), /Scene: undefined/);
});
test('история: пустая даёт начало сцены, ассистент возвращается JSON-ом, лишнее обрезается', () => {
  assert.equal(sanitizeHistory([])[0].role, 'user');
  const h = sanitizeHistory([{ role: 'assistant', content: 'Bonjour' }, { role: 'user', content: 'Salut' }, { role: 'assistant', content: 'Ça va ?' }, { role: 'user', content: 'Bien' }]);
  assert.equal(h[0].role, 'user');
  assert.equal(h.at(-1).role, 'user');
  assert.deepEqual(JSON.parse(h[1].content), { reply_fr: 'Ça va ?' });
  assert.equal(sanitizeHistory(Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'x' }))).length <= 10, true);
});
test('разбор ответа: нормальный, с исправлением, мусорный', () => {
  const ok = parseChatReply('Вот ответ: {"reply_fr":"Bonjour !","reply_tr":"Здравствуйте!","correction":{"better":"Je suis étudiant.","why":"Нужен глагол être."},"hints":["Oui","Non","a","b"]}');
  assert.equal(ok.reply_fr, 'Bonjour !');
  assert.equal(ok.correction.better, 'Je suis étudiant.');
  assert.equal(ok.hints.length, 3);
  assert.equal(parseChatReply('{"reply_fr":"Salut","correction":null}').correction, null);
  assert.throws(() => parseChatReply('не json'), { code: 'llm.failed' });
  assert.throws(() => parseChatReply('{"reply_tr":"x"}'), { code: 'llm.failed' });
});
test('лимитер пропускает max запросов за окно, потом открывается', () => {
  let t = 0;
  const allow = makeLimiter(2, 1000, () => t);
  assert.equal(allow('u'), true);
  assert.equal(allow('u'), true);
  assert.equal(allow('u'), false);
  assert.equal(allow('other'), true);
  t = 1500;
  assert.equal(allow('u'), true);
});
