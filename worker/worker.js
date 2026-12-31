// ตัวกลางของเว็บห้องเช่า: ส่งหน้าเว็บให้มือถือ และส่งคำสั่งต่อไปยังสคริปต์ที่ผูกกับชีต
const GAS = '__GAS__', SRC = '__SRC__';
const DAY = 86400, TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json; charset=utf-8' };
const SAFE = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow',
  'strict-transport-security': 'max-age=31536000', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};
const reply = (o, status, extra) => new Response(JSON.stringify(o), { status: status || 200, headers: { ...SAFE, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const cookie = (v, age) => 'hc=' + v + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + age;

async function api(req, a) {
  if (req.method !== 'POST' || req.headers.get('x-hc') !== '1' || !/^[a-z]{2,12}$/.test(a)) return reply({ ok: false, error: 'คำขอไม่ถูกต้อง' }, 400);
  const text = await req.text(); if (text.length > 300000) return reply({ ok: false, error: 'ข้อมูลใหญ่เกินไป' }, 413);
  let d; try { d = JSON.parse(text || '{}'); } catch { return reply({ ok: false, error: 'คำขอไม่ถูกต้อง' }, 400); }
  const m = /(?:^|;\s*)hc=([A-Za-z0-9]+)/.exec(req.headers.get('cookie') || ''), s = m ? m[1] : '';
  if (!s && a !== 'login' && a !== 'join') return reply({ ok: false, error: 'unauthorized' });
  let j; try { const r = await fetch(GAS, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ a, d, s }), redirect: 'follow' }); j = JSON.parse(await r.text()); } catch { return reply({ ok: false, error: 'ระบบ Google ตอบช้า ลองใหม่อีกครั้ง', code: 'busy' }, 502); }
  const h = {};
  if (j.ok && j.data && j.data.s) { h['set-cookie'] = cookie(j.data.s, 400 * DAY); delete j.data.s; } else if (a === 'logout' || j.error === 'unauthorized') h['set-cookie'] = cookie('', 0); else if (a === 'snap' && j.ok) h['set-cookie'] = cookie(s, 400 * DAY);
  return reply(j, 200, h);
}

export default {
  async fetch(req) {
    const p = new URL(req.url).pathname;
    if (p.startsWith('/api/')) return api(req, p.slice(5));
    if (req.method !== 'GET' && req.method !== 'HEAD') return reply({ ok: false }, 405);
    const f = p === '/' ? 'index.html' : p.slice(1), ext = f.split('.').pop();
    if (!/^[\w-]+(\.[\w-]+){1,2}$/.test(f) || !TYPE[ext]) return new Response('ไม่พบหน้านี้', { status: 404, headers: { ...SAFE, 'content-type': 'text/plain; charset=utf-8' } });
    const fixed = /\.[0-9a-f]{10}\./.test(f), r = await fetch(SRC + f, { cf: { cacheEverything: true, cacheTtl: fixed ? 30 * DAY : 60 } });
    if (!r.ok) return new Response('ไม่พบหน้านี้', { status: r.status === 404 ? 404 : 502, headers: { ...SAFE, 'content-type': 'text/plain; charset=utf-8' } });
    return new Response(r.body, { headers: { ...SAFE, 'content-type': TYPE[ext], 'cache-control': fixed ? 'public, max-age=31536000, immutable' : 'no-cache' } });
  },
};
