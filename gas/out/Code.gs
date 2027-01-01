/** @OnlyCurrentDoc */
// เว็บห้องเช่า หลังบ้าน เวอร์ชัน 27-01-01 08:34 สร้างจากโค้ดต้นฉบับ ห้ามแก้ตรงนี้
var HC = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/server.js
  var server_exports = {};
  __export(server_exports, {
    doGet: () => doGet,
    doPost: () => doPost,
    handle: () => handle,
    setup: () => setup
  });

  // src/core.js
  var METER = "มิเตอร์";
  var FLAT = "เหมา";
  var VACANT = "ว่าง";
  var TENANT = "มีผู้เช่า";
  var MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  var WRAP = 1e4;
  var pad = (n) => String(n).padStart(2, "0");
  var ymAdd = (ym, n) => {
    const [y, m] = ym.split("-").map(Number), t = y * 12 + m - 1 + n;
    return Math.floor(t / 12) + "-" + pad(t % 12 + 1);
  };
  var roundName = (ym, short) => {
    const [y, m] = ymAdd(ym, 1).split("-").map(Number);
    return MON[m - 1] + " " + (short ? String(y + 543).slice(-2) : y + 543);
  };
  var isNum = (v) => typeof v === "number" && isFinite(v);
  var r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  var err = (m) => {
    const e = new Error(m);
    e.user = 1;
    return e;
  };
  function units(prev, cur) {
    if (!isNum(cur)) return 0;
    prev = isNum(prev) ? prev : 0;
    if (cur >= prev) return cur - prev;
    if (prev >= 9e3 && cur < 1e3) return cur + WRAP - prev;
    return null;
  }
  function badReading(prev, cur, what) {
    if (!isNum(cur)) return "";
    if (cur < 0 || cur % 1) return "ใส่เป็นเลขเต็ม";
    if (cur >= WRAP) return what === "e" ? "ใส่แค่ 4 ตัวท้ายของเลขมิเตอร์ไฟ" : "เลขมิเตอร์น้ำมีแค่ 4 หลัก ดูเลขอีกครั้ง";
    if (units(prev, cur) === null) return "น้อยกว่าครั้งก่อน (" + prev + ") ดูเลขที่มิเตอร์อีกครั้ง";
    return "";
  }
  var needE = (r) => r.em === METER;
  var needW = (r) => r.wm === METER;
  function calc(b, r, set) {
    const eu = needE(r) && isNum(b.e1) ? units(b.e0, b.e1) || 0 : 0;
    const wu = needW(r) && isNum(b.w1) ? units(b.w0, b.w1) || 0 : 0;
    const ec = needE(r) ? eu * (b.er || 0) : r.em === FLAT ? r.ef || 0 : 0;
    const wc = needW(r) ? r.wmin && wu < (set.wminU || 0) ? set.wminB || 0 : wu * (b.wr || 0) : r.wm === FLAT ? r.wf || 0 : 0;
    const total = r2((b.rent || 0) + ec + wc + (b.tr || 0) + (b.carry || 0) - (b.disc || 0));
    return { ...b, eu, ec: r2(ec), wu, wc: r2(wc), total, left: r2(total - (b.paid || 0)) };
  }
  function index(s) {
    const room = {}, prop = {}, bill = {}, byRoom = {}, payOf = {}, con = {}, consOf = {}, picOf = {};
    s.rooms.forEach((r) => {
      room[r.id] = r;
      byRoom[r.id] = [];
    });
    s.props.forEach((p) => {
      prop[p.id] = p;
    });
    s.bills.forEach((b) => {
      bill[b.id] = b;
      (byRoom[b.room] = byRoom[b.room] || []).push(b);
    });
    Object.values(byRoom).forEach((a) => a.sort((x, y) => x.ym < y.ym ? 1 : -1));
    s.pays.forEach((p) => {
      (payOf[p.bill] = payOf[p.bill] || []).push(p);
    });
    Object.values(payOf).forEach((a) => a.sort((x, y) => x.d + (x.at || "") < y.d + (y.at || "") ? 1 : -1));
    (s.cons || []).forEach((c) => {
      (consOf[c.room] = consOf[c.room] || []).push(c);
      if (!c.out) con[c.room] = c;
    });
    Object.values(consOf).forEach((a) => a.sort((x, y) => (x.out || "9") + x.at < (y.out || "9") + y.at ? 1 : -1));
    (s.pics || []).forEach((p) => {
      const k = p.kind + ":" + p.ref;
      (picOf[k] = picOf[k] || []).push(p);
    });
    const rounds = [...new Set(s.bills.map((b) => b.ym))].sort().reverse();
    return { room, prop, bill, byRoom, payOf, con, consOf, picOf, rounds, cur: rounds[0] || null };
  }
  var latest = (ix, roomId) => (ix.byRoom[roomId] || [])[0] || null;
  var waitsMeter = (b, r) => !!r && (needE(r) && !isNum(b.e1) || needW(r) && !isNum(b.w1));
  var resend = (b) => !!b.sentAt && isNum(b.sentTot) && b.sentTot !== b.total;
  var needSend = (b) => b.left > 0 && (!b.sentAt || resend(b));
  var billsOf = (s, ym) => s.bills.filter((b) => b.ym === ym);
  function openableYm(today) {
    const ym = today.slice(0, 7);
    return +today.slice(8, 10) <= 15 ? ymAdd(ym, -1) : ym;
  }
  function nextRound(ix, today) {
    const max = openableYm(today);
    if (!ix.cur) return max;
    const n = ymAdd(ix.cur, 1);
    return n <= max ? n : null;
  }
  function blockers(s, ix) {
    const out = { meter: [], send: [], money: [], missing: [] };
    if (!ix.cur) return out;
    const has = /* @__PURE__ */ new Set();
    billsOf(s, ix.cur).forEach((b) => {
      has.add(b.room);
      if (waitsMeter(b, ix.room[b.room])) out.meter.push(b);
      if (needSend(b)) out.send.push(b);
      if (b.left > 0 && !(ix.payOf[b.id] || []).length) out.money.push(b);
    });
    s.rooms.forEach((r) => {
      if (r.st !== VACANT && !has.has(r.id)) out.missing.push(r);
    });
    return out;
  }
  var blocked = (k) => k.meter.length + k.send.length + k.money.length > 0;
  var rentFor = (r, ym, ix) => {
    const c = ix.con[r.id];
    return c && c.first > 0 && c.firstYm && ymAdd(ym, 1) <= c.firstYm ? 0 : r.rent || 0;
  };
  var ofOld = (r, L, ix) => !!L && ((ix.consOf[r.id] || []).some((c) => c.out && c.bill === L.id) || !!(ix.con[r.id] && ix.con[r.id].prev === L.id));
  function lastMeter(r, k, ix) {
    const L = latest(ix, r.id), c = ix.con[r.id], old = ofOld(r, L, ix);
    if ((!L || old) && c && isNum(c["s" + k])) return c["s" + k];
    const g = old && (ix.consOf[r.id] || []).find((x) => x.out && x.bill === L.id);
    if (g && isNum(g[k + "1"])) return g[k + "1"];
    return L ? isNum(L[k + "1"]) ? L[k + "1"] : L[k + "0"] : null;
  }
  function newBill(r, ym, s, ix) {
    const L = latest(ix, r.id), gone = ofOld(r, L, ix), e = lastMeter(r, "e", ix), w = lastMeter(r, "w", ix), rent = rentFor(r, ym, ix);
    return calc({
      id: ym.replace("-", "") + "-" + r.id,
      room: r.id,
      ym,
      e0: e,
      e1: null,
      w0: w,
      w1: null,
      carry: L && !gone ? L.left : 0,
      disc: 0,
      note: r.rent > 0 && !rent ? "ค่าเช่าเดือนนี้จ่ายตอนเข้าอยู่แล้ว" : "",
      rent,
      er: isNum(r.er) ? r.er : s.set.e,
      wr: isNum(r.wr) ? r.wr : s.set.w,
      tr: s.set.trash ? r.trash || 0 : 0,
      paid: 0,
      paidAt: "",
      sentAt: "",
      sentTot: null
    }, r, s.set);
  }
  var sumPay = (b, pays) => {
    const mine = pays.filter((p) => p.bill === b.id), real = mine.filter((p) => p.amt > 0);
    const paid = r2(real.reduce((a, p) => a + p.amt, 0));
    return { ...b, paid, paidAt: real.map((p) => p.d).sort().pop() || "", left: r2(b.total - paid) };
  };
  var money = (v) => {
    const n = Number(v);
    if (!isFinite(n)) throw err("จำนวนเงินไม่ถูกต้อง");
    return r2(n);
  };
  var numOrNull = (v) => v === "" || v == null ? null : Number(v);
  var need = (x, m) => {
    if (!x) throw err(m);
    return x;
  };
  var latestOnly = (ix, b) => {
    if (latest(ix, b.room).id !== b.id) throw err("บิลใบนี้เป็นรอบเก่า ยอดค้างไปอยู่ในบิลใบใหม่แล้ว ให้ทำที่บิลใบใหม่");
  };
  var fmt = (n) => {
    n = r2(+n || 0);
    const s = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
    return (n < 0 ? "−" : "") + s;
  };
  var BILL_KEYS = ["e0", "e1", "w0", "w1", "rent", "er", "wr", "tr", "carry", "disc", "note"];
  var ROOM_KEYS = ["name", "prop", "addr", "rent", "dep", "trash", "em", "ef", "wm", "wf", "wmin", "st", "ten", "tel", "note", "er", "wr", "vac", "own"];
  var SET_KEYS = ["e", "w", "wminU", "wminB", "trash", "head", "sub", "foot", "due", "acct", "pp", "color"];
  var PIC_KINDS = ["slip", "e", "w", "con", "prop"];
  var CON0 = { id: "", room: "", ten: "", tel: "", start: "", end: "", dep: 0, note: "", out: "", bill: "", e0: null, e1: null, ec: 0, w0: null, w1: null, wc: 0, rent: 0, dmg: 0, dmgNote: "", owe: 0, toBill: 0, kept: 0, back: 0, got: false, pid: "", at: "", first: 0, firstYm: "", se: null, sw: null, prev: "", cut: 0 };
  var OUT0 = { out: "", bill: "", e0: null, e1: null, ec: 0, w0: null, w1: null, wc: 0, rent: 0, dmg: 0, dmgNote: "", owe: 0, toBill: 0, kept: 0, back: 0, got: false, pid: "", cut: 0 };
  var isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
  var skipIn = (r, ym) => ({ ...r, skip: [...new Set((r.skip || "").split(" ").filter(Boolean).concat(ym))].sort().slice(-4).join(" ") });
  function recDue(s, today) {
    const out = [], cur = today.slice(0, 7), have = new Set(s.exps.map((e) => e.id));
    (s.recs || []).forEach((r) => [ymAdd(cur, -1), cur].forEach((ym) => {
      if (ym < r.from || (r.skip || "").split(" ").includes(ym)) return;
      const [y, m] = ym.split("-").map(Number), d = ym + "-" + pad(Math.min(r.day, new Date(Date.UTC(y, m, 0)).getUTCDate())), eid = "a-" + r.id + "-" + ym.replace("-", "");
      if (d <= today && !have.has(eid)) out.push({ r, ym, d, eid });
    }));
    return out.sort((a, b) => a.d.localeCompare(b.d));
  }
  var allPaid = (s, ix) => {
    const l = ix.cur ? billsOf(s, ix.cur) : [];
    return l.length > 0 && l.every((b) => b.left <= 0 && !waitsMeter(b, ix.room[b.room]));
  };
  function autoOps(s, today, open2) {
    const ix = index(s), n = nextRound(ix, today), out = [];
    if (open2 && today.slice(8) === "01" && n && ymAdd(n, 1) === today.slice(0, 7) && allPaid(s, ix)) out.push({ op: "open", ym: n });
    recDue(s, today).filter((x) => x.r.fixed).forEach((x) => out.push({ op: "exp", eid: x.eid, d: x.d, cat: x.r.cat, prop: x.r.prop, amt: x.r.amt, note: x.r.note }));
    return out;
  }
  function settleCalc(s, ix, r, o) {
    const L0 = latest(ix, r.id), L = ofOld(r, L0, ix) ? null : L0, c = ix.con[r.id], last = (k) => lastMeter(r, k, ix), cut = L && o.noRent ? L.rent : 0;
    const e0 = needE(r) ? last("e") : null, w0 = needW(r) ? last("w") : null, e1 = needE(r) && isNum(o.e1) ? o.e1 : e0, w1 = needW(r) && isNum(o.w1) ? o.w1 : w0;
    const er = isNum(r.er) ? r.er : s.set.e, wr = isNum(r.wr) ? r.wr : s.set.w, eu = needE(r) ? units(e0, e1) || 0 : 0, wu = needW(r) ? units(w0, w1) || 0 : 0;
    const ec = r2(eu * er), wc = r2(wu > 0 && r.wmin && wu < (s.set.wminU || 0) ? s.set.wminB || 0 : wu * wr);
    const dep = isNum(o.dep) ? o.dep : c ? c.dep : r.dep || 0, rent = o.rent || 0, dmg = o.dmg || 0, owe = L ? r2(L.left - cut) : 0;
    const charge = r2(ec + wc + rent + dmg), back = r2(dep - owe - charge), short = back < 0 ? -back : 0, got = !!o.got && short > 0;
    const debt = Math.max(0, owe), toBill = got ? debt : Math.min(debt, dep), kept = got ? charge : Math.min(charge, r2(dep - toBill - Math.min(0, owe)));
    return { cut, bill: L0 ? L0.id : "", e0, e1, eu, er, ec, w0, w1, wu, wr, wc, dep, rent, dmg, owe, charge, back, short, got, toBill: r2(toBill), kept: r2(Math.max(0, kept) + Math.min(0, owe)) };
  }
  function apply(s, o, now) {
    const ix = index(s), ch = { bills: [], pays: [], rooms: [], exps: [], props: [], cons: [], pics: [], recs: [] }, del = { pays: [], exps: [], cons: [], pics: [], recs: [] };
    const done = (msg, extra) => ({ ch, del, msg, ...extra });
    const bill = () => need(ix.bill[o.bill], "ไม่พบบิลใบนี้ ลองกดอัปเดตข้อมูล");
    const room = () => need(ix.room[o.room], "ไม่พบห้องนี้ ลองกดอัปเดตข้อมูล");
    switch (o.op) {
      case "meter": {
        const b = bill(), r = ix.room[b.room];
        latestOnly(ix, b);
        const n = { ...b };
        ["e0", "e1", "w0", "w1"].forEach((k) => {
          if (k in o) n[k] = numOrNull(o[k]);
        });
        if (needE(r)) {
          const m = badReading(n.e0, n.e1, "e");
          if (m) throw err("มิเตอร์ไฟ " + m);
        }
        if (needW(r)) {
          const m = badReading(n.w0, n.w1, "w");
          if (m) throw err("มิเตอร์น้ำ " + m);
        }
        ch.bills.push(calc(n, r, s.set));
        return done("บันทึกแล้ว");
      }
      case "bill": {
        const b = bill(), r = ix.room[b.room];
        latestOnly(ix, b);
        const n = { ...b };
        BILL_KEYS.forEach((k) => {
          if (k in o.set) n[k] = k === "note" ? String(o.set[k] || "") : ["e0", "e1", "w0", "w1"].includes(k) ? numOrNull(o.set[k]) : money(o.set[k] || 0);
        });
        if (needE(r)) {
          const m = badReading(n.e0, n.e1, "e");
          if (m) throw err("มิเตอร์ไฟ " + m);
        }
        if (needW(r)) {
          const m = badReading(n.w0, n.w1, "w");
          if (m) throw err("มิเตอร์น้ำ " + m);
        }
        if (n.disc < 0) throw err("ส่วนลดติดลบไม่ได้");
        const c = calc(n, r, s.set);
        if (c.total < 0) throw err("ยอดบิลติดลบ ตรวจส่วนลดอีกครั้ง");
        ch.bills.push(c);
        return done("แก้บิลแล้ว");
      }
      case "rebill": {
        const b = bill(), r = ix.room[b.room];
        latestOnly(ix, b);
        ch.bills.push(calc({ ...b, rent: rentFor(r, b.ym, ix), er: isNum(r.er) ? r.er : s.set.e, wr: isNum(r.wr) ? r.wr : s.set.w, tr: s.set.trash ? r.trash || 0 : 0 }, r, s.set));
        return done("คิดบิลใหม่แล้ว");
      }
      case "sent": {
        const b = bill();
        if (waitsMeter(b, ix.room[b.room])) throw err("ห้องนี้ยังไม่ได้จดมิเตอร์");
        ch.bills.push({ ...b, sentAt: now.at, sentTot: b.total });
        return done("บันทึกว่าส่งบิลแล้ว");
      }
      case "unsent": {
        ch.bills.push({ ...bill(), sentAt: "", sentTot: null });
        return done("กลับเป็นยังไม่ได้ส่ง");
      }
      case "pay": {
        const b = bill();
        latestOnly(ix, b);
        need(o.pid, "รายการไม่ครบ");
        if (s.pays.some((p2) => p2.id === o.pid)) return done("บันทึกไว้แล้ว");
        if (waitsMeter(b, ix.room[b.room])) throw err("ห้องนี้ยังไม่ได้จดมิเตอร์ ยอดยังไม่ครบ");
        const amt = money(o.amt);
        if (amt <= 0) throw err("ใส่จำนวนเงินที่รับ");
        if (amt > b.left) throw err("เกินยอดค้าง " + fmt(b.left) + " บาท");
        const d = o.d || now.d;
        if (d > now.d) throw err("วันที่รับเงินเป็นวันข้างหน้า");
        const p = { id: o.pid, bill: b.id, d, amt, note: o.note || (amt === b.left ? "รับครบ" : "จ่ายแล้ว ยังค้าง " + r2(b.left - amt) + " บาท"), at: now.at };
        ch.pays.push(p);
        ch.bills.push(sumPay(b, s.pays.concat(p)));
        return done("รับเงิน " + fmt(amt) + " บาทแล้ว");
      }
      case "defer": {
        const b = bill();
        latestOnly(ix, b);
        need(o.pid, "รายการไม่ครบ");
        if (s.pays.some((p) => p.id === o.pid)) return done("บันทึกไว้แล้ว");
        if (b.left <= 0) throw err("บิลใบนี้จ่ายครบแล้ว");
        if (waitsMeter(b, ix.room[b.room])) throw err("ห้องนี้ยังไม่ได้จดมิเตอร์");
        ch.pays.push({ id: o.pid, bill: b.id, d: now.d, amt: 0, note: "ยังไม่จ่าย ยกยอดไปบิลเดือนหน้า", at: now.at });
        ch.bills.push(b);
        return done("ยกยอดไปบิลเดือนหน้าแล้ว");
      }
      case "unpay": {
        const p = s.pays.find((x) => x.id === o.pid);
        if (!p) return done("ลบไปแล้ว");
        const b = need(ix.bill[p.bill], "ไม่พบบิลของรายการนี้");
        latestOnly(ix, b);
        del.pays.push(p.id);
        ch.bills.push(sumPay(b, s.pays.filter((x) => x.id !== p.id)));
        return done("ลบรายการรับเงินแล้ว");
      }
      case "open": {
        const n = nextRound(ix, now.d);
        if (ix.cur === o.ym) return done("เปิดรอบนี้ไว้แล้ว");
        if (!n || n !== o.ym) throw err("ยังเปิดรอบนี้ไม่ได้");
        const k = blockers(s, ix);
        if (blocked(k)) throw err("ยังเปิดรอบใหม่ไม่ได้ เหลือจดมิเตอร์ " + k.meter.length + " ส่งบิล " + k.send.length + " กดรับเงิน " + k.money.length + " ห้อง");
        s.rooms.forEach((r) => {
          if (r.st !== VACANT) ch.bills.push(newBill(r, n, s, ix));
        });
        if (!ch.bills.length) throw err("ไม่มีห้องที่มีผู้เช่า");
        return done("เปิดรอบ " + roundName(n) + " แล้ว " + ch.bills.length + " ห้อง");
      }
      case "addbill": {
        const r = room();
        need(ix.cur, "ยังไม่มีรอบบิล");
        if (s.bills.some((b) => b.room === r.id && b.ym === ix.cur)) return done("ห้องนี้มีบิลรอบนี้แล้ว");
        if (r.st === VACANT) throw err("ห้องนี้ว่างอยู่");
        ch.bills.push(newBill(r, ix.cur, s, ix));
        return done("สร้างบิลให้ห้องนี้แล้ว");
      }
      case "room": {
        const old = o.room ? ix.room[o.room] : null;
        if (!old && !/^R\d+$/.test(o.room || "")) throw err("รหัสห้องไม่ถูกต้อง");
        const base = { id: o.room, name: "", prop: "", addr: "", rent: 0, dep: 0, trash: 20, em: METER, ef: 0, wm: METER, wf: 0, wmin: true, st: TENANT, ten: "", tel: "", note: "", er: null, wr: null, vac: "", own: "เรา" };
        const n = { ...old || base };
        ROOM_KEYS.forEach((k) => {
          if (k in o.set) n[k] = ["rent", "dep", "trash", "ef", "wf"].includes(k) ? money(o.set[k] || 0) : ["er", "wr"].includes(k) ? numOrNull(o.set[k]) : k === "wmin" ? !!o.set[k] : String(o.set[k] == null ? "" : o.set[k]).trim();
        });
        if (!n.name) throw err("ใส่ชื่อห้อง");
        if (!ix.prop[n.prop]) throw err("เลือกที่พัก");
        if (s.rooms.some((r) => r.id !== n.id && r.name === n.name)) throw err("มีห้องชื่อนี้อยู่แล้ว");
        ch.rooms.push(n);
        const c = ix.con[n.id];
        if (c && (c.ten !== n.ten || c.tel !== n.tel || c.dep !== n.dep)) ch.cons.push({ ...c, ten: n.ten, tel: n.tel, dep: n.dep });
        return done(old ? "แก้ข้อมูลห้องแล้ว" : "เพิ่มห้องแล้ว");
      }
      case "moveout": {
        const r = room();
        if (r.st === VACANT) return done("ห้องนี้ว่างอยู่แล้ว");
        const [y, m, d] = now.d.split("-").map(Number);
        ch.rooms.push({ ...r, st: VACANT, ten: "", tel: "", vac: o.d || now.d, note: ["ย้ายออก " + d + "/" + m + "/" + y, r.ten && "ผู้เช่าเดิม " + r.ten, r.note].filter(Boolean).join(" · ") });
        return done(r.name + " เป็นห้องว่างแล้ว");
      }
      case "movein": {
        const r = room();
        ch.rooms.push({ ...r, st: TENANT, ten: String(o.ten || "").trim(), tel: String(o.tel || "").trim(), vac: "" });
        return done(r.name + " มีผู้เช่าแล้ว");
      }
      case "con": {
        const r = room(), c = ix.con[r.id], x = o.set || {}, n = { ...c || { ...CON0, id: need(o.cid, "รายการไม่ครบ"), room: r.id, ten: r.st === VACANT ? "" : r.ten, tel: r.st === VACANT ? "" : r.tel, dep: r.dep || 0, at: now.at } };
        ["ten", "tel", "start", "end", "note"].forEach((k) => {
          if (k in x) n[k] = String(x[k] == null ? "" : x[k]).trim();
        });
        if ("dep" in x) n.dep = money(x.dep || 0);
        if (!c && r.st === VACANT) {
          const L = latest(ix, r.id);
          n.prev = L ? L.id : "";
        }
        if ("first" in x) n.first = money(x.first || 0);
        if ("firstYm" in x) n.firstYm = /^\d{4}-\d{2}$/.test(x.firstYm) ? x.firstYm : "";
        if ("se" in x) n.se = numOrNull(x.se);
        if ("sw" in x) n.sw = numOrNull(x.sw);
        if (n.first < 0) throw err("ค่าเช่าติดลบไม่ได้");
        if ([n.se, n.sw].some((v) => v != null && !(v >= 0 && v < WRAP))) throw err("เลขมิเตอร์ต้องไม่เกิน 4 หลัก");
        if (n.dep < 0) throw err("เงินประกันติดลบไม่ได้");
        if (n.start && !isDay(n.start) || n.end && !isDay(n.end)) throw err("วันที่ไม่ถูกต้อง");
        if (n.start && n.end && n.end <= n.start) throw err("วันหมดสัญญาต้องหลังวันเข้าอยู่");
        const isNew = r.st === VACANT;
        ch.cons.push(n);
        ch.rooms.push({ ...r, st: TENANT, ten: n.ten, tel: n.tel, dep: n.dep, vac: "" });
        return done(isNew ? r.name + " มีผู้เช่าแล้ว" : "บันทึกสัญญาแล้ว");
      }
      case "uncon": {
        const c = (s.cons || []).find((x) => x.id === o.cid);
        if (c && c.out) throw err("สัญญานี้ปิดไปแล้ว");
        if (c) del.cons.push(c.id);
        return done("ลบสัญญาแล้ว");
      }
      case "settle": {
        const r = room(), L0 = latest(ix, r.id), L = ofOld(r, L0, ix) ? null : L0, old = ix.con[r.id], d = o.d || now.d;
        if ((s.cons || []).some((c2) => c2.id === o.cid && c2.out)) return done("บันทึกไว้แล้ว");
        if (r.st === VACANT) throw err("ห้องนี้ว่างอยู่แล้ว");
        if (!isDay(d) || d > now.d) throw err("วันย้ายออกเป็นวันข้างหน้า");
        if (L && waitsMeter(L, r)) throw err("จดมิเตอร์บิลรอบนี้ของห้องก่อน");
        const v = { e1: numOrNull(o.e1), w1: numOrNull(o.w1), dep: "dep" in o ? money(o.dep || 0) : void 0, rent: money(o.rent || 0), dmg: money(o.dmg || 0), got: o.got, noRent: o.noRent };
        if (v.rent < 0 || v.dmg < 0 || v.dep < 0) throw err("จำนวนเงินติดลบไม่ได้");
        const k = settleCalc(s, ix, r, v);
        if (needE(r)) {
          const m = badReading(k.e0, k.e1, "e");
          if (m) throw err("มิเตอร์ไฟ " + m);
        }
        if (needW(r)) {
          const m = badReading(k.w0, k.w1, "w");
          if (m) throw err("มิเตอร์น้ำ " + m);
        }
        const c = { ...old || { ...CON0, id: need(o.cid, "รายการไม่ครบ"), room: r.id, ten: r.ten, tel: r.tel, at: now.at }, out: d, bill: k.bill, dmgNote: String(o.dmgNote || "").trim(), pid: "" };
        ["e0", "e1", "ec", "w0", "w1", "wc", "dep", "rent", "dmg", "owe", "toBill", "kept", "back", "got", "cut"].forEach((f) => {
          c[f] = k[f];
        });
        const M = L && k.cut ? { ...L, disc: r2(L.disc + k.cut), total: r2(L.total - k.cut), left: r2(L.left - k.cut) } : L;
        if (M && M !== L && M.left <= 0) ch.bills.push({ ...M, sentAt: L.sentAt || now.at, sentTot: M.total });
        if (M && M.left > 0) {
          c.pid = need(o.pid, "รายการไม่ครบ");
          const p = { id: o.pid, bill: L.id, d, amt: k.toBill, note: k.toBill > 0 ? "หักจากเงินประกันตอนย้ายออก" : "ย้ายออก ยังค้าง", at: now.at };
          ch.pays.push(p);
          ch.bills.push({ ...sumPay(M, s.pays.concat(p)), sentAt: L.sentAt || now.at, sentTot: M.total });
        }
        ch.cons.push(c);
        ch.rooms.push({ ...r, st: VACANT, ten: "", tel: "", vac: d });
        return done(r.name + " ย้ายออกแล้ว");
      }
      case "unsettle": {
        const c = need((s.cons || []).find((x) => x.id === o.cid), "ไม่พบสัญญานี้"), r = need(ix.room[c.room], "ไม่พบห้องนี้"), L = latest(ix, r.id);
        if (!c.out) return done("ยกเลิกไปแล้ว");
        if (r.st !== VACANT || L && L.id !== c.bill) throw err("ยกเลิกไม่ได้แล้ว ห้องนี้มีคนใหม่หรือเปิดรอบใหม่ไปแล้ว");
        const M = L && c.cut ? { ...L, disc: r2(L.disc - c.cut), total: r2(L.total + c.cut), sentTot: r2(L.total + c.cut) } : L;
        if (c.pid && s.pays.some((p) => p.id === c.pid)) del.pays.push(c.pid);
        if (L && (c.pid || c.cut)) ch.bills.push(sumPay(M, s.pays.filter((p) => p.id !== c.pid)));
        ch.cons.push({ ...c, ...OUT0 });
        ch.rooms.push({ ...r, st: TENANT, ten: c.ten, tel: c.tel, vac: "" });
        return done("ยกเลิกการย้ายออกแล้ว");
      }
      case "pic": {
        if (!/^[a-z0-9]{24,40}$/.test(o.pic || "") || !PIC_KINDS.includes(o.kind)) throw err("รูปไม่ถูกต้อง");
        if (!(o.kind === "prop" ? ix.prop[o.ref] : o.kind === "con" ? (s.cons || []).some((c) => c.id === o.ref) : ix.bill[o.ref])) throw err("ไม่พบรายการของรูปนี้");
        ch.pics.push({ id: o.pic, kind: o.kind, ref: o.ref, at: now.at });
        if (["e", "w", "prop"].includes(o.kind)) (ix.picOf[o.kind + ":" + o.ref] || []).forEach((p) => {
          if (p.id !== o.pic) del.pics.push(p.id);
        });
        return done("เก็บรูปแล้ว");
      }
      case "unpic": {
        if ((s.pics || []).some((p) => p.id === o.pic)) del.pics.push(o.pic);
        return done("ลบรูปแล้ว");
      }
      case "exp": {
        if (s.exps.some((e) => e.id === o.eid)) return done("ลงไว้แล้ว");
        const n = { id: need(o.eid, "รายการไม่ครบ"), d: o.d || now.d, cat: need(String(o.cat || "").trim(), "เลือกว่าเป็นรายจ่ายอะไร"), prop: o.prop || "", amt: money(o.amt), note: String(o.note || "").trim(), at: now.at };
        if (n.amt <= 0) throw err("ใส่จำนวนเงิน");
        ch.exps.push(n);
        return done("บันทึกรายจ่าย " + fmt(n.amt) + " บาทแล้ว");
      }
      case "rec": {
        const old = (s.recs || []).find((x2) => x2.id === o.rid), x = o.set || {}, n = { ...old || { id: need(o.rid, "รายการไม่ครบ"), cat: "", prop: "", amt: 0, day: 1, note: "", fixed: false, from: now.d.slice(0, 7), skip: "", at: now.at } };
        ["cat", "prop", "note"].forEach((k) => {
          if (k in x) n[k] = String(x[k] || "").trim();
        });
        if ("amt" in x) n.amt = money(x.amt || 0);
        if ("day" in x) n.day = Number(x.day);
        if ("fixed" in x) n.fixed = !!x.fixed;
        if (!n.cat) throw err("เลือกว่าเป็นรายจ่ายอะไร");
        if (!(n.day >= 1 && n.day <= 31) || n.day % 1) throw err("วันที่ต้องเป็น 1 ถึง 31");
        if (n.amt < 0 || n.fixed && !(n.amt > 0)) throw err("ใส่จำนวนเงิน");
        ch.recs.push(n);
        return done(old ? "แก้รายจ่ายประจำแล้ว" : "ตั้งรายจ่ายประจำแล้ว");
      }
      case "unrec": {
        if ((s.recs || []).some((x) => x.id === o.rid)) del.recs.push(o.rid);
        return done("เลิกรายจ่ายประจำแล้ว");
      }
      case "skiprec": {
        const r = need((s.recs || []).find((x) => x.id === o.rid), "ไม่พบรายการนี้");
        ch.recs.push(skipIn(r, o.ym));
        return done("ข้ามเดือนนี้แล้ว");
      }
      case "unexp": {
        const m = /^a-(.+)-(\d{6})$/.exec(o.eid || ""), rc = m && (s.recs || []).find((x) => x.id === m[1]);
        if (rc) ch.recs.push(skipIn(rc, m[2].slice(0, 4) + "-" + m[2].slice(4)));
        if (s.exps.some((e) => e.id === o.eid)) del.exps.push(o.eid);
        return done("ลบรายจ่ายแล้ว");
      }
      case "set": {
        const n = { ...s.set };
        SET_KEYS.forEach((k) => {
          if (k in o.set) n[k] = ["e", "w", "wminU", "wminB"].includes(k) ? money(o.set[k] || 0) : k === "trash" ? !!o.set[k] : String(o.set[k] == null ? "" : o.set[k]).trim();
        });
        if (!(n.e > 0) || !(n.w > 0)) throw err("ใส่ราคาไฟและน้ำต่อหน่วย");
        return done("บันทึกการตั้งค่าแล้ว", { set: n });
      }
    }
    throw err("ไม่รู้จักคำสั่งนี้");
  }
  function merge(s, res) {
    const up = (list, add, gone) => {
      if (!(add && add.length) && !(gone && gone.length)) return list;
      const m = new Map(list.map((x) => [x.id, x]));
      (add || []).forEach((x) => m.set(x.id, x));
      (gone || []).forEach((i) => m.delete(i));
      return [...m.values()];
    };
    const c = res.ch || {}, d = res.del || {};
    return { ...s, bills: up(s.bills, c.bills), pays: up(s.pays, c.pays, d.pays), rooms: up(s.rooms, c.rooms), props: up(s.props, c.props), exps: up(s.exps, c.exps, d.exps), cons: up(s.cons || [], c.cons, d.cons), pics: up(s.pics || [], c.pics, d.pics), recs: up(s.recs || [], c.recs, d.recs), set: res.set || s.set };
  }
  function totals(list) {
    const t = { n: 0, rent: 0, ec: 0, wc: 0, tr: 0, carry: 0, disc: 0, total: 0, paid: 0, left: 0, eu: 0, wu: 0 };
    list.forEach((b) => {
      t.n++;
      ["rent", "ec", "wc", "tr", "carry", "disc", "total", "paid", "left", "eu", "wu"].forEach((k) => {
        t[k] = r2(t[k] + (b[k] || 0));
      });
    });
    t.fresh = r2(t.total - t.carry);
    return t;
  }

  // src/server.js
  var TAB = { set: 1002, props: 1003, rooms: 1004, bills: 1005, pays: 967952866, exps: 1008 };
  var LOG = "เว็บ_ประวัติ";
  var OWN = { cons: "เว็บ_สัญญา", pics: "เว็บ_รูป", recs: "เว็บ_รายจ่ายประจำ" };
  var MAP = {
    bills: { id: ["ReadingID", "s"], room: ["RoomID", "s"], ym: ["เดือน", "m"], e0: ["ไฟครั้งก่อน", "n"], e1: ["ไฟครั้งนี้", "n"], w0: ["น้ำครั้งก่อน", "n"], w1: ["น้ำครั้งนี้", "n"], carry: ["ค้างยกมา", "z"], disc: ["ส่วนลด", "z"], note: ["หมายเหตุ", "s"], rent: ["ค่าเช่า", "z"], er: ["อัตราไฟ", "z"], eu: ["หน่วยไฟ", "z"], ec: ["ค่าไฟ", "z"], wr: ["อัตราน้ำ", "z"], wu: ["หน่วยน้ำ", "z"], wc: ["ค่าน้ำ", "z"], tr: ["ค่าขยะ", "z"], total: ["รวม", "z"], paid: ["รับแล้ว", "z"], paidAt: ["วันที่รับเงิน", "d"], left: ["คงเหลือ", "z"], sentAt: ["ส่งบิลเมื่อ", "t"], sentTot: ["ยอดตอนส่ง", "n"] },
    rooms: { id: ["RoomID", "s"], name: ["ชื่อห้อง", "s"], prop: ["PropertyID", "s"], addr: ["ที่อยู่", "s"], rent: ["ค่าเช่า", "z"], dep: ["เงินประกัน", "z"], trash: ["ค่าขยะ", "z"], em: ["แบบค่าไฟ", "s"], ef: ["ค่าไฟเหมา", "z"], wm: ["แบบค่าน้ำ", "s"], wf: ["ค่าน้ำเหมา", "z"], wmin: ["น้ำขั้นต่ำ", "คิด|ไม่คิด"], st: ["สถานะ", "s"], ten: ["ผู้เช่า", "s"], tel: ["เบอร์โทร", "s"], note: ["หมายเหตุ", "s"], er: ["อัตราไฟพิเศษ", "n"], wr: ["อัตราน้ำพิเศษ", "n"], vac: ["ว่างตั้งแต่", "d"], own: ["เจ้าของ", "s"] },
    props: { id: ["PropertyID", "s"], name: ["ชื่อที่พัก", "s"], acct: ["บัญชีรับเงินเฉพาะ", "s"], pp: ["พร้อมเพย์เฉพาะ", "s"] },
    pays: { id: ["PaymentID", "s"], bill: ["ReadingID", "s"], d: ["วันที่", "d"], amt: ["จำนวน", "z"], note: ["หมายเหตุ", "s"], at: ["บันทึกเมื่อ", "t"] },
    exps: { id: ["ExpenseID", "s"], d: ["วันที่", "d"], cat: ["หมวด", "s"], prop: ["PropertyID", "s"], amt: ["จำนวน", "z"], note: ["หมายเหตุ", "s"], at: ["บันทึกเมื่อ", "t"] },
    cons: { id: ["รหัส", "s"], room: ["RoomID", "s"], ten: ["ผู้เช่า", "s"], tel: ["เบอร์โทร", "s"], start: ["วันเข้าอยู่", "d"], end: ["วันหมดสัญญา", "d"], dep: ["เงินประกัน", "z"], note: ["หมายเหตุ", "s"], out: ["วันย้ายออก", "d"], bill: ["บิลสุดท้าย", "s"], e0: ["ไฟก่อนออก", "n"], e1: ["ไฟวันออก", "n"], ec: ["ค่าไฟช่วงสุดท้าย", "z"], w0: ["น้ำก่อนออก", "n"], w1: ["น้ำวันออก", "n"], wc: ["ค่าน้ำช่วงสุดท้าย", "z"], rent: ["ค่าเช่าช่วงสุดท้าย", "z"], dmg: ["ค่าเสียหาย", "z"], dmgNote: ["เสียหายอะไร", "s"], owe: ["บิลค้าง", "z"], toBill: ["หักเข้าบิล", "z"], kept: ["หักไว้นอกบิล", "z"], back: ["คืนประกัน", "z"], got: ["เก็บส่วนที่ขาดแล้ว", "ใช่|ไม่"], pid: ["PaymentID", "s"], at: ["บันทึกเมื่อ", "t"], first: ["ค่าเช่าแรกเข้า", "z"], firstYm: ["ค่าเช่าแรกเข้าของเดือน", "s"], se: ["ไฟวันเข้า", "n"], sw: ["น้ำวันเข้า", "n"], prev: ["บิลคนก่อน", "s"], cut: ["ตัดค่าเช่าเดือนที่ไม่ได้อยู่", "z"] },
    recs: { id: ["รหัส", "s"], cat: ["หมวด", "s"], prop: ["PropertyID", "s"], amt: ["จำนวน", "z"], day: ["ทุกวันที่", "z"], note: ["หมายเหตุ", "s"], fixed: ["ยอดเท่าเดิม", "ใช่|ไม่"], from: ["เริ่มเดือน", "s"], skip: ["เดือนที่ข้าม", "s"], at: ["บันทึกเมื่อ", "t"] },
    pics: { id: ["รหัสรูป", "s"], kind: ["ชนิด", "s"], ref: ["ของรายการ", "s"], at: ["บันทึกเมื่อ", "t"] },
    set: { id: ["ID", "s"], e: ["ค่าไฟต่อหน่วย", "z"], w: ["ค่าน้ำต่อหน่วย", "z"], wminU: ["น้ำขั้นต่ำหน่วย", "z"], wminB: ["ค่าน้ำขั้นต่ำ", "z"], trash: ["เก็บค่าขยะ", "เก็บ|ไม่เก็บ"], head: ["หัวบิล", "s"], sub: ["บรรทัดรองหัวบิล", "s"], foot: ["ข้อความท้ายบิล", "s"], due: ["กำหนดชำระ", "s"], acct: ["บัญชีรับเงิน", "s"], pp: ["พร้อมเพย์", "s"], color: ["สีบิล", "s"] }
  };
  var TEXT_SAFE = { bills: ["id", "room"], rooms: ["id", "tel"], pays: ["id", "bill"], exps: ["id"], props: ["pp", "acct"], cons: ["id", "room", "tel", "bill", "pid", "firstYm", "prev"], pics: ["id", "kind", "ref"], recs: ["id", "from", "skip"], set: ["pp", "acct"] };
  var CATS = ["ค่าซ่อมแซม", "ค่าไฟหลวง", "ค่าน้ำหลวง", "ค่าแรงช่าง/คนงาน", "ภาษีและค่าธรรมเนียม", "ซื้อของใช้/อุปกรณ์", "อื่นๆ"];
  var ss;
  var tz;
  var props = () => PropertiesService.getScriptProperties();
  var bad = (m, code) => {
    const e = new Error(m);
    e.user = 1;
    if (code) e.code = code;
    return e;
  };
  var day = (v, f) => Utilities.formatDate(v, tz, f);
  var isDate = (v) => Object.prototype.toString.call(v) === "[object Date]";
  function read(v, t) {
    if (t === "n" || t === "z") {
      if (v === "" || v == null) return t === "z" ? 0 : null;
      const n = typeof v === "number" ? v : Number(String(v).replace(/,/g, ""));
      return isFinite(n) ? n : t === "z" ? 0 : null;
    }
    if (t === "d" || t === "t" || t === "m") {
      if (v === "" || v == null) return "";
      const f = t === "m" ? "yyyy-MM" : t === "d" ? "yyyy-MM-dd" : "yyyy-MM-dd HH:mm:ss";
      if (isDate(v)) return day(v, f);
      const s = String(v).trim(), a = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s*(.*)$/.exec(s), iso = a ? a[3] + "-" + pad(a[2]) + "-" + pad(a[1]) + (a[4] ? " " + a[4] : "") : s.replace("T", " ");
      return iso.slice(0, f.length);
    }
    if (t.indexOf("|") > 0) return String(v).trim() === t.split("|")[0];
    return String(v == null ? "" : v).trim();
  }
  function write(v, t) {
    if (t === "n") return v == null ? "" : v;
    if (t === "z") return v || 0;
    if (t === "d") return v ? Utilities.parseDate(v, tz, "yyyy-MM-dd") : "";
    if (t === "t") return v ? Utilities.parseDate(v, tz, "yyyy-MM-dd HH:mm:ss") : "";
    if (t === "m") return Utilities.parseDate(v + "-01", tz, "yyyy-MM-dd");
    if (t.indexOf("|") > 0) return t.split("|")[v ? 0 : 1];
    return v == null ? "" : String(v).replace(/^=+/, "");
  }
  var asText = (k, f, v) => (TEXT_SAFE[k] || []).includes(f) || MAP[k][f][1] === "s" && /^[\d\s.,:\/+-]+$/.test(v || "");
  function open() {
    ss = ss || SpreadsheetApp.getActive();
    tz = tz || ss.getSpreadsheetTimeZone();
    return ss;
  }
  function sheetOf(k) {
    const s = open().getSheets().find((x) => x.getSheetId() === TAB[k]);
    if (!s) throw new Error("ไม่พบแท็บ " + k);
    return s;
  }
  function table(k) {
    if (OWN[k] && !open().getSheetByName(OWN[k])) return { k, sh: null, rows: [], at: {} };
    const sh = OWN[k] ? ss.getSheetByName(OWN[k]) : sheetOf(k), raw = sh.getDataRange().getValues(), head = raw[0].map((x) => String(x).trim()), m = MAP[k], col = {}, rows = [], at = {};
    Object.keys(m).forEach((f) => {
      const i = head.indexOf(m[f][0]);
      if (i >= 0) col[f] = i;
    });
    if (col.id == null && k !== "set") throw new Error("แท็บ " + k + " ไม่มีช่อง " + m.id[0]);
    for (let r = 1; r < raw.length; r++) {
      if (k !== "set" && String(raw[r][col.id]).trim() === "") continue;
      const o = {};
      Object.keys(m).forEach((f) => {
        o[f] = col[f] == null ? read("", m[f][1]) : read(raw[r][col[f]], m[f][1]);
      });
      rows.push(o);
      at[o.id] = r + 1;
      if (k === "set") break;
    }
    return { k, sh, head, col, rows, at, width: head.length, last: raw.length };
  }
  function load() {
    const t = {};
    Object.keys(TAB).concat(Object.keys(OWN)).forEach((k) => {
      t[k] = table(k);
    });
    return { t, s: { set: t.set.rows[0] || {}, props: t.props.rows, rooms: t.rooms.rows, bills: t.bills.rows, pays: t.pays.rows, exps: t.exps.rows, cons: t.cons.rows, pics: t.pics.rows, recs: t.recs.rows } };
  }
  function grow(tb) {
    if (!OWN[tb.k] || !tb.sh) return;
    const miss = Object.keys(MAP[tb.k]).filter((f) => tb.col[f] == null);
    if (!miss.length) return;
    tb.sh.getRange(1, tb.width + 1, 1, miss.length).setValues([miss.map((f) => MAP[tb.k][f][0])]);
    miss.forEach((f, i) => {
      tb.col[f] = tb.width + i;
    });
    tb.width += miss.length;
  }
  function patch(tb, old, now, row) {
    grow(tb);
    const cells = Object.keys(MAP[tb.k]).filter((f) => tb.col[f] != null && old[f] !== now[f]).map((f) => ({ f, c: tb.col[f], v: write(now[f], MAP[tb.k][f][1]) })).sort((a, b) => a.c - b.c);
    for (let i = 0; i < cells.length; ) {
      let j = i;
      while (j + 1 < cells.length && cells[j + 1].c === cells[j].c + 1) j++;
      const seg = cells.slice(i, j + 1), rg = tb.sh.getRange(row, seg[0].c + 1, 1, seg.length);
      seg.forEach((x) => {
        if (asText(tb.k, x.f, x.v)) tb.sh.getRange(row, x.c + 1).setNumberFormat("@");
      });
      rg.setValues([seg.map((x) => x.v)]);
      i = j + 1;
    }
  }
  function append(tb, list) {
    if (!list.length) return;
    if (!tb.sh) {
      const f = Object.keys(MAP[tb.k]);
      tb.sh = open().insertSheet(OWN[tb.k], ss.getSheets().length);
      tb.sh.getRange(1, 1, 1, f.length).setValues([f.map((x) => MAP[tb.k][x][0])]);
      tb.sh.setFrozenRows(1);
      tb.col = {};
      f.forEach((x, i) => {
        tb.col[x] = i;
      });
      tb.width = f.length;
      tb.last = 1;
    }
    grow(tb);
    const m = MAP[tb.k], start = tb.last + 1, need2 = start + list.length - 1;
    if (tb.sh.getMaxRows() < need2) tb.sh.insertRowsAfter(tb.sh.getMaxRows(), need2 - tb.sh.getMaxRows());
    const rg = tb.sh.getRange(start, 1, list.length, tb.width);
    if (tb.last > 1) tb.sh.getRange(tb.last, 1, 1, tb.width).copyTo(rg, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    Object.keys(m).forEach((f) => {
      if (tb.col[f] == null) return;
      const c = tb.sh.getRange(start, tb.col[f] + 1, list.length, 1), t = m[f][1];
      if (list.some((o) => asText(tb.k, f, o[f]))) c.setNumberFormat("@");
      else if (t === "d" || t === "m") c.setNumberFormat("dd/mm/yyyy");
      else if (t === "t") c.setNumberFormat("dd/mm/yyyy hh:mm:ss");
    });
    rg.setValues(list.map((o) => {
      const a = new Array(tb.width).fill("");
      Object.keys(m).forEach((f) => {
        if (tb.col[f] != null) a[tb.col[f]] = write(o[f], m[f][1]);
      });
      return a;
    }));
    list.forEach((o, i) => {
      tb.at[o.id] = start + i;
    });
    tb.last += list.length;
  }
  function save(t, before, after, touched, gone) {
    ["rooms", "bills", "pays", "exps", "props", "cons", "pics", "recs"].forEach((k) => {
      const ids = touched[k];
      if (!ids || !ids.size) return;
      const was = new Map(before[k].map((x) => [x.id, x])), cur = new Map(after[k].map((x) => [x.id, x])), fresh = [];
      ids.forEach((id) => {
        const n = cur.get(id);
        if (!n) return;
        if (was.has(id)) patch(t[k], was.get(id), n, t[k].at[id]);
        else fresh.push(n);
      });
      append(t[k], fresh);
    });
    ["pays", "exps", "cons", "pics", "recs"].forEach((k) => {
      [...gone[k] || []].filter((id) => t[k].at[id]).map((id) => t[k].at[id]).sort((a, b) => b - a).forEach((r) => t[k].sh.deleteRow(r));
    });
    if (before.set !== after.set) patch(t.set, before.set, after.set, 2);
  }
  function history(list) {
    if (!list.length) return;
    let sh = open().getSheetByName(LOG);
    if (!sh) {
      sh = ss.insertSheet(LOG, ss.getSheets().length);
      sh.getRange(1, 1, 1, 5).setValues([["เวลา", "ใคร", "ทำอะไร", "ห้อง", "รายละเอียด"]]);
      sh.setFrozenRows(1);
      sh.hideSheet();
    }
    sh.getRange(sh.getLastRow() + 1, 1, list.length, 5).setValues(list);
  }
  var hash = (s) => Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)).replace(/=+$/, "");
  var rnd = () => (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
  var getJ = (k) => {
    const v = props().getProperty(k);
    return v ? JSON.parse(v) : null;
  };
  var setJ = (k, v) => props().setProperty(k, JSON.stringify(v));
  var cleanU = (u) => String(u || "").trim().toLowerCase();
  var DAY = 864e5;
  var KEEP = 400;
  function session(u) {
    const tok = rnd(), all = props().getProperties(), now = Date.now();
    Object.keys(all).forEach((k) => {
      if (k.indexOf("s:") === 0 && now - JSON.parse(all[k]).t > KEEP * DAY) props().deleteProperty(k);
    });
    setJ("s:" + hash(tok), { u, t: now });
    return tok;
  }
  function who(tok) {
    if (!tok) throw bad("unauthorized");
    const k = "s:" + hash(String(tok)), s = getJ(k), u = s && getJ("u:" + s.u);
    if (!u || Date.now() - s.t > KEEP * DAY) throw bad("unauthorized");
    if (Date.now() - s.t > 7 * DAY) setJ(k, { ...s, t: Date.now() });
    return { u: s.u, n: u.n, role: u.role, key: k };
  }
  function guard(id) {
    const c = CacheService.getScriptCache(), k = "f:" + id, n = +(c.get(k) || 0);
    if (n >= 8) throw bad("ใส่ผิดหลายครั้ง รอ 15 นาทีแล้วลองใหม่");
    return (ok) => {
      if (ok) c.remove(k);
      else c.put(k, String(n + 1), 900);
    };
  }
  function newCode(role, by, days) {
    const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, rnd());
    let c = "";
    for (let i = 0; i < 10; i++) c += A[(b[i] + 256) % A.length];
    setJ("i:" + hash(c), { role, by, x: Date.now() + days * DAY });
    return c.slice(0, 5) + "-" + c.slice(5);
  }
  var okKey = (k) => typeof k === "string" && k.length >= 40 && k.length <= 200;
  var auth = {
    join(d) {
      const u = cleanU(d.u), c = String(d.code || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), mark = guard("join"), inv = getJ("i:" + hash(c));
      if (!inv || inv.x < Date.now()) {
        mark(false);
        throw bad("รหัสเชิญไม่ถูกต้องหรือหมดอายุ");
      }
      if (!/^[a-z0-9._-]{3,20}$/.test(u)) throw bad("ชื่อผู้ใช้ใช้ตัวอังกฤษหรือตัวเลข 3 ถึง 20 ตัว");
      if (getJ("u:" + u)) throw bad("มีคนใช้ชื่อนี้แล้ว");
      if (!okKey(d.k)) throw bad("รหัสผ่านไม่ถูกต้อง");
      const n = String(d.n || "").trim().slice(0, 40);
      if (!n) throw bad("ใส่ชื่อที่ให้เรียก");
      const salt = rnd();
      mark(true);
      setJ("u:" + u, { n, role: inv.role, salt, h: hash(salt + d.k), at: Date.now() });
      props().deleteProperty("i:" + hash(c));
      return { s: session(u), me: { u, n, role: inv.role } };
    },
    login(d) {
      const u = cleanU(d.u), mark = guard("u:" + u), x = getJ("u:" + u), ok = x && okKey(d.k) && x.h === hash(x.salt + d.k);
      mark(ok);
      if (!ok) throw bad("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
      return { s: session(u), me: { u, n: x.n, role: x.role } };
    }
  };
  var owner = (me) => {
    if (me.role !== "owner") throw bad("เฉพาะเจ้าของระบบ");
  };
  var account = {
    me: (d, me) => ({ me: { u: me.u, n: me.n, role: me.role } }),
    logout(d, me) {
      props().deleteProperty(me.key);
      return {};
    },
    passwd(d, me) {
      const x = getJ("u:" + me.u), mark = guard("u:" + me.u);
      if (x.h !== hash(x.salt + d.old)) {
        mark(false);
        throw bad("รหัสเดิมไม่ถูกต้อง");
      }
      if (!okKey(d.k)) throw bad("รหัสผ่านไม่ถูกต้อง");
      const salt = rnd();
      mark(true);
      setJ("u:" + me.u, { ...x, salt, h: hash(salt + d.k) });
      const all = props().getProperties();
      Object.keys(all).forEach((k) => {
        if (k.indexOf("s:") === 0 && k !== me.key && JSON.parse(all[k]).u === me.u) props().deleteProperty(k);
      });
      return {};
    },
    users(d, me) {
      owner(me);
      const all = props().getProperties();
      return { list: Object.keys(all).filter((k) => k.indexOf("u:") === 0).map((k) => {
        const x = JSON.parse(all[k]);
        return { u: k.slice(2), n: x.n, role: x.role };
      }) };
    },
    invite(d, me) {
      owner(me);
      return { code: newCode(d.role === "owner" ? "owner" : "user", me.u, 7) };
    },
    deluser(d, me) {
      owner(me);
      const u = cleanU(d.u);
      if (u === me.u) throw bad("ลบตัวเองไม่ได้");
      props().deleteProperty("u:" + u);
      const all = props().getProperties();
      Object.keys(all).forEach((k) => {
        if (k.indexOf("s:") === 0 && JSON.parse(all[k]).u === u) props().deleteProperty(k);
      });
      return {};
    },
    auto(d, me) {
      owner(me);
      props().setProperty("auto", d.on ? "on" : "off");
      return { on: !!d.on };
    },
    look(d, me) {
      props().setProperty("look", d.look === "old" ? "old" : "new");
      return { look: d.look === "old" ? "old" : "new" };
    }
  };
  var clock = () => {
    const n = /* @__PURE__ */ new Date();
    return { d: Utilities.formatDate(n, "Asia/Bangkok", "yyyy-MM-dd"), at: Utilities.formatDate(n, "Asia/Bangkok", "yyyy-MM-dd HH:mm:ss") };
  };
  var view = (s) => ({ ...s, cats: CATS, look: props().getProperty("look") || "new", auto: { on: props().getProperty("auto") !== "off", opened: getJ("opened") }, at: clock().at });
  var data = {
    snap(d, me) {
      return { ...view(load().s), me: { u: me.u, n: me.n, role: me.role } };
    },
    ops(d, me) {
      const list = d.ops || [];
      if (!list.length || list.length > 60) throw bad("คำสั่งไม่ถูกต้อง");
      const lock = LockService.getScriptLock();
      if (!lock.tryLock(25e3)) throw bad("ระบบกำลังบันทึกรายการอื่น ลองใหม่อีกครั้ง", "busy");
      try {
        const cache = CacheService.getScriptCache(), { t, s } = load(), now = clock(), out = [], log = [];
        let cur = s;
        const touched = { bills: /* @__PURE__ */ new Set(), pays: /* @__PURE__ */ new Set(), rooms: /* @__PURE__ */ new Set(), exps: /* @__PURE__ */ new Set(), props: /* @__PURE__ */ new Set(), cons: /* @__PURE__ */ new Set(), pics: /* @__PURE__ */ new Set(), recs: /* @__PURE__ */ new Set() }, gone = { pays: /* @__PURE__ */ new Set(), exps: /* @__PURE__ */ new Set(), cons: /* @__PURE__ */ new Set(), pics: /* @__PURE__ */ new Set(), recs: /* @__PURE__ */ new Set() };
        list.forEach((o) => {
          if (o.id && cache.get("o:" + o.id)) {
            out.push({ id: o.id, ok: true, msg: "บันทึกไว้แล้ว" });
            return;
          }
          try {
            const res = apply(cur, o, now);
            cur = merge(cur, res);
            Object.keys(res.ch).forEach((k) => res.ch[k].forEach((x2) => {
              touched[k].add(x2.id);
              if (gone[k]) gone[k].delete(x2.id);
            }));
            Object.keys(res.del).forEach((k) => res.del[k].forEach((id) => {
              gone[k].add(id);
              touched[k].delete(id);
            }));
            out.push({ id: o.id, ok: true, msg: res.msg });
            const b = o.bill && cur.bills.find((x2) => x2.id === o.bill), r = (o.room || b && b.room) && cur.rooms.find((x2) => x2.id === (o.room || b.room)), x = { ...o };
            delete x.op;
            delete x.id;
            delete x.now;
            if (x.set) {
              x.set = { ...x.set };
              ["acct", "pp"].forEach((k) => {
                if (k in x.set) x.set[k] = "แก้แล้ว";
              });
            }
            log.push([now.at, me.n, o.op, r ? r.name : "", JSON.stringify(x).slice(0, 900)]);
          } catch (e) {
            if (!e.user) throw e;
            out.push({ id: o.id, ok: false, error: e.message });
          }
        });
        save(t, s, cur, touched, gone);
        history(log);
        SpreadsheetApp.flush();
        out.forEach((r) => {
          if (r.ok && r.id) cache.put("o:" + r.id, "1", 21600);
        });
        const pick = (k) => cur[k].filter((x) => touched[k].has(x.id));
        return { res: out, at: now.at, ch: { bills: pick("bills"), pays: pick("pays"), rooms: pick("rooms"), exps: pick("exps"), cons: pick("cons"), pics: pick("pics"), recs: pick("recs") }, del: { pays: [...gone.pays], exps: [...gone.exps], cons: [...gone.cons], pics: [...gone.pics], recs: [...gone.recs] }, set: cur.set !== s.set ? cur.set : void 0 };
      } finally {
        lock.releaseLock();
      }
    },
    prop(d, me) {
      owner(me);
      const lock = LockService.getScriptLock();
      lock.waitLock(25e3);
      try {
        const { t, s } = load(), p = s.props.find((x) => x.id === d.id);
        if (!p) throw bad("ไม่พบที่พัก");
        const n = { ...p, acct: String(d.acct || "").trim(), pp: String(d.pp || "").trim() };
        patch(t.props, p, n, t.props.at[p.id]);
        history([[clock().at, me.n, "prop", p.name, "แก้บัญชีรับเงิน"]]);
        return { ch: { props: [n] } };
      } finally {
        lock.releaseLock();
      }
    }
  };
  function tick() {
    const list = autoOps(load().s, clock().d, props().getProperty("auto") !== "off").map((o) => ({ ...o, id: "auto-" + (o.eid || o.ym) }));
    if (!list.length) return {};
    const r = data.ops({ ops: list }, { n: "ระบบอัตโนมัติ" });
    list.forEach((o, i) => {
      if (o.op === "open" && r.res[i].ok) setJ("opened", { d: clock().d, ym: o.ym });
    });
    return {};
  }
  function handle(q) {
    try {
      const a = String(q.a || ""), d = q.d || {};
      if (a === "tick") return { ok: true, data: tick() };
      if (Object.prototype.hasOwnProperty.call(auth, a)) return { ok: true, data: auth[a](d) };
      const me = who(q.s), f = Object.prototype.hasOwnProperty.call(account, a) ? account[a] : Object.prototype.hasOwnProperty.call(data, a) ? data[a] : null;
      if (!f) throw bad("ไม่รู้จักคำสั่งนี้");
      return { ok: true, data: f(d, me) };
    } catch (e) {
      if (!e.user) console.error(e.stack || e.message);
      return { ok: false, error: e.user ? e.message : "ระบบขัดข้อง ลองใหม่อีกครั้ง", code: e.code };
    }
  }
  function doPost(e) {
    let q;
    try {
      q = JSON.parse(e.postData.contents);
    } catch (x) {
      q = {};
    }
    return ContentService.createTextOutput(JSON.stringify(handle(q))).setMimeType(ContentService.MimeType.JSON);
  }
  function doGet() {
    return ContentService.createTextOutput("ok");
  }
  function setup() {
    const s = load().s, ix = index(s), all = props().getProperties(), hasUser = Object.keys(all).some((k) => k.indexOf("u:") === 0);
    console.log("ห้อง " + s.rooms.length + " บิล " + s.bills.length + " รับเงิน " + s.pays.length + " รอบล่าสุด " + roundName(ix.cur) + " รวม " + totals(billsOf(s, ix.cur)).total);
    if (!hasUser) {
      Object.keys(all).filter((k) => k.indexOf("i:") === 0).forEach((k) => props().deleteProperty(k));
      console.log("รหัสเชิญเจ้าของ " + newCode("owner", "", 14));
    }
  }
  return __toCommonJS(server_exports);
})();

function doPost(e) { return HC.doPost(e); }
function doGet() { return HC.doGet(); }
function setup() { return HC.setup(); }
