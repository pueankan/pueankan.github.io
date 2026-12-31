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

const token = req => { const m = /(?:^|;\s*)hc=([A-Za-z0-9]+)/.exec(req.headers.get('cookie') || ''); return m ? m[1] : ''; };
const gas = async o => { const r = await fetch(GAS, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o), redirect: 'follow' }); return JSON.parse(await r.text()); };
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
// รูปเก็บใน KV ชื่อ PICS ต้องล็อกอินถึงจะดูหรือเพิ่มได้ จำผลตรวจล็อกอินไว้ 1 ชั่วโมงจะได้ไม่ต้องถาม Google ทุกรูป
async function allowed(req, env) {
  const s = token(req); if (!s) return false; const k = 's:' + await sha(s); if (await env.PICS.get(k)) return true;
  let j; try { j = await gas({ a: 'me', d: {}, s }); } catch { return false; } if (!j.ok) return false; await env.PICS.put(k, '1', { expirationTtl: 3600 }); return true;
}
async function pic(req, env, id) {
  const no = (m, c) => reply({ ok: false, error: m }, c); if (!/^[a-z0-9]{24,40}$/.test(id)) return no('ไม่พบรูป', 404); if (!env.PICS) return no('ยังไม่ได้เปิดที่เก็บรูป', 503);
  if (req.method !== 'GET' && req.headers.get('x-hc') !== '1') return no('คำขอไม่ถูกต้อง', 400); if (!await allowed(req, env)) return no('unauthorized', 401);
  if (req.method === 'GET') { const b = await env.PICS.get('p:' + id, 'arrayBuffer'); return b ? new Response(b, { headers: { ...SAFE, 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=31536000, immutable' } }) : no('ไม่พบรูป', 404); }
  if (req.method === 'DELETE') { await env.PICS.delete('p:' + id); return reply({ ok: true }); }
  if (req.method !== 'POST') return no('คำขอไม่ถูกต้อง', 405);
  const b = await req.arrayBuffer(), h = new Uint8Array(b.slice(0, 3)); if (b.byteLength > 900000 || h[0] !== 255 || h[1] !== 216 || h[2] !== 255) return no('รูปใหญ่เกินไปหรือไม่ใช่รูปถ่าย', 400);
  if (await env.PICS.get('p:' + id, 'stream')) return no('รูปนี้มีอยู่แล้ว', 409); await env.PICS.put('p:' + id, b); return reply({ ok: true, data: { id } });
}

async function api(req, a, env) {
  if (req.method !== 'POST' || req.headers.get('x-hc') !== '1' || !/^[a-z]{2,12}$/.test(a)) return reply({ ok: false, error: 'คำขอไม่ถูกต้อง' }, 400);
  const text = await req.text(); if (text.length > 300000) return reply({ ok: false, error: 'ข้อมูลใหญ่เกินไป' }, 413);
  let d; try { d = JSON.parse(text || '{}'); } catch { return reply({ ok: false, error: 'คำขอไม่ถูกต้อง' }, 400); }
  const s = token(req);
  if (!s && a !== 'login' && a !== 'join') return reply({ ok: false, error: 'unauthorized' });
  let j; try { j = await gas({ a, d, s }); } catch { return reply({ ok: false, error: 'ระบบ Google ตอบช้า ลองใหม่อีกครั้ง', code: 'busy' }, 502); }
  const h = {};
  if (j.ok && j.data && j.data.s) { h['set-cookie'] = cookie(j.data.s, 400 * DAY); delete j.data.s; } else if (a === 'logout' || j.error === 'unauthorized') { h['set-cookie'] = cookie('', 0); if (env.PICS && a === 'logout') await env.PICS.delete('s:' + await sha(s)); } else if (a === 'snap' && j.ok) h['set-cookie'] = cookie(s, 400 * DAY);
  return reply(j, 200, h);
}

export default {
  // Cloudflare เรียกตามเวลา ให้สคริปต์เปิดรอบและลงรายจ่ายประจำ
  async scheduled() { const j = await gas({ a: 'tick' }); if (!j.ok) throw new Error(j.error); },
  async fetch(req, env) {
    const p = new URL(req.url).pathname;
    if (p.startsWith('/api/')) return api(req, p.slice(5), env);
    if (p.startsWith('/pic/')) return pic(req, env, p.slice(5));
    if (req.method !== 'GET' && req.method !== 'HEAD') return reply({ ok: false }, 405);
    const f = p === '/' ? 'index.html' : p.slice(1), ext = f.split('.').pop();
    if (!/^[\w-]+(\.[\w-]+){1,2}$/.test(f) || !TYPE[ext]) return new Response('ไม่พบหน้านี้', { status: 404, headers: { ...SAFE, 'content-type': 'text/plain; charset=utf-8' } });
    const fixed = /\.[0-9a-f]{10}\./.test(f), r = await fetch(SRC + f, { cf: { cacheEverything: true, cacheTtl: fixed ? 30 * DAY : 60 } });
    if (!r.ok) return new Response('ไม่พบหน้านี้', { status: r.status === 404 ? 404 : 502, headers: { ...SAFE, 'content-type': 'text/plain; charset=utf-8' } });
    return new Response(r.body, { headers: { ...SAFE, 'content-type': TYPE[ext], 'cache-control': fixed ? 'public, max-age=31536000, immutable' : 'no-cache' } });
  },
};
