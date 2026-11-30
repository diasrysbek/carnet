import net from 'node:net';
import dns from 'node:dns/promises';
import { HttpError } from './errors.js';

export function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  if (net.isIPv6(ip)) {
    const x = ip.toLowerCase();
    if (x === '::' || x === '::1') return true;
    if (x.startsWith('::ffff:')) { const v4 = x.slice(7); return net.isIPv4(v4) ? isPrivateIp(v4) : true; }
    return /^(fc|fd|fe8|fe9|fea|feb)/.test(x);
  }
  return true;
}

const fail = () => new HttpError(422, 'sources.fetch_failed');

export function htmlToText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|br|tr|section|article)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;|&rsquo;|&apos;/g, "'").replace(/&laquo;|&raquo;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}

export async function safeFetchText(url, { lookup = (h) => dns.lookup(h, { all: true }), fetchImpl = fetch, maxBytes = 1_500_000, timeoutMs = 8000 } = {}) {
  let current = url;
  for (let hop = 0; hop < 4; hop++) {
    let u;
    try { u = new URL(current); } catch { throw fail(); }
    if (!['http:', 'https:'].includes(u.protocol)) throw fail();
    if (u.port && !['80', '443'].includes(u.port)) throw fail();
    const host = u.hostname.replace(/^\[|\]$/g, '');
    const addrs = net.isIP(host) ? [{ address: host }] : await lookup(host).catch(() => { throw fail(); });
    if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw fail();
    const res = await fetchImpl(u, { redirect: 'manual', signal: AbortSignal.timeout(timeoutMs), headers: { 'user-agent': 'CarnetBot/1.0' } }).catch(() => { throw fail(); });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) throw fail();
      current = new URL(loc, u).toString();
      continue;
    }
    if (!res.ok) throw fail();
    const type = res.headers.get('content-type') || '';
    if (!/text\/(html|plain)/.test(type)) throw fail();
    let body = '';
    const reader = res.body?.getReader?.();
    if (!reader) body = (await res.text()).slice(0, maxBytes);
    else {
      const dec = new TextDecoder(); let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > maxBytes) { await reader.cancel(); break; }
        body += dec.decode(value, { stream: true });
      }
    }
    return /html/.test(type) ? htmlToText(body) : body;
  }
  throw fail();
}
