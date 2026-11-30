export async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch(import.meta.env.VITE_API_URL + '/api' + path, {
    method, credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || 'generic'), { code: data.error || 'generic', status: r.status });
  return data;
}
// Сервер отдаёт коды ошибок, текст берётся из локализации.
export const errText = (t, e) => t(`errors.${e?.code || 'generic'}`, { defaultValue: t('errors.generic') });