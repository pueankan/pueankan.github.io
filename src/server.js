// หลังบ้านของเว็บห้องเช่า ทำงานบน Google Apps Script ที่ผูกอยู่กับชีตห้องเช่า
import * as C from './core.js';

// แท็บในชีต อ้างด้วยเลขแท็บ เปลี่ยนชื่อแท็บได้ไม่พัง
const TAB = { set: 1002, props: 1003, rooms: 1004, bills: 1005, pays: 967952866, exps: 1008 };
const LOG = 'เว็บ_ประวัติ';
// แท็บที่เว็บนี้สร้างเอง แอปเดิมไม่รู้จักและไม่ยุ่ง
const OWN = { cons: 'เว็บ_สัญญา', pics: 'เว็บ_รูป', recs: 'เว็บ_รายจ่ายประจำ' };
// [ชื่อช่องในชีต, ชนิด] n=ตัวเลข s=ข้อความ d=วันที่ t=วันเวลา m=เดือน
const MAP = {
  bills: { id: ['ReadingID', 's'], room: ['RoomID', 's'], ym: ['เดือน', 'm'], e0: ['ไฟครั้งก่อน', 'n'], e1: ['ไฟครั้งนี้', 'n'], w0: ['น้ำครั้งก่อน', 'n'], w1: ['น้ำครั้งนี้', 'n'], carry: ['ค้างยกมา', 'z'], disc: ['ส่วนลด', 'z'], note: ['หมายเหตุ', 's'], rent: ['ค่าเช่า', 'z'], er: ['อัตราไฟ', 'z'], eu: ['หน่วยไฟ', 'z'], ec: ['ค่าไฟ', 'z'], wr: ['อัตราน้ำ', 'z'], wu: ['หน่วยน้ำ', 'z'], wc: ['ค่าน้ำ', 'z'], tr: ['ค่าขยะ', 'z'], total: ['รวม', 'z'], paid: ['รับแล้ว', 'z'], paidAt: ['วันที่รับเงิน', 'd'], left: ['คงเหลือ', 'z'], sentAt: ['ส่งบิลเมื่อ', 't'], sentTot: ['ยอดตอนส่ง', 'n'] },
  rooms: { id: ['RoomID', 's'], name: ['ชื่อห้อง', 's'], prop: ['PropertyID', 's'], addr: ['ที่อยู่', 's'], rent: ['ค่าเช่า', 'z'], dep: ['เงินประกัน', 'z'], trash: ['ค่าขยะ', 'z'], em: ['แบบค่าไฟ', 's'], ef: ['ค่าไฟเหมา', 'z'], wm: ['แบบค่าน้ำ', 's'], wf: ['ค่าน้ำเหมา', 'z'], wmin: ['น้ำขั้นต่ำ', 'คิด|ไม่คิด'], st: ['สถานะ', 's'], ten: ['ผู้เช่า', 's'], tel: ['เบอร์โทร', 's'], note: ['หมายเหตุ', 's'], er: ['อัตราไฟพิเศษ', 'n'], wr: ['อัตราน้ำพิเศษ', 'n'], vac: ['ว่างตั้งแต่', 'd'], own: ['เจ้าของ', 's'] },
  props: { id: ['PropertyID', 's'], name: ['ชื่อที่พัก', 's'], acct: ['บัญชีรับเงินเฉพาะ', 's'], pp: ['พร้อมเพย์เฉพาะ', 's'] },
  pays: { id: ['PaymentID', 's'], bill: ['ReadingID', 's'], d: ['วันที่', 'd'], amt: ['จำนวน', 'z'], note: ['หมายเหตุ', 's'], at: ['บันทึกเมื่อ', 't'] },
  exps: { id: ['ExpenseID', 's'], d: ['วันที่', 'd'], cat: ['หมวด', 's'], prop: ['PropertyID', 's'], amt: ['จำนวน', 'z'], note: ['หมายเหตุ', 's'], at: ['บันทึกเมื่อ', 't'] },
  cons: { id: ['รหัส', 's'], room: ['RoomID', 's'], ten: ['ผู้เช่า', 's'], tel: ['เบอร์โทร', 's'], start: ['วันเข้าอยู่', 'd'], end: ['วันหมดสัญญา', 'd'], dep: ['เงินประกัน', 'z'], note: ['หมายเหตุ', 's'], out: ['วันย้ายออก', 'd'], bill: ['บิลสุดท้าย', 's'], e0: ['ไฟก่อนออก', 'n'], e1: ['ไฟวันออก', 'n'], ec: ['ค่าไฟช่วงสุดท้าย', 'z'], w0: ['น้ำก่อนออก', 'n'], w1: ['น้ำวันออก', 'n'], wc: ['ค่าน้ำช่วงสุดท้าย', 'z'], rent: ['ค่าเช่าช่วงสุดท้าย', 'z'], dmg: ['ค่าเสียหาย', 'z'], dmgNote: ['เสียหายอะไร', 's'], owe: ['บิลค้าง', 'z'], toBill: ['หักเข้าบิล', 'z'], kept: ['หักไว้นอกบิล', 'z'], back: ['คืนประกัน', 'z'], got: ['เก็บส่วนที่ขาดแล้ว', 'ใช่|ไม่'], pid: ['PaymentID', 's'], at: ['บันทึกเมื่อ', 't'], first: ['ค่าเช่าแรกเข้า', 'z'], firstYm: ['ค่าเช่าแรกเข้าของเดือน', 's'], se: ['ไฟวันเข้า', 'n'], sw: ['น้ำวันเข้า', 'n'], prev: ['บิลคนก่อน', 's'], cut: ['ตัดค่าเช่าเดือนที่ไม่ได้อยู่', 'z'] },
  recs: { id: ['รหัส', 's'], cat: ['หมวด', 's'], prop: ['PropertyID', 's'], amt: ['จำนวน', 'z'], day: ['ทุกวันที่', 'z'], note: ['หมายเหตุ', 's'], fixed: ['ยอดเท่าเดิม', 'ใช่|ไม่'], from: ['เริ่มเดือน', 's'], skip: ['เดือนที่ข้าม', 's'], at: ['บันทึกเมื่อ', 't'] },
  pics: { id: ['รหัสรูป', 's'], kind: ['ชนิด', 's'], ref: ['ของรายการ', 's'], at: ['บันทึกเมื่อ', 't'] },
  set: { id: ['ID', 's'], e: ['ค่าไฟต่อหน่วย', 'z'], w: ['ค่าน้ำต่อหน่วย', 'z'], wminU: ['น้ำขั้นต่ำหน่วย', 'z'], wminB: ['ค่าน้ำขั้นต่ำ', 'z'], trash: ['เก็บค่าขยะ', 'เก็บ|ไม่เก็บ'], head: ['หัวบิล', 's'], sub: ['บรรทัดรองหัวบิล', 's'], foot: ['ข้อความท้ายบิล', 's'], due: ['กำหนดชำระ', 's'], acct: ['บัญชีรับเงิน', 's'], pp: ['พร้อมเพย์', 's'], color: ['สีบิล', 's'] },
};
const TEXT_SAFE = { bills: ['id', 'room'], rooms: ['id', 'tel'], pays: ['id', 'bill'], exps: ['id'], props: ['pp', 'acct'], cons: ['id', 'room', 'tel', 'bill', 'pid', 'firstYm', 'prev'], pics: ['id', 'kind', 'ref'], recs: ['id', 'from', 'skip'], set: ['pp', 'acct'] };
const CATS = ['ค่าซ่อมแซม', 'ค่าไฟหลวง', 'ค่าน้ำหลวง', 'ค่าแรงช่าง/คนงาน', 'ภาษีและค่าธรรมเนียม', 'ซื้อของใช้/อุปกรณ์', 'อื่นๆ'];

let ss, tz;
const props = () => PropertiesService.getScriptProperties();
const bad = (m, code) => { const e = new Error(m); e.user = 1; if (code) e.code = code; return e; };
const day = (v, f) => Utilities.formatDate(v, tz, f);
const isDate = v => Object.prototype.toString.call(v) === '[object Date]';

// ---------- อ่านและเขียนชีต ----------
function read(v, t) {
  if (t === 'n' || t === 'z') { if (v === '' || v == null) return t === 'z' ? 0 : null; const n = typeof v === 'number' ? v : Number(String(v).replace(/,/g, '')); return isFinite(n) ? n : t === 'z' ? 0 : null; }
  if (t === 'd' || t === 't' || t === 'm') {
    if (v === '' || v == null) return '';
    const f = t === 'm' ? 'yyyy-MM' : t === 'd' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm:ss';
    if (isDate(v)) return day(v, f);
    const s = String(v).trim(), a = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s*(.*)$/.exec(s), iso = a ? a[3] + '-' + C.pad(a[2]) + '-' + C.pad(a[1]) + (a[4] ? ' ' + a[4] : '') : s.replace('T', ' ');
    return iso.slice(0, f.length);
  }
  if (t.indexOf('|') > 0) return String(v).trim() === t.split('|')[0];
  return String(v == null ? '' : v).trim();
}
function write(v, t) {
  if (t === 'n') return v == null ? '' : v;
  if (t === 'z') return v || 0;
  if (t === 'd') return v ? Utilities.parseDate(v, tz, 'yyyy-MM-dd') : '';
  if (t === 't') return v ? Utilities.parseDate(v, tz, 'yyyy-MM-dd HH:mm:ss') : '';
  if (t === 'm') return Utilities.parseDate(v + '-01', tz, 'yyyy-MM-dd');
  if (t.indexOf('|') > 0) return t.split('|')[v ? 0 : 1];
  return v == null ? '' : String(v).replace(/^=+/, ''); // กันข้อความกลายเป็นสูตร
}
// ข้อความที่หน้าตาเหมือนตัวเลขหรือวันที่ ต้องบอกชีตว่าเป็นข้อความ ไม่งั้นชีตแปลงเอง เช่น 7/45 กลายเป็นวันที่
const asText = (k, f, v) => (TEXT_SAFE[k] || []).includes(f) || (MAP[k][f][1] === 's' && /^[\d\s.,:\/+-]+$/.test(v || ''));
function open() { ss = ss || SpreadsheetApp.getActive(); tz = tz || ss.getSpreadsheetTimeZone(); return ss; }
function sheetOf(k) { const s = open().getSheets().find(x => x.getSheetId() === TAB[k]); if (!s) throw new Error('ไม่พบแท็บ ' + k); return s; }
function table(k) {
  if (OWN[k] && !open().getSheetByName(OWN[k])) return { k, sh: null, rows: [], at: {} };
  const sh = OWN[k] ? ss.getSheetByName(OWN[k]) : sheetOf(k), raw = sh.getDataRange().getValues(), head = raw[0].map(x => String(x).trim()), m = MAP[k], col = {}, rows = [], at = {};
  Object.keys(m).forEach(f => { const i = head.indexOf(m[f][0]); if (i >= 0) col[f] = i; });
  if (col.id == null && k !== 'set') throw new Error('แท็บ ' + k + ' ไม่มีช่อง ' + m.id[0]);
  for (let r = 1; r < raw.length; r++) {
    if (k !== 'set' && String(raw[r][col.id]).trim() === '') continue;
    const o = {}; Object.keys(m).forEach(f => { o[f] = col[f] == null ? read('', m[f][1]) : read(raw[r][col[f]], m[f][1]); });
    rows.push(o); at[o.id] = r + 1;
    if (k === 'set') break;
  }
  return { k, sh, head, col, rows, at, width: head.length, last: raw.length };
}
function load() {
  const t = {}; Object.keys(TAB).concat(Object.keys(OWN)).forEach(k => { t[k] = table(k); });
  return { t, s: { set: t.set.rows[0] || {}, props: t.props.rows, rooms: t.rooms.rows, bills: t.bills.rows, pays: t.pays.rows, exps: t.exps.rows, cons: t.cons.rows, pics: t.pics.rows, recs: t.recs.rows } };
}
// เขียนเฉพาะช่องที่เปลี่ยน ช่องอื่นที่แอปเดิมใช้อยู่ไม่ถูกแตะ
// แท็บของเว็บที่สร้างไว้ก่อนมีช่องใหม่ เติมหัวช่องที่ขาดให้
function grow(tb) {
  if (!OWN[tb.k] || !tb.sh) return; const miss = Object.keys(MAP[tb.k]).filter(f => tb.col[f] == null); if (!miss.length) return;
  tb.sh.getRange(1, tb.width + 1, 1, miss.length).setValues([miss.map(f => MAP[tb.k][f][0])]); miss.forEach((f, i) => { tb.col[f] = tb.width + i; }); tb.width += miss.length;
}
function patch(tb, old, now, row) {
  grow(tb);
  const cells = Object.keys(MAP[tb.k]).filter(f => tb.col[f] != null && old[f] !== now[f]).map(f => ({ f, c: tb.col[f], v: write(now[f], MAP[tb.k][f][1]) })).sort((a, b) => a.c - b.c);
  for (let i = 0; i < cells.length;) {
    let j = i; while (j + 1 < cells.length && cells[j + 1].c === cells[j].c + 1) j++;
    const seg = cells.slice(i, j + 1), rg = tb.sh.getRange(row, seg[0].c + 1, 1, seg.length);
    seg.forEach(x => { if (asText(tb.k, x.f, x.v)) tb.sh.getRange(row, x.c + 1).setNumberFormat('@'); });
    rg.setValues([seg.map(x => x.v)]);
    i = j + 1;
  }
}
function append(tb, list) {
  if (!list.length) return;
  if (!tb.sh) { // แท็บของเว็บ สร้างตอนใช้ครั้งแรก
    const f = Object.keys(MAP[tb.k]); tb.sh = open().insertSheet(OWN[tb.k], ss.getSheets().length); tb.sh.getRange(1, 1, 1, f.length).setValues([f.map(x => MAP[tb.k][x][0])]); tb.sh.setFrozenRows(1);
    tb.col = {}; f.forEach((x, i) => { tb.col[x] = i; }); tb.width = f.length; tb.last = 1;
  }
  grow(tb);
  const m = MAP[tb.k], start = tb.last + 1, need = start + list.length - 1;
  if (tb.sh.getMaxRows() < need) tb.sh.insertRowsAfter(tb.sh.getMaxRows(), need - tb.sh.getMaxRows());
  const rg = tb.sh.getRange(start, 1, list.length, tb.width);
  if (tb.last > 1) tb.sh.getRange(tb.last, 1, 1, tb.width).copyTo(rg, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  Object.keys(m).forEach(f => {
    if (tb.col[f] == null) return; const c = tb.sh.getRange(start, tb.col[f] + 1, list.length, 1), t = m[f][1];
    if (list.some(o => asText(tb.k, f, o[f]))) c.setNumberFormat('@');
    else if (t === 'd' || t === 'm') c.setNumberFormat('dd/mm/yyyy');
    else if (t === 't') c.setNumberFormat('dd/mm/yyyy hh:mm:ss');
  });
  rg.setValues(list.map(o => { const a = new Array(tb.width).fill(''); Object.keys(m).forEach(f => { if (tb.col[f] != null) a[tb.col[f]] = write(o[f], m[f][1]); }); return a; }));
  list.forEach((o, i) => { tb.at[o.id] = start + i; }); tb.last += list.length;
}
function save(t, before, after, touched, gone) {
  ['rooms', 'bills', 'pays', 'exps', 'props', 'cons', 'pics', 'recs'].forEach(k => {
    const ids = touched[k]; if (!ids || !ids.size) return;
    const was = new Map(before[k].map(x => [x.id, x])), cur = new Map(after[k].map(x => [x.id, x])), fresh = [];
    ids.forEach(id => { const n = cur.get(id); if (!n) return; if (was.has(id)) patch(t[k], was.get(id), n, t[k].at[id]); else fresh.push(n); });
    append(t[k], fresh);
  });
  ['pays', 'exps', 'cons', 'pics', 'recs'].forEach(k => { [...(gone[k] || [])].filter(id => t[k].at[id]).map(id => t[k].at[id]).sort((a, b) => b - a).forEach(r => t[k].sh.deleteRow(r)); });
  if (before.set !== after.set) patch(t.set, before.set, after.set, 2);
}
function history(list) {
  if (!list.length) return;
  let sh = open().getSheetByName(LOG);
  if (!sh) { sh = ss.insertSheet(LOG, ss.getSheets().length); sh.getRange(1, 1, 1, 5).setValues([['เวลา', 'ใคร', 'ทำอะไร', 'ห้อง', 'รายละเอียด']]); sh.setFrozenRows(1); sh.hideSheet(); }
  sh.getRange(sh.getLastRow() + 1, 1, list.length, 5).setValues(list);
}

// ---------- ผู้ใช้และการเข้าระบบ ----------
const hash = s => Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)).replace(/=+$/, '');
const rnd = () => (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
const getJ = k => { const v = props().getProperty(k); return v ? JSON.parse(v) : null; };
const setJ = (k, v) => props().setProperty(k, JSON.stringify(v));
const cleanU = u => String(u || '').trim().toLowerCase();
const DAY = 864e5, KEEP = 400;
function session(u) {
  const tok = rnd(), all = props().getProperties(), now = Date.now();
  Object.keys(all).forEach(k => { if (k.indexOf('s:') === 0 && now - JSON.parse(all[k]).t > KEEP * DAY) props().deleteProperty(k); });
  setJ('s:' + hash(tok), { u, t: now });
  return tok;
}
function who(tok) {
  if (!tok) throw bad('unauthorized');
  const k = 's:' + hash(String(tok)), s = getJ(k), u = s && getJ('u:' + s.u);
  if (!u || Date.now() - s.t > KEEP * DAY) throw bad('unauthorized');
  if (Date.now() - s.t > 7 * DAY) setJ(k, { ...s, t: Date.now() });
  return { u: s.u, n: u.n, role: u.role, key: k };
}
function guard(id) { const c = CacheService.getScriptCache(), k = 'f:' + id, n = +(c.get(k) || 0); if (n >= 8) throw bad('ใส่ผิดหลายครั้ง รอ 15 นาทีแล้วลองใหม่'); return ok => { if (ok) c.remove(k); else c.put(k, String(n + 1), 900); }; }
function newCode(role, by, days) {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, rnd());
  let c = ''; for (let i = 0; i < 10; i++) c += A[(b[i] + 256) % A.length];
  setJ('i:' + hash(c), { role, by, x: Date.now() + days * DAY });
  return c.slice(0, 5) + '-' + c.slice(5);
}
const okKey = k => typeof k === 'string' && k.length >= 40 && k.length <= 200;
const auth = {
  join(d) {
    const u = cleanU(d.u), c = String(d.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), mark = guard('join'), inv = getJ('i:' + hash(c));
    if (!inv || inv.x < Date.now()) { mark(false); throw bad('รหัสเชิญไม่ถูกต้องหรือหมดอายุ'); }
    if (!/^[a-z0-9._-]{3,20}$/.test(u)) throw bad('ชื่อผู้ใช้ใช้ตัวอังกฤษหรือตัวเลข 3 ถึง 20 ตัว');
    if (getJ('u:' + u)) throw bad('มีคนใช้ชื่อนี้แล้ว');
    if (!okKey(d.k)) throw bad('รหัสผ่านไม่ถูกต้อง');
    const n = String(d.n || '').trim().slice(0, 40); if (!n) throw bad('ใส่ชื่อที่ให้เรียก');
    const salt = rnd(); mark(true);
    setJ('u:' + u, { n, role: inv.role, salt, h: hash(salt + d.k), at: Date.now() }); props().deleteProperty('i:' + hash(c));
    return { s: session(u), me: { u, n, role: inv.role } };
  },
  login(d) {
    const u = cleanU(d.u), mark = guard('u:' + u), x = getJ('u:' + u), ok = x && okKey(d.k) && x.h === hash(x.salt + d.k);
    mark(ok); if (!ok) throw bad('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    return { s: session(u), me: { u, n: x.n, role: x.role } };
  },
};
const owner = me => { if (me.role !== 'owner') throw bad('เฉพาะเจ้าของระบบ'); };
const account = {
  me: (d, me) => ({ me: { u: me.u, n: me.n, role: me.role } }),
  logout(d, me) { props().deleteProperty(me.key); return {}; },
  passwd(d, me) {
    const x = getJ('u:' + me.u), mark = guard('u:' + me.u);
    if (x.h !== hash(x.salt + d.old)) { mark(false); throw bad('รหัสเดิมไม่ถูกต้อง'); }
    if (!okKey(d.k)) throw bad('รหัสผ่านไม่ถูกต้อง');
    const salt = rnd(); mark(true); setJ('u:' + me.u, { ...x, salt, h: hash(salt + d.k) });
    const all = props().getProperties(); Object.keys(all).forEach(k => { if (k.indexOf('s:') === 0 && k !== me.key && JSON.parse(all[k]).u === me.u) props().deleteProperty(k); });
    return {};
  },
  users(d, me) { owner(me); const all = props().getProperties(); return { list: Object.keys(all).filter(k => k.indexOf('u:') === 0).map(k => { const x = JSON.parse(all[k]); return { u: k.slice(2), n: x.n, role: x.role }; }) }; },
  invite(d, me) { owner(me); return { code: newCode(d.role === 'owner' ? 'owner' : 'user', me.u, 7) }; },
  deluser(d, me) {
    owner(me); const u = cleanU(d.u); if (u === me.u) throw bad('ลบตัวเองไม่ได้');
    props().deleteProperty('u:' + u); const all = props().getProperties(); Object.keys(all).forEach(k => { if (k.indexOf('s:') === 0 && JSON.parse(all[k]).u === u) props().deleteProperty(k); });
    return {};
  },
  auto(d, me) { owner(me); props().setProperty('auto', d.on ? 'on' : 'off'); return { on: !!d.on }; },
  look(d, me) { props().setProperty('look', d.look === 'old' ? 'old' : 'new'); return { look: d.look === 'old' ? 'old' : 'new' }; },
};

// ---------- ข้อมูล ----------
const clock = () => { const n = new Date(); return { d: Utilities.formatDate(n, 'Asia/Bangkok', 'yyyy-MM-dd'), at: Utilities.formatDate(n, 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss') }; };
const view = s => ({ ...s, cats: CATS, look: props().getProperty('look') || 'new', auto: { on: props().getProperty('auto') !== 'off', opened: getJ('opened') }, at: clock().at });
const data = {
  snap(d, me) { return { ...view(load().s), me: { u: me.u, n: me.n, role: me.role } }; },
  ops(d, me) {
    const list = d.ops || []; if (!list.length || list.length > 60) throw bad('คำสั่งไม่ถูกต้อง');
    const lock = LockService.getScriptLock(); if (!lock.tryLock(25000)) throw bad('ระบบกำลังบันทึกรายการอื่น ลองใหม่อีกครั้ง', 'busy');
    try {
      const cache = CacheService.getScriptCache(), { t, s } = load(), now = clock(), out = [], log = [];
      let cur = s; const touched = { bills: new Set(), pays: new Set(), rooms: new Set(), exps: new Set(), props: new Set(), cons: new Set(), pics: new Set(), recs: new Set() }, gone = { pays: new Set(), exps: new Set(), cons: new Set(), pics: new Set(), recs: new Set() };
      list.forEach(o => {
        if (o.id && cache.get('o:' + o.id)) { out.push({ id: o.id, ok: true, msg: 'บันทึกไว้แล้ว' }); return; }
        try {
          const res = C.apply(cur, o, now); cur = C.merge(cur, res);
          Object.keys(res.ch).forEach(k => res.ch[k].forEach(x => { touched[k].add(x.id); if (gone[k]) gone[k].delete(x.id); }));
          Object.keys(res.del).forEach(k => res.del[k].forEach(id => { gone[k].add(id); touched[k].delete(id); }));
          out.push({ id: o.id, ok: true, msg: res.msg });
          const b = o.bill && cur.bills.find(x => x.id === o.bill), r = (o.room || (b && b.room)) && cur.rooms.find(x => x.id === (o.room || b.room)), x = { ...o }; delete x.op; delete x.id; delete x.now;
          if (x.set) { x.set = { ...x.set }; ['acct', 'pp'].forEach(k => { if (k in x.set) x.set[k] = 'แก้แล้ว'; }); }
          log.push([now.at, me.n, o.op, r ? r.name : '', JSON.stringify(x).slice(0, 900)]);
        } catch (e) { if (!e.user) throw e; out.push({ id: o.id, ok: false, error: e.message }); }
      });
      save(t, s, cur, touched, gone); history(log); SpreadsheetApp.flush();
      out.forEach(r => { if (r.ok && r.id) cache.put('o:' + r.id, '1', 21600); });
      const pick = k => cur[k].filter(x => touched[k].has(x.id));
      return { res: out, at: now.at, ch: { bills: pick('bills'), pays: pick('pays'), rooms: pick('rooms'), exps: pick('exps'), cons: pick('cons'), pics: pick('pics'), recs: pick('recs') }, del: { pays: [...gone.pays], exps: [...gone.exps], cons: [...gone.cons], pics: [...gone.pics], recs: [...gone.recs] }, set: cur.set !== s.set ? cur.set : undefined };
    } finally { lock.releaseLock(); }
  },
  prop(d, me) { // บัญชีรับเงินเฉพาะที่พัก
    owner(me); const lock = LockService.getScriptLock(); lock.waitLock(25000);
    try { const { t, s } = load(), p = s.props.find(x => x.id === d.id); if (!p) throw bad('ไม่พบที่พัก'); const n = { ...p, acct: String(d.acct || '').trim(), pp: String(d.pp || '').trim() }; patch(t.props, p, n, t.props.at[p.id]); history([[clock().at, me.n, 'prop', p.name, 'แก้บัญชีรับเงิน']]); return { ch: { props: [n] } }; } finally { lock.releaseLock(); }
  },
};

// งานประจำวัน ตัวกลางเรียกให้เองตามเวลา เรียกซ้ำกี่ครั้งก็ไม่ลงซ้ำ และไม่ส่งข้อมูลอะไรกลับ
function tick() {
  const list = C.autoOps(load().s, clock().d, props().getProperty('auto') !== 'off').map(o => ({ ...o, id: 'auto-' + (o.eid || o.ym) })); if (!list.length) return {};
  const r = data.ops({ ops: list }, { n: 'ระบบอัตโนมัติ' }); list.forEach((o, i) => { if (o.op === 'open' && r.res[i].ok) setJ('opened', { d: clock().d, ym: o.ym }); }); return {};
}

export function handle(q) {
  try {
    const a = String(q.a || ''), d = q.d || {};
    if (a === 'tick') return { ok: true, data: tick() };
    if (Object.prototype.hasOwnProperty.call(auth, a)) return { ok: true, data: auth[a](d) };
    const me = who(q.s), f = Object.prototype.hasOwnProperty.call(account, a) ? account[a] : Object.prototype.hasOwnProperty.call(data, a) ? data[a] : null;
    if (!f) throw bad('ไม่รู้จักคำสั่งนี้');
    return { ok: true, data: f(d, me) };
  } catch (e) {
    if (!e.user) console.error(e.stack || e.message);
    return { ok: false, error: e.user ? e.message : 'ระบบขัดข้อง ลองใหม่อีกครั้ง', code: e.code };
  }
}
export function doPost(e) { let q; try { q = JSON.parse(e.postData.contents); } catch (x) { q = {}; } return ContentService.createTextOutput(JSON.stringify(handle(q))).setMimeType(ContentService.MimeType.JSON); }
export function doGet() { return ContentService.createTextOutput('ok'); }

// กดรันครั้งเดียวตอนติดตั้ง: ขอสิทธิ์อ่านเขียนชีตนี้ และออกรหัสเชิญของเจ้าของ
export function setup() {
  const s = load().s, ix = C.index(s), all = props().getProperties(), hasUser = Object.keys(all).some(k => k.indexOf('u:') === 0);
  console.log('ห้อง ' + s.rooms.length + ' บิล ' + s.bills.length + ' รับเงิน ' + s.pays.length + ' รอบล่าสุด ' + C.roundName(ix.cur) + ' รวม ' + C.totals(C.billsOf(s, ix.cur)).total);
  if (!hasUser) { Object.keys(all).filter(k => k.indexOf('i:') === 0).forEach(k => props().deleteProperty(k)); console.log('รหัสเชิญเจ้าของ ' + newCode('owner', '', 14)); }
}
