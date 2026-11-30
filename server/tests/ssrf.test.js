import test from 'node:test';
import assert from 'node:assert/strict';
import { isPrivateIp, safeFetchText, htmlToText } from '../src/services/ssrf.js';

test('частные и служебные адреса блокируются', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.0.5', '172.20.0.1', '169.254.169.254', '::1', 'fd00::1', '::ffff:127.0.0.1'])
    assert.equal(isPrivateIp(ip), true, ip);
  for (const ip of ['8.8.8.8', '93.184.216.34', '2606:4700::1111']) assert.equal(isPrivateIp(ip), false, ip);
});
test('хост, резолвящийся в частный адрес, отклоняется', async () => {
  await assert.rejects(safeFetchText('http://evil.test/', { lookup: async () => [{ address: '10.0.0.5' }], fetchImpl: async () => { throw new Error('не должно вызываться'); } }), { code: 'sources.fetch_failed' });
});
test('схемы кроме http/https и нестандартные порты отклоняются', async () => {
  await assert.rejects(safeFetchText('file:///etc/passwd'), { code: 'sources.fetch_failed' });
  await assert.rejects(safeFetchText('http://example.com:8080/', { lookup: async () => [{ address: '93.184.216.34' }] }), { code: 'sources.fetch_failed' });
});
test('редирект на локальный адрес отклоняется', async () => {
  const fetchImpl = async () => ({ status: 302, headers: { get: () => 'http://127.0.0.1/admin' } });
  await assert.rejects(safeFetchText('http://ok.test/', { lookup: async () => [{ address: '93.184.216.34' }], fetchImpl }), { code: 'sources.fetch_failed' });
});
test('обычная страница читается и превращается в текст', async () => {
  const fetchImpl = async () => ({ status: 200, ok: true, headers: { get: () => 'text/html; charset=utf-8' }, text: async () => '<html><script>x()</script><p>Bonjour &amp; bienvenue</p></html>' });
  const t = await safeFetchText('http://ok.test/', { lookup: async () => [{ address: '93.184.216.34' }], fetchImpl });
  assert.equal(t, 'Bonjour & bienvenue');
});
test('htmlToText убирает теги и скрипты', () => assert.equal(htmlToText('<style>a{}</style><b>Salut</b>'), 'Salut'));
