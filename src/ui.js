// ตัวช่วยวาดหน้าจอ
export class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(s);
const E = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v).replace(/[&<>"']/g, c => E[c]);
const put = v => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(put).join('') : v instanceof Raw ? v.s : esc(v);
export const h = (t, ...v) => { let s = t[0]; for (let i = 0; i < v.length; i++) s += put(v[i]) + t[i + 1]; return new Raw(s); };

const P = {
  home: '<path d="M3 11 12 3l9 8M5.500 9.500V20h13V9.500M10 20v-6h4v6"/>',
  gauge: '<path d="M4 18a9 9 0 1 1 16 0M12 14l4-5"/><circle cx="12" cy="14" r="1.400"/>',
  bill: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  door: '<path d="M6 21V4h12v17M3.500 21h17M14.500 12.500v.01"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  baht: '<path d="M9 5v14M9 6h4.500a3 3 0 0 1 0 6H9M9 12h5.200a3.300 3.300 0 0 1 0 6.500H9M11.500 3v3M11.500 18.500V21"/>',
  find: '<circle cx="11" cy="11" r="6.500"/><path d="m20 20-4.200-4.200"/>',
  send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  warn: '<path d="M12 4 2.800 20h18.400zM12 10v4.500M12 17.300v.01"/>',
  phone: '<path d="M6 3h3l1.500 5-2 1.500a12 12 0 0 0 6 6l1.500-2 5 1.500v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4 5.200 2 2 0 0 1 6 3z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>',
  bin: '<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13"/>',
  out: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9"/>',
  moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20a7.500 7.500 0 0 1 15 0"/>',
  chart: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
  wallet: '<path d="M4 7h15v13H4zM4 7l11-4v4M15.500 13.500v.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>',
  save: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 20h14"/>',
  undo: '<path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  go: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  bolt: '<path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z"/>',
  drop: '<path d="M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3z"/>',
  sync: '<path d="M20 5v5h-5M4 19v-5h5M19 10a7.500 7.500 0 0 0-13-3M5 14a7.500 7.500 0 0 0 13 3"/>',
  off: '<path d="M3 3l18 18M7 18h11M5.500 16A4 4 0 0 1 7 8.300M10.500 6A6 6 0 0 1 18 11.500a3.500 3.500 0 0 1 2.500 5"/>',
  round: '<path d="M5 6h14v14H5zM5 10h14M9 3.500V7M15 3.500V7M12 13v4M10 15h4"/>',
  list: '<path d="M4 7l1.500 1.500L8 6M4 15l1.500 1.500L8 14M12 7.500h8M12 15.500h8"/>',
  later: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  chat: '<path d="M4 5h16v11H10l-4 4v-4H4z"/>',
  cam: '<path d="M4 8h3.500l1.500-2.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.300"/>',
  doc: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7"/>',
  pin: '<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.300"/>',
  photo: '<path d="M4 5h16v14H4zM4 15l5-4 4 3 3-2 4 3M15.500 9v.01"/>',
};
export const ico = (n, c) => raw(`<svg class="i${c ? ' ' + c : ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`);
export const $ = (q, r) => (r || document).querySelector(q);
export const $$ = (q, r) => [...(r || document).querySelectorAll(q)];

const M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const thDate = (d, noYear) => { if (!d) return ''; const [y, m, x] = d.slice(0, 10).split('-').map(Number); return x + ' ' + M[m - 1] + (noYear ? '' : ' ' + String(y + 543).slice(-2)); };
export const thMonth = ym => { const [y, m] = ym.split('-').map(Number); return M[m - 1] + ' ' + String(y + 543).slice(-2); };
export const clock = () => { const at = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }); return { d: at.slice(0, 10), at }; };
export const daysSince = d => Math.round((Date.parse(clock().d) - Date.parse(d.slice(0, 10))) / 864e5);
export const uid = () => { const b = crypto.getRandomValues(new Uint8Array(8)); return 'w' + [...b].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 13); };
export const store = {
  get(k, d) { try { const v = localStorage.getItem('hc.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hc.' + k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem('hc.' + k); } catch { } },
};

let tT;
export function toast(msg, o = {}) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); }
  // กล่องเด้งที่เปิดอยู่จะบังข้อความ จึงต้องย้ายข้อความเข้าไปอยู่ในกล่องบนสุด
  (openSheets.at(-1) || document.body).append(t);
  t.innerHTML = h`<span>${msg}</span>${o.btn && h`<button type="button">${o.btn}</button>`}`.s;
  t.classList.toggle('bad', !!o.bad); if (o.btn) $('button', t).onclick = () => { t.classList.remove('on'); o.do(); };
  requestAnimationFrame(() => t.classList.add('on')); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), o.ms || (o.btn ? 7000 : o.bad ? 6000 : 3000));
}

export const openSheets = [];
export function sheet(html, o = {}) {
  const d = document.createElement('dialog'); d.className = 'sheet' + (o.cls ? ' ' + o.cls : ''); d.innerHTML = '<div class="sheet-in">' + put(html) + '</div>';
  document.body.append(d); openSheets.push(d); d.showModal(); document.documentElement.classList.add('lock');
  d.addEventListener('cancel', e => { e.preventDefault(); d.shut(); });
  d.addEventListener('click', e => { if (e.target === d) d.shut(); });
  d.shut = () => { if (d.dead) return; d.dead = 1; const i = openSheets.indexOf(d); if (i >= 0) openSheets.splice(i, 1); const t = $('#toast', d); if (t) (openSheets.at(-1) || document.body).append(t); d.close(); d.remove(); if (!openSheets.length) document.documentElement.classList.remove('lock'); o.onShut && o.onShut(); };
  d.paint = html2 => { const y = d.scrollTop, a = document.activeElement && document.activeElement.id; $('.sheet-in', d).innerHTML = put(html2); d.scrollTop = y; if (a) { const n = document.getElementById(a); n && n.focus({ preventScroll: true }); } };
  return d;
}
export const head = (title, sub) => h`<div class="sh-h"><div><h2 tabindex="-1" autofocus>${title}</h2>${sub && h`<p class="mut">${sub}</p>`}</div><button type="button" class="ib" data-act="shut" aria-label="ปิด">${ico('x')}</button></div>`;
export function ask(title, text, yes, o = {}) {
  return new Promise(r => {
    let ok = false;
    const d = sheet(h`<div class="ask"><h2 tabindex="-1" autofocus>${title}</h2>${text && (text instanceof Raw ? text : h`<p>${text}</p>`)}<div class="g2"><button type="button" class="btn" data-n>${o.no || 'ไม่ใช่'}</button><button type="button" class="btn ${o.bad ? 'badb' : 'pri'}" data-y>${yes}</button></div></div>`, { cls: 'small', onShut: () => r(ok) });
    $('[data-n]', d).onclick = () => d.shut(); $('[data-y]', d).onclick = () => { ok = true; d.shut(); };
  });
}
