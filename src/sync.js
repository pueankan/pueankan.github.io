// ข้อมูลในเครื่อง + คิวคำสั่งที่รอส่ง: กดแล้วเห็นผลทันที ส่งขึ้นชีตตามหลัง เน็ตหลุดก็ไม่หาย
import * as C from './core.js';
import { store, toast, uid, clock } from './ui.js';

export const S = { s: null, ix: null, base: null, me: null, q: store.get('q', []), sending: false, off: false, at: '', page: 'home', arg: '', scope: store.get('scope', 'us'), ym: null };
let onChange = () => { }, onGate = () => { };
export const wire = (a, b) => { onChange = a; onGate = b; };
const net = m => { const e = new Error(m); e.net = 1; return e; };

export async function api(a, d) {
  if (window.__MOCK) return window.__MOCK(a, d || {});
  let r, j;
  try { r = await fetch('/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-HC': '1' }, body: JSON.stringify(d || {}), credentials: 'same-origin' }); } catch { throw net('ไม่มีเน็ต ลองใหม่อีกครั้ง'); }
  try { j = await r.json(); } catch { throw net('ระบบ Google ตอบช้า ลองใหม่อีกครั้ง'); }
  if (j.ok) return j.data;
  if (j.error === 'unauthorized') { onGate(); const e = new Error('เข้าสู่ระบบใหม่อีกครั้ง'); e.gate = 1; throw e; }
  const e = new Error(j.error || 'ทำรายการไม่สำเร็จ'); if (j.code === 'busy' || r.status >= 500) e.net = 1; throw e;
}
const slim = s => ({ set: s.set, props: s.props, rooms: s.rooms, bills: s.bills, pays: s.pays, exps: s.exps, cons: s.cons || [], pics: s.pics || [], recs: s.recs || [] });
function rebuild() {
  let s = S.base; if (!s) return;
  S.q.forEach(o => { try { s = C.merge(s, C.apply(s, o, o.now)); } catch { } });
  S.s = s; S.ix = C.index(s);
}
export function useBase(b, meta) {
  S.base = slim(b); if (meta) { S.cats = meta.cats || S.cats; S.look = meta.look || S.look; S.at = meta.at || S.at; S.auto = meta.auto || S.auto; if (meta.me) S.me = meta.me; }
  store.set('snap', { ...S.base, cats: S.cats, look: S.look, auto: S.auto, at: S.at, me: S.me }); rebuild();
}
export function boot() { const b = store.get('snap', null); if (b && b.me) { useBase(b, b); return true; } return false; }
export function forget() { ['snap', 'q'].forEach(k => store.del(k)); S.q = []; S.base = S.s = S.ix = S.me = null; }

let last = 0, pulling = null;
export function pull(force) {
  if (pulling) return pulling;
  if (!force && Date.now() - last < 45e3) return Promise.resolve();
  pulling = api('snap').then(b => { last = Date.now(); S.off = false; useBase(b, b); onChange('pull'); }).catch(e => { if (e.net) S.off = true; onChange('sync'); if (force && !e.gate) throw e; }).finally(() => { pulling = null; });
  return pulling;
}
// ส่งคำสั่ง คืนข้อความเมื่อกติกาผ่านแล้ว ถ้าไม่ผ่านจะโยน error ทันทีโดยไม่เข้าคิว
export function act(op, quiet) {
  let o = { id: uid(), ...op, now: clock() };
  const res = C.apply(S.s, o, o.now);
  if (o.op === 'meter') { // จดห้องเดิมซ้ำก่อนส่ง รวมเป็นคำสั่งเดียว
    const i = S.q.findIndex((x, k) => x.op === 'meter' && x.bill === o.bill && !(S.sending && k < S.batch));
    if (i >= 0) { o = { ...S.q[i], ...o }; S.q.splice(i, 1); }
  }
  S.q.push(o); store.set('q', S.q); rebuild(); if (!quiet) onChange('act'); flush();
  return res.msg;
}
let timer;
export async function flush() {
  if (S.sending || !S.q.length || !S.me) return;
  S.sending = true; clearTimeout(timer); const batch = S.q.slice(0, 40); S.batch = batch.length; onChange('sync');
  let again = true;
  try {
    const r = await api('ops', { ops: batch }), ids = new Set(batch.map(o => o.id));
    S.q = S.q.filter(o => !ids.has(o.id)); store.set('q', S.q); S.off = false; S.at = r.at || S.at;
    useBase(C.merge(S.base, r));
    const bad = r.res.filter(x => !x.ok); if (bad.length) { toast(bad[0].error, { bad: 1 }); pull(true).catch(() => { }); }
    else if (r.res.some(x => x.msg === 'บันทึกไว้แล้ว')) pull(true).catch(() => { });
  } catch (e) {
    again = false;
    if (e.net) { S.off = true; timer = setTimeout(flush, 12e3); }
    else if (!e.gate) { const ids = new Set(batch.map(o => o.id)); S.q = S.q.filter(o => !ids.has(o.id)); store.set('q', S.q); rebuild(); toast(e.message, { bad: 1 }); pull(true).catch(() => { }); }
  } finally { S.sending = false; S.batch = 0; onChange('sent'); if (again && S.q.length) flush(); }
}
addEventListener('online', () => { S.off = false; flush(); pull(true).catch(() => { }); });
addEventListener('offline', () => { S.off = true; onChange('sync'); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me) { flush(); pull(); } });
