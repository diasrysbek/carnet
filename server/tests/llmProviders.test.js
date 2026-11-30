import test from 'node:test';
import assert from 'node:assert/strict';
import { pickProvider, buildRequest, extractText, pickFlashModels } from '../src/services/llmProviders.js';
import { callLLM, _resetLlmState } from '../src/services/llm.js';

const msgs = [{ role: 'user', content: 'Salut' }, { role: 'assistant', content: '{"reply_fr":"Bonjour"}' }, { role: 'user', content: 'Ça va ?' }];

test('выбор поставщика: явный, по ключам, никакого', () => {
  assert.equal(pickProvider({}), null);
  assert.equal(pickProvider({ GEMINI_API_KEY: 'k' }), 'gemini');
  assert.equal(pickProvider({ ANTHROPIC_API_KEY: 'a', GEMINI_API_KEY: 'k' }), 'anthropic');
  assert.equal(pickProvider({ ANTHROPIC_API_KEY: 'a', GEMINI_API_KEY: 'k', LLM_PROVIDER: 'gemini' }), 'gemini');
  assert.equal(pickProvider({ LLM_BASE_URL: 'http://localhost:11434/v1', LLM_MODEL: 'x' }), 'openai');
  assert.equal(pickProvider({ LLM_BASE_URL: 'http://localhost:11434/v1' }), null);
  assert.equal(pickProvider({ LLM_PROVIDER: 'nope' }), null);
});
test('Gemini: запрос собран верно (роли, JSON-режим, отключённое размышление)', () => {
  const r = buildRequest('gemini', { GEMINI_API_KEY: 'k' }, { system: 'S', messages: msgs, maxTokens: 600, json: true });
  assert.match(r.url, /models\/gemini-3\.8-flash:generateContent$/);
  assert.equal(r.headers['x-goog-api-key'], 'k');
  assert.deepEqual(r.body.contents.map((c) => c.role), ['user', 'model', 'user']);
  assert.equal(r.body.systemInstruction.parts[0].text, 'S');
  assert.equal(r.body.generationConfig.responseMimeType, 'application/json');
  assert.equal(r.body.generationConfig.thinkingConfig, undefined);
  assert.equal(r.body.generationConfig.maxOutputTokens, 2400);
  const old = buildRequest('gemini', { GEMINI_API_KEY: 'k', GEMINI_MODEL: 'gemini-2.5-flash' }, { system: 'S', messages: msgs, maxTokens: 600, json: true });
  assert.equal(old.body.generationConfig.thinkingConfig.thinkingBudget, 0);
  assert.equal(old.body.generationConfig.maxOutputTokens, 600);
  const other = buildRequest('gemini', { GEMINI_API_KEY: 'k', GEMINI_MODEL: 'gemini-x-pro' }, { system: 'S', messages: msgs, maxTokens: 600, json: false });
  assert.equal(other.body.generationConfig.maxOutputTokens, 2400);
  assert.equal(other.body.generationConfig.thinkingConfig, undefined);
  assert.equal(other.body.generationConfig.responseMimeType, undefined);
});
test('OpenAI-совместимый: системное сообщение первым, ключ необязателен (Ollama)', () => {
  const r = buildRequest('openai', { LLM_BASE_URL: 'http://localhost:11434/v1/', LLM_MODEL: 'm' }, { system: 'S', messages: msgs, maxTokens: 300 });
  assert.equal(r.url, 'http://localhost:11434/v1/chat/completions');
  assert.equal(r.headers.authorization, undefined);
  assert.equal(r.body.messages[0].role, 'system');
  assert.equal(buildRequest('openai', { LLM_BASE_URL: 'u', LLM_MODEL: 'm', LLM_API_KEY: 'z' }, { system: 'S', messages: msgs, maxTokens: 1 }).headers.authorization, 'Bearer z');
});
test('Anthropic: прежний формат запроса сохранён', () => {
  const r = buildRequest('anthropic', { ANTHROPIC_API_KEY: 'a' }, { system: 'S', messages: msgs, maxTokens: 10 });
  assert.equal(r.headers['x-api-key'], 'a');
  assert.equal(r.body.system, 'S');
  assert.equal(r.body.model, 'claude-haiku-5-5');
});
test('разбор ответов трёх поставщиков', () => {
  assert.equal(extractText('gemini', { candidates: [{ content: { parts: [{ text: 'a' }, { text: 'b' }] } }] }), 'ab');
  assert.equal(extractText('openai', { choices: [{ message: { content: 'x' } }] }), 'x');
  assert.equal(extractText('anthropic', { content: [{ type: 'text', text: 'y' }] }), 'y');
  assert.equal(extractText('gemini', { candidates: [] }), '');
});
test('вызов: успех, лимит провайдера, пустой ответ, нет ключа', async () => {
  _resetLlmState();
  const env = { GEMINI_API_KEY: 'k' };
  const ok = async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Bonjour' }] } }] }) });
  assert.equal(await callLLM({ system: 's', user: 'u', env, fetchImpl: ok }), 'Bonjour');
  await assert.rejects(callLLM({ system: 's', user: 'u', env, fetchImpl: async () => ({ ok: false, status: 429 }) }), { code: 'llm.rate_limited' });
  await assert.rejects(callLLM({ system: 's', user: 'u', env, fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ candidates: [] }) }) }), { code: 'llm.failed' });
  await assert.rejects(callLLM({ system: 's', user: 'u', env: {}, fetchImpl: ok }), { code: 'llm.unavailable' });
});

const listJson = { models: [
  { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/gemini-3.8-flash-lite', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/gemini-3.7-flash', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/gemini-3.8-flash-image', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/gemini-embedding-001', supportedGenerationMethods: ['embedContent'] },
  { name: 'models/gemini-3.9-pro', supportedGenerationMethods: ['generateContent'] },
] };
const okText = (text) => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });

test('подбор запасных моделей: только flash, новее выше, lite в конце', () => {
  assert.deepEqual(pickFlashModels(listJson), ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.8-flash-lite']);
  assert.deepEqual(pickFlashModels({}), []);
});
test('основная модель перегружена (503): берётся другая, и её запоминают', async () => {
  _resetLlmState();
  const calls = [];
  const fake = async (url) => {
    calls.push(url);
    if (url.includes('/models?')) return { ok: true, status: 200, json: async () => listJson };
    if (url.includes('gemini-3.8-flash:')) return { ok: false, status: 503, text: async () => 'busy' };
    return okText('Salut');
  };
  const env = { GEMINI_API_KEY: 'k' };
  assert.equal(await callLLM({ system: 's', user: 'u', env, fetchImpl: fake }), 'Salut');
  assert.ok(calls.some((u) => u.includes('gemini-3.7-flash:generateContent')));
  calls.length = 0;
  assert.equal(await callLLM({ system: 's', user: 'u', env, fetchImpl: fake }), 'Salut');
  assert.ok(!calls.some((u) => u.includes('gemini-3.8-flash:')), 'вторая попытка сразу идёт на рабочую модель');
});
test('запасные модели можно задать в .env', async () => {
  _resetLlmState();
  const seen = [];
  const fake = async (url) => { seen.push(url); return url.includes('model-a:') ? { ok: false, status: 503 } : okText('ok'); };
  const out = await callLLM({ system: 's', user: 'u', env: { GEMINI_API_KEY: 'k', GEMINI_MODEL: 'model-a', GEMINI_FALLBACK_MODELS: 'model-b, model-c' }, fetchImpl: fake });
  assert.equal(out, 'ok');
  assert.ok(seen.some((u) => u.includes('model-b:')) && !seen.some((u) => u.includes('/models?')));
});
test('ошибка ключа (401) не перебирает модели; все модели заняты: «занято»', async () => {
  _resetLlmState();
  let n = 0;
  await assert.rejects(callLLM({ system: 's', user: 'u', env: { GEMINI_API_KEY: 'k' }, fetchImpl: async () => { n++; return { ok: false, status: 401 }; } }), { code: 'llm.failed' });
  assert.equal(n, 1);
  _resetLlmState();
  await assert.rejects(callLLM({ system: 's', user: 'u', env: { GEMINI_API_KEY: 'k' }, fetchImpl: async () => ({ ok: false, status: 503 }) }), { code: 'llm.busy' });
});
