// สร้างรูปบิล โหลดแยกจากตัวเว็บเพราะมีฟอนต์และตัวสร้าง QR
import { drawNew, drawOld } from './bill-draw.js';
import { drawDoc } from './doc-draw.js';
import f4t from '../fonts/plex-thai-400.woff2'; import f5t from '../fonts/plex-thai-500.woff2'; import f6t from '../fonts/plex-thai-600.woff2'; import f7t from '../fonts/plex-thai-700.woff2';
import f4l from '../fonts/plex-latin-400.woff2'; import f5l from '../fonts/plex-latin-500.woff2'; import f6l from '../fonts/plex-latin-600.woff2'; import f7l from '../fonts/plex-latin-700.woff2';
const TH = 'U+02D7,U+0303,U+0331,U+0E01-0E5B,U+200C-200D,U+25CC', LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215';
let ready;
const fonts = () => ready = ready || Promise.all([[f4t, 400, TH], [f5t, 500, TH], [f6t, 600, TH], [f7t, 700, TH], [f4l, 400, LA], [f5l, 500, LA], [f6l, 600, LA], [f7l, 700, LA]].map(([b, w, u]) => { const f = new FontFace('IBM Plex Sans Thai Looped', b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), { weight: String(w), unicodeRange: u }); document.fonts.add(f); return f.load(); }));
export async function render(d, look) {
  await fonts();
  const x = {}; Object.keys(d).forEach(k => { x[k] = String(d[k] == null ? '' : d[k]).trim(); });
  const c = (look === 'old' ? drawOld : drawNew)(x, x.color);
  return out(c, 'บิล-' + x.room + '-' + x.round);
}
async function out(c, title) {
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const name = title.replace(/[\\/:*?"<>|.\s]+/g, '-').replace(/-+/g, '-').replace(/-$/, '') + '.png';
  return { url: URL.createObjectURL(blob), file: new File([blob], name, { type: 'image/png' }), name };
}
export async function renderDoc(d) { await fonts(); return out(drawDoc(d), d.kind + '-' + d.room + '-' + d.date); }
