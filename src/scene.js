// ภาพหมู่บ้านบนหน้าแรก หนึ่งหน้าต่าง = หนึ่งห้อง ห้องที่จ่ายครบแล้วไฟติด
import { esc } from './ui.js';
export const WALL = ['#f6e6cc', '#eccdb0', '#d3e3d6', '#f2d7c8', '#dcdff0', '#f1e5bd'];
export const ROOF = ['#b9583e', '#3f6f90', '#4c7c5d', '#8f4c3b', '#5b5f92', '#ab772e'];
const f = n => Math.round(n * 10) / 10;

const win = (x, y, w, h2, on) => on
  ? `<rect class="gl" x="${f(x - 2.5)}" y="${f(y - 2.5)}" width="${w + 5}" height="${h2 + 5}" rx="4"/><rect class="on" x="${f(x)}" y="${f(y)}" width="${w}" height="${h2}" rx="1.2"/>`
  : `<rect class="no" x="${f(x)}" y="${f(y)}" width="${w}" height="${h2}" rx="1.2"/>`;

// แต่ละชิ้นวาดโดยให้พื้นอยู่ที่ y=0 ขึ้นไปเป็นค่าลบ
function row(rooms, c, lit) {
  const cw = 15, W = rooms.length * cw + 6; let a = `<path d="M-3-31 5-43H${W - 5}L${W + 3}-31z" fill="${ROOF[c]}"/><path d="M0-31h${W}V0H0z" fill="${WALL[c]}"/><path d="M0-31h${W}v2.600H0z" fill="#00000022"/>`, b = '';
  rooms.forEach((r, i) => { const x = 3 + i * cw; a += `<path d="M${x + 3.5}-12h8V0h-8z" fill="${ROOF[c]}" opacity=".78"/>` + (i ? `<path d="M${x}-28V0" stroke="#00000018"/>` : ''); b += win(x + 3.5, -25, 8, 8, lit.has(r.id)); });
  return { w: W, a, b };
}
function one(r, c, lit) {
  if (/ตึก/.test(r.name)) {
    const on = lit.has(r.id); let a = `<path d="M0-54h24V0H0z" fill="${WALL[c]}"/><path d="M-2-57h28v5H-2z" fill="${ROOF[c]}"/><path d="M8-12h8V0H8z" fill="${ROOF[c]}" opacity=".78"/>`, b = '';
    [-47, -35, -23].forEach(y => { b += win(4, y, 6.5, 7, on) + win(13.5, y, 6.5, 7, on); });
    return { w: 24, a, b };
  }
  if (/ร้าน/.test(r.name)) return { w: 30, a: `<path d="M0-26h30V0H0z" fill="${WALL[c]}"/><path d="M-2-27h34l-2 8H0z" fill="${ROOF[c]}"/><path d="M5-27l-1 8h5l.5-8zM15-27v8h5l-.5-8zM25-27l1 8h4l-1-8z" fill="#ffffffaa"/><path d="M20-13h7V0h-7z" fill="${ROOF[c]}" opacity=".78"/>`, b: win(4, -14, 12, 8, lit.has(r.id)) };
  return { w: 27, a: `<path d="M-3-20 13.500-35 30-20z" fill="${ROOF[c]}"/><path d="M0-21h27V0H0z" fill="${WALL[c]}"/><path d="M4-12h7V0H4z" fill="${ROOF[c]}" opacity=".78"/>`, b: win(15, -14, 8, 8, lit.has(r.id)) };
}
const tree = (x, s) => `<g transform="translate(${f(x)} 0) scale(${s})"><path d="M-1.200-12h2.400V0h-2.400z" fill="#6b5138"/><circle cy="-18" r="8" fill="#5d9270"/><circle cx="-4" cy="-14" r="5.500" fill="#528563"/></g>`;
const palm = (x, s) => `<g transform="translate(${f(x)} 0) scale(${s})"><path d="M-1 0Q2-16 5-30" fill="none" stroke="#7a5d40" stroke-width="2.600" stroke-linecap="round"/><path d="M5-30q-9-5-15 2M5-30q-3-9-12-9M5-30q5-9 13-7M5-30q9-3 13 5M5-30q3 5 1 12" fill="none" stroke="#4f8a62" stroke-width="3" stroke-linecap="round"/></g>`;

export function scene(props, rooms, lit, W) {
  const mk = () => { const out = []; props.forEach((p, i) => { const list = rooms.filter(r => r.prop === p.id); if (!list.length) return; const c = i % 6; out.push({ p, bits: list.length > 3 && list.every(r => /ห้อง/.test(r.name)) ? [row(list, c, lit)] : list.map(r => one(r, c, lit)), paid: list.filter(r => lit.has(r.id)).length, n: list.length }); }); return out; };
  const G = 6, width = g => g.bits.reduce((a, b) => a + b.w, 0) + (g.bits.length - 1) * G, all = mk(), room = W - 32;
  const total = list => list.reduce((a, g) => a + width(g), 0) + Math.max(0, list.length - 1) * 16;
  let s = Math.min(1.7, room / total(all)), front = all, back = [];
  if (s < 1) { s = Math.min(1.12, W / 380); front = []; let left = room / s; [...all].sort((a, b) => b.n * (b.bits.length === 1 ? 2 : 1) - a.n * (a.bits.length === 1 ? 2 : 1)).forEach(g => { const need = width(g) + 14; if (need <= left) { front.push(g); left -= need; } else back.push(g); }); front.sort((a, b) => all.indexOf(a) - all.indexOf(b)); back.sort((a, b) => all.indexOf(a) - all.indexOf(b)); }
  const lay = (list, k, y, wide) => {
    const gap = list.length > 1 ? Math.min(44, (wide / k - list.reduce((a, g) => a + width(g), 0)) / (list.length - 1)) : 0; let x = (wide / k - list.reduce((a, g) => a + width(g), 0) - gap * (list.length - 1)) / 2, o = '';
    list.forEach((g, i) => {
      let a = '', b = '', gx = 0; g.bits.forEach(q => { a += `<g transform="translate(${f(gx)} 0)">${q.a}</g>`; b += `<g transform="translate(${f(gx)} 0)">${q.b}</g>`; gx += q.w + G; });
      o += `<a href="#bills/${g.p.id}" aria-label="${esc(g.p.name)} จ่ายแล้ว ${g.paid} จาก ${g.n} ห้อง"><g transform="translate(${f(x)} 0)"><path class="hit" d="M-6-62h${f(width(g) + 12)}V8H-6z"/><g class="wl">${a}</g>${b}</g></a>`;
      if (i < list.length - 1 && gap > 13) o += `<g class="wl">${(i % 2 ? palm : tree)(x + width(g) + gap / 2 - (i % 2 ? 2 : 0), gap > 26 ? 1 : .8)}</g>`;
      x += width(g) + gap;
    });
    return `<g transform="translate(${f((W - wide) / 2)} ${y}) scale(${f(k * 100) / 100})">${o}</g>`;
  };
  const H = 130;
  const bk = back.length ? lay(back, Math.min(s * .8, (W - 40) / (total(back) || 1)), 80, W - 40) : '';
  return `<svg class="scene" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="หมู่บ้านห้องเช่า ห้องที่จ่ายครบแล้วไฟติด"><path class="h1" d="M0 ${H}V74Q${W * .16} 44 ${W * .34} 66T${W * .7} 58T${W} 70V${H}z"/><path class="h2" d="M0 ${H}V${back.length ? 84 : 98}Q${W * .25} ${back.length ? 74 : 84} ${W * .5} ${back.length ? 80 : 94}T${W} ${back.length ? 78 : 90}V${H}z"/>${bk}${lay(front, s, H, W - 32)}</svg>`;
}
