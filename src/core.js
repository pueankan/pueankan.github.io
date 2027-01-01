// กติกาคิดเงินและขั้นตอนทั้งหมดของห้องเช่า ใช้ชุดเดียวกันทั้งในหน้าเว็บและหลังบ้าน
// ห้ามแยกสูตรไปเขียนซ้ำที่อื่น ไม่งั้นยอดบนจอกับยอดในชีตจะไม่ตรงกัน

export const METER = 'มิเตอร์', FLAT = 'เหมา', VACANT = 'ว่าง', TENANT = 'มีผู้เช่า';
export const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const WRAP = 10000;

export const pad = n => String(n).padStart(2, '0');
export const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + m - 1 + n; return Math.floor(t / 12) + '-' + pad(t % 12 + 1); };
// บิลตั้งชื่อตามเดือนที่ออกบิล คือเดือนถัดจากเดือนที่ใช้ไฟใช้น้ำ
export const roundName = (ym, short) => { const [y, m] = ymAdd(ym, 1).split('-').map(Number); return MON[m - 1] + ' ' + (short ? String(y + 543).slice(-2) : y + 543); };
export const isNum = v => typeof v === 'number' && isFinite(v);
export const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const err = m => { const e = new Error(m); e.user = 1; return e; };

// หน่วยที่ใช้ มิเตอร์ 4 หลักหมุนครบรอบ 9999 แล้วเริ่ม 0000 ได้ คืน null ถ้าเลขใช้ไม่ได้
export function units(prev, cur) {
  if (!isNum(cur)) return 0;
  prev = isNum(prev) ? prev : 0;
  if (cur >= prev) return cur - prev;
  if (prev >= 9000 && cur < 1000) return cur + WRAP - prev;
  return null;
}
export function badReading(prev, cur, what) {
  if (!isNum(cur)) return '';
  if (cur < 0 || cur % 1) return 'ใส่เป็นเลขเต็ม';
  if (cur >= WRAP) return what === 'e' ? 'ใส่แค่ 4 ตัวท้ายของเลขมิเตอร์ไฟ' : 'เลขมิเตอร์น้ำมีแค่ 4 หลัก ดูเลขอีกครั้ง';
  if (units(prev, cur) === null) return 'น้อยกว่าครั้งก่อน (' + prev + ') ดูเลขที่มิเตอร์อีกครั้ง';
  return '';
}
// เตือนเมื่อใช้เยอะผิดปกติ แต่ยังบันทึกได้
export function oddUse(kind, u, last) {
  const hard = kind === 'e' ? 1000 : 100, soft = kind === 'e' ? 300 : 30;
  return u > hard || (last > 0 && u > soft && u > 3 * last);
}

export const needE = r => r.em === METER, needW = r => r.wm === METER;

export function calc(b, r, set) {
  const eu = needE(r) && isNum(b.e1) ? units(b.e0, b.e1) || 0 : 0;
  const wu = needW(r) && isNum(b.w1) ? units(b.w0, b.w1) || 0 : 0;
  const ec = needE(r) ? eu * (b.er || 0) : r.em === FLAT ? r.ef || 0 : 0;
  const wc = needW(r) ? (r.wmin && wu < (set.wminU || 0) ? set.wminB || 0 : wu * (b.wr || 0)) : r.wm === FLAT ? r.wf || 0 : 0;
  const total = r2((b.rent || 0) + ec + wc + (b.tr || 0) + (b.carry || 0) - (b.disc || 0));
  return { ...b, eu, ec: r2(ec), wu, wc: r2(wc), total, left: r2(total - (b.paid || 0)) };
}

// ดัชนีที่ใช้บ่อย สร้างครั้งเดียวต่อข้อมูลหนึ่งชุด
export function index(s) {
  const room = {}, prop = {}, bill = {}, byRoom = {}, payOf = {}, con = {}, consOf = {}, picOf = {};
  s.rooms.forEach(r => { room[r.id] = r; byRoom[r.id] = []; });
  s.props.forEach(p => { prop[p.id] = p; });
  s.bills.forEach(b => { bill[b.id] = b; (byRoom[b.room] = byRoom[b.room] || []).push(b); });
  Object.values(byRoom).forEach(a => a.sort((x, y) => x.ym < y.ym ? 1 : -1));
  s.pays.forEach(p => { (payOf[p.bill] = payOf[p.bill] || []).push(p); });
  Object.values(payOf).forEach(a => a.sort((x, y) => (x.d + (x.at || '')) < (y.d + (y.at || '')) ? 1 : -1));
  (s.cons || []).forEach(c => { (consOf[c.room] = consOf[c.room] || []).push(c); if (!c.out) con[c.room] = c; });
  Object.values(consOf).forEach(a => a.sort((x, y) => (x.out || '9') + x.at < (y.out || '9') + y.at ? 1 : -1));
  (s.pics || []).forEach(p => { const k = p.kind + ':' + p.ref; (picOf[k] = picOf[k] || []).push(p); });
  const rounds = [...new Set(s.bills.map(b => b.ym))].sort().reverse();
  return { room, prop, bill, byRoom, payOf, con, consOf, picOf, rounds, cur: rounds[0] || null };
}
export const latest = (ix, roomId) => (ix.byRoom[roomId] || [])[0] || null;

export const waitsMeter = (b, r) => !!r && ((needE(r) && !isNum(b.e1)) || (needW(r) && !isNum(b.w1)));
export const resend = b => !!b.sentAt && isNum(b.sentTot) && b.sentTot !== b.total;
export const needSend = b => b.left > 0 && (!b.sentAt || resend(b));

// ขั้นของบิล: meter จดมิเตอร์ | send ส่งบิล | due รอรับเงิน | paid จ่ายครบ | moved ยอดค้างไปอยู่บิลใบใหม่แล้ว
export function step(b, ix) {
  const last = latest(ix, b.room);
  if (last && last.id !== b.id) return b.left > 0 ? 'moved' : 'paid';
  if (waitsMeter(b, ix.room[b.room])) return 'meter';
  if (b.left <= 0) return 'paid';
  return needSend(b) ? 'send' : 'due';
}
export const deferred = (b, ix) => b.left > 0 && !b.paid && (ix.payOf[b.id] || []).length > 0;

export const billsOf = (s, ym) => s.bills.filter(b => b.ym === ym);

// เปิดรอบใหม่ได้ตั้งแต่วันที่ 16 ของเดือนก่อนวันออกบิล (กติกาเดียวกับแอปเดิม)
export function openableYm(today) { const ym = today.slice(0, 7); return +today.slice(8, 10) <= 15 ? ymAdd(ym, -1) : ym; }
export function nextRound(ix, today) {
  const max = openableYm(today);
  if (!ix.cur) return max;
  const n = ymAdd(ix.cur, 1);
  return n <= max ? n : null;
}
export function blockers(s, ix) {
  const out = { meter: [], send: [], money: [], missing: [] };
  if (!ix.cur) return out;
  const has = new Set();
  billsOf(s, ix.cur).forEach(b => {
    has.add(b.room);
    if (waitsMeter(b, ix.room[b.room])) out.meter.push(b);
    if (needSend(b)) out.send.push(b);
    if (b.left > 0 && !(ix.payOf[b.id] || []).length) out.money.push(b);
  });
  s.rooms.forEach(r => { if (r.st !== VACANT && !has.has(r.id)) out.missing.push(r); });
  return out;
}
export const blocked = k => k.meter.length + k.send.length + k.money.length > 0;

// จ่ายก่อนอยู่: บิลชื่อเดือน ม.ค. = ค่าเช่า ม.ค. ล่วงหน้า + ไฟน้ำที่ใช้ใน ธ.ค. เดือนที่จ่ายค่าเช่าไปแล้วตอนเข้าอยู่ ไม่คิดซ้ำ
const rentFor = (r, ym, ix) => { const c = ix.con[r.id]; return c && c.first > 0 && c.firstYm && ymAdd(ym, 1) <= c.firstYm ? 0 : r.rent || 0; };
// บิลล่าสุดของห้องเป็นของผู้เช่าคนก่อนหรือเปล่า
const ofOld = (r, L, ix) => !!L && ((ix.consOf[r.id] || []).some(c => c.out && c.bill === L.id) || !!(ix.con[r.id] && ix.con[r.id].prev === L.id));
function lastMeter(r, k, ix) {
  const L = latest(ix, r.id), c = ix.con[r.id], old = ofOld(r, L, ix); if ((!L || old) && c && isNum(c['s' + k])) return c['s' + k];
  const g = old && (ix.consOf[r.id] || []).find(x => x.out && x.bill === L.id); if (g && isNum(g[k + '1'])) return g[k + '1'];
  return L ? (isNum(L[k + '1']) ? L[k + '1'] : L[k + '0']) : null;
}
export const meterNow = (ix, r, k) => lastMeter(r, k, ix);

export function newBill(r, ym, s, ix) {
  const L = latest(ix, r.id), gone = ofOld(r, L, ix), e = lastMeter(r, 'e', ix), w = lastMeter(r, 'w', ix), rent = rentFor(r, ym, ix);
  return calc({
    id: ym.replace('-', '') + '-' + r.id, room: r.id, ym,
    e0: e, e1: null, w0: w, w1: null,
    carry: L && !gone ? L.left : 0, disc: 0, note: r.rent > 0 && !rent ? 'ค่าเช่าเดือนนี้จ่ายตอนเข้าอยู่แล้ว' : '', rent,
    er: isNum(r.er) ? r.er : s.set.e, wr: isNum(r.wr) ? r.wr : s.set.w, tr: s.set.trash ? r.trash || 0 : 0,
    paid: 0, paidAt: '', sentAt: '', sentTot: null,
  }, r, s.set);
}

const sumPay = (b, pays) => {
  const mine = pays.filter(p => p.bill === b.id), real = mine.filter(p => p.amt > 0);
  const paid = r2(real.reduce((a, p) => a + p.amt, 0));
  return { ...b, paid, paidAt: real.map(p => p.d).sort().pop() || '', left: r2(b.total - paid) };
};
const money = v => { const n = Number(v); if (!isFinite(n)) throw err('จำนวนเงินไม่ถูกต้อง'); return r2(n); };
const numOrNull = v => v === '' || v == null ? null : Number(v);
const need = (x, m) => { if (!x) throw err(m); return x; };
const latestOnly = (ix, b) => { if (latest(ix, b.room).id !== b.id) throw err('บิลใบนี้เป็นรอบเก่า ยอดค้างไปอยู่ในบิลใบใหม่แล้ว ให้ทำที่บิลใบใหม่'); };
export const fmt = n => { n = r2(+n || 0); const s = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); return (n < 0 ? '−' : '') + s; };

const BILL_KEYS = ['e0', 'e1', 'w0', 'w1', 'rent', 'er', 'wr', 'tr', 'carry', 'disc', 'note'];
export const ROOM_KEYS = ['name', 'prop', 'addr', 'rent', 'dep', 'trash', 'em', 'ef', 'wm', 'wf', 'wmin', 'st', 'ten', 'tel', 'note', 'er', 'wr', 'vac', 'own'];
export const SET_KEYS = ['e', 'w', 'wminU', 'wminB', 'trash', 'head', 'sub', 'foot', 'due', 'acct', 'pp', 'color'];

export const PIC_KINDS = ['slip', 'e', 'w', 'con', 'prop'];
const CON0 = { id: '', room: '', ten: '', tel: '', start: '', end: '', dep: 0, note: '', out: '', bill: '', e0: null, e1: null, ec: 0, w0: null, w1: null, wc: 0, rent: 0, dmg: 0, dmgNote: '', owe: 0, toBill: 0, kept: 0, back: 0, got: false, pid: '', at: '', first: 0, firstYm: '', se: null, sw: null, prev: '', cut: 0 };
const OUT0 = { out: '', bill: '', e0: null, e1: null, ec: 0, w0: null, w1: null, wc: 0, rent: 0, dmg: 0, dmgNote: '', owe: 0, toBill: 0, kept: 0, back: 0, got: false, pid: '', cut: 0 };
// เงินที่รับนอกบิล: ค่าเช่าเดือนแรกตอนเข้าอยู่ และที่หักจากประกันตอนย้ายออก (เงินประกันเองไม่ใช่รายได้)
export const sideIncome = (cons, inMonth) => r2(cons.reduce((a, c) => a + (c.first > 0 && inMonth((c.start || c.at).slice(0, 7)) ? c.first : 0) + (c.out && inMonth(c.out.slice(0, 7)) ? c.kept : 0), 0));
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
export const dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

const skipIn = (r, ym) => ({ ...r, skip: [...new Set((r.skip || '').split(' ').filter(Boolean).concat(ym))].sort().slice(-4).join(' ') });
// รายจ่ายประจำที่ถึงวันแล้วแต่ยังไม่ได้ลง (ดูเดือนนี้กับเดือนก่อน)
export function recDue(s, today) {
  const out = [], cur = today.slice(0, 7), have = new Set(s.exps.map(e => e.id));
  (s.recs || []).forEach(r => [ymAdd(cur, -1), cur].forEach(ym => {
    if (ym < r.from || (r.skip || '').split(' ').includes(ym)) return; const [y, m] = ym.split('-').map(Number), d = ym + '-' + pad(Math.min(r.day, new Date(Date.UTC(y, m, 0)).getUTCDate())), eid = 'a-' + r.id + '-' + ym.replace('-', '');
    if (d <= today && !have.has(eid)) out.push({ r, ym, d, eid });
  }));
  return out.sort((a, b) => a.d.localeCompare(b.d));
}
// ทุกห้องของรอบนี้จดมิเตอร์และจ่ายครบ ไม่มีใครค้าง
export const allPaid = (s, ix) => { const l = ix.cur ? billsOf(s, ix.cur) : []; return l.length > 0 && l.every(b => b.left <= 0 && !waitsMeter(b, ix.room[b.room])); };
// งานที่ระบบทำเองทุกวัน: วันที่ 1 เปิดรอบใหม่ถ้าจ่ายครบทุกห้อง และลงรายจ่ายประจำที่ยอดเท่าเดิมทุกเดือน
export function autoOps(s, today, open) {
  const ix = index(s), n = nextRound(ix, today), out = [];
  if (open && today.slice(8) === '01' && n && ymAdd(n, 1) === today.slice(0, 7) && allPaid(s, ix)) out.push({ op: 'open', ym: n });
  recDue(s, today).filter(x => x.r.fixed).forEach(x => out.push({ op: 'exp', eid: x.eid, d: x.d, cat: x.r.cat, prop: x.r.prop, amt: x.r.amt, note: x.r.note }));
  return out;
}

// คิดเงินตอนย้ายออก: ยอดบิลที่ค้าง + ไฟน้ำหลังบิลสุดท้าย + ค่าเช่าช่วงสุดท้าย + ค่าเสียหาย หักจากเงินประกัน
export function settleCalc(s, ix, r, o) {
  const L0 = latest(ix, r.id), L = ofOld(r, L0, ix) ? null : L0, c = ix.con[r.id], last = k => lastMeter(r, k, ix), cut = L && o.noRent ? L.rent : 0;
  const e0 = needE(r) ? last('e') : null, w0 = needW(r) ? last('w') : null, e1 = needE(r) && isNum(o.e1) ? o.e1 : e0, w1 = needW(r) && isNum(o.w1) ? o.w1 : w0;
  const er = isNum(r.er) ? r.er : s.set.e, wr = isNum(r.wr) ? r.wr : s.set.w, eu = needE(r) ? units(e0, e1) || 0 : 0, wu = needW(r) ? units(w0, w1) || 0 : 0;
  const ec = r2(eu * er), wc = r2(wu > 0 && r.wmin && wu < (s.set.wminU || 0) ? s.set.wminB || 0 : wu * wr);
  const dep = isNum(o.dep) ? o.dep : c ? c.dep : r.dep || 0, rent = o.rent || 0, dmg = o.dmg || 0, owe = L ? r2(L.left - cut) : 0;
  const charge = r2(ec + wc + rent + dmg), back = r2(dep - owe - charge), short = back < 0 ? -back : 0, got = !!o.got && short > 0;
  const debt = Math.max(0, owe), toBill = got ? debt : Math.min(debt, dep), kept = got ? charge : Math.min(charge, r2(dep - toBill - Math.min(0, owe)));
  return { cut, bill: L0 ? L0.id : '', e0, e1, eu, er, ec, w0, w1, wu, wr, wc, dep, rent, dmg, owe, charge, back, short, got, toBill: r2(toBill), kept: r2(Math.max(0, kept) + Math.min(0, owe)) }; // จ่ายล่วงหน้าไว้แล้วต้องคืน ถือเป็นรายได้ลดลง
}

// รับคำสั่งหนึ่งอย่าง คืนรายการที่ต้องเปลี่ยน ไม่แก้ข้อมูลเดิมในมือ
// now = { d:'2026-12-31', at:'2026-12-31 17:00:00' } เวลาไทย
export function apply(s, o, now) {
  const ix = index(s), ch = { bills: [], pays: [], rooms: [], exps: [], props: [], cons: [], pics: [], recs: [] }, del = { pays: [], exps: [], cons: [], pics: [], recs: [] };
  const done = (msg, extra) => ({ ch, del, msg, ...extra });
  const bill = () => need(ix.bill[o.bill], 'ไม่พบบิลใบนี้ ลองกดอัปเดตข้อมูล');
  const room = () => need(ix.room[o.room], 'ไม่พบห้องนี้ ลองกดอัปเดตข้อมูล');

  switch (o.op) {
    case 'meter': {
      const b = bill(), r = ix.room[b.room]; latestOnly(ix, b);
      const n = { ...b };
      ['e0', 'e1', 'w0', 'w1'].forEach(k => { if (k in o) n[k] = numOrNull(o[k]); });
      if (needE(r)) { const m = badReading(n.e0, n.e1, 'e'); if (m) throw err('มิเตอร์ไฟ ' + m); }
      if (needW(r)) { const m = badReading(n.w0, n.w1, 'w'); if (m) throw err('มิเตอร์น้ำ ' + m); }
      ch.bills.push(calc(n, r, s.set));
      return done('บันทึกแล้ว');
    }
    case 'bill': {
      const b = bill(), r = ix.room[b.room]; latestOnly(ix, b);
      const n = { ...b };
      BILL_KEYS.forEach(k => { if (k in o.set) n[k] = k === 'note' ? String(o.set[k] || '') : ['e0', 'e1', 'w0', 'w1'].includes(k) ? numOrNull(o.set[k]) : money(o.set[k] || 0); });
      if (needE(r)) { const m = badReading(n.e0, n.e1, 'e'); if (m) throw err('มิเตอร์ไฟ ' + m); }
      if (needW(r)) { const m = badReading(n.w0, n.w1, 'w'); if (m) throw err('มิเตอร์น้ำ ' + m); }
      if (n.disc < 0) throw err('ส่วนลดติดลบไม่ได้');
      const c = calc(n, r, s.set);
      if (c.total < 0) throw err('ยอดบิลติดลบ ตรวจส่วนลดอีกครั้ง');
      ch.bills.push(c);
      return done('แก้บิลแล้ว');
    }
    case 'rebill': { // คิดใหม่ด้วยค่าเช่าและราคาปัจจุบันของห้อง
      const b = bill(), r = ix.room[b.room]; latestOnly(ix, b);
      ch.bills.push(calc({ ...b, rent: rentFor(r, b.ym, ix), er: isNum(r.er) ? r.er : s.set.e, wr: isNum(r.wr) ? r.wr : s.set.w, tr: s.set.trash ? r.trash || 0 : 0 }, r, s.set));
      return done('คิดบิลใหม่แล้ว');
    }
    case 'sent': {
      const b = bill();
      if (waitsMeter(b, ix.room[b.room])) throw err('ห้องนี้ยังไม่ได้จดมิเตอร์');
      ch.bills.push({ ...b, sentAt: now.at, sentTot: b.total });
      return done('บันทึกว่าส่งบิลแล้ว');
    }
    case 'unsent': { ch.bills.push({ ...bill(), sentAt: '', sentTot: null }); return done('กลับเป็นยังไม่ได้ส่ง'); }
    case 'pay': {
      const b = bill(); latestOnly(ix, b);
      need(o.pid, 'รายการไม่ครบ');
      if (s.pays.some(p => p.id === o.pid)) return done('บันทึกไว้แล้ว');
      if (waitsMeter(b, ix.room[b.room])) throw err('ห้องนี้ยังไม่ได้จดมิเตอร์ ยอดยังไม่ครบ');
      const amt = money(o.amt);
      if (amt <= 0) throw err('ใส่จำนวนเงินที่รับ');
      if (amt > b.left) throw err('เกินยอดค้าง ' + fmt(b.left) + ' บาท');
      const d = o.d || now.d;
      if (d > now.d) throw err('วันที่รับเงินเป็นวันข้างหน้า');
      const p = { id: o.pid, bill: b.id, d, amt, note: o.note || (amt === b.left ? 'รับครบ' : 'จ่ายแล้ว ยังค้าง ' + r2(b.left - amt) + ' บาท'), at: now.at };
      ch.pays.push(p); ch.bills.push(sumPay(b, s.pays.concat(p)));
      return done('รับเงิน ' + fmt(amt) + ' บาทแล้ว');
    }
    case 'defer': {
      const b = bill(); latestOnly(ix, b);
      need(o.pid, 'รายการไม่ครบ');
      if (s.pays.some(p => p.id === o.pid)) return done('บันทึกไว้แล้ว');
      if (b.left <= 0) throw err('บิลใบนี้จ่ายครบแล้ว');
      if (waitsMeter(b, ix.room[b.room])) throw err('ห้องนี้ยังไม่ได้จดมิเตอร์');
      ch.pays.push({ id: o.pid, bill: b.id, d: now.d, amt: 0, note: 'ยังไม่จ่าย ยกยอดไปบิลเดือนหน้า', at: now.at });
      ch.bills.push(b);
      return done('ยกยอดไปบิลเดือนหน้าแล้ว');
    }
    case 'unpay': {
      const p = s.pays.find(x => x.id === o.pid);
      if (!p) return done('ลบไปแล้ว');
      const b = need(ix.bill[p.bill], 'ไม่พบบิลของรายการนี้'); latestOnly(ix, b);
      del.pays.push(p.id); ch.bills.push(sumPay(b, s.pays.filter(x => x.id !== p.id)));
      return done('ลบรายการรับเงินแล้ว');
    }
    case 'open': {
      const n = nextRound(ix, now.d);
      if (ix.cur === o.ym) return done('เปิดรอบนี้ไว้แล้ว');
      if (!n || n !== o.ym) throw err('ยังเปิดรอบนี้ไม่ได้');
      const k = blockers(s, ix);
      if (blocked(k)) throw err('ยังเปิดรอบใหม่ไม่ได้ เหลือจดมิเตอร์ ' + k.meter.length + ' ส่งบิล ' + k.send.length + ' กดรับเงิน ' + k.money.length + ' ห้อง');
      s.rooms.forEach(r => { if (r.st !== VACANT) ch.bills.push(newBill(r, n, s, ix)); });
      if (!ch.bills.length) throw err('ไม่มีห้องที่มีผู้เช่า');
      return done('เปิดรอบ ' + roundName(n) + ' แล้ว ' + ch.bills.length + ' ห้อง');
    }
    case 'addbill': {
      const r = room(); need(ix.cur, 'ยังไม่มีรอบบิล');
      if (s.bills.some(b => b.room === r.id && b.ym === ix.cur)) return done('ห้องนี้มีบิลรอบนี้แล้ว');
      if (r.st === VACANT) throw err('ห้องนี้ว่างอยู่');
      ch.bills.push(newBill(r, ix.cur, s, ix));
      return done('สร้างบิลให้ห้องนี้แล้ว');
    }
    case 'room': {
      const old = o.room ? ix.room[o.room] : null;
      if (!old && !/^R\d+$/.test(o.room || '')) throw err('รหัสห้องไม่ถูกต้อง');
      const base = { id: o.room, name: '', prop: '', addr: '', rent: 0, dep: 0, trash: 20, em: METER, ef: 0, wm: METER, wf: 0, wmin: true, st: TENANT, ten: '', tel: '', note: '', er: null, wr: null, vac: '', own: 'เรา' };
      const n = { ...(old || base) };
      ROOM_KEYS.forEach(k => { if (k in o.set) n[k] = ['rent', 'dep', 'trash', 'ef', 'wf'].includes(k) ? money(o.set[k] || 0) : ['er', 'wr'].includes(k) ? numOrNull(o.set[k]) : k === 'wmin' ? !!o.set[k] : String(o.set[k] == null ? '' : o.set[k]).trim(); });
      if (!n.name) throw err('ใส่ชื่อห้อง');
      if (!ix.prop[n.prop]) throw err('เลือกที่พัก');
      if (s.rooms.some(r => r.id !== n.id && r.name === n.name)) throw err('มีห้องชื่อนี้อยู่แล้ว');
      ch.rooms.push(n);
      const c = ix.con[n.id]; if (c && (c.ten !== n.ten || c.tel !== n.tel || c.dep !== n.dep)) ch.cons.push({ ...c, ten: n.ten, tel: n.tel, dep: n.dep });
      return done(old ? 'แก้ข้อมูลห้องแล้ว' : 'เพิ่มห้องแล้ว');
    }
    case 'moveout': {
      const r = room(); if (r.st === VACANT) return done('ห้องนี้ว่างอยู่แล้ว');
      const [y, m, d] = now.d.split('-').map(Number);
      ch.rooms.push({ ...r, st: VACANT, ten: '', tel: '', vac: o.d || now.d, note: ['ย้ายออก ' + d + '/' + m + '/' + y, r.ten && 'ผู้เช่าเดิม ' + r.ten, r.note].filter(Boolean).join(' · ') });
      return done(r.name + ' เป็นห้องว่างแล้ว');
    }
    case 'movein': {
      const r = room();
      ch.rooms.push({ ...r, st: TENANT, ten: String(o.ten || '').trim(), tel: String(o.tel || '').trim(), vac: '' });
      return done(r.name + ' มีผู้เช่าแล้ว');
    }
    case 'con': { // ทำสัญญา หรือแก้สัญญาที่ใช้อยู่ ถ้าห้องว่างคือคนใหม่เข้าอยู่
      const r = room(), c = ix.con[r.id], x = o.set || {}, n = { ...(c || { ...CON0, id: need(o.cid, 'รายการไม่ครบ'), room: r.id, ten: r.st === VACANT ? '' : r.ten, tel: r.st === VACANT ? '' : r.tel, dep: r.dep || 0, at: now.at }) };
      ['ten', 'tel', 'start', 'end', 'note'].forEach(k => { if (k in x) n[k] = String(x[k] == null ? '' : x[k]).trim(); });
      if ('dep' in x) n.dep = money(x.dep || 0);
      if (!c && r.st === VACANT) { const L = latest(ix, r.id); n.prev = L ? L.id : ''; }
      if ('first' in x) n.first = money(x.first || 0); if ('firstYm' in x) n.firstYm = /^\d{4}-\d{2}$/.test(x.firstYm) ? x.firstYm : '';
      if ('se' in x) n.se = numOrNull(x.se); if ('sw' in x) n.sw = numOrNull(x.sw);
      if (n.first < 0) throw err('ค่าเช่าติดลบไม่ได้');
      if ([n.se, n.sw].some(v => v != null && !(v >= 0 && v < WRAP))) throw err('เลขมิเตอร์ต้องไม่เกิน 4 หลัก');
      if (n.dep < 0) throw err('เงินประกันติดลบไม่ได้');
      if (n.start && !isDay(n.start) || n.end && !isDay(n.end)) throw err('วันที่ไม่ถูกต้อง');
      if (n.start && n.end && n.end <= n.start) throw err('วันหมดสัญญาต้องหลังวันเข้าอยู่');
      const isNew = r.st === VACANT; ch.cons.push(n);
      ch.rooms.push({ ...r, st: TENANT, ten: n.ten, tel: n.tel, dep: n.dep, vac: '' });
      return done(isNew ? r.name + ' มีผู้เช่าแล้ว' : 'บันทึกสัญญาแล้ว');
    }
    case 'uncon': { const c = (s.cons || []).find(x => x.id === o.cid); if (c && c.out) throw err('สัญญานี้ปิดไปแล้ว'); if (c) del.cons.push(c.id); return done('ลบสัญญาแล้ว'); }
    case 'settle': { // ย้ายออกและคืนประกัน
      const r = room(), L0 = latest(ix, r.id), L = ofOld(r, L0, ix) ? null : L0, old = ix.con[r.id], d = o.d || now.d;
      if ((s.cons || []).some(c => c.id === o.cid && c.out)) return done('บันทึกไว้แล้ว');
      if (r.st === VACANT) throw err('ห้องนี้ว่างอยู่แล้ว');
      if (!isDay(d) || d > now.d) throw err('วันย้ายออกเป็นวันข้างหน้า');
      if (L && waitsMeter(L, r)) throw err('จดมิเตอร์บิลรอบนี้ของห้องก่อน');
      const v = { e1: numOrNull(o.e1), w1: numOrNull(o.w1), dep: 'dep' in o ? money(o.dep || 0) : undefined, rent: money(o.rent || 0), dmg: money(o.dmg || 0), got: o.got, noRent: o.noRent };
      if (v.rent < 0 || v.dmg < 0 || v.dep < 0) throw err('จำนวนเงินติดลบไม่ได้');
      const k = settleCalc(s, ix, r, v);
      if (needE(r)) { const m = badReading(k.e0, k.e1, 'e'); if (m) throw err('มิเตอร์ไฟ ' + m); }
      if (needW(r)) { const m = badReading(k.w0, k.w1, 'w'); if (m) throw err('มิเตอร์น้ำ ' + m); }
      const c = { ...(old || { ...CON0, id: need(o.cid, 'รายการไม่ครบ'), room: r.id, ten: r.ten, tel: r.tel, at: now.at }), out: d, bill: k.bill, dmgNote: String(o.dmgNote || '').trim(), pid: '' };
      ['e0', 'e1', 'ec', 'w0', 'w1', 'wc', 'dep', 'rent', 'dmg', 'owe', 'toBill', 'kept', 'back', 'got', 'cut'].forEach(f => { c[f] = k[f]; });
      const M = L && k.cut ? { ...L, disc: r2(L.disc + k.cut), total: r2(L.total - k.cut), left: r2(L.left - k.cut) } : L;
      if (M && M !== L && M.left <= 0) ch.bills.push({ ...M, sentAt: L.sentAt || now.at, sentTot: M.total });
      if (M && M.left > 0) {
        c.pid = need(o.pid, 'รายการไม่ครบ');
        const p = { id: o.pid, bill: L.id, d, amt: k.toBill, note: k.toBill > 0 ? 'หักจากเงินประกันตอนย้ายออก' : 'ย้ายออก ยังค้าง', at: now.at };
        ch.pays.push(p); ch.bills.push({ ...sumPay(M, s.pays.concat(p)), sentAt: L.sentAt || now.at, sentTot: M.total });
      }
      ch.cons.push(c);
      ch.rooms.push({ ...r, st: VACANT, ten: '', tel: '', vac: d });
      return done(r.name + ' ย้ายออกแล้ว');
    }
    case 'unsettle': {
      const c = need((s.cons || []).find(x => x.id === o.cid), 'ไม่พบสัญญานี้'), r = need(ix.room[c.room], 'ไม่พบห้องนี้'), L = latest(ix, r.id);
      if (!c.out) return done('ยกเลิกไปแล้ว');
      if (r.st !== VACANT || (L && L.id !== c.bill)) throw err('ยกเลิกไม่ได้แล้ว ห้องนี้มีคนใหม่หรือเปิดรอบใหม่ไปแล้ว');
      const M = L && c.cut ? { ...L, disc: r2(L.disc - c.cut), total: r2(L.total + c.cut), sentTot: r2(L.total + c.cut) } : L;
      if (c.pid && s.pays.some(p => p.id === c.pid)) del.pays.push(c.pid);
      if (L && (c.pid || c.cut)) ch.bills.push(sumPay(M, s.pays.filter(p => p.id !== c.pid)));
      ch.cons.push({ ...c, ...OUT0 });
      ch.rooms.push({ ...r, st: TENANT, ten: c.ten, tel: c.tel, vac: '' });
      return done('ยกเลิกการย้ายออกแล้ว');
    }
    case 'pic': {
      if (!/^[a-z0-9]{24,40}$/.test(o.pic || '') || !PIC_KINDS.includes(o.kind)) throw err('รูปไม่ถูกต้อง');
      if (!(o.kind === 'prop' ? ix.prop[o.ref] : o.kind === 'con' ? (s.cons || []).some(c => c.id === o.ref) : ix.bill[o.ref])) throw err('ไม่พบรายการของรูปนี้');
      ch.pics.push({ id: o.pic, kind: o.kind, ref: o.ref, at: now.at });
      if (['e', 'w', 'prop'].includes(o.kind)) (ix.picOf[o.kind + ':' + o.ref] || []).forEach(p => { if (p.id !== o.pic) del.pics.push(p.id); }); // มีได้รูปเดียว รูปใหม่แทนรูปเก่า
      return done('เก็บรูปแล้ว');
    }
    case 'unpic': { if ((s.pics || []).some(p => p.id === o.pic)) del.pics.push(o.pic); return done('ลบรูปแล้ว'); }
    case 'exp': {
      if (s.exps.some(e => e.id === o.eid)) return done('ลงไว้แล้ว');
      const n = { id: need(o.eid, 'รายการไม่ครบ'), d: o.d || now.d, cat: need(String(o.cat || '').trim(), 'เลือกว่าเป็นรายจ่ายอะไร'), prop: o.prop || '', amt: money(o.amt), note: String(o.note || '').trim(), at: now.at };
      if (n.amt <= 0) throw err('ใส่จำนวนเงิน');
      ch.exps.push(n);
      return done('บันทึกรายจ่าย ' + fmt(n.amt) + ' บาทแล้ว');
    }
    case 'rec': { // รายจ่ายประจำ
      const old = (s.recs || []).find(x => x.id === o.rid), x = o.set || {}, n = { ...(old || { id: need(o.rid, 'รายการไม่ครบ'), cat: '', prop: '', amt: 0, day: 1, note: '', fixed: false, from: now.d.slice(0, 7), skip: '', at: now.at }) };
      ['cat', 'prop', 'note'].forEach(k => { if (k in x) n[k] = String(x[k] || '').trim(); });
      if ('amt' in x) n.amt = money(x.amt || 0); if ('day' in x) n.day = Number(x.day); if ('fixed' in x) n.fixed = !!x.fixed;
      if (!n.cat) throw err('เลือกว่าเป็นรายจ่ายอะไร');
      if (!(n.day >= 1 && n.day <= 31) || n.day % 1) throw err('วันที่ต้องเป็น 1 ถึง 31');
      if (n.amt < 0 || (n.fixed && !(n.amt > 0))) throw err('ใส่จำนวนเงิน');
      ch.recs.push(n); return done(old ? 'แก้รายจ่ายประจำแล้ว' : 'ตั้งรายจ่ายประจำแล้ว');
    }
    case 'unrec': { if ((s.recs || []).some(x => x.id === o.rid)) del.recs.push(o.rid); return done('เลิกรายจ่ายประจำแล้ว'); }
    case 'skiprec': { const r = need((s.recs || []).find(x => x.id === o.rid), 'ไม่พบรายการนี้'); ch.recs.push(skipIn(r, o.ym)); return done('ข้ามเดือนนี้แล้ว'); }
    case 'unexp': { const m = /^a-(.+)-(\d{6})$/.exec(o.eid || ''), rc = m && (s.recs || []).find(x => x.id === m[1]); if (rc) ch.recs.push(skipIn(rc, m[2].slice(0, 4) + '-' + m[2].slice(4))); // ลบรายการที่มาจากรายจ่ายประจำ = เดือนนั้นไม่ต้องลงซ้ำ
      if (s.exps.some(e => e.id === o.eid)) del.exps.push(o.eid); return done('ลบรายจ่ายแล้ว'); }
    case 'set': {
      const n = { ...s.set };
      SET_KEYS.forEach(k => { if (k in o.set) n[k] = ['e', 'w', 'wminU', 'wminB'].includes(k) ? money(o.set[k] || 0) : k === 'trash' ? !!o.set[k] : String(o.set[k] == null ? '' : o.set[k]).trim(); });
      if (!(n.e > 0) || !(n.w > 0)) throw err('ใส่ราคาไฟและน้ำต่อหน่วย');
      return done('บันทึกการตั้งค่าแล้ว', { set: n });
    }
  }
  throw err('ไม่รู้จักคำสั่งนี้');
}

// เอาผลที่ได้ไปรวมกับข้อมูลเดิม (ใช้ทั้งฝั่งจอและตอนทดสอบ)
export function merge(s, res) {
  const up = (list, add, gone) => {
    if (!(add && add.length) && !(gone && gone.length)) return list;
    const m = new Map(list.map(x => [x.id, x])); (add || []).forEach(x => m.set(x.id, x)); (gone || []).forEach(i => m.delete(i));
    return [...m.values()];
  };
  const c = res.ch || {}, d = res.del || {};
  return { ...s, bills: up(s.bills, c.bills), pays: up(s.pays, c.pays, d.pays), rooms: up(s.rooms, c.rooms), props: up(s.props, c.props), exps: up(s.exps, c.exps, d.exps), cons: up(s.cons || [], c.cons, d.cons), pics: up(s.pics || [], c.pics, d.pics), recs: up(s.recs || [], c.recs, d.recs), set: res.set || s.set };
}

// ยอดรวมของบิลชุดหนึ่ง
export function totals(list) {
  const t = { n: 0, rent: 0, ec: 0, wc: 0, tr: 0, carry: 0, disc: 0, total: 0, paid: 0, left: 0, eu: 0, wu: 0 };
  list.forEach(b => { t.n++; ['rent', 'ec', 'wc', 'tr', 'carry', 'disc', 'total', 'paid', 'left', 'eu', 'wu'].forEach(k => { t[k] = r2(t[k] + (b[k] || 0)); }); });
  t.fresh = r2(t.total - t.carry); // ยอดใหม่ของรอบนี้ ไม่นับหนี้เก่าซ้ำ
  return t;
}

// ข้อมูลที่ใช้วาดรูปบิล
export function billData(b, s, ix) {
  const r = ix.room[b.room], p = ix.prop[r.prop] || {}, c = n => String(isNum(n) ? n : '');
  return {
    title: s.set.head, sub: s.set.sub, room: r.name, addr: r.addr, round: roundName(b.ym), rent: b.rent, rl: 'ค่าเช่า ' + roundName(b.ym, 1).split(' ')[0],
    f1: needE(r) ? c(b.e0) || '0' : r.em === 'ไฟหลวง' ? r.em : '', f2: needE(r) ? c(b.e1) : '', f3: needE(r) ? fmt(b.eu) : '', f4: needE(r) ? fmt(b.er) : '', elec: b.ec,
    w1: needW(r) ? c(b.w0) || '0' : r.wm === 'น้ำหลวง' ? r.wm : '', w2: needW(r) ? c(b.w1) : '', w3: needW(r) ? fmt(b.wu) : '', w4: needW(r) ? fmt(b.wr) : '', water: b.wc,
    trash: b.tr, carry: b.carry, disc: b.disc, total: b.total, due: s.set.due, acct: p.acct || s.set.acct, minUnit: s.set.wminU, minAmt: r.wmin ? s.set.wminB : 0,
    footer: s.set.foot, status: b.left <= 0 ? 'จ่ายแล้ว' : '', paid: b.paid, remain: b.left, pp: p.pp || s.set.pp, color: s.set.color,
  };
}

const setHead = s => ({ title: s.set.head, sub: s.set.sub, footer: s.set.foot, color: s.set.color });
const nice = d => { if (!d) return ''; const [y, m, x] = d.split('-').map(Number); return x + ' ' + MON[m - 1] + ' ' + (y + 543); };
// ใบเสร็จรับเงินของการจ่ายหนึ่งครั้ง
export function receiptData(p, s, ix) {
  const b = ix.bill[p.bill], r = ix.room[b.room], all = (ix.payOf[b.id] || []).slice().reverse().filter(x => x.amt > 0), i = all.findIndex(x => x.id === p.id), after = r2(b.total - all.slice(0, i + 1).reduce((a, x) => a + x.amt, 0)), before = r2(after + p.amt - b.total), cs = ix.consOf[r.id] || [], c = cs.find(x => x.out && x.bill === b.id) || cs.find(x => !x.out);
  const ym = ymAdd(b.ym, 1), rows = [['ค่าเช่า ' + roundName(b.ym, 1), '', b.rent], b.ec && ['ค่าไฟ', b.eu ? fmt(b.eu) + ' หน่วย' : 'เหมา', b.ec], b.wc && ['ค่าน้ำ', b.wu ? fmt(b.wu) + ' หน่วย' : 'เหมา', b.wc], b.tr && ['ค่าขยะ', '', b.tr], b.carry && ['ค้างจากรอบก่อน', '', b.carry], b.disc && ['ส่วนลด', '', -b.disc]].filter(Boolean);
  const tot = [['ยอดบิลรอบ ' + roundName(b.ym), b.total]]; if (before) tot.push(['จ่ายไว้ก่อนแล้ว', before]);
  return { ...setHead(s), kind: 'ใบเสร็จรับเงิน', no: r.id + '-' + String(+ym.slice(0, 4) + 543).slice(-2) + ym.slice(5) + '-' + (i + 1), date: nice(p.d), room: r.name, addr: r.addr, ten: (c && c.ten) || r.ten || '', rows, tot, mainLabel: 'รับเงินแล้ว', main: p.amt, foot2: after > 0 ? 'ยังค้างอีก ' + fmt(after) + ' บาท' : 'จ่ายครบแล้ว', ok: after <= 0 };
}
// ใบสรุปตอนย้ายออก
export function settleData(c, s, ix) {
  const r = ix.room[c.room], b = ix.bill[c.bill];
  const u = (a, z) => isNum(z) ? 'มิเตอร์ ' + a + ' ถึง ' + z : '', rows = [['เงินประกัน', '', c.dep], c.owe && [c.owe > 0 ? 'บิลที่ยังค้าง' : c.cut ? 'คืนค่าเช่าที่จ่ายล่วงหน้า' : 'จ่ายเกินไว้', b ? 'รอบ ' + roundName(b.ym) : '', -c.owe], c.ec && ['ค่าไฟช่วงสุดท้าย', u(c.e0, c.e1), -c.ec], c.wc && ['ค่าน้ำช่วงสุดท้าย', u(c.w0, c.w1), -c.wc], c.rent && ['ค่าเช่าวันที่อยู่เกิน', '', -c.rent], c.dmg && ['ค่าเสียหาย', c.dmgNote, -c.dmg]].filter(Boolean);
  return { ...setHead(s), kind: 'สรุปย้ายออก', no: '', date: nice(c.out), room: r.name, addr: r.addr, ten: c.ten, rows, tot: [], mainLabel: c.back >= 0 ? 'คืนเงินประกัน' : c.got ? 'เก็บเพิ่มแล้ว' : 'ต้องจ่ายเพิ่ม', main: Math.abs(c.back), foot2: c.start ? 'อยู่ตั้งแต่ ' + nice(c.start) + ' ถึง ' + nice(c.out) : '', ok: c.back >= 0 || c.got };
}
// ใบรับเงินแรกเข้า ค่าเช่าเดือนแรกล่วงหน้า + เงินประกัน
export function entryData(c, s, ix) {
  const r = ix.room[c.room], m = c.firstYm ? roundName(ymAdd(c.firstYm, -1)) : '';
  return { ...setHead(s), kind: 'ใบรับเงินแรกเข้า', no: '', date: nice(c.start || c.at.slice(0, 10)), room: r.name, addr: r.addr, ten: c.ten, rows: [c.first && ['ค่าเช่า ' + m, 'จ่ายล่วงหน้า', c.first], c.dep && ['เงินประกัน', 'คืนตอนย้ายออก', c.dep]].filter(Boolean), tot: [], mainLabel: 'รับเงินแล้ว', main: r2(c.first + c.dep), foot2: c.end ? 'สัญญาถึง ' + nice(c.end) : '', ok: true };
}
