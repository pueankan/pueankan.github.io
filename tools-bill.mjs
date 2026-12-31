// ดึงโค้ดวาดบิลจากหน้าเว็บบิลเดิม (แบบใหม่และแบบเก่า) มาทำเป็นไฟล์เดียว
import fs from 'fs';
const cut = f => {
  const L = fs.readFileSync(f, 'utf8').split('\n');
  const a = L.findIndex(l => l.startsWith('  var FAM')), b = L.findIndex(l => l.startsWith('  function toFile'));
  let out = [], skip = false;
  for (const l of L.slice(a, b)) {
    if (/^  function (getHash|readFields)\(/.test(l)) skip = true;
    if (!skip) out.push(l);
    if (skip && /^  }\s*$/.test(l)) skip = false;
  }
  return out.join('\n').replace(/\n    var bs=document\.querySelectorAll[^\n]*/, ' }');
};
const mk = (n, f) => `const ${n}=(()=>{\n${cut(f)}\n  const base=[INK,NAVY,MUTED,RULE,RULE2,TINT,PANEL];\n  return (d,color)=>{ [INK,NAVY,MUTED,RULE,RULE2,TINT,PANEL]=base; theme(color); return draw(d); };\n})();`;
const q = fs.readFileSync('/root/site/qrcode.js', 'utf8');
fs.writeFileSync('src/bill-draw.js', `// สร้างอัตโนมัติจาก tools-bill.mjs\nimport qrcode from './qrcode.js';\n${mk('drawNew', '/root/site/bill.html')}\n${mk('drawOld', '/root/site/bill_old.html')}\nexport { drawNew, drawOld };\n`);
fs.writeFileSync('src/qrcode.js', q + '\nexport default qrcode;\n');
