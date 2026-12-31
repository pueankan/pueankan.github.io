// วาดใบเสร็จและใบสรุปย้ายออกเป็นรูป
const FAM = '"IBM Plex Sans Thai Looped"', TH = { น้ำเงิน: '#1b3f8f', เขียว: '#1d6b45', ม่วง: '#5b3a94', ชมพู: '#a8316c', แดง: '#a32a20', เทา: '#3f4a5c' };
const money = n => (n < 0 ? '-' : '') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export function drawDoc(d) {
  const W = 1080, P = 72, col = TH[d.color] || TH.น้ำเงิน, green = '#17714a', red = '#b5371f', ink = '#131b2c', mut = '#5b667a', main = d.ok ? green : red, c = document.createElement('canvas'), x = c.getContext('2d');
  const foot = String(d.footer || '').split('\n').filter(Boolean).slice(0, 4), H = 250 + 210 + d.rows.length * 74 + d.tot.length * 60 + 300 + (foot.length ? foot.length * 42 + 40 : 0) + 40;
  c.width = W; c.height = H; const F = (w, s) => { x.font = `${w} ${s}px ${FAM}`; }, T = (t, X, Y, o = {}) => { F(o.w || 400, o.s || 32); x.fillStyle = o.c || ink; let s = o.s || 32; while (o.max && x.measureText(t).width > o.max && s > 18) F(o.w || 400, --s); x.textAlign = o.a || 'left'; x.fillText(t, X, Y); }, L = Y => { x.fillStyle = '#dfe4ee'; x.fillRect(P, Y, W - P * 2, 2); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = col; x.fillRect(0, 0, W, 210);
  T(d.title || 'ห้องเช่า', P, 100, { w: 700, s: 50, c: '#fff', max: 560 }); if (d.sub) T(d.sub, P, 156, { s: 30, c: '#ffffffd0', max: 560 }); T(d.kind, W - P, 100, { w: 600, s: 40, c: '#fff', a: 'right', max: 360 }); T(d.date, W - P, 156, { s: 30, c: '#ffffffd0', a: 'right' });
  let y = 290; T(d.room, P, y, { w: 700, s: 46, max: d.no ? 600 : 900 }); if (d.no) T('เลขที่ ' + d.no, W - P, y, { s: 28, c: mut, a: 'right' }); y += 48; T([d.ten, d.addr].filter(Boolean).join('  ·  '), P, y, { s: 30, c: mut, max: W - P * 2 }); y += 50; L(y); y += 58;
  d.rows.forEach(([a, b, n]) => { T(a, P, y, { s: 34, max: 420 }); F(400, 34); const w = Math.min(420, x.measureText(a).width); if (b) T(b, P + w + 22, y, { s: 26, c: mut, max: W - P * 2 - w - 230 }); T(money(n), W - P, y, { w: 600, s: 36, a: 'right', c: n < 0 && d.kind !== 'ใบเสร็จรับเงิน' ? red : ink }); y += 74; });
  if (d.tot.length) { L(y - 44); y += 14; d.tot.forEach(([a, n]) => { T(a, P, y, { w: 600, s: 32 }); T(money(n), W - P, y, { w: 700, s: 36, a: 'right' }); y += 60; }); }
  y -= 14; x.fillStyle = d.ok ? '#e2f1e9' : '#fbe9e4'; x.beginPath(); x.moveTo(P + 28, y); x.arcTo(W - P, y, W - P, y + 200, 28); x.arcTo(W - P, y + 200, P, y + 200, 28); x.arcTo(P, y + 200, P, y, 28); x.arcTo(P, y, W - P, y, 28); x.fill();
  T(d.mainLabel, P + 40, y + 88, { w: 600, s: 38, c: main }); if (d.foot2) T(d.foot2, P + 40, y + 146, { s: 28, c: mut, max: 460 }); T(money(d.main), W - P - 130, y + 126, { w: 700, s: 84, c: main, a: 'right', max: 400 }); T('บาท', W - P - 40, y + 124, { s: 34, c: main, a: 'right' }); y += 262;
  foot.forEach(t => { T(t, W / 2, y, { s: 28, c: mut, a: 'center', max: W - P * 2 }); y += 42; }); x.fillStyle = col; x.fillRect(0, H - 14, W, 14); return c;
}
