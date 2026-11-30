// Поставщики ИИ: anthropic (платный), gemini (есть бесплатный тариф), openai (любой OpenAI-совместимый: Groq, OpenRouter, Ollama).
const PROVIDERS = ['anthropic', 'gemini', 'openai'];
export const GEMINI_DEFAULT_MODEL = 'gemini-3.8-flash';

export function pickProvider(env) {
  const forced = env.LLM_PROVIDER;
  if (forced) return PROVIDERS.includes(forced) ? forced : null;
  if (env.ANTHROPIC_API_KEY) return 'anthropic';
  if (env.GEMINI_API_KEY) return 'gemini';
  if (env.LLM_BASE_URL && env.LLM_MODEL) return 'openai';
  return null;
}

export function buildRequest(provider, env, { system, messages, maxTokens, json }) {
  if (provider === 'anthropic') {
    if (!env.ANTHROPIC_API_KEY) return null;
    return {
      url: 'https://api.anthropic.com/v1/messages',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: { model: env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: maxTokens, system, messages },
    };
  }
  if (provider === 'gemini') {
    if (!env.GEMINI_API_KEY) return null;
    const model = env.GEMINI_MODEL || GEMINI_DEFAULT_MODEL; // названия моделей устаревают: при ошибке 404 возьмите актуальное из сообщения Google
    // У моделей с «размышлением» токены размышления идут из того же лимита, поэтому его отключаем или даём запас.
    const thinkingOff = /2\.5-flash/.test(model);
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: {
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: {
          maxOutputTokens: thinkingOff ? maxTokens : Math.max(maxTokens * 4, 2048),
          ...(json ? { responseMimeType: 'application/json' } : {}),
          ...(thinkingOff ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      },
    };
  }
  if (provider === 'openai') {
    if (!env.LLM_BASE_URL || !env.LLM_MODEL) return null;
    return {
      url: `${env.LLM_BASE_URL.replace(/\/+$/, '')}/chat/completions`,
      headers: { 'content-type': 'application/json', ...(env.LLM_API_KEY ? { authorization: `Bearer ${env.LLM_API_KEY}` } : {}) },
      body: { model: env.LLM_MODEL, max_tokens: maxTokens, messages: [{ role: 'system', content: system }, ...messages] },
    };
  }
  return null;
}

export function extractText(provider, data) {
  if (provider === 'anthropic') return (data?.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  if (provider === 'gemini') return (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  if (provider === 'openai') return data?.choices?.[0]?.message?.content || '';
  return '';
}

// Из списка моделей Google выбирает быстрые flash-модели: сначала обычные (новее выше), потом lite.
export function pickFlashModels(data) {
  const ver = (n) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
  return (data?.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => String(m.name).replace('models/', ''))
    .filter((n) => /flash/.test(n) && !/(image|tts|live|audio|embedding|robotics|computer|thinking|exp|vision|native)/.test(n))
    .sort((a, b) => (/lite/.test(a) - /lite/.test(b)) || ver(b) - ver(a) || a.localeCompare(b));
}
