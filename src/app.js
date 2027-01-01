import * as C from './core.js';
import { h, raw, ico, $, $$, thDate, thMonth, clock, daysSince, uid, store, toast, sheet, head, ask, openSheets } from './ui.js';
import { S, api, wire, act, flush, pull, boot, forget, useBase } from './sync.js';
import { scene, ROOF } from './scene.js';

const F = C.fmt, B = n => h`<span class="n">${F(n)}</span>`;
const BRAND = 'ห้องเช่า';
const MARK = raw('<svg viewBox="0 0 38 38" aria-hidden="true"><rect width="38" height="38" fill="#1b3f8f"/><path d="M6 20 19 8.500 32 20z" fill="#ffcf5c"/><path d="M9.500 19h19v11h-19z" fill="#fff"/><path d="M12.500 22h5v5h-5z" fill="#ffcf5c"/><path d="M21 21.500h4.500V30H21z" fill="#1b3f8f"/></svg>');
// หน้าเว็บอยู่ใน #root ส่วนกล่องเด้งและข้อความเตือนอยู่นอก #root จะได้ไม่หายตอนวาดหน้าใหม่
const root = () => { let r = $('#root'); if (!r) { r = document.createElement('div'); r.id = 'root'; document.body.prepend(r); } return r; };
const room = b => S.ix.room[b.room] || { name: b.room };
const isAunt = r => r.own === 'ป้า';
const inScope = b => S.scope === 'all' || isAunt(room(b)) === (S.scope === 'aunt');
const hasAunt = () => S.s.rooms.some(isAunt);
const curBills = () => C.billsOf(S.s, S.ix.cur);
const at = (list, st) => list.filter(b => C.step(b, S.ix) === st);
const byName = (a, b) => S.s.rooms.indexOf(room(a)) - S.s.rooms.indexOf(room(b));
const dueList = () => at(curBills(), 'due').sort(byName), sendList = () => at(curBills(), 'send').sort(byName), meterList = () => at(curBills(), 'meter').sort(byName);
const some = (list, n = 3) => list.slice(0, n).map(b => room(b).name).join(', ') + (list.length > n ? ' และอีก ' + (list.length - n) + ' ห้อง' : '');

// ---------- โครงหน้า ----------
const NAV = [['home', 'ภาพรวม', 'home'], ['meter', 'จดมิเตอร์', 'gauge'], ['bills', 'บิล', 'bill'], ['rooms', 'ห้อง', 'door'], ['sum', 'สรุป', 'chart'], ['exp', 'รายจ่าย', 'wallet'], ['set', 'ตั้งค่า', 'gear']];
function syncTag() {
  if (S.q.length && S.off) return h`<button class="syn" data-act="sync">${ico('off')}รอส่ง ${S.q.length}</button>`;
  if (S.q.length) return h`<span class="syn">${ico('sync', 'spin')}กำลังบันทึก</span>`;
  if (S.off) return h`<button class="syn" data-act="sync">${ico('off')}ไม่มีเน็ต</button>`;
  return '';
}
const cur = k => raw(S.page === k ? 'aria-current="page"' : '');
function dock() {
  const a = (k, t, i, n) => h`<a href="#${k}" ${cur(k)}>${ico(i)}${t}${n > 0 && h`<em>${n}</em>`}</a>`;
  return h`${a('home', 'ภาพรวม', 'home')}${a('meter', 'จดมิเตอร์', 'gauge', meterList().length)}<button class="plus" data-act="payany"><i>${ico('baht')}</i>รับเงิน</button>${a('bills', 'บิล', 'bill', sendList().length)}<button data-act="menu" ${raw(['rooms', 'sum', 'exp', 'set'].includes(S.page) ? 'aria-current="page"' : '')}>${ico('menu')}เมนู</button>`;
}
function shell() {
  root().innerHTML = h`<header class="top"><a class="brand" href="#home"><span class="mark">${MARK}</span>${BRAND}</a>
<nav aria-label="เมนูหลัก">${NAV.map(([k, t]) => h`<a href="#${k}" ${cur(k)}>${t}</a>`)}</nav>
<div class="top-r"><span id="syn" aria-live="polite">${syncTag()}</span><button class="ib" data-act="find" aria-label="ค้นหาห้อง">${ico('find')}</button><button class="btn pri s" data-act="payany">${ico('baht')}รับเงิน</button><button class="ava" data-act="menu" aria-label="เมนู">${(S.me.n || '?').trim().charAt(0).toUpperCase()}</button></div></header>
<main id="main" tabindex="-1"></main>
<nav class="dock" id="dock" aria-label="เมนูล่าง">${dock()}</nav>`.s;
}
const PAGES = { home, meter: meterPage, bills: billsPage, rooms: roomsPage, sum: sumPage, exp: expPage, set: setPage };
const TITLE = Object.fromEntries(NAV.map(([k, t]) => [k, t]));
function paint(keep) {
  if (!S.me || !S.s) return;
  const y = scrollY; shell();
  $('#main').innerHTML = S.ix.cur || S.page === 'rooms' || S.page === 'set' ? PAGES[S.page]().s : h`<div class="page"><div class="none"><span class="ei">${ico('round')}</span><h2>ยังไม่มีรอบบิล</h2><button class="btn pri" data-act="open">เปิดรอบแรก</button></div></div>`.s;
  document.title = TITLE[S.page] + ' ' + BRAND; after(); if (keep) scrollTo(0, y);
}
function after() { const el = $('#scene'); if (el) el.innerHTML = scene(S.s.props, S.s.rooms.filter(r => r.st !== C.VACANT || true), litRooms(), Math.max(320, Math.round(el.clientWidth || innerWidth))); }
const litRooms = () => new Set(C.billsOf(S.s, viewYm()).filter(b => b.left <= 0 && !C.waitsMeter(b, room(b))).map(b => b.room));
const viewYm = () => S.ym && S.ix.rounds.includes(S.ym) ? S.ym : S.ix.cur;
const typing = () => { const a = document.activeElement; return a && $('#main') && $('#main').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName); };
const live = []; // หน้าต่างที่เปิดอยู่และต้องวาดใหม่เมื่อข้อมูลเปลี่ยน
function refresh(kind) {
  if (!S.me || !S.s) return;
  if (kind === 'sync' || kind === 'sent' || typing()) { const e = $('#syn'); if (e) e.innerHTML = String(syncTag()); if (kind === 'sync' || typing()) return; }
  if (S.page === 'meter' && kind !== 'pull') { const e = $('#syn'); if (e) e.innerHTML = String(syncTag()); meterHead(); return; }
  paint(true); live.forEach(l => { if (!l.d.dead && !(l.busy && l.busy())) l.draw(); });
}
function liveSheet(draw, o = {}) {
  const l = {}; l.d = sheet(draw(), { ...o, onShut: () => { const i = live.indexOf(l); if (i >= 0) live.splice(i, 1); o.onShut && o.onShut(); } });
  l.draw = () => { l.d.paint(draw()); o.after && o.after(l.d); }; l.busy = o.busy; live.push(l); o.after && o.after(l.d); return l.d;
}
const run = (op, o = {}) => { try { const m = act(op, o.quiet); if (o.toast !== false) toast(o.msg || m, o.undo ? { btn: 'เลิกทำ', do: () => { run(o.undo, { msg: 'เลิกทำแล้ว' }); o.undone && o.undone(); } } : {}); return true; } catch (e) { toast(e.message, { bad: 1 }); return false; } };

// ---------- รูป ----------
const dropPic = id => { fetch('/pic/' + id, { method: 'DELETE', headers: { 'X-HC': '1' }, credentials: 'same-origin' }).catch(() => { }); };
const fresh = new Map(), picUrl = id => fresh.get(id) || '/pic/' + id, picsOf = (k, ref) => S.ix.picOf[k + ':' + ref] || [];
async function shrink(file) {
  const u = URL.createObjectURL(file); try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('เปิดรูปนี้ไม่ได้')); i.src = u; }), k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(r, 'image/jpeg', .72));
  } finally { URL.revokeObjectURL(u); }
}
function addPic(kind, ref, done) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (kind === 'e' || kind === 'w') i.capture = 'environment'; i.hidden = true; document.body.append(i);
  i.onchange = async () => {
    const f = i.files[0]; i.remove(); if (!f) return; toast('กำลังเก็บรูป', { ms: 20000 });
    try { const b = await shrink(f), id = [...crypto.getRandomValues(new Uint8Array(28))].map(x => (x % 36).toString(36)).join(''); let r, j; try { r = await fetch('/pic/' + id, { method: 'POST', headers: { 'X-HC': '1', 'Content-Type': 'image/jpeg' }, body: b, credentials: 'same-origin' }); j = await r.json(); } catch { throw new Error('ต้องมีเน็ตถึงจะเก็บรูปได้ ลองใหม่อีกครั้ง'); } if (!j.ok) throw new Error(j.error === 'unauthorized' ? 'เก็บรูปไม่ได้ ลองใหม่อีกครั้ง' : j.error);
      const old = ['e', 'w', 'prop'].includes(kind) ? picsOf(kind, ref).map(p => p.id) : []; fresh.set(id, URL.createObjectURL(b)); act({ op: 'pic', pic: id, kind, ref }); old.forEach(dropPic); toast('เก็บรูปแล้ว'); done && done(); } catch (e) { toast(e.message, { bad: 1 }); }
  }; i.oncancel = () => i.remove(); i.click();
}
const strip = (kind, ref, label) => h`<div class="pics">${picsOf(kind, ref).map(p => h`<button data-act="seepic" data-v="${p.id}" aria-label="ดูรูป"><img src="${picUrl(p.id)}" alt="" loading="lazy"></button>`)}<button class="add" data-act="addpic" data-v="${ref}" data-k="${kind}">${ico('cam')}${label}</button></div>`;
function seePic(id) { const d = sheet(h`${head('รูป')}<div class="paper"><img src="${picUrl(id)}" alt="รูปที่แนบ"></div><button class="btn bad w" style="margin-top:14px" data-del>${ico('bin')}ลบรูปนี้</button>`); $('[data-del]', d).onclick = async () => { if (await ask('ลบรูปนี้ไหม', '', 'ลบ', { bad: 1, no: 'ไม่ลบ' })) { if (run({ op: 'unpic', pic: id })) dropPic(id); d.shut(); if (S.page === 'meter') paint(true); } }; }

// ---------- ฉลองเบาๆ ----------
function party(n) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const o = document.createElement('div'); o.className = 'party'; o.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.style.cssText = `--x:${(Math.random() * 2 - 1).toFixed(2)};--y:${(-.5 - Math.random()).toFixed(2)};--r:${Math.round(Math.random() * 720)}deg;--d:${(Math.random() * .15).toFixed(2)}s;background:${['#ffcf5c', '#2f9e6e', '#3f74d8', '#e8785c', '#8f7be0'][i % 5]}`; o.append(e); }
  (openSheets.at(-1) || document.body).append(o); setTimeout(() => o.remove(), 1500);
}

// ---------- หน้าแรก ----------
function segs() { return hasAunt() && h`<div class="seg" role="group" aria-label="ดูยอดของใคร">${[['us', 'ของเรา'], ['aunt', 'ของป้า'], ['all', 'รวมกัน']].map(([k, t]) => h`<button data-act="scope" data-v="${k}" aria-pressed="${S.scope === k ? 'true' : 'false'}">${t}</button>`)}</div>`; }
function nextStep() {
  const m = meterList(), s = sendList(), d = dueList().filter(b => !C.deferred(b, S.ix)), n = C.nextRound(S.ix, clock().d), k = C.blockers(S.s, S.ix);
  if (m.length) return { i: 'gauge', t: 'จดมิเตอร์ อีก ' + m.length + ' ห้อง', p: some(m), b: 'ไปจดมิเตอร์', a: 'go', v: 'meter' };
  if (s.length) return { i: 'send', t: 'ส่งบิล อีก ' + s.length + ' ห้อง', p: some(s), b: 'ส่งบิลทีละห้อง', a: 'sendrun' };
  const none = d.filter(b => k.money.includes(b)), open = n && !C.blocked(k);
  if (n && none.length && C.ymAdd(n, 1) <= clock().d.slice(0, 7)) return { i: 'round', t: 'ถึงรอบ ' + C.roundName(n, 1) + ' แล้ว', p: 'ยังไม่จ่าย ' + none.length + ' ห้อง รับเงินหรือยกยอดก่อนเปิดรอบ', b: 'เคลียร์แล้วเปิดรอบ', a: 'open' };
  if (none.length) return { i: 'baht', t: 'รอรับเงิน ' + none.length + ' ห้อง', p: some(none), b: 'กดรับเงิน', a: 'payany' };
  if (open) return { i: 'round', t: 'เปิดรอบ ' + C.roundName(n, 1) + ' ได้แล้ว', p: d.length ? 'ยอดที่จ่ายไม่ครบจะยกไปบิลใหม่ให้เอง' : 'รอบนี้ครบทุกห้องแล้ว', b: 'เปิดรอบใหม่', a: 'open' };
  if (d.length) return { i: 'baht', t: 'จ่ายไม่ครบ ' + d.length + ' ห้อง', p: some(d), b: 'รับเงินส่วนที่เหลือ', a: 'payany' };
  return { i: 'check', g: 1, t: 'รอบนี้เรียบร้อยหมดแล้ว', p: 'เปิดรอบหน้าได้ตั้งแต่วันที่ 16 ' + thMonth(C.ymAdd(S.ix.cur, 1)) };
}
function home() {
  const ym = viewYm(), now = ym === S.ix.cur, list = C.billsOf(S.s, ym), mine = list.filter(inScope), t = C.totals(mine), paidN = mine.filter(b => b.left <= 0 && !C.waitsMeter(b, room(b))).length;
  const pct = t.total > 0 ? Math.min(100, Math.max(0, Math.round(t.paid / t.total * 100))) : 0;
  const n = nextStep(), m = meterList(), s = sendList(), d = dueList().filter(b => !C.deferred(b, S.ix)), nr = C.nextRound(S.ix, clock().d), k = C.blockers(S.s, S.ix);
  const tile = (i, name, cnt, act2, v, txt, ok) => h`<button class="${ok ? 'done' : cnt ? 'hot' : ''}" data-act="${act2}" data-v="${v || ''}"><span class="k"><i>${ok ? ico('check') : i}</i>${name}</span><b>${txt}</b></button>`;
  const cnt = c => h`${c} <small>ห้อง</small>`;
  return h`<section class="sky"><div class="orb"></div><div class="bar">${segs()}</div><div id="scene"></div></section><div class="soil"></div>
<div class="strip" role="group" aria-label="เลือกรอบบิล">${S.ix.rounds.slice(0, 13).map(r => { const x = C.totals(C.billsOf(S.s, r).filter(inScope)); return h`<button data-act="ym" data-v="${r}" aria-pressed="${r === ym ? 'true' : 'false'}"><small>${C.roundName(r, 1)}${r === S.ix.cur ? ' รอบนี้' : ''}</small><b class="n ${x.paid > 0 ? 'in' : ''}">${F(x.paid)}</b><small>เก็บได้</small></button>`; })}</div>
${now && S.auto && S.auto.opened && S.auto.opened.ym === ym && daysSince(S.auto.opened.d) < 4 && h`<div class="bnr ok">${ico('check')}ทุกห้องจ่ายครบ ระบบเปิดรอบ ${C.roundName(ym, 1)} ให้แล้ว</div>`}
${now && h`<section class="wrap"><div class="nx"><div class="t"><span class="ic ${n.g ? 'g' : ''}">${ico(n.i)}</span><div><small>ทำต่อ</small><h2>${n.t}</h2><p>${n.p}</p></div></div>${n.b && h`<button class="btn pri big go" data-act="${n.a}" data-v="${n.v || ''}">${n.b}${ico('next')}</button>`}</div>
<div class="steps">${tile(1, 'จดมิเตอร์', m.length, 'go', 'meter', m.length ? cnt(m.length) : 'ครบ', !m.length)}${tile(2, 'ส่งบิล', s.length, s.length ? 'sendrun' : 'go', 'bills', s.length ? cnt(s.length) : m.length ? h`<small>รอจดก่อน</small>` : 'ครบ', !s.length && !m.length)}${tile(3, 'รับเงิน', d.length, 'payany', '', d.length ? cnt(d.length) : m.length || s.length ? h`<small>ยังไม่ถึง</small>` : 'ครบ', !d.length && !m.length && !s.length)}${tile(4, 'เปิดรอบใหม่', 0, 'open', '', nr ? h`${C.roundName(nr, 1)}` : h`<small>ยังไม่ถึงเวลา</small>`, false)}</div></section>`}
<div class="wrap">${mapView(ym)}</div>
<section class="now"><div class="fig"><p class="cap">${t.left > 0 ? (now ? 'รอบนี้ยังเก็บไม่ได้' : 'รอบนั้นเก็บไม่ครบ ยกยอดมา') : 'เก็บครบแล้ว'}</p><p class="dt">รอบ ${C.roundName(ym)}${S.scope !== 'all' && hasAunt() ? (S.scope === 'aunt' ? ' ของป้า' : ' ไม่รวมบ้านป้า') : ''}</p><p class="num n ${t.left > 0 ? 'out' : 'in'}">${F(t.left > 0 ? t.left : t.paid)}<span>บาท</span></p><p class="cmp">เก็บได้แล้ว <b class="n">${F(t.paid)}</b> จาก <b class="n">${F(t.total)}</b></p><div class="pbar" role="img" aria-label="เก็บได้ ${pct} เปอร์เซ็นต์"><i style="width:${pct}%"></i></div><p class="sm mut" style="margin-top:8px">จ่ายครบแล้ว ${paidN} จาก ${mine.length} ห้อง</p></div>
<dl>${[['ค่าเช่า', t.rent], ['ค่าไฟ ' + F(t.eu) + ' หน่วย', t.ec], ['ค่าน้ำ ' + F(t.wu) + ' หน่วย', t.wc], ['ค่าขยะ', t.tr], t.carry && ['ค้างจากรอบก่อน', t.carry], t.disc && ['ส่วนลด', -t.disc]].filter(Boolean).map(([a, b]) => h`<div class="kv"><dt>${a}</dt><dd class="n">${F(b)}</dd></div>`)}<div class="kv sum"><dt>ยอดบิลรวม</dt><dd class="n">${F(t.total)}</dd></div></dl></section>
<div class="page"><div class="cols"><div class="stackv">${now && todo(k)}</div>
<div class="stackv">${recent()}</div></div></div>`;
}
const shortName = (r, p) => { const x = r.name.startsWith(p.name) && r.name.length > p.name.length ? r.name.slice(p.name.length).trim() : r.name; return x.length < 3 ? r.name : x; };
function tileOf(r, ym) {
  const b = (S.ix.byRoom[r.id] || []).find(x => x.ym === ym); if (!b) return r.st === C.VACANT ? ['vac', 'ว่าง', 'room', r.id] : ['vac', 'ไม่มีบิล', 'room', r.id];
  const s = C.step(b, S.ix); if (r.st === C.VACANT && ym === S.ix.cur) return ['vac', b.left > 0 ? 'ว่าง ค้าง ' + F(b.left) : 'ว่าง', 'room', r.id];
  return s === 'paid' ? ['ok', 'จ่ายแล้ว', 'bill', b.id] : s === 'meter' ? ['wt', 'รอจดมิเตอร์', 'bill', b.id] : s === 'send' ? ['ac', 'รอส่งบิล', 'bill', b.id] : s === 'moved' ? ['', 'ค้าง ' + F(b.left), 'bill', b.id] : C.deferred(b, S.ix) ? ['', 'ยกไป ' + F(b.left), 'bill', b.id] : [daysSince(b.sentAt) > 7 ? 'hot' : '', (b.paid > 0 ? 'เหลือ ' : 'รอ ') + F(b.left), 'bill', b.id];
}
function mapView(ym) {
  const g = S.s.props.map((p, i) => [p, S.s.rooms.filter(r => r.prop === p.id && (S.scope === 'all' || isAunt(r) === (S.scope === 'aunt'))), ROOF[i % 6]]).filter(x => x[1].length);
  return h`<section class="map"><div class="hd"><h2>ผังห้อง</h2><span class="mut sm">แตะห้องเพื่อเปิดบิล</span></div><div class="lots">${g.map(([p, l, c]) => { const t = C.totals(C.billsOf(S.s, ym).filter(b => l.some(r => r.id === b.room))), pic = picsOf('prop', p.id)[0], all = l.map(r => [r, tileOf(r, ym)]), ok = all.filter(x => x[1][0] === 'ok').length;
    return h`<article class="lot" style="--c:${c}"><a class="lh" href="#bills/${p.id}">${pic ? h`<img src="${picUrl(pic.id)}" alt="" loading="lazy">` : h`<span class="roof"></span>`}<span class="lt"><b>${p.name}</b><small>${t.left > 0 ? h`ยังไม่ได้ ${F(t.left)} บาท` : t.n ? h`<span class="in">ครบทั้งหมดแล้ว</span>` : 'ไม่มีบิล'}</small></span><span class="lc n">${ok}/${l.length}</span></a><div class="tl">${all.map(([r, [k, x, a, v]]) => h`<button class="${k}" data-act="${a}" data-v="${v}"><b>${shortName(r, p)}</b><small>${x}</small></button>`)}</div></article>`; })}</div></section>`;
}
function todo(k) {
  const it = C.recDue(S.s, clock().d).map(x => ({ i: 'wallet', c: 'wt', t: 'รายจ่ายประจำ ' + x.r.cat, s: (x.r.note || (S.ix.prop[x.r.prop] || {}).name || 'ทั่วไป') + ' · ' + thMonth(x.ym) + ' รอใส่ยอด', a: 'recpay', v: x.eid })), late = dueList().filter(b => !C.deferred(b, S.ix) && daysSince(b.sentAt) > 7).sort((a, b) => b.left - a.left), re = curBills().filter(b => C.resend(b) && b.left > 0);
  re.forEach(b => it.push({ i: 'send', c: 'wt', t: room(b).name + ' ยอดเปลี่ยน ต้องส่งบิลใหม่', s: 'เดิม ' + F(b.sentTot) + ' ตอนนี้ ' + F(b.total) + ' บาท', a: 'bill', v: b.id }));
  if (late.length) it.push({ i: 'later', c: 'hot', t: 'ส่งบิลเกิน 7 วันแล้วยังไม่จ่าย ' + late.length + ' ห้อง', s: 'รวม ' + F(C.totals(late).left) + ' บาท', a: 'golate' });
  S.s.rooms.map(r => S.ix.con[r.id]).filter(c => c && c.end && C.dayDiff(clock().d, c.end) <= 45).sort((a, b) => a.end.localeCompare(b.end)).slice(0, 5).forEach(c => { const n = C.dayDiff(clock().d, c.end); it.push({ i: 'doc', c: n < 0 ? 'hot' : 'wt', t: S.ix.room[c.room].name + (n < 0 ? ' หมดสัญญาแล้ว' : ' จะหมดสัญญา'), s: thDate(c.end) + (n < 0 ? '' : n ? ' อีก ' + n + ' วัน' : ' วันนี้'), a: 'room', v: c.room }); });
  k.missing.forEach(r => it.push({ i: 'bill', c: 'wt', t: r.name + ' ยังไม่มีบิลรอบนี้', s: 'ถ้าเพิ่งเข้าอยู่ รอบหน้าจะมีบิลให้เอง', a: 'room', v: r.id }));
  curBills().filter(b => { const L = S.ix.byRoom[b.room][1]; return C.oddUse('e', b.eu, L ? L.eu : 0) || C.oddUse('w', b.wu, L ? L.wu : 0); }).slice(0, 3).forEach(b => { const L = S.ix.byRoom[b.room][1] || {}, e = C.oddUse('e', b.eu, L.eu); it.push({ i: e ? 'bolt' : 'drop', c: 'wt', t: room(b).name + (e ? ' ใช้ไฟ ' + F(b.eu) : ' ใช้น้ำ ' + F(b.wu)) + ' หน่วย มากผิดปกติ', s: 'รอบก่อนใช้ ' + F(e ? L.eu || 0 : L.wu || 0) + ' หน่วย', a: 'bill', v: b.id }); });
  const v = S.s.rooms.filter(r => r.st === C.VACANT); if (v.length) it.push({ i: 'door', c: '', t: 'ห้องว่าง ' + v.length + ' ห้อง', s: v.map(r => r.name).slice(0, 4).join(', '), a: 'go', v: 'rooms' });
  return it.length ? h`<section><div class="hd"><h2>เรื่องที่ต้องดู</h2></div><ul class="rows">${it.map(x => h`<li><button class="m" data-act="${x.a}" data-v="${x.v}"><span class="ei ${x.c}">${ico(x.i)}</span><span class="t"><b>${x.t}</b><span>${x.s}</span></span>${ico('go', 'mut')}</button></li>`)}</ul></section>` : '';
}
function recent() {
  const l = S.s.pays.filter(p => p.amt > 0 && S.ix.bill[p.bill] && inScope(S.ix.bill[p.bill])).sort((a, b) => (b.d + b.at).localeCompare(a.d + a.at)).slice(0, 7);
  return h`<section><div class="hd"><h2>เงินเข้าล่าสุด</h2></div>${l.length ? h`<ul class="rows">${l.map(p => { const b = S.ix.bill[p.bill]; return h`<li><button class="m" data-act="bill" data-v="${b.id}"><span class="t"><b>${room(b).name}</b><span>${thDate(p.d)} · บิล ${C.roundName(b.ym, 1)}</span></span><span class="v in n">${F(p.amt)}</span></button></li>`; })}</ul>` : h`<p class="mut">ยังไม่มีเงินเข้า</p>`}</section>`;
}

// ---------- จดมิเตอร์ ----------
let mShow = null, mAll = false;
const mBills = () => curBills().filter(b => C.needE(room(b)) || C.needW(room(b))).sort(byName);
function meterPage() {
  const all = mBills(); if (!mShow) mShow = new Set(all.filter(b => C.waitsMeter(b, room(b))).map(b => b.id));
  const list = mAll ? all : all.filter(b => mShow.has(b.id) || C.waitsMeter(b, room(b)));
  const g = S.s.props.map(p => [p, list.filter(b => room(b).prop === p.id)]).filter(x => x[1].length);
  return h`<div class="page"><div class="ph"><div><h1>จดมิเตอร์</h1><p class="mut">รอบ ${C.roundName(S.ix.cur)}</p></div><div class="seg"><button data-act="mall" data-v="" aria-pressed="${String(!mAll)}">ที่ยังไม่จด</button><button data-act="mall" data-v="1" aria-pressed="${String(mAll)}">ทุกห้อง</button></div></div><div id="mhead">${mHead()}</div>
${g.length ? g.map(([p, l]) => h`<section class="grp"><h3>${p.name}<small>${l.length} ห้อง</small></h3><ul>${l.map(mCard)}</ul></section>`) : h`<div class="none"><span class="ei ok">${ico('check')}</span><h2>จดครบทุกห้องแล้ว</h2>${sendList().length ? h`<button class="btn pri" data-act="sendrun">ไปส่งบิล ${sendList().length} ห้อง</button>` : h`<a class="btn" href="#home">กลับหน้าแรก</a>`}</div>`}<div id="mfoot"></div></div>`;
}
function mHead() { const a = mBills(), w = a.filter(b => C.waitsMeter(b, room(b))).length; return h`<div class="pbar"><i style="width:${a.length ? (a.length - w) / a.length * 100 : 100}%"></i></div><p class="mut" style="margin:8px 0 22px">จดแล้ว ${a.length - w} จาก ${a.length} ห้อง${w ? '' : ' ครบแล้ว'}</p>`; }
function meterHead() { const e = $('#mhead'); if (e) e.innerHTML = String(mHead()); const k = $('#dock'); if (k) k.innerHTML = String(dock()); const w = meterList().length, f = $('#mfoot'), n = sendList().length; if (f) f.innerHTML = !w && n && mShow && mShow.size ? String(h`<div style="padding-top:26px"><button class="btn pri big w" data-act="sendrun">จดครบแล้ว ไปส่งบิล ${n} ห้อง${ico('next')}</button></div>`) : ''; }
function mCard(b) {
  const r = room(b), e = C.needE(r), w = C.needW(r), ok = !C.waitsMeter(b, r);
  return h`<li class="mt ${ok ? 'ok' : ''}" id="mt-${b.id}" data-b="${b.id}"><div class="mh"><div><b>${r.name}</b>${r.addr && h`<p class="ad">${ico('pin')}บ้านเลขที่ ${r.addr}</p>`}</div>${ok && h`<span class="sv">${ico('check')}จดแล้ว</span>`}</div><div class="f2 ${e && w ? '' : 'o'}">${e && mField(b, 'e', b.e0, b.e1)}${w && mField(b, 'w', b.w0, b.w1)}</div>${r.em === GOV && h`<p class="gv"><span>${ico('bolt')}ไฟหลวง ผู้เช่าจ่ายเอง</span><button type="button" class="lnk sm" data-act="ungov" data-v="${b.id}">จดมิเตอร์แทน</button></p>`}</li>`;
}
// สลับห้องเป็นไฟหลวงหรือมิเตอร์จากหน้าจดมิเตอร์ แล้วคิดบิลรอบนี้ใหม่ให้เลย
const GOV = 'ไฟหลวง';
function setE(id, em) {
  const b = S.ix.bill[id]; try { act({ op: 'room', room: b.room, set: { em } }, true); act({ op: 'meter', bill: id }, true); } catch (e) { return toast(e.message, { bad: 1 }); }
  const n = S.ix.bill[id], r = room(n), c = $('#mt-' + CSS.escape(id)); if (c && (C.needE(r) || C.needW(r))) { c.outerHTML = String(mCard(n)); refresh('sync'); } else refresh('act'); meterHead(); toast(r.name + (em === GOV ? ' เป็นไฟหลวงแล้ว' : ' กลับมาจดมิเตอร์ไฟ'));
}
async function gov(id) {
  const r = room(S.ix.bill[id]);
  if (await ask(r.name + ' เป็นไฟหลวงใช่ไหม', h`<p>ผู้เช่าจ่ายค่าไฟกับการไฟฟ้าเอง บิลจะไม่มีค่าไฟ และไม่ต้องจดมิเตอร์ไฟห้องนี้อีก เริ่มตั้งแต่บิลรอบนี้</p>`, 'ใช่ ไฟหลวง')) setE(id, GOV);
}
function mField(b, k, prev, cur) {
  return h`<div class="mf" data-k="${k}"><span class="lb">${ico(k === 'e' ? 'bolt' : 'drop')}${k === 'e' ? 'ไฟ' : 'น้ำ'}${(() => { const p = picsOf(k, b.id)[0]; return h`<button type="button" class="cam ${p ? 'has' : ''}" data-act="mpic" data-v="${b.id}" data-k="${k}" aria-label="${p ? 'ดูรูปมิเตอร์' : 'ถ่ายรูปมิเตอร์'}">${ico(p ? 'photo' : 'cam')}</button>`; })()}</span><span class="pv"><span>ครั้งก่อน <b class="n">${prev == null ? '-' : prev}</b></span><button type="button" data-act="mprev" data-v="${b.id}" data-k="${k}">แก้</button></span><input id="m${k}-${b.id}" inputmode="numeric" pattern="[0-9]*" enterkeyhint="next" autocomplete="off" maxlength="6" placeholder="วันนี้" aria-label="เลขมิเตอร์${k === 'e' ? 'ไฟ' : 'น้ำ'} ${room(b).name} ครั้งก่อน ${prev == null ? 0 : prev}" value="${cur == null ? '' : cur}"><p class="us" aria-live="polite">${mUse(b, k, prev, cur)}</p></div>`;
}
function mUse(b, k, prev, cur) {
  if (cur == null) return k === 'e' ? h`<button type="button" class="lnk sm" data-act="gov" data-v="${b.id}">ห้องนี้ไฟหลวง</button>` : '';
  const bad = C.badReading(prev, cur, k); if (bad) return h`<span class="out">${bad}</span>`;
  const u = C.units(prev, cur), x = C.calc({ ...b, [k + '0']: prev, [k + '1']: cur }, room(b), S.s.set), L = S.ix.byRoom[b.room][1], last = L ? L[k + 'u'] : 0, odd = C.oddUse(k, u, last);
  return h`<span class="${odd ? 'wt' : 'mut'}">${F(u)} หน่วย ${F(x[k + 'c'])} บาท${odd && h`<br>มากกว่ารอบก่อน (${F(last || 0)}) ดูเลขอีกครั้ง`}</span>`;
}
const mVal = i => i.value.trim() === '' ? null : Number(i.value);
function mInput(i) {
  const v = i.value.replace(/[^\d]/g, ''); if (v !== i.value) i.value = v;
  const f = i.closest('.mf'), b = S.ix.bill[i.closest('.mt').dataset.b], k = f.dataset.k, prev = b[k + '0'], cur = mVal(i);
  // ระหว่างพิมพ์ยังไม่ครบหลัก อย่าเพิ่งขึ้นแดง
  const early = cur != null && String(cur).length < String(prev || 0).length && C.badReading(prev, cur, k);
  $('.us', f).innerHTML = early ? '' : String(mUse(b, k, prev, cur)); f.classList.toggle('er', !early && cur != null && !!C.badReading(prev, cur, k));
}
function mSave(card) {
  const b = S.ix.bill[card.dataset.b], r = room(b), op = { op: 'meter', bill: b.id }; let any = false, bad = false;
  $$('.mf', card).forEach(f => { const i = $('input', f), k = f.dataset.k, cur = mVal(i), m = cur != null && C.badReading(b[k + '0'], cur, k); if (m) { bad = true; f.classList.add('er'); $('.us', f).innerHTML = String(h`<span class="out">${m}</span>`); return; } if (cur !== b[k + '1']) { op[k + '1'] = cur; any = true; } });
  if (!any) return !bad;
  try { act(op, true); } catch (e) { toast(e.message, { bad: 1 }); return false; }
  const n = S.ix.bill[b.id], ok = !C.waitsMeter(n, r); card.classList.toggle('ok', ok); let sv = $('.sv', card); if (ok && !sv) $('.mh', card).insertAdjacentHTML('beforeend', String(h`<span class="sv">${ico('check')}จดแล้ว</span>`)); if (!ok && sv) sv.remove();
  refresh('sync'); meterHead(); return !bad;
}
function mNext(i) {
  const all = $$('.mf input'), at2 = all.indexOf(i); if (!mSave(i.closest('.mt'))) return;
  const n = all.slice(at2 + 1).find(x => x.value === '') || all.find(x => x.value === '');
  if (n) { n.focus(); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); } else { i.blur(); toast('จดครบแล้ว'); const f = $('#mfoot'); f && f.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
}
function prevSheet(id, k) {
  const b = S.ix.bill[id], n = k === 'e' ? 'ไฟ' : 'น้ำ';
  const d = sheet(h`<form class="ask"><h2 tabindex="-1">เลขมิเตอร์${n}ครั้งก่อน</h2><p class="mut">${room(b).name} แก้เมื่อเลขเดิมผิด หรือเพิ่งเปลี่ยนมิเตอร์ใหม่ ถ้าเปลี่ยนมิเตอร์ใหม่ ให้ใส่เลขเริ่มต้นของตัวใหม่</p><label class="fl"><input class="big" name="v" inputmode="numeric" value="${b[k + '0'] == null ? '' : b[k + '0']}" autofocus></label><div class="g2"><button type="button" class="btn" data-act="shut">ไม่แก้</button><button class="btn pri">บันทึก</button></div></form>`, { cls: 'small' });
  $('form', d).onsubmit = e => {
    e.preventDefault(); const v = e.target.v.value.replace(/[^\d]/g, ''); if (v === '' || +v >= C.WRAP) return toast('ใส่เลขไม่เกิน 4 หลัก', { bad: 1 });
    const op = { op: 'meter', bill: id, [k + '0']: +v }, cur = b[k + '1']; if (cur != null && C.badReading(+v, cur, k)) op[k + '1'] = null;
    if (run(op, { msg: 'แก้เลขครั้งก่อนแล้ว', quiet: true })) { d.shut(); const c = $('#mt-' + CSS.escape(id)); if (c) c.outerHTML = String(mCard(S.ix.bill[id])); else refresh('act'); meterHead(); }
  };
}

// ---------- บิล ----------
let bTab = null, pick = null;
const ST = { meter: ['gauge', 'wt', 'รอจดมิเตอร์'], send: ['send', 'ac', 'ยังไม่ได้ส่งบิล'], due: ['later', 'hot', 'รอรับเงิน'], paid: ['check', 'ok', 'จ่ายแล้ว'], moved: ['next', '', 'ยกยอดไปรอบถัดไป'] };
function stText(b) {
  const s = C.step(b, S.ix);
  if (s === 'paid') return ['in', 'จ่ายครบแล้ว' + (b.paidAt ? ' ' + thDate(b.paidAt, 1) : '')];
  if (s === 'send') return C.resend(b) ? ['wt', 'ยอดเปลี่ยนจาก ' + F(b.sentTot) + ' ต้องส่งใหม่'] : ['', 'ยังไม่ได้ส่งบิล'];
  if (s === 'due') { const n = daysSince(b.sentAt), w = 'ส่งบิล' + (n > 0 ? 'มา ' + n + ' วัน' : 'วันนี้'); if (C.deferred(b, S.ix)) return ['wt', 'ยกไปบิลเดือนหน้า']; return [n > 7 ? 'out' : '', b.paid > 0 ? 'จ่ายแล้ว ' + F(b.paid) : w]; }
  if (s === 'meter') return ['wt', 'รอจดมิเตอร์'];
  return ['', 'ค้าง ' + F(b.left) + ' ไปอยู่ในบิลรอบถัดไปแล้ว'];
}
function billsPage() {
  const list = curBills().sort(byName), n = { send: sendList().length, due: dueList().length, paid: at(list, 'paid').length, meter: meterList().length };
  if (!bTab) bTab = n.send ? 'send' : n.due ? 'due' : 'all';
  if (S.arg && S.ix.prop[S.arg]) bTab = bTab === 'send' && !n.send ? 'all' : bTab;
  const f = S.arg && S.ix.prop[S.arg], shown = list.filter(b => (!f || room(b).prop === S.arg) && (f || bTab === 'all' || C.step(b, S.ix) === bTab)), g = S.s.props.map(p => [p, shown.filter(b => room(b).prop === p.id)]).filter(x => x[1].length);
  const chip = (k, t, c) => h`<button data-act="btab" data-v="${k}" aria-pressed="${!f && bTab === k ? 'true' : 'false'}">${t}<b>${c}</b></button>`;
  return h`<div class="page"><div class="ph"><div><h1>บิล</h1><p class="mut">รอบ ${C.roundName(S.ix.cur)}</p></div>${!pick && n.send > 0 && h`<button class="btn pri" data-act="sendrun">${ico('send')}ส่งบิลทีละห้อง ${n.send}</button>`}</div>
<div class="chips" role="group" aria-label="เลือกดูบิล">${f && h`<button data-act="noprop" aria-pressed="true">${f.name}${ico('x')}</button>`}${chip('send', 'ต้องส่ง', n.send)}${chip('due', 'รอรับเงิน', n.due)}${chip('paid', 'จ่ายแล้ว', n.paid)}${chip('all', 'ทั้งหมด', list.length)}</div>
${(bTab === 'due' || f) && n.due > 1 && !pick && h`<div class="g2" style="margin:0 0 18px"><button class="btn s" data-act="oweall">ใส่ยอดค้างทุกห้อง</button><button class="btn s" data-act="pick">ติ๊กรับครบหลายห้อง</button></div>`}
${g.length ? g.map(([p, l]) => h`<section class="grp"><h3>${p.name}<small>${l.length} ห้อง · ${F(C.totals(l).left)} บาท</small></h3><ul class="rows">${l.map(b => billRow(b))}</ul></section>`) : h`<div class="none"><span class="ei ok">${ico('check')}</span><h2>${bTab === 'send' ? 'ส่งบิลครบแล้ว' : bTab === 'due' ? 'ไม่มีห้องที่รอรับเงิน' : bTab === 'paid' ? 'ยังไม่มีห้องที่จ่ายครบ' : 'ไม่มีบิล'}</h2>${bTab === 'send' && n.meter > 0 && h`<p>อีก ${n.meter} ห้องรอจดมิเตอร์ก่อน</p><a class="btn pri" href="#meter">ไปจดมิเตอร์</a>`}</div>`}
${pick && pickBar()}</div>`;
}
function billRow(b) {
  const s = C.step(b, S.ix), [c, t] = stText(b), v = b.left > 0 ? b.left : b.total;
  if (pick) { if (s !== 'due') return ''; const on = pick.has(b.id); return h`<li><button class="m" role="checkbox" aria-checked="${on ? 'true' : 'false'}" data-act="tick" data-v="${b.id}"><span class="tick">${ico('check')}</span><span class="t"><b>${room(b).name}</b><span class="${c}">${t}</span></span><span class="v n">${F(b.left)}</span></button></li>`; }
  return h`<li><button class="m" data-act="bill" data-v="${b.id}"><span class="ei ${ST[s][1]}">${ico(ST[s][0])}</span><span class="t"><b>${room(b).name}</b><span class="${c}">${t}</span></span><span class="v n ${s === 'paid' ? 'in' : ''}">${F(v)}</span></button>${s === 'due' ? h`<button class="btn s ok" data-act="pay" data-v="${b.id}" aria-label="รับเงิน ${room(b).name}">รับเงิน</button>` : s === 'send' ? h`<button class="btn s pri" data-act="send1" data-v="${b.id}" aria-label="ส่งบิล ${room(b).name}">ส่งบิล</button>` : ''}</li>`;
}
function pickBar() { const l = [...pick].map(i => S.ix.bill[i]).filter(Boolean), t = C.totals(l); return h`<div class="pickbar"><button class="btn s" data-act="unpick">ยกเลิก</button><button class="btn ok" data-act="paypick" ${raw(l.length ? '' : 'disabled')}>รับครบ ${l.length} ห้อง ${F(t.left)}</button></div>`; }

function billSheet(id) {
  const draw = () => {
    const b = S.ix.bill[id]; if (!b) return h`${head('ไม่พบบิล')}`; const r = room(b), s = C.step(b, S.ix), [c, t] = stText(b), ps = S.ix.payOf[b.id] || [], liveB = C.latest(S.ix, b.room).id === b.id;
    const line = (a, x, n) => h`<div class="kv"><dt>${a}${n && h`<br><small>${n}</small>`}</dt><dd class="n">${F(x)}</dd></div>`;
    return h`${head(r.name, 'บิลรอบ ' + C.roundName(b.ym))}<div class="amt"><span>${b.left > 0 ? (b.paid > 0 ? 'ยังค้าง' : 'ต้องเก็บ') : 'จ่ายครบแล้ว'}</span><b class="n ${b.left > 0 ? '' : 'in'}">${F(b.left > 0 ? b.left : b.total)}</b><span class="${c}">${t}</span></div>
<div class="form" style="gap:10px;margin-bottom:22px">${s === 'meter' && h`<button class="btn pri big w" data-act="gometer" data-v="${b.id}">${ico('gauge')}จดมิเตอร์ห้องนี้</button>`}${s === 'send' && h`<button class="btn pri big w" data-act="send1" data-v="${b.id}">${ico('send')}ส่งบิลทาง LINE</button><button class="btn w" data-act="pay" data-v="${b.id}">${ico('baht')}รับเงินเลย</button>`}${s === 'due' && h`<button class="btn ok big w" data-act="pay" data-v="${b.id}">${ico('check')}รับครบ ${F(b.left)} บาท</button><div class="g2"><button class="btn big" data-act="paypart" data-v="${b.id}">รับบางส่วน</button><button class="btn big" data-act="owe" data-v="${b.id}">ค้างจ่าย</button></div><div class="g2"><button class="btn" data-act="send1" data-v="${b.id}">${ico('send')}ส่งบิลอีกครั้ง</button><button class="btn" data-act="nag" data-v="${b.id}">${ico('chat')}ทวงเงิน</button></div>`}${s === 'paid' && h`<button class="btn w" data-act="send1" data-v="${b.id}">${ico('send')}ส่งบิลที่จ่ายแล้วให้ลูกค้า</button>`}</div>
<dl>${line('ค่าเช่า ' + C.roundName(b.ym, 1), b.rent, b.rent ? 'จ่ายล่วงหน้า' : b.note)}${(C.needE(r) || C.needW(r)) && h`<p class="mut sm" style="padding-top:8px">ไฟและน้ำที่ใช้ใน ${thMonth(b.ym)}</p>`}${C.needE(r) ? line('ค่าไฟ', b.ec, C.isNum(b.e1) ? b.e0 + ' ถึง ' + b.e1 + ' · ' + F(b.eu) + ' หน่วย × ' + F(b.er) : 'ยังไม่ได้จด') : b.ec > 0 ? line('ค่าไฟ', b.ec, 'เหมา') : ''}${C.needW(r) ? line('ค่าน้ำ', b.wc, C.isNum(b.w1) ? b.w0 + ' ถึง ' + b.w1 + ' · ' + F(b.wu) + ' หน่วย' + (r.wmin && b.wu < S.s.set.wminU ? ' คิดขั้นต่ำ' : ' × ' + F(b.wr)) : 'ยังไม่ได้จด') : b.wc > 0 ? line('ค่าน้ำ', b.wc, 'เหมา') : ''}${b.tr > 0 && line('ค่าขยะ', b.tr)}${b.carry !== 0 && line(b.carry > 0 ? 'ค้างจากรอบก่อน' : 'จ่ายเกินจากรอบก่อน', b.carry)}${b.disc > 0 && line('ส่วนลด', -b.disc)}<div class="kv sum"><dt>รวม</dt><dd class="n">${F(b.total)}</dd></div>${b.paid > 0 && h`<div class="kv"><dt>รับแล้ว</dt><dd class="n in">${F(b.paid)}</dd></div>`}</dl>
${b.note && h`<p class="mut" style="margin-top:10px">${b.note}</p>`}
${ps.length > 0 && h`<section style="margin-top:26px"><h3>รับเงินแล้ว</h3><ul class="rows">${ps.map(p => h`<li><div class="m"><span class="t"><b class="n">${p.amt > 0 ? F(p.amt) + ' บาท' : 'ยังไม่จ่าย'}</b><span>${thDate(p.d)}${p.note && p.note !== 'รับครบ' ? ' · ' + p.note : ''}</span></span></div>${p.amt > 0 && h`<button class="btn s" data-act="receipt" data-v="${p.id}">ใบเสร็จ</button>`}${liveB && h`<button class="ib out" data-act="unpay" data-v="${p.id}" aria-label="ลบรายการนี้">${ico('bin')}</button>`}</li>`)}</ul></section>`}
${(b.sentAt || b.paid > 0) && h`<section style="margin-top:24px"><h3>สลิป</h3>${strip('slip', b.id, 'แนบสลิป')}</section>`}${(picsOf('e', b.id).length + picsOf('w', b.id).length) > 0 && h`<section style="margin-top:24px"><h3>รูปมิเตอร์</h3><div class="pics">${[...picsOf('e', b.id), ...picsOf('w', b.id)].map(p => h`<button data-act="seepic" data-v="${p.id}" aria-label="ดูรูปมิเตอร์"><img src="${picUrl(p.id)}" alt="" loading="lazy"></button>`)}</div></section>`}
<div class="menu" style="margin-top:18px">${liveB && h`<button data-act="editbill" data-v="${b.id}">${ico('edit')}แก้บิลนี้<span class="go">${ico('go')}</span></button>`}${b.sentAt && b.left > 0 && liveB && h`<button data-act="unsent" data-v="${b.id}">${ico('undo')}กดส่งผิด กลับเป็นยังไม่ส่ง</button>`}<button data-act="room" data-v="${b.room}">${ico('door')}ข้อมูลและประวัติห้องนี้<span class="go">${ico('go')}</span></button></div>`;
  };
  return liveSheet(draw);
}
function editBill(id) {
  const b = S.ix.bill[id], r = room(b), v = x => x == null ? '' : x, num = (k, t, x, small) => h`<label class="fl"><span>${t}</span><input name="${k}" inputmode="decimal" value="${v(x)}" autocomplete="off">${small && h`<small>${small}</small>`}</label>`;
  const d = sheet(h`${head('แก้บิล ' + r.name, 'รอบ ' + C.roundName(b.ym))}<form class="form">${C.needE(r) && h`<div class="g2">${num('e0', 'ไฟ ครั้งก่อน', b.e0)}${num('e1', 'ไฟ วันนี้', b.e1)}</div>`}${C.needW(r) && h`<div class="g2">${num('w0', 'น้ำ ครั้งก่อน', b.w0)}${num('w1', 'น้ำ วันนี้', b.w1)}</div>`}<div class="g2">${num('rent', 'ค่าเช่า', b.rent)}${num('tr', 'ค่าขยะ', b.tr)}</div><div class="g2">${num('carry', 'ค้างจากรอบก่อน', b.carry)}${num('disc', 'ส่วนลด', b.disc)}</div><label class="fl"><span>หมายเหตุ</span><input name="note" value="${b.note}"><small>เห็นเฉพาะในระบบ ไม่ขึ้นในบิล</small></label><p class="card" id="ebt"></p><button type="button" class="lnk" data-x>คิดใหม่ด้วยค่าเช่าและราคาต่อหน่วยปัจจุบันของห้อง</button><div class="sh-f"><button class="btn pri big w">บันทึก</button></div></form>`);
  const f = $('form', d), get = () => { const o = {}; ['e0', 'e1', 'w0', 'w1', 'rent', 'tr', 'carry', 'disc'].forEach(k => { if (f[k]) o[k] = f[k].value.trim() === '' ? null : Number(f[k].value.replace(/,/g, '')); }); o.note = f.note.value; return o; };
  const calc = () => { const o = get(), n = C.calc({ ...b, ...Object.fromEntries(Object.entries(o).filter(([k, x]) => k !== 'note' && (x != null || /^[ew]\d$/.test(k)))) }, r, S.s.set), bad = (C.needE(r) && C.badReading(o.e0, o.e1, 'e')) || (C.needW(r) && C.badReading(o.w0, o.w1, 'w')); $('#ebt', d).innerHTML = String(bad ? h`<span class="out">${bad}</span>` : h`ยอดบิลใหม่ <b class="n">${F(n.total)}</b> บาท${n.total !== b.total && h` <span class="mut">(เดิม ${F(b.total)})</span>`}${b.sentAt && n.total !== b.total && h`<br><span class="wt">ส่งบิลไปแล้ว ต้องส่งใหม่</span>`}`); };
  f.oninput = calc; calc(); $('[data-x]', d).onclick = () => { if (run({ op: 'rebill', bill: id })) d.shut(); };
  f.onsubmit = e => { e.preventDefault(); if (run({ op: 'bill', bill: id, set: get() })) d.shut(); };
}

// ---------- รูปบิล และการส่ง ----------
let imgMod; const billImg = async b => { imgMod = imgMod || import(window.__CFG.bill).catch(e => { imgMod = null; throw e; }); return (await imgMod).render(C.billData(b, S.s, S.ix), S.look); };
function sendRun(ids, one) {
  let i = 0, img = null, seq = 0, sent = 0; const total = ids.length;
  const d = sheet('', { cls: 'full', onShut: () => { if (!one && sent) toast('ส่งบิลแล้ว ' + sent + ' ห้อง'); } });
  const done = () => { d.paint(h`${head('ส่งบิล')}<div class="none"><span class="ei ok">${ico('check')}</span><h2>ส่งครบแล้ว ${sent} ห้อง</h2>${meterList().length > 0 && h`<p>อีก ${meterList().length} ห้องยังไม่ได้จดมิเตอร์</p>`}<button class="btn pri" data-act="shut">เสร็จแล้ว</button></div>`); };
  const step = async () => {
    if (i >= total) return one ? d.shut() : done();
    const my = ++seq, b = S.ix.bill[ids[i]], r = room(b), can = !!(navigator.share && navigator.canShare); img = null;
    d.paint(h`${head(one ? 'ส่งบิล ' + r.name : r.name, one ? 'รอบ ' + C.roundName(b.ym) + ' · ' + F(b.left > 0 ? b.left : b.total) + ' บาท' : 'ห้องที่ ' + (i + 1) + ' จาก ' + total + ' · ' + F(b.left > 0 ? b.left : b.total) + ' บาท')}${!one && h`<div class="runh"><div class="pbar"><i style="width:${i / total * 100}%"></i></div></div>`}<div class="form" style="gap:10px;margin-bottom:16px"><button class="btn pri big w" id="shgo" disabled>${ico('send')}<span>กำลังทำรูปบิล</span></button><p class="mut sm" id="shtip" style="text-align:center">${can ? 'เลือก LINE แล้วเลือกคนที่จะส่ง ส่งเสร็จระบบจดให้เอง' : ''}</p></div><div class="paper" id="shimg"><div class="ld">กำลังทำรูปบิล</div></div><div class="g2" style="margin-top:14px">${one ? h`<button class="btn" data-act="shut">ปิด</button>` : h`<button class="btn" id="shskip">ข้ามห้องนี้</button>`}<button class="btn" id="shmark">${C.step(b, S.ix) === 'send' ? 'ส่งเองแล้ว' : 'เสร็จแล้ว'}</button></div>`); d.scrollTop = 0;
    const mark = () => { if (b.left > 0) { try { act({ op: 'sent', bill: b.id }); } catch (e) { toast(e.message, { bad: 1 }); return; } } sent++; i++; step(); };
    $('#shmark', d).onclick = mark; const sk = $('#shskip', d); if (sk) sk.onclick = () => { i++; step(); };
    try { img = await billImg(b); } catch { if (my === seq && !d.dead) { $('#shimg', d).innerHTML = '<div class="ld">ทำรูปบิลไม่ได้ ตรวจเน็ตแล้วลองใหม่</div>'; const g = $('#shgo', d); g.disabled = false; g.innerHTML = 'ลองใหม่'; g.onclick = step; } return; }
    if (my !== seq || d.dead) return;
    $('#shimg', d).innerHTML = `<img alt="รูปบิล" src="${img.url}">`; const g = $('#shgo', d), files = [img.file], ok = can && navigator.canShare({ files }); g.disabled = false;
    if (ok) { $('span', g).textContent = 'ส่งรูปบิลทาง LINE'; g.onclick = async () => { try { await navigator.share({ files }); mark(); } catch (e) { if (e && e.name === 'AbortError') return; $('#shtip', d).textContent = 'เปิดหน้าส่งไม่ได้ กดค้างที่รูปบิลด้านล่าง แล้วเลือกบันทึกหรือแชร์'; } }; }
    else { $('span', g).textContent = 'บันทึกรูปบิล'; $('#shtip', d).textContent = 'บันทึกรูปแล้วส่งในแชทลูกค้า จากนั้นกด ส่งเองแล้ว'; g.onclick = () => { const a = document.createElement('a'); a.href = img.url; a.download = img.name; a.click(); }; }
  };
  step();
}
async function sendDoc(data, title) {
  const d = sheet(h`${head(title, data.room)}<button class="btn pri big w" id="dg" disabled>${ico('send')}<span>กำลังทำรูป</span></button><p class="mut sm" id="dt" style="text-align:center;margin:8px 0 14px"></p><div class="paper" id="di"><div class="ld">กำลังทำรูป</div></div>`, { cls: 'full' });
  try { imgMod = imgMod || import(window.__CFG.bill); const im = await (await imgMod).renderDoc(data); if (d.dead) return; $('#di', d).innerHTML = `<img alt="${title}" src="${im.url}">`; const g = $('#dg', d), files = [im.file], can = navigator.canShare && navigator.canShare({ files }); g.disabled = false; $('span', g).textContent = can ? 'ส่งทาง LINE' : 'บันทึกรูป';
    g.onclick = async () => { if (!can) { const a = document.createElement('a'); a.href = im.url; a.download = im.name; a.click(); return; } try { await navigator.share({ files }); d.shut(); } catch (e) { if (e && e.name !== 'AbortError') $('#dt', d).textContent = 'เปิดหน้าส่งไม่ได้ กดค้างที่รูปแล้วเลือกแชร์'; } };
  } catch { imgMod = null; if (!d.dead) $('#di', d).innerHTML = '<div class="ld">ทำรูปไม่ได้ ตรวจเน็ตแล้วลองใหม่</div>'; }
}
const receipt = pid => { const p = S.s.pays.find(x => x.id === pid); if (p) sendDoc(C.receiptData(p, S.s, S.ix), 'ใบเสร็จรับเงิน'); };
function paidSheet(pid) {
  const p = S.s.pays.find(x => x.id === pid), b = S.ix.bill[p.bill], r = room(b), full = b.left <= 0, mine = curBills().filter(x => room(x).prop === r.prop), all = full && mine.every(x => C.step(x, S.ix) === 'paid') && mine.length > 1;
  liveSheet(() => h`<div class="yay"><span class="ok">${ico('check')}</span><h2 tabindex="-1" autofocus>${r.name}</h2><b class="n">${F(p.amt)}</b><p>${full ? 'จ่ายครบแล้ว' : 'ยังค้างอีก ' + F(b.left) + ' บาท'}</p>${all && h`<p class="in"><b>${(S.ix.prop[r.prop] || {}).name} เก็บครบทุกห้องแล้ว</b></p>`}</div><div class="form" style="gap:10px"><button class="btn pri big w" data-act="shut">เสร็จแล้ว</button><div class="g2"><button class="btn" data-act="receipt" data-v="${pid}">${ico('doc')}ส่งใบเสร็จ</button><button class="btn" data-act="addpic" data-k="slip" data-v="${b.id}">${ico('cam')}${picsOf('slip', b.id).length ? 'แนบเพิ่ม' : 'แนบสลิป'}</button></div><button class="lnk" style="justify-content:center" data-act="undopay" data-v="${pid}">กดผิด เลิกทำ</button></div>`, { cls: 'small' });
  party(all ? 60 : full ? 26 : 0);
}
function nag(id) {
  const b = S.ix.bill[id], text = 'แจ้งเตือนค่าเช่า ' + room(b).name + '\nรอบ ' + C.roundName(b.ym) + ' ยังค้าง ' + F(b.left) + ' บาท\nรบกวนโอนตามบัญชีในบิลที่ส่งให้ ขอบคุณมาก';
  if (navigator.share) navigator.share({ text }).catch(() => { }); else open('https://line.me/R/share?text=' + encodeURIComponent(text), '_blank', 'noopener');
}

// ---------- รับเงิน ----------
const numIn = v => { const t = String(v).replace(/[^\d.]/g, ''); return t === '' ? null : Number(t); };
// ค้างจ่าย: ใส่แค่ยอดที่ยังค้าง ที่เหลือระบบถือว่ารับมาแล้ว
function oweOp(b, owe) { return owe >= b.left ? (b.paid > 0 || C.deferred(b, S.ix) ? null : { op: 'defer', bill: b.id, pid: uid() }) : { op: 'pay', bill: b.id, pid: uid(), amt: C.r2(b.left - owe), d: clock().d }; }
function oweSheet(id) {
  const b = S.ix.bill[id], r = room(b); if (C.waitsMeter(b, r)) return toast('ห้องนี้ยังไม่ได้จดมิเตอร์', { bad: 1 });
  const d = sheet(h`${head('ค้างจ่าย ' + r.name, 'ยอดที่ต้องจ่าย ' + F(b.left) + ' บาท')}<form class="form"><label class="fl"><span>ยังค้างอยู่กี่บาท</span><input class="big" name="o" inputmode="decimal" autocomplete="off" autofocus></label><p class="card" id="ot" style="text-align:center">ใส่แค่ยอดที่ค้าง ระบบคิดให้ว่ารับมาเท่าไหร่</p><button class="btn pri big w">บันทึก</button><button type="button" class="btn w" data-all>ค้างทั้งหมด ${F(b.left)} บาท</button></form>`, { cls: 'small' }), f = $('form', d);
  const go = o => { const op = oweOp(b, o); if (!op) { d.shut(); return toast('ค้าง ' + F(b.left) + ' บาทอยู่แล้ว'); } if (run(op, { msg: r.name + (op.op === 'pay' ? ' รับมา ' + F(op.amt) : '') + ' ค้าง ' + F(o) + ' บาท', undo: { op: 'unpay', pid: op.pid } })) d.shut(); };
  f.oninput = () => { const o = numIn(f.o.value); $('#ot', d).innerHTML = String(o == null ? 'ใส่แค่ยอดที่ค้าง ระบบคิดให้ว่ารับมาเท่าไหร่' : o > b.left ? h`<span class="out">มากกว่ายอดที่ต้องจ่าย</span>` : h`รับมาแล้ว <b class="n in">${F(C.r2(b.left - o))}</b> บาท ยกไปบิลหน้า <b class="n">${F(o)}</b> บาท`); };
  f.onsubmit = e => { e.preventDefault(); const o = numIn(f.o.value); if (o == null) return toast('ใส่ยอดที่ค้าง', { bad: 1 }); if (o > b.left) return toast('มากกว่ายอดที่ต้องจ่าย ' + F(b.left) + ' บาท', { bad: 1 }); go(o); }; $('[data-all]', d).onclick = () => go(b.left);
}
// สิ้นเดือน: ใส่ยอดค้างทุกห้องทีเดียว เว้นว่าง = จ่ายครบ
function oweAll() {
  const l = dueList().filter(b => !C.deferred(b, S.ix)); if (!l.length) return toast('ไม่มีห้องที่รอรับเงิน'); const g = S.s.props.map(p => [p, l.filter(b => room(b).prop === p.id)]).filter(x => x[1].length);
  const d = sheet(h`${head('ใส่ยอดค้างทุกห้อง', 'ใครค้างใส่ยอด ใครจ่ายครบเว้นว่างไว้')}<form>${g.map(([p, x]) => h`<section class="grp"><h3>${p.name}</h3><ul class="rows">${x.map(b => h`<li class="oa"><div class="m"><span class="t"><b>${room(b).name}</b><span>${b.paid > 0 ? 'จ่ายแล้ว ' + F(b.paid) + ' เหลือ ' : 'ต้องจ่าย '}${F(b.left)}</span></span></div><input inputmode="decimal" autocomplete="off" data-b="${b.id}" placeholder="ค้าง" aria-label="ยอดค้าง ${room(b).name}" value="${b.paid > 0 ? b.left : ''}"><button type="button" class="lnk sm" data-full="${b.id}">ทั้งหมด</button></li>`)}</ul></section>`)}<div class="sh-f"><p id="os" style="text-align:center"></p><button class="btn pri big w">ตรวจแล้วบันทึก</button></div></form>`, { cls: 'full' }), f = $('form', d), ins = $$('input[data-b]', d);
  const read = () => ins.map(i => ({ i, b: S.ix.bill[i.dataset.b], o: numIn(i.value) || 0 })), calc = () => { const x = read(); x.forEach(q => q.i.classList.toggle('er', q.o > q.b.left)); const owe = x.filter(q => q.o > 0); $('#os', d).innerHTML = String(h`ค้าง <b>${owe.length}</b> ห้อง <b class="n out">${F(C.r2(owe.reduce((a, q) => a + q.o, 0)))}</b> จ่ายครบ <b>${x.length - owe.length}</b> ห้อง`); return x; };
  f.oninput = calc; calc(); $$('[data-full]', d).forEach(t => { t.onclick = () => { const i = ins.find(x => x.dataset.b === t.dataset.full); i.value = S.ix.bill[t.dataset.full].left; calc(); }; });
  f.onsubmit = async e => {
    e.preventDefault(); const x = calc(), bad = x.find(q => q.o > q.b.left); if (bad) { bad.i.focus(); return toast(room(bad.b).name + ' ใส่ค้างมากกว่ายอดที่ต้องจ่าย', { bad: 1 }); } const owe = x.filter(q => q.o > 0), full = x.filter(q => !q.o), got = C.r2(x.reduce((a, q) => a + q.b.left - q.o, 0));
    if (!await ask('ถูกต้องไหม', h`${owe.length > 0 && h`<div class="list"><dl>${owe.map(q => h`<div class="kv"><dt>${room(q.b).name}</dt><dd class="n out">ค้าง ${F(q.o)}</dd></div>`)}</dl></div>`}<p>${full.length > 0 && h`อีก <b>${full.length} ห้อง</b> ถือว่าจ่ายครบ<br>`}รับเงินรวม <b class="n">${F(got)}</b> บาท</p>`, 'บันทึก')) return;
    let n = 0; x.forEach(q => { const op = oweOp(q.b, q.o); if (!op) return; try { act(op, true); n++; } catch (er) { toast(room(q.b).name + ' ' + er.message, { bad: 1 }); } }); d.shut(); refresh('act'); toast('บันทึกแล้ว ' + n + ' ห้อง');
  };
}
function paySheet(id, part0) {
  const b = S.ix.bill[id], r = room(b), now = clock().d; let mode = part0 ? 'part' : 'full';
  if (C.waitsMeter(b, r)) return toast('ห้องนี้ยังไม่ได้จดมิเตอร์', { bad: 1 });
  const d = sheet(h`${head('รับเงิน ' + r.name, 'บิลรอบ ' + C.roundName(b.ym))}<form><div class="amt"><span>${b.paid > 0 ? 'จ่ายแล้ว ' + F(b.paid) + ' ยังค้างอีก' : 'ยอดที่ต้องจ่าย'}</span><b class="n">${F(b.left)}</b><span>บาท</span></div><div id="pf"></div></form>`);
  const full = () => h`<div class="form" style="gap:12px"><button class="btn ok big w" data-m="full">${ico('check')}รับครบ ${F(b.left)} บาท</button><div class="g2"><button type="button" class="btn big" data-m="part">รับบางส่วน</button><button type="button" class="btn big" data-m="owe">ค้างจ่าย</button></div>${dateF()}</div>`;
  const part = () => h`<div class="form"><div class="g2"><label class="fl"><span>รับมากี่บาท</span><input class="big" name="amt" inputmode="numeric" autocomplete="off" autofocus></label><label class="fl"><span>ยังค้างกี่บาท</span><input class="big" name="rest" inputmode="numeric" autocomplete="off"></label></div><p class="mut" style="text-align:center">ใส่ช่องเดียวพอ อีกช่องคิดให้</p>${dateF()}<div class="g2"><button type="button" class="btn big" data-m="back">ย้อนกลับ</button><button class="btn ok big" data-m="save">บันทึก</button></div></div>`;
  let date = now; const dateF = () => h`<label class="fl"><span>วันที่รับเงิน</span><input type="date" name="d" value="${date}" max="${now}"></label>`;
  const f = $('form', d), draw = () => { $('#pf', d).innerHTML = String(mode === 'part' ? part() : full()); const a = f.amt; if (a) a.focus(); };
  const save = amt => { const pid = uid(); if (run({ op: 'pay', bill: id, pid, amt, d: f.d.value || now }, { toast: false })) { d.shut(); paidSheet(pid); } };
  f.addEventListener('input', e => { const n = e.target.name, x = Number(String(e.target.value).replace(/[^\d.]/g, '')); if (n === 'd') date = e.target.value || now; if (n === 'amt') f.rest.value = e.target.value === '' ? '' : Math.max(0, C.r2(b.left - x)); if (n === 'rest') f.amt.value = e.target.value === '' ? '' : Math.max(0, C.r2(b.left - x)); });
  f.addEventListener('click', e => { const m = e.target.closest('[data-m]'); if (!m) return; e.preventDefault(); const k = m.dataset.m; if (k === 'full') save(b.left); else if (k === 'part') { mode = 'part'; draw(); } else if (k === 'back') { mode = 'full'; draw(); } else if (k === 'owe') { d.shut(); oweSheet(id); } else if (k === 'save') partSave(); });
  const partSave = () => { const x = Number(String(f.amt.value).replace(/[^\d.]/g, '')); if (!(x > 0)) return toast('ใส่จำนวนเงินที่รับ', { bad: 1 }); if (x > b.left) return toast('เกินยอดค้าง ' + F(b.left) + ' บาท', { bad: 1 }); save(x); };
  f.onsubmit = e => { e.preventDefault(); if (mode === 'part') partSave(); };
  draw();
}
function payAny() {
  const l = dueList(); if (l.length === 1) return paySheet(l[0].id);
  let q = ''; const draw = () => { const x = dueList().filter(b => room(b).name.includes(q) || (room(b).ten || '').includes(q)); return h`${x.length ? h`<ul class="rows">${x.map(b => { const [c, t] = stText(b); return h`<li><button class="m" data-act="pay" data-v="${b.id}"><span class="t"><b>${room(b).name}</b><span class="${c}">${t}</span></span><span class="v n">${F(b.left)}</span></button></li>`; })}</ul>` : h`<div class="none"><span class="ei ${q ? '' : 'ok'}">${ico(q ? 'find' : 'check')}</span><h2>${q ? 'ไม่พบห้องนี้' : 'ไม่มีห้องที่รอรับเงิน'}</h2>${q && h`<p>อาจจ่ายครบแล้ว หรือยังไม่ได้ส่งบิล</p>`}</div>`}`; };
  const d = sheet(h`${head('รับเงินห้องไหน', l.length ? 'รอรับเงิน ' + l.length + ' ห้อง' : '')}${l.length > 1 && h`<label class="find">${ico('find')}<input id="pq" placeholder="พิมพ์ชื่อห้อง" autocomplete="off" aria-label="ค้นหาห้อง"></label><p style="margin:6px 0"><button class="lnk" data-act="pickgo">${ico('list')}ติ๊กหลายห้องพร้อมกัน</button></p>`}<div id="pl">${draw()}</div>`, { cls: 'full' });
  const i = $('#pq', d); if (i) i.oninput = () => { q = i.value.trim(); $('#pl', d).innerHTML = String(draw()); };
  live.push({ d, draw: () => { const e = $('#pl', d); if (!e) return; q = ''; if (i) i.value = ''; e.innerHTML = String(draw()); const p = $('.sh-h p', d), n = dueList().length; if (p) p.textContent = n ? 'รอรับเงิน ' + n + ' ห้อง' : ''; } });
}

// ---------- เปิดรอบใหม่ ----------
function openRound() {
  const draw = () => {
    const n = C.nextRound(S.ix, clock().d), k = C.blockers(S.s, S.ix), stop = C.blocked(k), occ = S.s.rooms.filter(r => r.st !== C.VACANT), carry = curBills().filter(b => b.left > 0);
    if (!n) return h`${head('เปิดรอบใหม่')}<div class="none"><span class="ei">${ico('later')}</span><h2>ยังไม่ถึงเวลา</h2><p>รอบ ${C.roundName(C.ymAdd(S.ix.cur, 1))} เปิดได้ตั้งแต่วันที่ 16 ${thMonth(C.ymAdd(S.ix.cur, 1))}</p></div>`;
    const li = (t, l, a, v, bt) => h`<li><div class="m"><span class="ei ${l.length ? 'hot' : 'ok'}">${ico(l.length ? 'warn' : 'check')}</span><span class="t"><b>${t}</b><span class="${l.length ? 'out' : 'in'}">${l.length ? 'เหลือ ' + l.length + ' ห้อง · ' + some(l, 2) : 'ครบ'}</span></span></div>${l.length > 0 && h`<button class="btn s pri" data-act="${a}" data-v="${v}">${bt}</button>`}</li>`;
    return h`${head('เปิดรอบ ' + C.roundName(n))}<p class="mut">ก่อนเปิดรอบใหม่ ทำรอบ ${C.roundName(S.ix.cur, 1)} ให้ครบก่อน</p><ul class="rows" style="margin:10px 0 18px">${li('จดมิเตอร์', k.meter, 'goshut', 'meter', 'ไปจด')}${li('ส่งบิล', k.send, k.send.some(b => C.step(b, S.ix) === 'send') ? 'sendrun' : 'goshut', 'meter', k.send.some(b => C.step(b, S.ix) === 'send') ? 'ส่งเลย' : 'จดก่อน')}</ul>${k.money.length > 0 ? h`<h3>ยังไม่ได้รับเงิน ${k.money.length} ห้อง</h3><p class="mut sm">ยอดที่ค้างจะไปอยู่ในบิลรอบ ${C.roundName(n, 1)} ของห้องนั้นเอง</p>${!k.meter.length && !k.send.length && k.money.length > 1 && h`<button class="btn pri w" style="margin:12px 0 4px" data-act="oweall">${ico('list')}ใส่ยอดค้างทุกห้องทีเดียว</button>`}<ul class="rows">${k.money.slice().sort(byName).map(b => h`<li class="ow"><div class="m"><span class="t"><b>${room(b).name}</b></span><span class="v n">${F(b.left)}</span></div>${C.waitsMeter(b, room(b)) || C.needSend(b) ? h`<span class="mut sm">${C.waitsMeter(b, room(b)) ? 'จดมิเตอร์ก่อน' : 'ส่งบิลก่อน'}</span>` : h`<div class="ob"><button class="btn s ok" data-act="fullpay" data-v="${b.id}">รับครบ</button><button class="btn s" data-act="paypart" data-v="${b.id}">รับบางส่วน</button><button class="btn s" data-act="owe" data-v="${b.id}">ค้างจ่าย</button></div>`}</li>`)}</ul>${!k.meter.length && !k.send.length && k.money.length > 1 && h`<button class="btn w" style="margin-top:14px" data-act="deferall">ที่เหลือยังไม่จ่าย ยกยอดทั้งหมด ${F(C.totals(k.money).left)}</button>`}` : h`<p class="card in">${ico('check')} กดรับเงินครบทุกห้องแล้ว</p>`}${!stop && h`<div class="card"><p>จะสร้างบิล <b>${occ.length} ห้อง</b></p>${carry.length > 0 && h`<p>ยอดค้างยกไป <b class="n">${F(C.totals(carry).left)}</b> บาท จาก ${carry.length} ห้อง</p>`}${k.missing.length > 0 && h`<p class="mut">${k.missing.map(r => r.name).join(', ')} เพิ่งเข้าอยู่ จะเริ่มมีบิลรอบนี้</p>`}</div><div class="sh-f"><button class="btn pri big w" data-act="opengo" data-v="${n}">เปิดรอบ ${C.roundName(n)}</button></div>`}`;
  };
  liveSheet(draw);
}

// ---------- ห้อง ----------
function roomsPage() {
  const g = S.s.props.map(p => [p, S.s.rooms.filter(r => r.prop === p.id)]).filter(x => x[1].length), v = S.s.rooms.filter(r => r.st === C.VACANT).length;
  return h`<div class="page"><div class="ph"><div><h1>ห้อง</h1><p class="mut">${S.s.rooms.length} ห้อง${v ? ' ว่าง ' + v : ' มีผู้เช่าทุกห้อง'}</p></div><button class="btn" data-act="addroom">${ico('plus')}เพิ่มห้อง</button></div>${g.map(([p, l]) => h`<section class="grp"><h3>${p.name}<small>${l.length} ห้อง</small></h3><ul class="rows">${l.map(r => { const b = C.latest(S.ix, r.id), owe = b && b.left > 0; return h`<li><button class="m" data-act="room" data-v="${r.id}"><span class="t"><b>${r.name}</b><span class="${r.st === C.VACANT ? 'wt' : ''}">${r.st === C.VACANT ? 'ห้องว่าง' + (r.vac ? ' ตั้งแต่ ' + thDate(r.vac) : '') : (r.ten || 'มีผู้เช่า') + (S.ix.con[r.id] && S.ix.con[r.id].end ? ' · ถึง ' + thDate(S.ix.con[r.id].end) : '')}${owe && ' · ค้าง ' + F(b.left)}</span></span><span class="v n">${F(r.rent)}<small>ค่าเช่า</small></span></button></li>`; })}</ul></section>`)}</div>`;
}
const MODE = { มิเตอร์: 'ตามมิเตอร์', เหมา: 'เหมาจ่าย', ไฟหลวง: 'ไฟหลวง จ่ายเอง', น้ำหลวง: 'น้ำหลวง จ่ายเอง', ไม่คิด: 'ไม่คิด' };
function roomSheet(id) {
  liveSheet(() => {
    const r = S.ix.room[id], l = S.ix.byRoom[id] || [], p = S.ix.prop[r.prop] || {}, b = l[0], set = S.s.set, vac = r.st === C.VACANT, miss = !vac && S.ix.cur && !l.some(x => x.ym === S.ix.cur);
    return h`${head(r.name, p.name)}${vac ? h`<div class="card" style="margin-bottom:16px"><p><b>ห้องว่าง</b>${r.vac && ' ตั้งแต่ ' + thDate(r.vac)}</p></div><button class="btn pri big w" data-act="movein" data-v="${id}">${ico('user')}คนใหม่เข้าอยู่</button>` : h`${r.ten && h`<p style="font-size:19px"><b>${r.ten}</b></p>`}${r.tel && h`<a class="btn w" style="margin:8px 0 4px" href="tel:${r.tel}">${ico('phone')}โทร ${r.tel}</a>`}`}${miss && h`<button class="btn w" style="margin-top:10px" data-act="addbill" data-v="${id}">${ico('bill')}สร้างบิลรอบ ${C.roundName(S.ix.cur, 1)} ให้ห้องนี้</button>`}${!vac && conView(r)}
<section style="margin-top:26px"><h3>ประวัติบิล</h3>${l.length ? h`<ul class="rows">${l.slice(0, 24).map(x => { const s = C.step(x, S.ix), [c, t] = stText(x); return h`<li><button class="m" data-act="bill" data-v="${x.id}"><span class="t"><b>${C.roundName(x.ym)}</b><span class="${c}">${t}</span></span><span class="v n ${s === 'paid' ? 'in' : ''}">${F(x.total)}</span></button></li>`; })}</ul>` : h`<p class="mut">ยังไม่มีบิล</p>`}</section>
${l.length > 1 && (C.needE(r) || C.needW(r)) && useChart(l.slice(0, 12).reverse(), r)}
<section style="margin-top:26px"><h3>ข้อมูลห้อง</h3><dl>${[['ค่าเช่า', F(r.rent) + ' บาท'], ['ค่าไฟ', MODE[r.em] + (r.em === C.METER ? ' หน่วยละ ' + F(C.isNum(r.er) ? r.er : set.e) : r.em === C.FLAT ? ' ' + F(r.ef) + ' บาท' : '')], ['ค่าน้ำ', MODE[r.wm] + (r.wm === C.METER ? ' หน่วยละ ' + F(C.isNum(r.wr) ? r.wr : set.w) + (r.wmin ? ' ขั้นต่ำ ' + F(set.wminB) : '') : r.wm === C.FLAT ? ' ' + F(r.wf) + ' บาท' : '')], ['ค่าขยะ', r.trash ? F(r.trash) + ' บาท' : 'ไม่เก็บ'], ['เงินประกัน', F(r.dep) + ' บาท'], r.addr && ['ที่อยู่', r.addr], r.note && ['หมายเหตุ', r.note], isAunt(r) && ['เจ้าของ', 'ป้า']].filter(Boolean).map(([a, x]) => h`<div class="kv"><dt>${a}</dt><dd>${x}</dd></div>`)}</dl></section><div class="menu" style="margin-top:16px"><button data-act="editroom" data-v="${id}">${ico('edit')}แก้ข้อมูลห้อง<span class="go">${ico('go')}</span></button>${!vac && h`<button data-act="settle" data-v="${id}">${ico('out')}ย้ายออกและคืนประกัน<span class="go">${ico('go')}</span></button>`}</div>${oldCons(r)}`;
  });
}
function useChart(l, r) {
  const e = C.needE(r), k = e ? 'eu' : 'wu', W = 440, H = 150, max = Math.max(1, ...l.map(b => b[k])), w = W / l.length, bw = Math.min(34, w * .6);
  return h`<section style="margin-top:26px"><h3>ใช้${e ? 'ไฟ' : 'น้ำ'}แต่ละรอบ (หน่วย)</h3><div class="chart" style="margin-top:14px">${raw(`<svg viewBox="0 0 ${W} ${H + 24}" role="img" aria-label="หน่วยที่ใช้แต่ละรอบ">${l.map((b, i) => { const q = b[k] / max * (H - 24), x = i * w + w / 2; return `<rect class="${e ? 'b3' : 'b4'}" x="${(x - bw / 2).toFixed(1)}" y="${(H - q).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, q).toFixed(1)}" rx="5"/><text x="${x}" y="${(H - q - 6).toFixed(1)}" text-anchor="middle">${b[k] ? F(b[k]) : ''}</text>${l.length <= 8 || i % 2 === l.length % 2 ? `<text x="${x}" y="${H + 19}" text-anchor="middle">${C.roundName(b.ym, 1).split(' ')[0]}</text>` : ''}`; }).join('')}</svg>`)}</div></section>`;
}
function roomForm(id) {
  const r = id ? S.ix.room[id] : { name: '', prop: S.s.props[0].id, addr: '', rent: '', dep: '', trash: 20, em: C.METER, ef: '', wm: C.METER, wf: '', wmin: true, st: C.TENANT, ten: '', tel: '', note: '', er: null, wr: null, own: 'เรา' }, nid = id || 'R' + C.pad(Math.max(0, ...S.s.rooms.map(x => +x.id.slice(1) || 0)) + 1);
  const t = (k, n, v, o = {}) => h`<label class="fl" ${raw(o.show ? `data-show="${o.show}"` : '')}><span>${n}</span><input name="${k}" value="${v == null ? '' : v}" ${raw(o.num ? 'inputmode="decimal"' : o.tel ? 'inputmode="tel"' : '')} ${raw(o.req ? 'required' : '')} placeholder="${o.ph || ''}" autocomplete="off">${o.s && h`<small>${o.s}</small>`}</label>`, sel = (k, n, v, list) => h`<label class="fl"><span>${n}</span><select name="${k}">${list.map(([a, b]) => h`<option value="${a}" ${raw(a === v ? 'selected' : '')}>${b}</option>`)}</select></label>`;
  const d = sheet(h`${head(id ? 'แก้ข้อมูล ' + r.name : 'เพิ่มห้อง')}<form class="form">${t('name', 'ชื่อห้อง', r.name, { req: 1, s: 'ขึ้นในบิล' })}${sel('prop', 'ที่พัก', r.prop, S.s.props.map(p => [p.id, p.name]))}${t('rent', 'ค่าเช่าต่อเดือน', r.rent, { num: 1, req: 1 })}<div class="g2">${t('ten', 'ผู้เช่า', r.ten)}${t('tel', 'เบอร์โทร', r.tel, { tel: 1 })}</div>
<div class="fs"><h3>ค่าไฟ</h3>${sel('em', 'คิดแบบไหน', r.em, ['มิเตอร์', 'เหมา', 'ไฟหลวง'].map(x => [x, MODE[x]]))}${t('ef', 'เหมาเดือนละกี่บาท', r.ef, { num: 1, show: 'em=เหมา' })}${t('er', 'หน่วยละกี่บาท เฉพาะห้องนี้', r.er, { num: 1, show: 'em=มิเตอร์', ph: 'ว่างไว้ = ราคากลาง ' + F(S.s.set.e) })}</div>
<div class="fs"><h3>ค่าน้ำ</h3>${sel('wm', 'คิดแบบไหน', r.wm, ['มิเตอร์', 'เหมา', 'น้ำหลวง', 'ไม่คิด'].map(x => [x, MODE[x]]))}${t('wf', 'เหมาเดือนละกี่บาท', r.wf, { num: 1, show: 'wm=เหมา' })}${t('wr', 'หน่วยละกี่บาท เฉพาะห้องนี้', r.wr, { num: 1, show: 'wm=มิเตอร์', ph: 'ว่างไว้ = ราคากลาง ' + F(S.s.set.w) })}<label class="tog" data-show="wm=มิเตอร์">คิดขั้นต่ำ ${F(S.s.set.wminB)} บาท เมื่อใช้ไม่ถึง ${F(S.s.set.wminU)} หน่วย<input type="checkbox" name="wmin" ${raw(r.wmin ? 'checked' : '')}></label></div>
<div class="fs"><div class="g2">${t('trash', 'ค่าขยะ', r.trash, { num: 1 })}${t('dep', 'เงินประกัน', r.dep, { num: 1 })}</div>${t('addr', 'ที่อยู่', r.addr, { s: 'ขึ้นใต้ชื่อห้องในบิล' })}${t('note', 'หมายเหตุ', r.note)}${hasAunt() && sel('own', 'เงินของใคร', r.own || 'เรา', [['เรา', 'ของเรา'], ['ป้า', 'ของป้า']])}</div>${id && h`<p class="mut">ค่าเช่าและราคาใหม่เริ่มใช้ตอนเปิดรอบหน้า บิลรอบนี้ไม่เปลี่ยน</p>`}<div class="sh-f"><button class="btn pri big w">บันทึก</button></div></form>`);
  const f = $('form', d), vis = () => $$('[data-show]', f).forEach(e => { const [k, v] = e.dataset.show.split('='); e.hidden = f[k].value !== v; }); f.onchange = vis; vis();
  f.onsubmit = e => { e.preventDefault(); const o = {}; ['name', 'prop', 'rent', 'ten', 'tel', 'em', 'ef', 'er', 'wm', 'wf', 'wr', 'trash', 'dep', 'addr', 'note', 'own'].forEach(k => { if (f[k]) o[k] = f[k].value.trim().replace(/,(?=\d{3})/g, k === 'name' || k === 'addr' || k === 'note' || k === 'ten' ? ',' : ''); }); o.wmin = f.wmin.checked; if (run({ op: 'room', room: nid, set: o })) d.shut(); };
}
// ---------- สัญญา ย้ายออก ----------
function conView(r) {
  const c = S.ix.con[r.id], n = c && c.end ? C.dayDiff(clock().d, c.end) : null;
  if (!c) return h`<section class="card" style="margin-top:20px"><h3>สัญญาและเงินประกัน</h3><p class="mut" style="margin:4px 0 12px">ยังไม่ได้ใส่วันเข้าอยู่และวันหมดสัญญา${r.dep > 0 ? ' · ประกัน ' + F(r.dep) + ' บาท' : ''}</p><button class="btn w" data-act="con" data-v="${r.id}">${ico('doc')}ใส่สัญญา</button></section>`;
  const len = c.start && c.end ? C.dayDiff(c.start, c.end) : 0, p = len > 0 ? Math.min(100, Math.max(0, C.dayDiff(c.start, clock().d) / len * 100)) : 0;
  return h`<section class="card" style="margin-top:20px"><div class="hd" style="margin:0"><h3>สัญญาและเงินประกัน</h3><button class="lnk" data-act="con" data-v="${r.id}">แก้</button></div>${n != null && h`<p class="${n < 0 ? 'out' : n <= 45 ? 'wt' : ''}"><b>${n < 0 ? 'หมดสัญญาแล้ว ' + -n + ' วัน' : 'เหลืออีก ' + n + ' วัน'}</b></p>${len > 0 && h`<div class="pbar" style="margin:8px 0 6px"><i style="width:${p}%"></i></div>`}`}<dl>${[['เข้าอยู่', c.start && thDate(c.start)], ['หมดสัญญา', c.end && thDate(c.end)], ['ค่าเช่าแรกเข้า', c.first > 0 && F(c.first) + ' บาท' + (c.firstYm ? ' ของ ' + thMonth(c.firstYm) : '')], ['เงินประกัน', F(c.dep) + ' บาท'], ['หมายเหตุ', c.note]].filter(x => x[1]).map(([a, b]) => h`<div class="kv"><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>${c.first > 0 && h`<button class="btn w" style="margin-top:10px" data-act="entry" data-v="${c.id}">${ico('send')}ส่งใบรับเงินแรกเข้า</button>`}${strip('con', c.id, 'รูปสัญญา')}</section>`;
}
function oldCons(r) {
  const l = (S.ix.consOf[r.id] || []).filter(c => c.out); if (!l.length) return '';
  return h`<section style="margin-top:26px"><h3>ผู้เช่าเดิม</h3><ul class="rows">${l.map(c => h`<li><button class="m" data-act="oldcon" data-v="${c.id}"><span class="t"><b>${c.ten || 'ไม่ได้ใส่ชื่อ'}</b><span>${c.start ? thDate(c.start) + ' ถึง ' : 'ออก '}${thDate(c.out)}</span></span><span class="v n">${F(Math.abs(c.back))}<small>${c.back >= 0 ? 'คืนประกัน' : 'เกินประกัน'}</small></span></button></li>`)}</ul></section>`;
}
function oldCon(id) {
  const c = S.s.cons.find(x => x.id === id), r = S.ix.room[c.room], L = C.latest(S.ix, r.id), can = r.st === C.VACANT && (!L || L.id === c.bill), d = sheet(h`${head(c.ten || 'ผู้เช่าเดิม', r.name + ' ออก ' + thDate(c.out))}<div class="form" style="gap:12px"><button class="btn pri big w" data-act="settledoc" data-v="${id}">${ico('send')}ส่งใบสรุปย้ายออก</button>${strip('con', id, 'แนบรูป')}${can && h`<button class="lnk" style="justify-content:center" data-un>กดผิด ยกเลิกการย้ายออก</button>`}</div>`), u = $('[data-un]', d);
  if (u) u.onclick = async () => { if (await ask('ยกเลิกการย้ายออกไหม', r.name + ' จะกลับเป็นมีผู้เช่าเหมือนเดิม', 'ยกเลิกย้ายออก') && run({ op: 'unsettle', cid: id })) d.shut(); };
}
const addMonths = (d, n) => { const [y, m, x] = d.split('-').map(Number), t = new Date(Date.UTC(y, m - 1 + n, 1)), last = new Date(Date.UTC(y, m + n, 0)).getUTCDate(); t.setUTCDate(Math.min(x, last)); return t.toISOString().slice(0, 10); };
function conForm(id) {
  const r = S.ix.room[id], c = S.ix.con[id], vac = r.st === C.VACANT, today = clock().d, v = c || { ten: vac ? '' : r.ten, tel: vac ? '' : r.tel, start: vac ? today : '', end: '', dep: r.dep || '', note: '', first: r.rent, firstYm: '' }, money1 = vac || (c && c.first > 0), mNow = k => C.meterNow(S.ix, r, k);
  const ten = h`<label class="fl"><span>ชื่อผู้เช่า</span><input name="ten" value="${v.ten}" autocomplete="off"></label><label class="fl"><span>เบอร์โทร</span><input name="tel" inputmode="tel" value="${v.tel}" autocomplete="off"></label><div class="g2"><label class="fl"><span>วันเข้าอยู่</span><input type="date" name="start" value="${v.start}"></label><label class="fl"><span>วันหมดสัญญา</span><input type="date" name="end" value="${v.end}"></label></div><div class="chips wrap">${[[6, '6 เดือน'], [12, '1 ปี'], [0, 'ไม่กำหนด']].map(([n, t]) => h`<button type="button" data-n="${n}">${t}</button>`)}</div>`, dep = h`<label class="fl"><span>เงินประกัน</span><input name="dep" inputmode="decimal" value="${v.dep}" autocomplete="off"></label>`;
  const d = sheet(h`${head(vac ? 'คนใหม่เข้าอยู่' : c ? 'แก้สัญญา' : 'ใส่สัญญา', r.name)}<form class="form">${ten}${money1 ? h`<div class="fs"><h3>เงินแรกเข้า</h3><div class="g2"><label class="fl"><span>ค่าเช่าเดือนแรก</span><input name="first" inputmode="decimal" value="${v.first}" autocomplete="off"></label>${dep}</div><label class="fl"><span>เป็นค่าเช่าของเดือน</span><select name="firstYm"></select></label><p class="card" id="ft" style="text-align:center"></p></div>` : dep}${vac && (C.needE(r) || C.needW(r)) && h`<div class="fs"><h3>เลขมิเตอร์วันเข้า</h3><div class="g2">${C.needE(r) && h`<label class="fl"><span>ไฟ</span><input name="se" inputmode="numeric" autocomplete="off" placeholder="${mNow('e') == null ? '' : mNow('e')}"></label>`}${C.needW(r) && h`<label class="fl"><span>น้ำ</span><input name="sw" inputmode="numeric" autocomplete="off" placeholder="${mNow('w') == null ? '' : mNow('w')}"></label>`}</div><p class="mut sm">เว้นไว้ = ใช้เลขล่าสุดที่เห็นในช่อง</p></div>`}<label class="fl"><span>หมายเหตุ</span><input name="note" value="${v.note}" autocomplete="off"></label><div class="sh-f"><button class="btn pri big w">บันทึก</button></div></form>`), f = $('form', d);
  const months = () => { if (!f.firstYm) return; const s0 = f.start.value || today, m = s0.slice(0, 7), want = f.firstYm.value || v.firstYm || (+s0.slice(8) >= 25 ? C.ymAdd(m, 1) : m), list = [...new Set([m, C.ymAdd(m, 1), want])].sort(); f.firstYm.innerHTML = list.map(x => `<option value="${x}" ${x === want ? 'selected' : ''}>${thMonth(x)}</option>`).join(''); };
  const sum = () => { if (!f.first) return; const a = numIn(f.first.value) || 0, b = numIn(f.dep.value) || 0; $('#ft', d).innerHTML = String(h`รับเงินแรกเข้า <b class="dsp n" style="font-size:24px">${F(a + b)}</b> บาท<br><span class="mut sm">บิลแรกที่มีค่าเช่าคือ ${thMonth(C.ymAdd(f.firstYm.value, a > 0 ? 1 : 0))}</span>`); };
  const reset = () => { if (f.firstYm && !v.firstYm) f.firstYm.innerHTML = ''; months(); sum(); }; months(); sum(); f.oninput = sum; f.start.onchange = reset; if (f.firstYm) f.firstYm.onchange = sum;
  $$('[data-n]', d).forEach(b => { b.onclick = () => { const n = +b.dataset.n; if (n && !f.start.value) { f.start.value = today; reset(); } f.end.value = n ? addMonths(f.start.value, n) : ''; }; });
  f.onsubmit = e => { e.preventDefault(); const o = {}; ['ten', 'tel', 'start', 'end', 'note', 'firstYm', 'se', 'sw'].forEach(k => { if (f[k]) o[k] = f[k].value; }); ['dep', 'first'].forEach(k => { if (f[k]) o[k] = f[k].value.replace(/,/g, ''); }); const cid = c ? c.id : uid(); if (run({ op: 'con', cid, room: id, set: o })) { d.shut(); if (vac && (+o.first > 0 || +o.dep > 0)) A.entry(cid); } };
}
function settle(id) {
  const r = S.ix.room[id], c = S.ix.con[id], L = C.latest(S.ix, id), now = clock().d;
  const own = L && !(c && c.prev === L.id) ? L : null; if (own && C.waitsMeter(own, r)) { toast('จดมิเตอร์บิลรอบนี้ของห้องก่อน', { bad: 1 }); return A.gometer(L.id); }
  const k0 = C.settleCalc(S.s, S.ix, r, {}), fld = (n, t, v, sm) => h`<label class="fl"><span>${t}</span><input name="${n}" inputmode="numeric" value="${v == null ? '' : v}" autocomplete="off">${sm && h`<small>${sm}</small>`}</label>`;
  const d = sheet(h`${head('ย้ายออก ' + r.name, (c && c.ten) || r.ten)}<form class="form"><label class="fl"><span>วันที่ออก</span><input type="date" name="d" value="${now}" max="${now}"></label>${(C.needE(r) || C.needW(r)) && h`<div class="g2">${C.needE(r) && fld('e1', 'ไฟ วันออก', '', 'บิลล่าสุด ' + (k0.e0 == null ? '-' : k0.e0))}${C.needW(r) && fld('w1', 'น้ำ วันออก', '', 'บิลล่าสุด ' + (k0.w0 == null ? '-' : k0.w0))}</div>`}${own && own.rent > 0 && h`<label class="tog">ไม่ได้อยู่เดือน ${C.roundName(own.ym, 1)} ไม่คิดค่าเช่าเดือนนี้<input type="checkbox" name="noRent"></label>`}<div class="g2">${fld('rent', 'ค่าเช่าวันที่อยู่เกิน', '', 'วันละ ' + F(Math.round(r.rent / 30)) + ' บาท')}${fld('dmg', 'ค่าเสียหาย', '')}</div><label class="fl"><span>เสียหายอะไร</span><input name="dmgNote" autocomplete="off"></label>${fld('dep', 'เงินประกันที่เก็บไว้', k0.dep)}<div class="card" id="st"></div><div class="sh-f"><button class="btn pri big w">ยืนยันย้ายออก</button></div></form>`), f = $('form', d), num = k => f[k] && f[k].value.trim() !== '' ? Number(f[k].value.replace(/,/g, '')) : null; let got = false;
  const get = () => ({ e1: num('e1'), w1: num('w1'), rent: num('rent') || 0, dmg: num('dmg') || 0, dep: num('dep') || 0, got, noRent: !!(f.noRent && f.noRent.checked) });
  const calc = () => { const k = C.settleCalc(S.s, S.ix, r, get()), m = (C.needE(r) && C.badReading(k.e0, k.e1, 'e')) || (C.needW(r) && C.badReading(k.w0, k.w1, 'w')), ln = (a, x) => x ? h`<div class="kv"><dt>${a}</dt><dd class="n">${F(x)}</dd></div>` : '';
    $('#st', d).innerHTML = String(m ? h`<p class="out">${m}</p>` : h`<dl>${ln('เงินประกัน', k.dep)}${ln(k.owe < 0 ? 'คืนค่าเช่าที่จ่ายล่วงหน้า' : 'บิลที่ยังค้าง', -k.owe)}${ln('ค่าไฟ ' + k.eu + ' หน่วย', -k.ec)}${ln('ค่าน้ำ ' + k.wu + ' หน่วย', -k.wc)}${ln('ค่าเช่าวันที่อยู่เกิน', -k.rent)}${ln('ค่าเสียหาย', -k.dmg)}<div class="kv sum"><dt>${k.back >= 0 ? 'ต้องคืนผู้เช่า' : 'ผู้เช่าต้องจ่ายเพิ่ม'}</dt><dd class="n ${k.back >= 0 ? 'in' : 'out'}">${F(Math.abs(k.back))}</dd></div></dl>${k.back < 0 && h`<label class="tog">รับเงินส่วนที่ขาดแล้ว<input type="checkbox" id="gt" ${raw(got ? 'checked' : '')}></label>`}`); };
  f.oninput = e => { if (e.target.id === 'gt') got = e.target.checked; calc(); }; calc();
  f.onsubmit = async e => { e.preventDefault(); const k = C.settleCalc(S.s, S.ix, r, get()); if (!await ask(r.name + ' ย้ายออกใช่ไหม', (k.back >= 0 ? 'คืนผู้เช่า ' : 'ผู้เช่าต้องจ่ายเพิ่ม ') + F(Math.abs(k.back)) + ' บาท ห้องจะเป็นห้องว่าง', 'ย้ายออก')) return; const cid = c ? c.id : uid(); if (run({ op: 'settle', cid, room: id, pid: uid(), d: f.d.value || now, dmgNote: f.dmgNote.value, ...get() })) { d.shut(); oldCon(cid); } };
}
function propPics() { liveSheet(() => h`${head('รูปที่พัก', 'ขึ้นที่ผังห้องในหน้าแรก')}${S.s.props.map(p => h`<section style="margin-bottom:20px"><h3>${p.name}</h3>${strip('prop', p.id, picsOf('prop', p.id).length ? 'เปลี่ยนรูป' : 'ใส่รูป')}</section>`)}`); }

// ---------- สรุป ----------
let yr = null;
function sumPage() {
  const years = [...new Set(S.ix.rounds.map(r => C.ymAdd(r, 1).slice(0, 4)))]; if (!yr || !years.includes(yr)) yr = years[0];
  const mon = S.ix.rounds.filter(r => C.ymAdd(r, 1).slice(0, 4) === yr).reverse(), data = mon.map(ym => { const t = C.totals(C.billsOf(S.s, ym).filter(inScope)), m = C.ymAdd(ym, 1), kept = C.sideIncome(S.s.cons.filter(c => S.scope === 'all' || isAunt(S.ix.room[c.room] || {}) === (S.scope === 'aunt')), x => x === m), ex = C.r2(S.s.exps.filter(e => e.d.slice(0, 7) === m && expScope(e)).reduce((a, e) => a + e.amt, 0)); return { ym, ...t, paid: C.r2(t.paid + kept), got: t.paid, kept, ex }; });
  const sum = k => C.r2(data.reduce((a, x) => a + x[k], 0)), paid = sum('paid'), ex = sum('ex'), fresh = sum('fresh'), max = Math.max(1, ...data.map(x => x.fresh)), W = innerWidth < 760 ? 358 : 640, H = innerWidth < 760 ? 180 : 210, w = W / Math.max(4, data.length), bw = Math.min(54, w * .62);
  return h`<div class="page"><div class="ph"><div><h1>สรุป</h1><p class="mut">บิลที่ออกในปี ${+yr + 543}</p></div><div style="display:flex;gap:10px;flex-wrap:wrap">${years.length > 1 && h`<div class="seg">${years.map(y => h`<button data-act="yr" data-v="${y}" aria-pressed="${y === yr ? 'true' : 'false'}">${+y + 543}</button>`)}</div>`}${segs()}</div></div>
<div class="cols"><div class="stackv"><section><div class="fig"><p class="cap">เหลือหลังหักรายจ่าย</p><p class="num n ${paid - ex >= 0 ? 'in' : 'out'}">${F(paid - ex)}<span>บาท</span></p><p class="cmp">เก็บเงินได้ <b class="n">${F(paid)}</b> รายจ่าย <b class="n">${F(ex)}</b></p></div></section>
<section><div class="hd"><h2>เก็บได้แต่ละรอบ</h2><span class="mut">พันบาท</span></div><div class="chart">${raw(`<svg viewBox="0 0 ${W} ${H + 30}" role="img" aria-label="เงินที่เก็บได้แต่ละรอบ">${data.map((x, i) => { const cx = i * w + w / 2, a = Math.min(x.fresh, Math.max(0, x.got)) / max * (H - 30), t = x.fresh / max * (H - 30); return `<rect class="b2" x="${(cx - bw / 2).toFixed(1)}" y="${(H - t).toFixed(1)}" width="${bw.toFixed(1)}" height="${t.toFixed(1)}" rx="6"/><rect class="b1" x="${(cx - bw / 2).toFixed(1)}" y="${(H - a).toFixed(1)}" width="${bw.toFixed(1)}" height="${a.toFixed(1)}" rx="6"/><text x="${cx}" y="${(H - t - 7).toFixed(1)}" text-anchor="middle">${F(Math.round(x.fresh / 1000))}</text><text x="${cx}" y="${H + 22}" text-anchor="middle">${C.roundName(x.ym, 1).split(' ')[0]}</text>`; }).join('')}</svg>`)}</div><p class="key"><span><i style="background:var(--in)"></i>เก็บได้แล้ว</span><span><i style="background:var(--out);opacity:.75"></i>ยังไม่ได้</span></p></section>
<section><div class="hd"><h2>รายรอบ</h2><button class="btn s" data-act="csv">${ico('save')}ไฟล์ Excel</button></div><div class="scrl"><table class="tbl"><thead><tr><th>รอบ</th><th>ยอดใหม่</th><th>เก็บได้</th><th>รายจ่าย</th></tr></thead><tbody>${[...data].reverse().map(x => h`<tr><td>${C.roundName(x.ym, 1)}</td><td class="n">${F(x.fresh)}</td><td class="n in">${F(x.paid)}</td><td class="n">${F(x.ex)}</td></tr>`)}</tbody><tfoot><tr><td>รวม</td><td class="n">${F(fresh)}</td><td class="n in">${F(paid)}</td><td class="n">${F(ex)}</td></tr></tfoot></table></div></section></div>
<div class="stackv"><section class="card"><h3>รายได้ทั้งปีมาจาก</h3><dl style="margin-top:8px">${[['ค่าเช่า', 'rent'], ['ค่าไฟ', 'ec'], ['ค่าน้ำ', 'wc'], ['ค่าขยะ', 'tr'], ['แรกเข้าและย้ายออก', 'kept']].filter(([, k]) => k !== 'kept' || sum(k)).map(([t, k]) => h`<div class="kv"><dt>${t}</dt><dd class="n">${F(sum(k))}</dd></div>`)}<div class="kv sum"><dt>ยอดบิลใหม่ทั้งปี</dt><dd class="n">${F(fresh)}</dd></div></dl></section>
${propProfit(mon)}</div></div></div>`;
}
function propProfit(mon) {
  const ms = new Set(mon.map(m => C.ymAdd(m, 1))), rows = S.s.props.map((p, i) => { const rs = S.s.rooms.filter(r => r.prop === p.id && (S.scope === 'all' || isAunt(r) === (S.scope === 'aunt'))), ids = new Set(rs.map(r => r.id)); if (!rs.length) return null; const inc = C.r2(C.totals(S.s.bills.filter(b => mon.includes(b.ym) && ids.has(b.room))).paid + C.sideIncome(S.s.cons.filter(c => ids.has(c.room)), x => ms.has(x))), l = S.s.exps.filter(e => e.prop === p.id && expScope(e) && ms.has(e.d.slice(0, 7))), ex = C.r2(l.reduce((a, e) => a + e.amt, 0)); return { p, c: ROOF[i % 6], inc, ex, fix: l.filter(e => e.cat === 'ค่าซ่อมแซม').length }; }).filter(Boolean), max = Math.max(1, ...rows.map(r => r.inc)), gen = C.r2(S.s.exps.filter(e => !e.prop && expScope(e) && ms.has(e.d.slice(0, 7))).reduce((a, e) => a + e.amt, 0));
  return h`<section><div class="hd"><h2>กำไรแต่ละที่พัก</h2></div><ul class="prof">${rows.sort((a, b) => (b.inc - b.ex) - (a.inc - a.ex)).map(r => h`<li><div class="rw"><b>${r.p.name}</b><b class="n ${r.inc - r.ex >= 0 ? 'in' : 'out'}">${F(r.inc - r.ex)}</b></div><div class="pbar"><i style="width:${Math.max(0, r.inc / max * 100)}%;background:${r.c}"></i></div><small>เก็บได้ ${F(r.inc)} จ่ายไป ${F(r.ex)}${r.fix > 0 && ' · ซ่อม ' + r.fix + ' ครั้ง'}</small></li>`)}</ul>${gen > 0 && h`<p class="mut sm">มีรายจ่ายที่ไม่ได้ระบุที่พักอีก ${F(gen)} บาท ยังไม่ได้หักในนี้</p>`}</section>`;
}
function csv() {
  const rows = [['รอบบิล', 'ห้อง', 'ที่พัก', 'เจ้าของ', 'ค่าเช่า', 'ค่าไฟ', 'ค่าน้ำ', 'ค่าขยะ', 'ค้างยกมา', 'ส่วนลด', 'รวม', 'รับแล้ว', 'วันที่รับ', 'คงเหลือ']];
  S.s.bills.filter(b => C.ymAdd(b.ym, 1).slice(0, 4) === yr && inScope(b)).sort((a, b) => a.ym.localeCompare(b.ym) || byName(a, b)).forEach(b => { const r = room(b); rows.push([C.roundName(b.ym), r.name, (S.ix.prop[r.prop] || {}).name, r.own, b.rent, b.ec, b.wc, b.tr, b.carry, b.disc, b.total, b.paid, b.paidAt, b.left]); });
  save('ห้องเช่า-' + (+yr + 543) + '.csv', '\ufeff' + rows.map(r => r.map(x => { x = String(x == null ? '' : x); if (/^[=+@]/.test(x)) x = "'" + x; return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(',')).join('\r\n'), 'text/csv');
}
async function save(name, text, type) {
  const file = new File([text], name, { type }); if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [file] }); } catch { } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
}

// ---------- รายจ่าย ----------
let eYm = null; const expScope = e => { if (S.scope === 'all') return true; const a = e.prop && S.s.rooms.filter(r => r.prop === e.prop), aunt = !!(a && a.length && a.every(isAunt)); return aunt === (S.scope === 'aunt'); };
function expPage() {
  eYm = eYm || clock().d.slice(0, 7); const l = S.s.exps.filter(e => e.d.slice(0, 7) === eYm && expScope(e)).sort((a, b) => (b.d + b.at).localeCompare(a.d + a.at)), t = C.r2(l.reduce((a, e) => a + e.amt, 0));
  return h`<div class="page"><div class="ph"><h1>รายจ่าย</h1><button class="btn pri" data-act="addexp">${ico('plus')}ลงรายจ่าย</button></div>${recDueView()}<div class="ph"><div class="seg"><button data-act="eym" data-v="-1" aria-label="เดือนก่อน">${ico('back')}</button><button aria-pressed="true">${thMonth(eYm)}</button><button data-act="eym" data-v="1" aria-label="เดือนถัดไป" ${raw(eYm >= clock().d.slice(0, 7) ? 'disabled' : '')}>${ico('go')}</button></div>${segs()}</div><p style="margin-bottom:12px">รวม <b class="dsp n" style="font-size:24px">${F(t)}</b> บาท</p>${l.length ? h`<ul class="rows">${l.map(e => h`<li><div class="m"><span class="t"><b>${e.cat}</b><span>${thDate(e.d)}${e.prop && S.ix.prop[e.prop] ? ' · ' + S.ix.prop[e.prop].name : ''}${e.note && ' · ' + e.note}</span></span><span class="v n">${F(e.amt)}</span></div><button class="ib out" data-act="delexp" data-v="${e.id}" aria-label="ลบ ${e.cat}">${ico('bin')}</button></li>`)}</ul>` : h`<div class="none"><span class="ei">${ico('wallet')}</span><h2>เดือนนี้ยังไม่มีรายจ่าย</h2></div>`}${recList()}</div>`;
}
const recSub = r => 'ทุกวันที่ ' + r.day + (r.prop && S.ix.prop[r.prop] ? ' · ' + S.ix.prop[r.prop].name : '') + (r.note ? ' · ' + r.note : '');
function recDueView() { const l = C.recDue(S.s, clock().d); return l.length > 0 && h`<section class="card due"><h3>ถึงกำหนดแล้ว รอยืนยัน</h3><ul class="rows">${l.map(x => h`<li><div class="m"><span class="t"><b>${x.r.cat}</b><span>${thDate(x.d)}${x.r.note && ' · ' + x.r.note}</span></span></div><button class="btn s pri" data-act="recpay" data-v="${x.eid}">${x.r.amt > 0 ? F(x.r.amt) + ' ยืนยัน' : 'ใส่ยอด'}</button></li>`)}</ul></section>`; }
function recList() { const l = S.s.recs; return h`<section style="margin-top:44px"><div class="hd"><h2>รายจ่ายประจำ</h2><button class="btn s" data-act="rec">${ico('plus')}เพิ่ม</button></div>${l.length ? h`<ul class="rows">${l.map(r => h`<li><button class="m" data-act="rec" data-v="${r.id}"><span class="t"><b>${r.cat}</b><span>${recSub(r)}</span></span><span class="v n">${r.amt > 0 ? F(r.amt) : '-'}<small>${r.fixed ? 'ลงให้เอง' : 'ยืนยันก่อน'}</small></span></button></li>`)}</ul>` : h`<p class="mut">ค่าใช้จ่ายที่จ่ายทุกเดือน ตั้งไว้ครั้งเดียว ถึงวันแล้วระบบลงให้</p>`}</section>`; }
function recPay(eid) {
  const x = C.recDue(S.s, clock().d).find(q => q.eid === eid); if (!x) return toast('ลงไว้แล้ว');
  const d = sheet(h`${head(x.r.cat, recSub(x.r) + ' · ' + thMonth(x.ym))}<form class="form"><label class="fl"><span>จ่ายไปกี่บาท</span><input class="big" name="amt" inputmode="decimal" autocomplete="off" value="${x.r.amt || ''}" autofocus></label><button class="btn pri big w">บันทึก</button><button type="button" class="lnk" style="justify-content:center" data-sk>เดือนนี้ไม่มี ข้ามไป</button></form>`, { cls: 'small' });
  $('form', d).onsubmit = e => { e.preventDefault(); if (run({ op: 'exp', eid, d: x.d, cat: x.r.cat, prop: x.r.prop, note: x.r.note, amt: e.target.amt.value.replace(/,/g, '') })) d.shut(); }; $('[data-sk]', d).onclick = () => { if (run({ op: 'skiprec', rid: x.r.id, ym: x.ym })) d.shut(); };
}
function recForm(id) {
  const r = S.s.recs.find(x => x.id === id) || { cat: '', prop: '', amt: '', day: 1, note: '', fixed: true }; let cat = r.cat;
  const d = sheet(h`${head(id ? 'แก้รายจ่ายประจำ' : 'เพิ่มรายจ่ายประจำ')}<form class="form"><div class="fl"><span>จ่ายค่าอะไร</span><div class="tiles">${(S.cats || []).map(c => h`<button type="button" data-c="${c}" aria-pressed="${c === cat ? 'true' : 'false'}">${c}</button>`)}</div></div><div class="g2"><label class="fl"><span>เดือนละกี่บาท</span><input name="amt" inputmode="decimal" value="${r.amt || ''}" autocomplete="off"></label><label class="fl"><span>ทุกวันที่</span><input name="day" inputmode="numeric" value="${r.day}" autocomplete="off"></label></div><label class="tog">ยอดเท่าเดิมทุกเดือน ลงให้เลย<input type="checkbox" name="fixed" ${raw(r.fixed ? 'checked' : '')}></label><p class="mut sm" style="margin-top:-12px">ถ้ายอดไม่เท่ากัน ปิดไว้ ระบบจะเตือนให้ใส่ยอดเมื่อถึงวัน</p><label class="fl"><span>ของที่พักไหน</span><select name="prop"><option value="">ทั่วไป ไม่ระบุ</option>${S.s.props.map(p => h`<option value="${p.id}" ${raw(p.id === r.prop ? 'selected' : '')}>${p.name}</option>`)}</select></label><label class="fl"><span>รายละเอียด</span><input name="note" value="${r.note}" autocomplete="off"></label>${id && h`<button type="button" class="btn bad w" data-del>เลิกรายการนี้</button>`}<div class="sh-f"><button class="btn pri big w">บันทึก</button></div></form>`), f = $('form', d);
  $$('[data-c]', d).forEach(b => { b.onclick = () => { cat = b.dataset.c; $$('[data-c]', d).forEach(x => x.setAttribute('aria-pressed', x === b)); }; }); const del = $('[data-del]', d); if (del) del.onclick = async () => { if (await ask('เลิกรายการนี้ไหม', 'รายจ่ายที่ลงไปแล้วยังอยู่', 'เลิก', { bad: 1, no: 'ไม่เลิก' }) && run({ op: 'unrec', rid: id })) d.shut(); };
  f.onsubmit = e => { e.preventDefault(); if (run({ op: 'rec', rid: id || uid().replace(/-/g, ''), set: { cat, amt: f.amt.value.replace(/,/g, ''), day: f.day.value, fixed: f.fixed.checked, prop: f.prop.value, note: f.note.value } })) d.shut(); };
}
function expForm() {
  let cat = ''; const now = clock().d, d = sheet(h`${head('ลงรายจ่าย')}<form class="form"><label class="fl"><span>กี่บาท</span><input class="big" name="amt" inputmode="decimal" autocomplete="off" required></label><div class="fl"><span>จ่ายค่าอะไร</span><div class="tiles">${(S.cats || []).map(c => h`<button type="button" data-c="${c}" aria-pressed="false">${c}</button>`)}</div></div><label class="fl"><span>ของที่พักไหน</span><select name="prop"><option value="">ทั่วไป ไม่ระบุ</option>${S.s.props.map(p => h`<option value="${p.id}">${p.name}</option>`)}</select></label><label class="fl"><span>วันที่</span><input type="date" name="d" value="${now}" max="${now}"></label><label class="fl"><span>รายละเอียด</span><input name="note" autocomplete="off"></label><div class="sh-f"><button class="btn pri big w">บันทึก</button></div></form>`);
  $$('[data-c]', d).forEach(b => { b.onclick = () => { cat = b.dataset.c; $$('[data-c]', d).forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
  $('form', d).onsubmit = e => { e.preventDefault(); const f = e.target, eid = uid(); if (run({ op: 'exp', eid, cat, amt: f.amt.value.replace(/,/g, ''), prop: f.prop.value, d: f.d.value || now, note: f.note.value }, { undo: { op: 'unexp', eid } })) { eYm = (f.d.value || now).slice(0, 7); d.shut(); if (S.page === 'exp') paint(true); } };
}

// ---------- ตั้งค่า ----------
const theme = () => store.get('theme', 'auto');
function applyTheme() { const t = theme(), dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; const m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#0f141d' : '#ffffff'; }
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', applyTheme);
function setPage() {
  const s = S.s.set, own = S.me.role === 'owner', it = (a, i, t, sub) => h`<button data-act="${a}">${ico(i)}<span>${t}<br><small class="mut" style="font-weight:400">${sub}</small></span><span class="go">${ico('go')}</span></button>`;
  return h`<div class="page"><div class="ph"><h1>ตั้งค่า</h1></div><div class="cols"><div class="stackv"><section><div class="menu">${it('setrate', 'bolt', 'ราคาไฟ น้ำ ขยะ', 'ไฟหน่วยละ ' + F(s.e) + ' น้ำหน่วยละ ' + F(s.w))}${it('setbill', 'bill', 'หัวบิล ข้อความ และแบบบิล', s.head || 'ยังไม่ได้ใส่หัวบิล')}${it('setacct', 'wallet', 'บัญชีรับเงินและพร้อมเพย์', s.acct || s.pp ? 'ใส่ไว้แล้ว' : 'ยังไม่ได้ใส่')}${it('proppics', 'photo', 'รูปที่พัก', 'ใส่รูปตึกหรือบ้านในผังห้อง')}${own && it('users', 'user', 'คนที่ใช้เว็บนี้', 'ชวนแม่ หรือเอาคนออก')}</div></section></div>
<div class="stackv"><section class="card"><h3>หน้าจอ</h3><div class="seg" style="margin-top:12px;background:var(--pan2)">${[['auto', 'ตามเครื่อง'], ['light', 'สว่าง'], ['dark', 'มืด']].map(([k, t]) => h`<button data-act="theme" data-v="${k}" aria-pressed="${theme() === k ? 'true' : 'false'}">${t}</button>`)}</div></section>${own && S.auto && h`<section class="card"><h3>เปิดรอบใหม่เอง</h3><p class="mut" style="margin:4px 0 10px">วันที่ 1 ถ้าทุกห้องจ่ายครบ ระบบเปิดรอบให้ ถ้าไม่ครบต้องกดเอง</p><div class="seg" style="background:var(--pan2)">${[['1', 'เปิดใช้'], ['', 'ปิด']].map(([v, t]) => h`<button data-act="auto" data-v="${v}" aria-pressed="${String(S.auto.on === !!v)}">${t}</button>`)}</div></section>`}<section class="card"><h3>เก็บสำรองไว้ในเครื่อง</h3><p class="mut" style="margin:6px 0 12px">ไฟล์ข้อมูลห้อง บิล และการรับเงินทั้งหมด</p><button class="btn" data-act="backup">${ico('save')}บันทึกไฟล์สำรอง</button></section><section class="card"><h3>บัญชีของฉัน</h3><p class="mut" style="margin:6px 0 12px">เข้าใช้ในชื่อ ${S.me.n} (${S.me.u})</p><div class="g2"><button class="btn" data-act="passwd">เปลี่ยนรหัสผ่าน</button><button class="btn bad" data-act="logout">ออกจากระบบ</button></div></section><p class="mut sm">เวอร์ชัน ${window.__CFG.v} · ข้อมูลล่าสุด ${S.at ? thDate(S.at, 1) + ' ' + S.at.slice(11, 16) : '-'} <button class="lnk" data-act="sync" style="min-height:32px">อัปเดต</button></p></div></div></div>`;
}
function form(title, sub, fields, done, extra) {
  const d = sheet(h`${head(title, sub)}<form class="form">${fields.map(([k, t, v, o = {}]) => o.tog ? h`<label class="tog">${t}<input type="checkbox" name="${k}" ${raw(v ? 'checked' : '')}></label>` : h`<label class="fl"><span>${t}</span>${o.area ? h`<textarea name="${k}">${v == null ? '' : v}</textarea>` : h`<input name="${k}" value="${v == null ? '' : v}" ${raw(o.num ? 'inputmode="decimal"' : '')} type="${o.type || 'text'}" autocomplete="${o.ac || 'off'}">`}${o.s && h`<small>${o.s}</small>`}</label>`)}${extra}<div class="sh-f"><button class="btn pri big w">บันทึก</button></div></form>`), f = $('form', d);
  f.onsubmit = async e => { e.preventDefault(); const o = {}; fields.forEach(([k, , , p = {}]) => { o[k] = p.tog ? f[k].checked : f[k].value; }); if (await done(o, d, f) !== false) d.shut(); }; return d;
}
function setRate() { const s = S.s.set; form('ราคาไฟ น้ำ ขยะ', 'เริ่มใช้ตอนเปิดรอบหน้า ห้องที่ตั้งราคาเฉพาะไว้ไม่เปลี่ยน', [['e', 'ค่าไฟ หน่วยละกี่บาท', s.e, { num: 1 }], ['w', 'ค่าน้ำ หน่วยละกี่บาท', s.w, { num: 1 }], ['wminU', 'ใช้น้ำไม่ถึงกี่หน่วย ให้คิดขั้นต่ำ', s.wminU, { num: 1 }], ['wminB', 'ค่าน้ำขั้นต่ำ กี่บาท', s.wminB, { num: 1 }], ['trash', 'เก็บค่าขยะ', s.trash, { tog: 1 }]], o => run({ op: 'set', set: o })); }
const COLORS = ['น้ำเงิน', 'เขียว', 'ม่วง', 'ชมพู', 'แดง', 'เทา'];
function setBill() {
  const s = S.s.set; let look = S.look || 'new', color = COLORS.includes(s.color) ? s.color : COLORS[0];
  const d = form('หัวบิล ข้อความ และแบบบิล', '', [['head', 'หัวบิล', s.head], ['sub', 'บรรทัดใต้หัวบิล', s.sub, { s: 'เช่น เบอร์ติดต่อ' }], ['due', 'กำหนดชำระ', s.due, { s: 'ในบิลจะขึ้นว่า กำหนดชำระ ทุก... เช่น วันที่ 5 ของเดือน' }], ['foot', 'ข้อความท้ายบิล', s.foot, { area: 1 }]], async o => { if (!run({ op: 'set', set: { ...o, color } }, { toast: false })) return false; if (look !== S.look) { try { await api('look', { look }); S.look = look; useBase(S.base, { look }); } catch (e) { toast(e.message, { bad: 1 }); return false; } } toast('บันทึกแล้ว'); }, h`<div class="fl"><span>แบบบิล</span><div class="tiles">${[['new', 'แบบใหม่'], ['old', 'แบบเก่า']].map(([k, t]) => h`<button type="button" data-l="${k}" aria-pressed="${look === k ? 'true' : 'false'}">${t}</button>`)}</div></div><div class="fl"><span>สีบิล</span><div class="chips wrap">${COLORS.map(c => h`<button type="button" data-c="${c}" aria-pressed="${color === c ? 'true' : 'false'}">${c}</button>`)}</div></div><div class="fl"><span>ตัวอย่าง</span><div class="paper" id="pvw"><div class="ld">กำลังทำรูปบิล</div></div></div>`), f = $('form', d);
  let n = 0; const show = async () => { const my = ++n, b = curBills().find(x => C.needE(room(x)) && !C.waitsMeter(x, room(x))) || curBills()[0]; if (!b) return; try { const m = await (imgMod = imgMod || import(window.__CFG.bill)), im = await m.render({ ...C.billData(b, S.s, S.ix), title: f.head.value, sub: f.sub.value, due: f.due.value, footer: f.foot.value, color }, look); if (my === n && !d.dead) $('#pvw', d).innerHTML = `<img alt="ตัวอย่างบิล" src="${im.url}">`; } catch { if (!d.dead) $('#pvw', d).innerHTML = '<div class="ld">ทำรูปตัวอย่างไม่ได้</div>'; } };
  $$('[data-l]', d).forEach(b => { b.onclick = () => { look = b.dataset.l; $$('[data-l]', d).forEach(x => x.setAttribute('aria-pressed', x === b)); show(); }; }); $$('[data-c]', d).forEach(b => { b.onclick = () => { color = b.dataset.c; $$('[data-c]', d).forEach(x => x.setAttribute('aria-pressed', x === b)); show(); }; }); let t; f.oninput = () => { clearTimeout(t); t = setTimeout(show, 500); }; show();
}
function setAcct() {
  const s = S.s.set, own = S.me.role === 'owner';
  form('บัญชีรับเงินและพร้อมเพย์', 'ขึ้นในบิลทุกห้อง ยกเว้นที่พักที่ตั้งบัญชีเฉพาะไว้', [['acct', 'บัญชีรับเงิน', s.acct, { area: 1, s: 'เลขบัญชี ชื่อธนาคาร (ชื่อบัญชี)' }], ['pp', 'พร้อมเพย์', s.pp, { num: 1, s: 'ใช้ทำ QR ในบิล เบอร์มือถือหรือเลขบัตร' }]], o => run({ op: 'set', set: o }), own && h`<div class="fl"><span>บัญชีเฉพาะที่พัก</span><div class="menu">${S.s.props.map(p => h`<button type="button" data-act="propacct" data-v="${p.id}">${p.name}<span class="go">${p.acct || p.pp ? 'ตั้งไว้แล้ว' : 'ใช้บัญชีหลัก'}</span></button>`)}</div></div>`);
}
function propAcct(id) { const p = S.ix.prop[id]; form('บัญชีของ ' + p.name, 'เว้นว่างทั้งสองช่อง = ใช้บัญชีหลัก', [['acct', 'บัญชีรับเงิน', p.acct, { area: 1 }], ['pp', 'พร้อมเพย์', p.pp, { num: 1 }]], async o => { try { useBase(C.merge(S.base, await api('prop', { id, ...o }))); toast('บันทึกแล้ว'); } catch (e) { toast(e.message, { bad: 1 }); return false; } }); }
async function users() {
  const d = sheet(h`${head('คนที่ใช้เว็บนี้')}<div class="boot" style="min-height:160px">${ico('sync', 'spin')}</div>`); let l;
  const load = async () => { try { l = (await api('users')).list; if (!d.dead) draw(); } catch (e) { toast(e.message, { bad: 1 }); d.shut(); } };
  const draw = () => { d.paint(h`${head('คนที่ใช้เว็บนี้')}<ul class="rows">${l.map(u => h`<li><div class="m"><span class="t"><b>${u.n}</b><span>${u.u}${u.role === 'owner' ? ' · เจ้าของระบบ' : ''}</span></span></div>${u.u !== S.me.u && h`<button class="ib out" data-u="${u.u}" aria-label="เอา ${u.n} ออก">${ico('bin')}</button>`}</li>`)}</ul><div style="margin-top:18px"><button class="btn pri big w" data-inv>${ico('plus')}ชวนคนมาใช้</button></div>`); $('[data-inv]', d).onclick = invite; $$('[data-u]', d).forEach(b => { b.onclick = async () => { const u = l.find(x => x.u === b.dataset.u); if (!await ask('เอา ' + u.n + ' ออกไหม', 'จะเข้าเว็บนี้ไม่ได้อีก ข้อมูลบิลไม่หาย', 'เอาออก', { bad: 1, no: 'ไม่เอาออก' })) return; try { await api('deluser', { u: u.u }); load(); } catch (e) { toast(e.message, { bad: 1 }); } }; }); };
  const invite = async () => { try { const { code } = await api('invite'), link = location.origin + '/?openExternalBrowser=1#join=' + code; d.paint(h`${head('ชวนคนมาใช้')}<div class="form"><p>ส่งลิงก์นี้ให้คนที่จะใช้ เปิดแล้วตั้งชื่อกับรหัสผ่านเอง ใช้ได้ครั้งเดียว ภายใน 7 วัน</p><p class="card" style="overflow-wrap:anywhere">${link}</p><button class="btn pri big w" data-s>ส่งลิงก์</button><button class="btn w" data-act="shut">เสร็จแล้ว</button></div>`); $('[data-s]', d).onclick = async () => { const text = 'เว็บห้องเช่า เปิดแล้วตั้งชื่อผู้ใช้กับรหัสผ่านของตัวเอง'; if (navigator.share) { try { await navigator.share({ text, url: link }); } catch { } } else { await navigator.clipboard.writeText(link); toast('คัดลอกลิงก์แล้ว'); } }; } catch (e) { toast(e.message, { bad: 1 }); } };
  load();
}
function passwd() {
  form('เปลี่ยนรหัสผ่าน', '', [['old', 'รหัสเดิม', '', { type: 'password', ac: 'current-password' }], ['nw', 'รหัสใหม่', '', { type: 'password', ac: 'new-password', s: 'อย่างน้อย 8 ตัว' }]], async o => { if (o.nw.length < 8) { toast('รหัสผ่านต้องยาวอย่างน้อย 8 ตัว', { bad: 1 }); return false; } try { await api('passwd', { old: await derive(S.me.u, o.old), k: await derive(S.me.u, o.nw) }); toast('เปลี่ยนรหัสผ่านแล้ว'); } catch (e) { toast(e.message, { bad: 1 }); return false; } });
}

// ---------- เมนู ค้นหา ----------
function menu() { const d = sheet(h`${head(S.me.n)}<nav class="menu">${NAV.map(([k, t, i]) => h`<a href="#${k}" data-act="shutgo">${ico(i)}${t}<span class="go">${ico('go')}</span></a>`)}<button data-act="open">${ico('round')}เปิดรอบใหม่<span class="go">${ico('go')}</span></button><button data-act="sync">${ico('sync')}อัปเดตข้อมูล</button></nav>`); void d; }
function find() {
  const list = q => { const x = S.s.rooms.filter(r => (r.name + ' ' + r.ten + ' ' + r.tel).toLowerCase().includes(q.toLowerCase())); return x.length ? h`<ul class="rows">${x.map(r => { const b = C.latest(S.ix, r.id), t = b ? stText(b) : ['', 'ยังไม่มีบิล']; return h`<li><button class="m" data-act="${b ? 'bill' : 'room'}" data-v="${b ? b.id : r.id}"><span class="t"><b>${r.name}</b><span class="${t[0]}">${t[1]}</span></span><span class="v n">${b ? F(b.left > 0 ? b.left : b.total) : ''}</span></button></li>`; })}</ul>` : h`<div class="none"><h2>ไม่พบห้องนี้</h2></div>`; };
  const d = sheet(h`${head('ค้นหาห้อง')}<label class="find">${ico('find')}<input id="fq" placeholder="ชื่อห้อง ผู้เช่า หรือเบอร์" autocomplete="off" aria-label="ค้นหาห้อง" autofocus></label><div id="fl" style="margin-top:8px">${list('')}</div>`, { cls: 'full' }); const i = $('#fq', d); i.oninput = () => { $('#fl', d).innerHTML = String(list(i.value.trim())); }; i.focus();
}

// ---------- เข้าสู่ระบบ ----------
async function derive(u, p) { const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(p), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('rent-web-1|' + u.trim().toLowerCase()), iterations: 210000 }, k, 256); return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
let gateScene = () => { };
function gate(code) {
  openSheets.slice().forEach(d => d.shut()); S.me = null; const join = code != null;
  root().innerHTML = h`<div class="gate"><section class="sky"><div class="orb"></div><div id="scene"></div></section><div class="soil"></div><form id="g"><h1>${BRAND}</h1><p class="mut">${join ? 'ตั้งชื่อผู้ใช้และรหัสผ่านของคุณ' : 'จดมิเตอร์ ส่งบิล รับเงิน'}</p>${join && h`<label class="fl"><span>รหัสเชิญ</span><input name="code" autocapitalize="characters" autocomplete="off" value="${code}" required></label><label class="fl"><span>ชื่อที่ให้เรียก</span><input name="n" autocomplete="off" required></label>`}<label class="fl"><span>ชื่อผู้ใช้</span><input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required>${join && h`<small>ตัวอังกฤษหรือตัวเลข 3 ตัวขึ้นไป</small>`}</label><label class="fl"><span>รหัสผ่าน</span><input name="password" type="password" autocomplete="${join ? 'new-password' : 'current-password'}" required>${join && h`<small>อย่างน้อย 8 ตัว</small>`}</label><p class="out" id="gerr" role="alert"></p><button class="btn pri big w">${join ? 'เริ่มใช้งาน' : 'เข้าสู่ระบบ'}</button><button type="button" class="btn w" data-act="${join ? 'tologin' : 'tojoin'}">${join ? 'มีชื่อผู้ใช้แล้ว' : 'ใช้ครั้งแรก มีรหัสเชิญ'}</button></form></div>`.s;
  const P = [['a', 'แถวหนึ่ง', 6, 'ห้อง'], ['b', 'บ้าน', 3, 'บ้าน'], ['c', 'ตึก', 1, 'ตึก'], ['d', 'แถวสอง', 4, 'ห้อง'], ['e', 'ร้าน', 2, 'บ้าน']], rs = []; P.forEach(([id, , n, t]) => { for (let i = 0; i < n; i++) rs.push({ id: id + i, prop: id, name: t + (i + 1) }); }); gateScene = () => { const el = $('.gate #scene'); if (!el) return; el.innerHTML = scene(P.map(([id, name]) => ({ id, name })), rs, new Set(rs.filter((_, i) => i % 3).map(r => r.id)), Math.max(320, Math.round(el.clientWidth || innerWidth))); el.setAttribute('aria-hidden', 'true'); el.inert = true; }; gateScene();
  $('#g').onsubmit = async e => {
    e.preventDefault(); const f = e.target, er = $('#gerr'), bt = $('.btn.pri', f), u = f.username.value.trim().toLowerCase(), p = f.password.value; er.textContent = '';
    if (join && !/^[a-z0-9._-]{3,20}$/.test(u)) return void (er.textContent = 'ชื่อผู้ใช้ใช้ตัวอังกฤษหรือตัวเลข 3 ถึง 20 ตัว'); if (join && p.length < 8) return void (er.textContent = 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัว');
    bt.disabled = true; const t = bt.textContent; bt.textContent = 'กำลังเข้า';
    try { const k = await derive(u, p), r = await api(join ? 'join' : 'login', join ? { u, k, code: f.code.value.trim(), n: f.n.value.trim() } : { u, k }); S.me = r.me; if (join || location.search) history.replaceState(null, '', '/#home'); start(); } catch (x) { er.textContent = x.message; bt.disabled = false; bt.textContent = t; }
  };
}

// ---------- ปุ่มทั้งหมด ----------
const go = p => { location.hash = '#' + p; };
const shutAll = () => openSheets.slice().forEach(d => d.shut());
const A = {
  shut: (v, e) => { const d = e.closest('dialog'); d && d.shut(); }, go: v => go(v), shutgo: () => shutAll(), goshut: v => { shutAll(); go(v); },
  scope: v => { S.scope = v; store.set('scope', v); paint(true); }, ym: v => { S.ym = v; paint(true); }, menu, find, payany: payAny, open: openRound,
  sync: async () => { toast('กำลังอัปเดต'); flush(); try { await pull(true); toast('ข้อมูลล่าสุดแล้ว'); } catch (e) { toast(e.message, { bad: 1 }); } },
  mall: v => { mAll = !!v; paint(); }, mprev: (v, e) => prevSheet(v, e.dataset.k), gometer: v => { shutAll(); mShow = null; mAll = !C.waitsMeter(S.ix.bill[v], room(S.ix.bill[v])); if (S.page === 'meter') paint(); else go('meter'); setTimeout(() => { const c = $('#mt-' + CSS.escape(v)); if (c) { c.scrollIntoView({ block: 'center' }); const i = $$('input', c).find(x => !x.value) || $('input', c); i && i.focus(); } }, 120); },
  btab: v => { bTab = v; pick = null; if (S.arg) go('bills'); else paint(); }, noprop: () => go('bills'), bill: v => billSheet(v), pay: v => paySheet(v), send1: v => sendRun([v], true), sendrun: () => { const l = sendList().map(b => b.id); if (l.length) sendRun(l); else toast('ไม่มีบิลที่ต้องส่ง'); }, nag, editbill: editBill,
  unsent: async v => { if (await ask('กลับเป็นยังไม่ได้ส่งไหม', '', 'ใช่')) run({ op: 'unsent', bill: v }); },
  unpay: async v => { const p = S.s.pays.find(x => x.id === v); if (await ask('ลบรายการนี้ไหม', p.amt > 0 ? 'รับเงิน ' + F(p.amt) + ' บาท วันที่ ' + thDate(p.d) : 'ยกยอดไปเดือนหน้า', 'ลบ', { bad: 1, no: 'ไม่ลบ' })) run({ op: 'unpay', pid: v }); },
  pick: () => { pick = new Set(); if (bTab !== 'due' && !S.arg) bTab = 'due'; paint(true); }, unpick: () => { pick = null; paint(true); }, pickgo: () => { shutAll(); pick = new Set(); bTab = 'due'; if (S.page === 'bills' && !S.arg) paint(); else go('bills'); },
  tick: v => { if (pick.has(v)) pick.delete(v); else pick.add(v); paint(true); },
  paypick: async () => { const l = [...pick].map(i => S.ix.bill[i]).filter(b => b && b.left > 0), t = C.totals(l).left; if (!await ask('รับครบ ' + l.length + ' ห้อง ใช่ไหม', h`<div class="list"><dl>${l.map(b => h`<div class="kv"><dt>${room(b).name}</dt><dd class="n">${F(b.left)}</dd></div>`)}</dl></div><div class="kv sum"><dt>รวม</dt><dd class="n">${F(t)}</dd></div>`, 'รับครบ')) return; let n = 0; l.forEach(b => { try { act({ op: 'pay', bill: b.id, pid: uid(), amt: b.left, d: clock().d }, true); n++; } catch (e) { toast(e.message, { bad: 1 }); } }); pick = null; paint(true); toast('รับเงินแล้ว ' + n + ' ห้อง ' + F(t) + ' บาท'); },
  paypart: v => paySheet(v, true), fullpay: v => { const b = S.ix.bill[v], pid = uid(); run({ op: 'pay', bill: v, pid, amt: b.left, d: clock().d }, { msg: room(b).name + ' รับครบ ' + F(b.left) + ' บาท', undo: { op: 'unpay', pid } }); },
  gov: v => gov(v), ungov: v => setE(v, C.METER), owe: v => oweSheet(v), oweall: oweAll, entry: v => sendDoc(C.entryData(S.s.cons.find(c => c.id === v), S.s, S.ix), 'ใบรับเงินแรกเข้า'),
  deferall: async () => { const l = C.blockers(S.s, S.ix).money; if (!await ask('ยกยอดทั้ง ' + l.length + ' ห้องไหม', 'ยังไม่ได้รับเงินเลย รวม ' + F(C.totals(l).left) + ' บาท จะไปอยู่ในบิลรอบใหม่', 'ยกยอดทั้งหมด')) return; l.forEach(b => { try { act({ op: 'defer', bill: b.id, pid: uid() }, true); } catch (e) { toast(e.message, { bad: 1 }); } }); refresh('act'); },
  opengo: v => { if (run({ op: 'open', ym: v })) { shutAll(); S.ym = null; mShow = null; bTab = null; go('home'); paint(); scrollTo(0, 0); } },
  room: v => roomSheet(v), editroom: v => roomForm(v), addroom: () => roomForm(), movein: v => conForm(v), addbill: v => run({ op: 'addbill', room: v }),
  settle, con: v => conForm(v), oldcon: v => oldCon(v), settledoc: v => sendDoc(C.settleData(S.s.cons.find(c => c.id === v), S.s, S.ix), 'สรุปย้ายออก'), receipt, seepic: v => seePic(v), addpic: (v, e) => addPic(e.dataset.k, v), proppics: propPics,
  mpic: (v, e) => { const k = e.dataset.k, p = picsOf(k, v)[0], again = () => { const c = $('#mt-' + CSS.escape(v)); if (c) { const b = $(`.cam[data-k="${k}"]`, c); if (b) { b.classList.add('has'); b.innerHTML = String(ico('photo')); } } }; if (p) seePic(p.id); else addPic(k, v, again); },
  undopay: (v, e) => { const d = e.closest('dialog'); if (run({ op: 'unpay', pid: v }, { msg: 'เลิกทำแล้ว' })) d.shut(); }, golate: () => { bTab = 'due'; go('bills'); },
  yr: v => { yr = v; paint(true); }, csv, rec: v => recForm(v), recpay: v => recPay(v), addexp: expForm, eym: v => { eYm = C.ymAdd(eYm, +v); paint(true); }, delexp: async v => { const e = S.s.exps.find(x => x.id === v); if (await ask('ลบรายจ่ายนี้ไหม', e.cat + ' ' + F(e.amt) + ' บาท', 'ลบ', { bad: 1, no: 'ไม่ลบ' })) run({ op: 'unexp', eid: v }); },
  auto: async v => { try { const r = await api('auto', { on: !!v }); useBase(S.base, { auto: { ...S.auto, on: r.on } }); paint(true); toast(r.on ? 'เปิดใช้แล้ว' : 'ปิดแล้ว'); } catch (e) { toast(e.message, { bad: 1 }); } },
  theme: v => { store.set('theme', v); applyTheme(); paint(true); }, setrate: setRate, setbill: setBill, setacct: setAcct, propacct: propAcct, users, passwd,
  backup: () => save('ห้องเช่า-สำรอง-' + clock().d + '.json', JSON.stringify({ at: clock().at, props: S.s.props.map(p => ({ id: p.id, name: p.name })), rooms: S.s.rooms, bills: S.s.bills, pays: S.s.pays, exps: S.s.exps, cons: S.s.cons, recs: S.s.recs }, null, 1), 'application/json'),
  logout: async () => { if (S.q.length) return toast('ยังมีรายการรอส่ง ' + S.q.length + ' รายการ ต่อเน็ตก่อนแล้วค่อยออก', { bad: 1 }); if (!await ask('ออกจากระบบไหม', '', 'ออก')) return; try { await api('logout'); } catch { } forget(); gate(); },
  tojoin: () => gate(''), tologin: () => gate(),
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const f = A[b.dataset.act]; if (f) { if (b.tagName !== 'A') e.preventDefault(); f(b.dataset.v, b); } });
document.addEventListener('input', e => { if (e.target.matches('.mf input')) mInput(e.target); });
document.addEventListener('focusin', e => { if (e.target.matches('.mf input')) e.target.select(); });
document.addEventListener('focusout', e => { const i = e.target; if (i.matches && i.matches('.mf input')) { const c = i.closest('.mt'); setTimeout(() => { if (c.isConnected && !c.contains(document.activeElement)) mSave(c); }, 0); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('.mf input')) { e.preventDefault(); mNext(e.target); } });
let rw; addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => { if (!S.me) gateScene(); else if (S.s && S.page === 'home') after(); }, 150); });

function route() {
  const x = decodeURIComponent(location.hash.slice(1)); if (x.startsWith('join=')) { if (!S.me) return gate(x.slice(5)); history.replaceState(null, '', '#home'); }
  if (!S.me) return; const [p, a] = (x.startsWith('join=') ? 'home' : x).split('/'), was = S.page; S.page = PAGES[p] ? p : 'home'; S.arg = a || ''; shutAll();
  if (S.page === 'meter' && was !== 'meter') { mShow = null; mAll = false; } if (S.page !== 'bills') pick = null; paint(); scrollTo(0, 0);
}
addEventListener('hashchange', route);
async function start() {
  if (S.s) { route(); flush(); pull(true).catch(() => { }); return; }
  root().innerHTML = h`<div class="boot">${ico('sync', 'spin')}<p>กำลังเปิดข้อมูลห้องเช่า</p></div>`.s;
  try { await pull(true); route(); } catch (e) { if (!e.gate) root().innerHTML = h`<div class="boot"><p>${e.message}</p><button class="btn pri" data-act="reload">ลองใหม่</button></div>`.s; }
}
// หมดอายุหรือถูกเอาออก: ลบข้อมูลในเครื่อง แต่เก็บคิวที่ยังไม่ได้ส่งไว้
wire(refresh, () => { store.del('snap'); S.base = S.s = S.ix = null; if (S.me || !$('#g')) gate(); });
applyTheme();
if (boot()) start(); else if (location.hash.startsWith('#join=')) route(); else if (window.__MOCK) { S.me = { u: 'demo', n: 'ทดสอบ', role: 'owner' }; start(); } else api('me').then(r => { S.me = r.me; start(); }).catch(e => { if (!e.gate) root().innerHTML = h`<div class="boot"><p>${e.message}</p><button class="btn pri" data-act="reload">ลองใหม่</button></div>`.s; });
A.reload = () => location.reload();
if ('serviceWorker' in navigator && !window.__MOCK) navigator.serviceWorker.register('/sw.js').catch(() => { });
