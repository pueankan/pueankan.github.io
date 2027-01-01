// สร้างอัตโนมัติจาก tools-bill.mjs
import qrcode from './qrcode.js';
const drawNew=(()=>{
  var FAM = "'IBM Plex Sans Thai Looped', Sarabun, Tahoma, sans-serif";
  var INK='#1b3f8f', NAVY='#12203f', MUTED='#5b6785', RULE='#c9d3ea', RULE2='#dce3f3', TINT='#eef2fa', PANEL='#f2f5fb', GREEN='#1e8e4e', RED='#c62828';
  var THEMES={
    'น้ำเงิน':['#1b3f8f','#12203f','#5b6785','#c9d3ea','#dce3f3','#eef2fa','#f2f5fb'],
    'เขียว':['#1f6b4a','#172a22','#5c6b64','#c5ddd0','#dbeae2','#ecf5f0','#f1f7f4'],
    'ม่วง':['#5b3a8e','#231a36','#665f78','#d6cbea','#e5ddf3','#f2eefa','#f5f2fb'],
    'ชมพู':['#b02a66','#35162a','#735c68','#eccbdb','#f4dde8','#fbeef4','#fcf2f6'],
    'แดง':['#8f2433','#341a1e','#735f62','#eacbd0','#f3dde0','#faeef0','#fbf2f3'],
    'เทา':['#2f3542','#1c2230','#5f6675','#cfd3da','#e1e4e9','#f0f1f4','#f4f5f7']
  };
  function theme(name){ var t=THEMES[String(name||'').trim()]; if(!t) return; INK=t[0]; NAVY=t[1]; MUTED=t[2]; RULE=t[3]; RULE2=t[4]; TINT=t[5]; PANEL=t[6]; }
  function num(s){ var n = parseFloat(String(s==null?'':s).replace(/,/g,'')); return isNaN(n)?0:n; }
  function money(s){ var n=num(s); return n.toLocaleString('en-US',{minimumFractionDigits:(n%1?2:0),maximumFractionDigits:2}); }
  // ข้อความใน QR พร้อมเพย์ (มาตรฐาน EMVCo ของ Thai QR Payment) : เบอร์มือถือ 10 หลัก, เลขบัตร 13 หลัก หรือ e-Wallet 15 หลัก
  function ppDigits(id){ var g=String(id==null?'':id).replace(/\D/g,''); if(g.length===9) g='0'+g; return g; }
  function ppPayload(id, amount){
    var g=ppDigits(id), tag, val;
    if(g.length===10 && g.charAt(0)==='0'){ tag='01'; val='0066'+g.slice(1); }
    else if(g.length===13){ tag='02'; val=g; }
    else if(g.length===15){ tag='03'; val=g; }
    else return '';
    var f=function(t,v){ return t+('0'+v.length).slice(-2)+v; };
    var amt=Math.round(num(amount)*100)/100;
    var s=f('00','01')+f('01',amt>0?'12':'11')+f('29',f('00','A000000677010111')+f(tag,val))+f('58','TH')+f('53','764')+(amt>0?f('54',amt.toFixed(2)):'')+'6304';
    var crc=0xFFFF; for(var i=0;i<s.length;i++){ crc^=s.charCodeAt(i)<<8; for(var j=0;j<8;j++){ crc=(crc&0x8000)?((crc<<1)^0x1021):(crc<<1); crc&=0xFFFF; } }
    return s+('0000'+crc.toString(16).toUpperCase()).slice(-4);
  }
  function ppMask(id){ var g=ppDigits(id); if(g.length===10) return 'xxx-xxx-'+g.slice(-4); return 'x-xxxx-xxxxx-'+g.slice(-3,-1)+'-'+g.slice(-1); }
  // อ่านข้อมูลบิลจากลิงก์ แล้วแยกเป็นช่องด้วยเครื่องหมาย |
  // Safari บน iPhone จะแทรก %25 หน้า %XX ที่อยู่ติดหลังอักษรไทยบางตัว (เช่น ก) ตอนรับลิงก์จากแอปอื่น
  // ทำให้ "ตึก|เลขที่" กลายเป็น "ตึก%7Cเลขที่" แล้วทุกช่องเลื่อนไปหนึ่งช่อง จึงต้องแก้กลับตรงนี้
  function F(ctx, w, px){ ctx.font = w+' '+px+'px '+FAM; }
  // วาดข้อความโดยคำนวณตำแหน่งเอง ไม่พึ่ง ctx.textAlign เพราะ Safari บน iPhone จัดชิดขวาข้อความไทยผิด
  function T(ctx, t, x, y, a){ t=String(t); ctx.textAlign='left'; var w=a?ctx.measureText(t).width:0; ctx.fillText(t, a==='r'?x-w:(a==='c'?x-w/2:x), y); }
  function fit(ctx, text, w, px, maxW, minPx){ F(ctx,w,px); while(px>(minPx||18) && ctx.measureText(text).width>maxW){ px-=1; F(ctx,w,px); } return px; }
  function wrap(ctx, text, maxW){
    var words=String(text).split(' '), lines=[], cur='';
    for(var i=0;i<words.length;i++){
      var t = cur? cur+' '+words[i] : words[i];
      if(ctx.measureText(t).width<=maxW || !cur){ cur=t; } else { lines.push(cur); cur=words[i]; }
    }
    if(cur) lines.push(cur);
    return lines;
  }
  function rrect(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }

  // แยก "505-xxxxxx-x ไทยพาณิชย์ (ชื่อบัญชี)" ออกเป็น เลขบัญชี / ธนาคาร / ชื่อบัญชี  ถ้าแยกไม่ได้จะแสดงข้อความเดิมทั้งบรรทัด
  function acctParts(s){
    s=String(s||'').trim(); if(!s) return null;
    var name='', m=s.match(/[(（]([^)）]+)[)）]/);
    if(m){ name=m[1].trim(); s=s.replace(m[0],' '); }
    var n=s.match(/\d[\d\- ]{6,}\d/);
    if(!n || n[0].replace(/\D/g,'').length<8) return null;
    var bank=s.replace(n[0],' ').replace(/[·:,]/g,' ').replace(/\s+/g,' ').trim();
    if(bank && !/^(ธนาคาร|ธ\.|bank)/i.test(bank)) bank='ธนาคาร'+(/^[A-Za-z]/.test(bank)?' ':'')+bank;
    return {no:n[0].replace(/\s+/g,' ').trim(), bank:bank, name:name};
  }
  function tint(ctx,x,y,w,h,color,a){ ctx.save(); ctx.globalAlpha=a; ctx.fillStyle=color; ctx.fillRect(x,y,w,h); ctx.restore(); }
  // ไอคอนเล็กหน้าชื่อรายการ วาดเองด้วยเส้น ไม่ใช้รูปจากที่อื่น
  function icon(ctx, kind, cx, cy, color){
    ctx.save();
    ctx.globalAlpha=.15; ctx.fillStyle=color; ctx.beginPath(); ctx.arc(cx,cy,25,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1;
    ctx.fillStyle=color; ctx.strokeStyle=color; ctx.lineJoin='round'; ctx.lineCap='round'; ctx.translate(cx,cy);
    if(kind==='home'){
      ctx.beginPath(); ctx.moveTo(-14,-1); ctx.lineTo(0,-14); ctx.lineTo(14,-1); ctx.closePath(); ctx.fill();
      ctx.fillRect(-10,-2,20,14); ctx.fillStyle='#ffffff'; ctx.fillRect(-3,3,6,9);
    } else if(kind==='bolt'){
      ctx.beginPath(); ctx.moveTo(3,-15); ctx.lineTo(-10,2); ctx.lineTo(-1,2); ctx.lineTo(-4,15); ctx.lineTo(10,-3); ctx.lineTo(1,-3); ctx.closePath(); ctx.fill();
    } else if(kind==='drop'){
      ctx.beginPath(); ctx.moveTo(0,-15); ctx.bezierCurveTo(4,-8,11,-2,11,4); ctx.arc(0,4,11,0,Math.PI); ctx.bezierCurveTo(-11,-2,-4,-8,0,-15); ctx.closePath(); ctx.fill();
    } else if(kind==='bin'){
      ctx.fillRect(-12,-10,24,4); ctx.fillRect(-4,-14,8,4);
      ctx.beginPath(); ctx.moveTo(-9,-4); ctx.lineTo(9,-4); ctx.lineTo(7,14); ctx.lineTo(-7,14); ctx.closePath(); ctx.fill();
    } else if(kind==='alert'){
      rrect(ctx,-3,-14,6,17,3); ctx.fill(); ctx.beginPath(); ctx.arc(0,10,3.6,0,Math.PI*2); ctx.fill();
    } else if(kind==='off'){
      ctx.lineWidth=3.5; ctx.beginPath(); ctx.moveTo(-8,9); ctx.lineTo(8,-9); ctx.stroke();
      ctx.lineWidth=3; ctx.beginPath(); ctx.arc(-7,-7,4,0,Math.PI*2); ctx.stroke(); ctx.beginPath(); ctx.arc(7,7,4,0,Math.PI*2); ctx.stroke();
    } else if(kind==='check'){
      ctx.lineWidth=4.5; ctx.beginPath(); ctx.moveTo(-10,1); ctx.lineTo(-3,8); ctx.lineTo(11,-8); ctx.stroke();
    }
    ctx.restore();
  }

  function draw(d){
    var W=1080, P=48, TW=W-2*P, IN=44;
    var big=document.createElement('canvas'); big.width=W; big.height=3400;
    var ctx=big.getContext('2d'); ctx.textBaseline='middle'; try{ ctx.direction='ltr'; }catch(e){} ctx.textAlign='left';
    ctx.fillStyle=TINT; ctx.fillRect(0,0,W,big.height);

    var total=num(d.total), paidAmt=num(d.paid), remain=(d.remain===''? total-paidAmt : num(d.remain));
    var paid = d.status==='จ่ายแล้ว' || (total>0 && remain<=0 && paidAmt>0);
    var partial = !paid && paidAmt>0, i;
    var card=function(y,h){ ctx.save(); ctx.shadowColor='rgba(18,32,63,.10)'; ctx.shadowBlur=30; ctx.shadowOffsetY=8; ctx.fillStyle='#ffffff'; rrect(ctx,P,y,TW,h,32); ctx.fill(); ctx.restore(); };

    // ---- หัวบิล : สีพื้น + บ้านหลังเดียวจาง ๆ ด้านขวา
    var headH=d.sub?196:164, bandH=headH+130;
    ctx.fillStyle=INK; ctx.fillRect(0,0,W,bandH);
    ctx.save(); ctx.globalAlpha=.08; ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.moveTo(700,bandH); ctx.lineTo(700,150); ctx.lineTo(890,-10); ctx.lineTo(1080,150); ctx.lineTo(1080,bandH); ctx.closePath(); ctx.fill(); ctx.restore();
    F(ctx,700,44); var rw=Math.min(330,ctx.measureText(d.round).width), mid=headH/2+6;
    ctx.fillStyle='rgba(255,255,255,.85)'; F(ctx,400,27); T(ctx,'บิลรอบ',W-P,mid-34,'r');
    ctx.fillStyle='#ffffff'; fit(ctx,d.round,700,44,330,26); T(ctx,d.round,W-P,mid+16,'r');
    var title=d.title||'บิลค่าเช่า'; fit(ctx,title,700,58,TW-rw-50,32); T(ctx,title,P,d.sub?mid-24:mid);
    if(d.sub){ ctx.fillStyle='rgba(255,255,255,.88)'; fit(ctx,d.sub,400,30,TW-rw-50,20); T(ctx,d.sub,P,mid+36); }

    // ---- การ์ดบนสุด : ห้องไหน ต้องจ่ายเท่าไหร่ ภายในวันไหน
    var y=headH, hasFoot=!paid&&!!d.due, h1=36+64+(d.addr?46:0)+30+66+128+(hasFoot?86:24);
    card(y,h1);
    var x0=P+IN, x1=P+TW-IN, CW=TW-2*IN, yy=y+36+32;
    ctx.fillStyle=NAVY; fit(ctx,d.room,700,52,CW,30); T(ctx,d.room,x0,yy); yy+=32;
    if(d.addr){ ctx.fillStyle=MUTED; fit(ctx,d.addr,400,30,CW,20); T(ctx,d.addr,x0,yy+22); yy+=46; }
    yy+=30; ctx.strokeStyle=RULE2; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(x0,yy-8); ctx.lineTo(x1,yy-8); ctx.stroke();
    var label = paid ? 'ยอดรวมรอบนี้' : (partial ? 'ยอดคงเหลือที่ต้องชำระ' : 'ยอดที่ต้องชำระ');
    var due = paid? total : (partial? remain : total), amt=money(due);
    ctx.fillStyle=MUTED; F(ctx,500,33); T(ctx,label,x0,yy+36); yy+=66;
    ctx.fillStyle=paid?GREEN:INK; fit(ctx,amt,700,122,CW-(paid?380:110),60); var aw=ctx.measureText(amt).width; T(ctx,amt,x0-4,yy+66);
    F(ctx,600,40); T(ctx,'บาท',x0+aw+14,yy+88); yy+=128;
    if(paid){
      ctx.save(); F(ctx,700,40); var sw=ctx.measureText('ชำระแล้ว').width+116; rrect(ctx,x1-sw,yy-104,sw,80,40); ctx.fillStyle=GREEN; ctx.fill();
      ctx.strokeStyle='#ffffff'; ctx.lineWidth=7; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); ctx.moveTo(x1-sw+32,yy-63); ctx.lineTo(x1-sw+43,yy-52); ctx.lineTo(x1-sw+63,yy-77); ctx.stroke();
      ctx.fillStyle='#ffffff'; T(ctx,'ชำระแล้ว',x1-sw+82,yy-62); ctx.restore();
    }
    if(hasFoot){ var dt='กำหนดชำระ ทุก'+d.due; fit(ctx,dt,600,31,CW-48,20); var dw=ctx.measureText(dt).width+48; rrect(ctx,x0,yy,dw,56,28); ctx.fillStyle=TINT; ctx.fill(); ctx.fillStyle=INK; T(ctx,dt,x0+24,yy+32); }
    y+=h1+28;

    // ---- รายการ : ชื่อ + ที่มาของเงินอยู่บรรทัดล่าง ไม่ต้องอ่านหัวตาราง
    var C={rent:INK, elec:'#d98200', water:'#1583c7', trash:'#2e9d5b', carry:RED, disc:'#8e4ec6', paid:GREEN};
    var isN=function(s){ return /^\s*[\d,.]+\s*$/.test(String(s||'')); };
    var meter=function(a,b,u,r,money_,min){
      if(!isN(a)&&!isN(u)) return a||'';
      var s=(isN(a)&&isN(b)?'มิเตอร์ '+a+' – '+b+'  ·  ':'')+u+' หน่วย';
      return min&&num(d.minAmt)>0&&num(u)<num(d.minUnit)&&num(money_)===num(d.minAmt) ? s+'  ·  คิดขั้นต่ำ '+money(d.minAmt)+' บาท' : s+' × '+r+' บาท';
    };
    var rows=[{t:d.rl||'ค่าเช่า',a:money(d.rent),ic:'home',col:C.rent}];
    if(d.f1==='ไฟหลวง') rows.push({t:'ค่าไฟ',s:'ไฟหลวง จ่ายเองกับการไฟฟ้า',a:'–',ic:'bolt',col:C.elec});
    else if(d.f1!=='' || num(d.elec)>0) rows.push({t:'ค่าไฟ',s:meter(d.f1,d.f2,d.f3,d.f4,d.elec),a:money(d.elec),ic:'bolt',col:C.elec});
    if(d.w1==='น้ำหลวง') rows.push({t:'ค่าน้ำ',s:'น้ำหลวง จ่ายเองกับการประปา',a:'–',ic:'drop',col:C.water});
    else if(d.w1!=='' || num(d.water)>0) rows.push({t:'ค่าน้ำ',s:meter(d.w1,d.w2,d.w3,d.w4,d.water,true),a:money(d.water),ic:'drop',col:C.water});
    if(num(d.trash)>0) rows.push({t:'ค่าขยะ',a:money(d.trash),ic:'bin',col:C.trash});
    if(num(d.carry)>0) rows.push({t:'ค้างจ่าย',s:'ยอดค้างจากรอบก่อน',a:money(d.carry),red:true,ic:'alert',col:C.carry});
    if(num(d.disc)>0) rows.push({t:'ส่วนลด',a:'-'+money(d.disc),ic:'off',col:C.disc});
    rows.push({t:'รวมทั้งสิ้น',a:money(total),strong:true});
    if(partial){ rows.push({t:'รับเงินแล้ว',a:'-'+money(paidAmt),ic:'check',col:C.paid}); rows.push({t:'คงเหลือ',a:money(remain),strong:true}); }
    var RH=function(r){ return r.s?124:(r.strong?98:92); }, h2=32; rows.forEach(function(r){ h2+=RH(r); });
    card(y,h2); yy=y+16;
    for(i=0;i<rows.length;i++){
      var r=rows[i], rh=RH(r), cy=yy+rh/2, nx=r.ic?x0+72:x0;
      if(i){ ctx.strokeStyle=r.strong?RULE:RULE2; ctx.lineWidth=r.strong?3:2; ctx.beginPath(); ctx.moveTo(r.strong?x0:nx,yy); ctx.lineTo(x1,yy); ctx.stroke(); }
      if(r.ic) icon(ctx,r.ic,x0+25,cy,r.col);
      ctx.fillStyle=r.red?RED:(r.strong?INK:NAVY); fit(ctx,r.a,700,r.strong?48:42,300,24); var mw=ctx.measureText(r.a).width; T(ctx,r.a,x1,cy+4,'r');
      fit(ctx,r.t,r.strong?700:600,38,x1-mw-30-nx,24); T(ctx,r.t,nx,r.s?cy-14:cy+4);
      if(r.s){ ctx.fillStyle=r.red?RED:MUTED; fit(ctx,r.s,400,29,x1-mw-30-nx,20); T(ctx,r.s,nx,cy+33); }
      yy+=rh;
    }
    y+=h2+28;

    // ---- วิธีชำระเงิน : QR พร้อมเพย์ + เลขบัญชี
    if(!paid){
      // QR ไม่ล็อกยอดเงิน: ลูกค้าพิมพ์ยอดเอง จ่ายไม่ครบได้ ส่วนที่เหลือยกไปเป็นยอดค้างรอบถัดไป
      var payload=(due>0 && typeof qrcode==='function') ? ppPayload(d.pp, 0) : '', qr=null;
      if(payload){ try{ qr=qrcode(0,'M'); qr.addData(payload); qr.make(); }catch(e){ qr=null; } }
      var ac=acctParts(d.acct), acLines=null, PW=CW-64;
      if(d.acct && !ac){ F(ctx,600,34); acLines=wrap(ctx,d.acct,PW); }
      if(qr || ac || acLines){
        var n=0, cell=0, qs=0, aH=0;
        if(qr){ n=qr.getModuleCount(); cell=Math.max(4,Math.floor(430/(n+8))); qs=cell*(n+8); }
        if(ac) aH=30+(qr?46:0)+(ac.bank?46:0)+84+(ac.name?50:0)+18; else if(acLines) aH=48+(qr?46:0)+acLines.length*50;
        var h3=104+(qr?qs+32:0)+(aH?aH+IN:12); card(y,h3);
        ctx.fillStyle=NAVY; F(ctx,700,40); T(ctx,'วิธีชำระเงิน',x0,y+60); yy=y+104;
        if(qr){
          rrect(ctx,x0,yy,qs,qs,20); ctx.fillStyle='#ffffff'; ctx.fill(); ctx.strokeStyle=RULE; ctx.lineWidth=3; ctx.stroke();
          ctx.fillStyle='#000000'; for(var rr=0;rr<n;rr++) for(var cc=0;cc<n;cc++) if(qr.isDark(rr,cc)) ctx.fillRect(x0+(cc+4)*cell, yy+(rr+4)*cell, cell, cell);
          var tx=x0+qs+44, tw=x1-tx, ty=yy+qs/2-116;
          ctx.fillStyle=INK; fit(ctx,'สแกนจ่ายได้เลย',700,48,tw,28); T(ctx,'สแกนจ่ายได้เลย',tx,ty); ty+=66;
          ctx.fillStyle=NAVY; ['1. สแกนด้วยแอปธนาคาร','2. พิมพ์ยอด '+amt+' บาท','3. ส่งสลิปกลับมาในแชทนี้'].forEach(function(l){ fit(ctx,l,500,32,tw,20); T(ctx,l,tx,ty); ty+=52; });
          ctx.fillStyle=MUTED; fit(ctx,'พร้อมเพย์ '+ppMask(d.pp),400,28,tw,18); T(ctx,'พร้อมเพย์ '+ppMask(d.pp),tx,ty+14);
          yy+=qs+32;
        }
        if(aH){
          rrect(ctx,x0,yy,CW,aH,22); ctx.fillStyle=TINT; ctx.fill(); var ax=x0+32, ay=yy+(ac?30:24);
          if(qr){ ctx.fillStyle=MUTED; F(ctx,500,29); T(ctx,'หรือโอนเข้าบัญชี',ax,ay+16); ay+=46; }
          if(ac){
            if(ac.bank){ ctx.fillStyle=NAVY; fit(ctx,ac.bank,600,34,PW,22); T(ctx,ac.bank,ax,ay+20); ay+=46; }
            ctx.fillStyle=INK; fit(ctx,ac.no,700,64,PW,36); T(ctx,ac.no,ax,ay+42); ay+=84;
            if(ac.name){ ctx.fillStyle=NAVY; fit(ctx,'ชื่อบัญชี '+ac.name,500,32,PW,20); T(ctx,'ชื่อบัญชี '+ac.name,ax,ay+20); }
          } else { ctx.fillStyle=NAVY; F(ctx,600,34); acLines.forEach(function(l){ T(ctx,l,ax,ay+25); ay+=50; }); }
        }
        y+=h3+28;
      }
    }
    if(d.footer){ y+=12; ctx.fillStyle=NAVY; F(ctx,500,32); wrap(ctx,d.footer,TW-40).forEach(function(l){ T(ctx,l,W/2,y+18,'c'); y+=48; }); }
    y+=36;
    var c=document.createElement('canvas'); c.width=W; c.height=Math.round(y);
    c.getContext('2d').drawImage(big,0,0);
    return c;
  }
  const base=[INK,NAVY,MUTED,RULE,RULE2,TINT,PANEL];
  return (d,color)=>{ [INK,NAVY,MUTED,RULE,RULE2,TINT,PANEL]=base; theme(color); return draw(d); };
})();
const drawOld=(()=>{
  var FAM = "'IBM Plex Sans Thai Looped', Sarabun, Tahoma, sans-serif";
  var INK='#1b3f8f', NAVY='#12203f', MUTED='#5b6785', RULE='#c9d3ea', RULE2='#dce3f3', TINT='#eef2fa', PANEL='#f2f5fb', GREEN='#1e8e4e', RED='#c62828';
  var THEMES={
    'น้ำเงิน':['#1b3f8f','#12203f','#5b6785','#c9d3ea','#dce3f3','#eef2fa','#f2f5fb'],
    'เขียว':['#1f6b4a','#172a22','#5c6b64','#c5ddd0','#dbeae2','#ecf5f0','#f1f7f4'],
    'ม่วง':['#5b3a8e','#231a36','#665f78','#d6cbea','#e5ddf3','#f2eefa','#f5f2fb'],
    'ชมพู':['#b02a66','#35162a','#735c68','#eccbdb','#f4dde8','#fbeef4','#fcf2f6'],
    'แดง':['#8f2433','#341a1e','#735f62','#eacbd0','#f3dde0','#faeef0','#fbf2f3'],
    'เทา':['#2f3542','#1c2230','#5f6675','#cfd3da','#e1e4e9','#f0f1f4','#f4f5f7']
  };
  function theme(name){ var t=THEMES[String(name||'').trim()]; if(!t) return; INK=t[0]; NAVY=t[1]; MUTED=t[2]; RULE=t[3]; RULE2=t[4]; TINT=t[5]; PANEL=t[6]; }
  function num(s){ var n = parseFloat(String(s==null?'':s).replace(/,/g,'')); return isNaN(n)?0:n; }
  function money(s){ var n=num(s); return n.toLocaleString('en-US',{minimumFractionDigits:(n%1?2:0),maximumFractionDigits:2}); }
  // ข้อความใน QR พร้อมเพย์ (มาตรฐาน EMVCo ของ Thai QR Payment) : เบอร์มือถือ 10 หลัก, เลขบัตร 13 หลัก หรือ e-Wallet 15 หลัก
  function ppDigits(id){ var g=String(id==null?'':id).replace(/\D/g,''); if(g.length===9) g='0'+g; return g; }
  function ppPayload(id, amount){
    var g=ppDigits(id), tag, val;
    if(g.length===10 && g.charAt(0)==='0'){ tag='01'; val='0066'+g.slice(1); }
    else if(g.length===13){ tag='02'; val=g; }
    else if(g.length===15){ tag='03'; val=g; }
    else return '';
    var f=function(t,v){ return t+('0'+v.length).slice(-2)+v; };
    var amt=Math.round(num(amount)*100)/100;
    var s=f('00','01')+f('01',amt>0?'12':'11')+f('29',f('00','A000000677010111')+f(tag,val))+f('58','TH')+f('53','764')+(amt>0?f('54',amt.toFixed(2)):'')+'6304';
    var crc=0xFFFF; for(var i=0;i<s.length;i++){ crc^=s.charCodeAt(i)<<8; for(var j=0;j<8;j++){ crc=(crc&0x8000)?((crc<<1)^0x1021):(crc<<1); crc&=0xFFFF; } }
    return s+('0000'+crc.toString(16).toUpperCase()).slice(-4);
  }
  function ppMask(id){ var g=ppDigits(id); if(g.length===10) return 'xxx-xxx-'+g.slice(-4); return 'x-xxxx-xxxxx-'+g.slice(-3,-1)+'-'+g.slice(-1); }
  // อ่านข้อมูลบิลจากลิงก์ แล้วแยกเป็นช่องด้วยเครื่องหมาย |
  // Safari บน iPhone จะแทรก %25 หน้า %XX ที่อยู่ติดหลังอักษรไทยบางตัว (เช่น ก) ตอนรับลิงก์จากแอปอื่น
  // ทำให้ "ตึก|เลขที่" กลายเป็น "ตึก%7Cเลขที่" แล้วทุกช่องเลื่อนไปหนึ่งช่อง จึงต้องแก้กลับตรงนี้
  function F(ctx, w, px){ ctx.font = w+' '+px+'px '+FAM; }
  // วาดข้อความโดยคำนวณตำแหน่งเอง ไม่พึ่ง ctx.textAlign เพราะ Safari บน iPhone จัดชิดขวาข้อความไทยผิด
  function T(ctx, t, x, y, a){ t=String(t); ctx.textAlign='left'; var w=a?ctx.measureText(t).width:0; ctx.fillText(t, a==='r'?x-w:(a==='c'?x-w/2:x), y); }
  function fit(ctx, text, w, px, maxW, minPx){ F(ctx,w,px); while(px>(minPx||18) && ctx.measureText(text).width>maxW){ px-=1; F(ctx,w,px); } return px; }
  function wrap(ctx, text, maxW){
    var words=String(text).split(' '), lines=[], cur='';
    for(var i=0;i<words.length;i++){
      var t = cur? cur+' '+words[i] : words[i];
      if(ctx.measureText(t).width<=maxW || !cur){ cur=t; } else { lines.push(cur); cur=words[i]; }
    }
    if(cur) lines.push(cur);
    return lines;
  }
  function rrect(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }

  // แยก "505-xxxxxx-x ไทยพาณิชย์ (ชื่อบัญชี)" ออกเป็น เลขบัญชี / ธนาคาร / ชื่อบัญชี  ถ้าแยกไม่ได้จะแสดงข้อความเดิมทั้งบรรทัด
  function acctParts(s){
    s=String(s||'').trim(); if(!s) return null;
    var name='', m=s.match(/[(（]([^)）]+)[)）]/);
    if(m){ name=m[1].trim(); s=s.replace(m[0],' '); }
    var n=s.match(/\d[\d\- ]{6,}\d/);
    if(!n || n[0].replace(/\D/g,'').length<8) return null;
    var bank=s.replace(n[0],' ').replace(/[·:,]/g,' ').replace(/\s+/g,' ').trim();
    if(bank && !/^(ธนาคาร|ธ\.|bank)/i.test(bank)) bank='ธนาคาร'+(/^[A-Za-z]/.test(bank)?' ':'')+bank;
    return {no:n[0].replace(/\s+/g,' ').trim(), bank:bank, name:name};
  }
  function tint(ctx,x,y,w,h,color,a){ ctx.save(); ctx.globalAlpha=a; ctx.fillStyle=color; ctx.fillRect(x,y,w,h); ctx.restore(); }
  // ไอคอนเล็กหน้าชื่อรายการ วาดเองด้วยเส้น ไม่ใช้รูปจากที่อื่น
  function icon(ctx, kind, cx, cy, color){
    ctx.save();
    ctx.globalAlpha=.15; ctx.fillStyle=color; ctx.beginPath(); ctx.arc(cx,cy,25,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1;
    ctx.fillStyle=color; ctx.strokeStyle=color; ctx.lineJoin='round'; ctx.lineCap='round'; ctx.translate(cx,cy);
    if(kind==='home'){
      ctx.beginPath(); ctx.moveTo(-14,-1); ctx.lineTo(0,-14); ctx.lineTo(14,-1); ctx.closePath(); ctx.fill();
      ctx.fillRect(-10,-2,20,14); ctx.fillStyle='#ffffff'; ctx.fillRect(-3,3,6,9);
    } else if(kind==='bolt'){
      ctx.beginPath(); ctx.moveTo(3,-15); ctx.lineTo(-10,2); ctx.lineTo(-1,2); ctx.lineTo(-4,15); ctx.lineTo(10,-3); ctx.lineTo(1,-3); ctx.closePath(); ctx.fill();
    } else if(kind==='drop'){
      ctx.beginPath(); ctx.moveTo(0,-15); ctx.bezierCurveTo(4,-8,11,-2,11,4); ctx.arc(0,4,11,0,Math.PI); ctx.bezierCurveTo(-11,-2,-4,-8,0,-15); ctx.closePath(); ctx.fill();
    } else if(kind==='bin'){
      ctx.fillRect(-12,-10,24,4); ctx.fillRect(-4,-14,8,4);
      ctx.beginPath(); ctx.moveTo(-9,-4); ctx.lineTo(9,-4); ctx.lineTo(7,14); ctx.lineTo(-7,14); ctx.closePath(); ctx.fill();
    } else if(kind==='alert'){
      rrect(ctx,-3,-14,6,17,3); ctx.fill(); ctx.beginPath(); ctx.arc(0,10,3.6,0,Math.PI*2); ctx.fill();
    } else if(kind==='off'){
      ctx.lineWidth=3.5; ctx.beginPath(); ctx.moveTo(-8,9); ctx.lineTo(8,-9); ctx.stroke();
      ctx.lineWidth=3; ctx.beginPath(); ctx.arc(-7,-7,4,0,Math.PI*2); ctx.stroke(); ctx.beginPath(); ctx.arc(7,7,4,0,Math.PI*2); ctx.stroke();
    } else if(kind==='check'){
      ctx.lineWidth=4.5; ctx.beginPath(); ctx.moveTo(-10,1); ctx.lineTo(-3,8); ctx.lineTo(11,-8); ctx.stroke();
    }
    ctx.restore();
  }

  function draw(d){
    var W=1080, P=56, TW=W-2*P;
    var big=document.createElement('canvas'); big.width=W; big.height=3200;
    var ctx=big.getContext('2d'); ctx.textBaseline='middle'; try{ ctx.direction='ltr'; }catch(e){} ctx.textAlign='left';
    ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,W,big.height);

    var total=num(d.total), paidAmt=num(d.paid), remain=(d.remain===''? total-paidAmt : num(d.remain));
    var paid = d.status==='จ่ายแล้ว' || (total>0 && remain<=0 && paidAmt>0);
    var partial = !paid && paidAmt>0;
    var i, k, x;

    // ---- หัวบิล : แถบสี มีแนวหลังคาบ้านเรียงกันที่ขอบล่าง
    var textH = d.sub ? 204 : 168, bandH = textH+58;
    ctx.fillStyle=INK; ctx.fillRect(0,0,W,bandH);
    var house=function(bx,bw,wall,rise){ var top=bandH-wall; ctx.beginPath(); ctx.moveTo(bx,bandH+1); ctx.lineTo(bx,top); ctx.lineTo(bx+bw/2,top-rise); ctx.lineTo(bx+bw,top); ctx.lineTo(bx+bw,bandH+1); ctx.closePath(); ctx.fill(); };
    var bx=-40; ctx.save(); ctx.globalAlpha=.15; ctx.fillStyle='#ffffff';
    [[100,50],[84,66],[120,44],[70,72],[104,54],[90,62],[116,46],[74,70],[108,52],[86,64],[112,48],[96,60]].forEach(function(h){ house(bx,h[0],h[1],h[0]*0.24); bx+=h[0]; });
    ctx.restore(); bx=0; ctx.fillStyle='#ffffff';
    [[88,18],[64,30],[104,14],[72,34],[92,20],[60,28],[110,12],[76,32],[96,18],[66,26],[100,14],[80,30],[72,20]].forEach(function(h){ house(bx,h[0],h[1],h[0]*0.22); bx+=h[0]; });
    var title=d.title||'บิลค่าเช่า';
    F(ctx,600,40); var rw=Math.min(300,Math.max(190,ctx.measureText(d.round).width+56)), pillH=112, pillY=(textH-pillH)/2+4;
    ctx.save(); ctx.globalAlpha=.16; ctx.fillStyle='#ffffff'; rrect(ctx,W-P-rw,pillY,rw,pillH,20); ctx.fill(); ctx.restore();
    ctx.fillStyle='rgba(255,255,255,.82)'; F(ctx,400,25); T(ctx,'รอบบิล',W-P-rw/2,pillY+34,'c');
    ctx.fillStyle='#ffffff'; fit(ctx,d.round,600,40,rw-36,24); T(ctx,d.round,W-P-rw/2,pillY+76,'c');
    ctx.fillStyle='#ffffff'; fit(ctx,title,700,66,TW-rw-34,36); T(ctx,title,P,d.sub?80:textH/2+8);
    if(d.sub){ ctx.fillStyle='rgba(255,255,255,.88)'; fit(ctx,d.sub,400,28,TW-rw-34,20); T(ctx,d.sub,P,144); }

    // ---- ห้อง
    var y=bandH+70;
    ctx.fillStyle=NAVY; fit(ctx,d.room,700,54,TW,30); T(ctx,d.room,P,y); y+=52;
    if(d.addr){ ctx.fillStyle=MUTED; fit(ctx,d.addr,400,30,TW,20); T(ctx,d.addr,P,y); y+=44; }
    y+=18;

    // ---- ตารางรายการ
    var C={rent:INK, elec:'#d98200', water:'#1583c7', trash:'#2e9d5b', carry:RED, disc:'#8e4ec6', paid:GREEN};
    var col=[278,134,134,100,116,206], heads=['รายการ','ครั้งก่อน','ครั้งนี้','หน่วย','หน่วยละ','จำนวนเงิน'];
    var rows=[];
    rows.push({c:[d.rl||'ค่าเช่า','','','','',money(d.rent)], ic:'home', col:C.rent});
    if(d.f1==='ไฟหลวง') rows.push({c:['ค่าไฟ','','','','','–'], note:'ไฟหลวง (ไม่รวมในบิลนี้)', ic:'bolt', col:C.elec});
    else if(d.f1!=='' || num(d.elec)>0) rows.push({c:['ค่าไฟ',d.f1,d.f2,d.f3,d.f4,money(d.elec)], ic:'bolt', col:C.elec});
    if(d.w1==='น้ำหลวง') rows.push({c:['ค่าน้ำ','','','','','–'], note:'น้ำหลวง (ไม่รวมในบิลนี้)', ic:'drop', col:C.water});
    else if(d.w1!=='' || num(d.water)>0) rows.push({c:['ค่าน้ำ',d.w1,d.w2,d.w3,d.w4,money(d.water)], ic:'drop', col:C.water});
    if(num(d.trash)>0) rows.push({c:['ค่าขยะ','','','','',money(d.trash)], ic:'bin', col:C.trash});
    if(num(d.carry)>0) rows.push({c:['ค้างจ่าย','','','','',money(d.carry)], note:'ยอดค้างจากรอบก่อน', red:true, ic:'alert', col:C.carry});
    if(num(d.disc)>0) rows.push({c:['ส่วนลด','','','','','-'+money(d.disc)], ic:'off', col:C.disc});
    if(partial){ rows.push({c:['รวมทั้งสิ้น','','','','',money(total)], strong:true}); rows.push({c:['รับเงินแล้ว','','','','','-'+money(paidAmt)], ic:'check', col:C.paid}); }

    var HH=60, RH=78, ty=y, by=ty+HH, tb=by+rows.length*RH, R=18;
    ctx.save(); rrect(ctx,P,ty,TW,tb-ty,R); ctx.clip();
    ctx.fillStyle=TINT; ctx.fillRect(P,ty,TW,HH);
    for(i=0;i<rows.length;i++){ if(rows[i].red) tint(ctx,P,by+i*RH,TW,RH,RED,.07); else if(rows[i].strong){ ctx.fillStyle=PANEL; ctx.fillRect(P,by+i*RH,TW,RH); } }
    ctx.restore();
    x=P; ctx.fillStyle=INK;
    for(k=0;k<6;k++){ fit(ctx,heads[k],600,26,col[k]-24,18); if(k===0){ T(ctx,heads[k],x+20,ty+HH/2+1); } else { T(ctx,heads[k],x+col[k]-(k===5?22:14),ty+HH/2+1,'r'); } x+=col[k]; }
    for(i=0;i<rows.length;i++){
      var r=rows[i], ry=by+i*RH, cy=ry+RH/2+1, nx=P+20; x=P;
      if(r.ic){ icon(ctx,r.ic,P+20+25,cy-1,r.col); nx=P+20+50+16; }
      for(k=0;k<6;k++){
        var t=r.c[k]==null?'':String(r.c[k]);
        if(k===0){ ctx.fillStyle=r.red?RED:NAVY; fit(ctx,t,(r.strong||r.red)?700:500,35,P+col[0]-nx-8,22); T(ctx,t,nx,cy); }
        else if(k===5){ ctx.fillStyle=r.red?RED:NAVY; fit(ctx,t,(r.strong||r.red)?700:600,38,col[5]-34,22); T(ctx,t,x+col[k]-22,cy,'r'); }
        else if(!r.note){ ctx.fillStyle=MUTED; fit(ctx,t,400,30,col[k]-18,18); T(ctx,t,x+col[k]-14,cy,'r'); }
        x+=col[k];
      }
      if(r.note){ ctx.fillStyle=r.red?RED:MUTED; fit(ctx,r.note,400,29,col[1]+col[2]+col[3]+col[4]-30,20); T(ctx,r.note,P+col[0]+20,cy); }
    }
    ctx.lineWidth=1.5; ctx.strokeStyle=RULE2;
    for(i=1;i<rows.length;i++){ ctx.beginPath(); ctx.moveTo(P+20,by+i*RH); ctx.lineTo(P+TW-20,by+i*RH); ctx.stroke(); }
    ctx.lineWidth=2; ctx.strokeStyle=RULE; rrect(ctx,P,ty,TW,tb-ty,R); ctx.stroke();

    // ---- ยอดที่ต้องชำระ
    y=tb+26; var PH=140;
    var label = paid ? 'ยอดรวม' : (partial ? 'ยอดคงเหลือที่ต้องชำระ' : 'ยอดที่ต้องชำระ');
    var amt = money(paid? total : (partial? remain : total));
    rrect(ctx,P,y,TW,PH,22); ctx.fillStyle = paid ? '#e4f4ea' : INK; ctx.fill();
    var fg = paid ? NAVY : '#ffffff';
    ctx.fillStyle=fg; F(ctx,500,32); var bw=ctx.measureText('บาท').width+14; T(ctx,'บาท',P+TW-32,y+PH/2+12,'r');
    F(ctx,700,78); var aw=ctx.measureText(amt).width; T(ctx,amt,P+TW-32-bw,y+PH/2+2,'r');
    ctx.fillStyle = paid ? NAVY : 'rgba(255,255,255,.94)'; fit(ctx,label,500,35,TW-64-aw-bw-30,22); T(ctx,label,P+32,y+PH/2+2);
    if(paid){
      ctx.save(); var sx=P+TW*0.42, sy=y+PH/2; ctx.translate(sx,sy); ctx.rotate(-7*Math.PI/180);
      F(ctx,700,46); var sw=ctx.measureText('ชำระแล้ว').width+56, sh=84;
      ctx.strokeStyle=GREEN; ctx.lineWidth=5; rrect(ctx,-sw/2,-sh/2,sw,sh,12); ctx.stroke();
      ctx.lineWidth=2; rrect(ctx,-sw/2+9,-sh/2+9,sw-18,sh-18,7); ctx.stroke();
      ctx.fillStyle=GREEN; T(ctx,'ชำระแล้ว',0,3,'c'); ctx.restore();
    }
    y+=PH;

    // ---- วิธีชำระเงิน : QR พร้อมเพย์ + เลขบัญชี อยู่ในการ์ดเดียว
    if(!paid){
      // QR ไม่ล็อกยอดเงิน: ลูกค้าพิมพ์ยอดเอง จ่ายไม่ครบได้ ส่วนที่เหลือยกไปเป็นยอดค้างรอบถัดไป
      var due = partial? remain : total, payload = (due>0 && typeof qrcode==='function') ? ppPayload(d.pp, 0) : '';
      var qr=null; if(payload){ try{ qr=qrcode(0,'M'); qr.addData(payload); qr.make(); }catch(e){ qr=null; } }
      var ac=acctParts(d.acct), acLines=null, IN=34, CW=TW-2*IN;
      if(d.acct && !ac){ F(ctx,600,34); acLines=wrap(ctx,d.acct,CW); }
      var hasAc=!!(ac||acLines);
      if(qr || hasAc || d.due){
        y+=26; var cy0=y, SH=78, n=0, cell=0, qs=0;
        var bodyH=0, qH=0, aH=0;
        if(qr){ n=qr.getModuleCount(); cell=Math.max(4,Math.floor(380/(n+8))); qs=cell*(n+8); qH=qs+84; }
        if(ac) aH=(ac.bank?50:0)+86+(ac.name?52:0)+(qr?24:52); else if(acLines) aH=acLines.length*50+(qr?26:60);
        bodyH=qH+aH+((qr&&hasAc)?58:0);
        var cardH=SH+bodyH;
        // พื้นการ์ด + แถบหัว
        rrect(ctx,P,cy0,TW,cardH,22); ctx.fillStyle='#ffffff'; ctx.fill();
        ctx.save(); rrect(ctx,P,cy0,TW,cardH,22); ctx.clip(); ctx.fillStyle=TINT; ctx.fillRect(P,cy0,TW,bodyH?SH:cardH); ctx.restore();
        ctx.lineWidth=2; ctx.strokeStyle=RULE; rrect(ctx,P,cy0,TW,cardH,22); ctx.stroke();
        ctx.fillStyle=INK; F(ctx,700,34); var hw=ctx.measureText('วิธีชำระเงิน').width; T(ctx,'วิธีชำระเงิน',P+IN,cy0+SH/2+1);
        if(d.due){ var dt='กำหนดชำระ ทุก'+d.due; ctx.fillStyle=NAVY; fit(ctx,dt,500,29,CW-hw-40,18); T(ctx,dt,P+TW-IN,cy0+SH/2+1,'r'); }
        y=cy0+SH;
        if(qr){
          var qx=P+IN+8, qy=y+42;
          ctx.fillStyle='#000000';
          for(var rr=0;rr<n;rr++) for(var cc=0;cc<n;cc++) if(qr.isDark(rr,cc)) ctx.fillRect(qx+(cc+4)*cell, qy+(rr+4)*cell, cell, cell);
          // มุมกรอบแบบช่องสแกน
          ctx.strokeStyle=INK; ctx.lineWidth=7; ctx.lineCap='round'; ctx.lineJoin='round';
          var L=46, g=2, x0=qx+g, y0=qy+g, x1=qx+qs-g, y1=qy+qs-g;
          [[x0,y0,1,1],[x1,y0,-1,1],[x0,y1,1,-1],[x1,y1,-1,-1]].forEach(function(c){ ctx.beginPath(); ctx.moveTo(c[0]+c[2]*L,c[1]); ctx.lineTo(c[0],c[1]); ctx.lineTo(c[0],c[1]+c[3]*L); ctx.stroke(); });
          var tx=qx+qs+40, tw=P+TW-IN-tx, ty2=qy+qs/2-128;
          ctx.fillStyle=NAVY; fit(ctx,'สแกนจ่ายได้เลย',700,46,tw,28); T(ctx,'สแกนจ่ายได้เลย',tx,ty2); ty2+=62;
          ctx.fillStyle=MUTED; F(ctx,400,29); ['สแกนแล้วพิมพ์ยอดเงินเอง','ยอดที่ต้องชำระรอบนี้'].forEach(function(l){ fit(ctx,l,400,29,tw,20); T(ctx,l,tx,ty2); ty2+=42; }); ty2+=30;
          var at=money(due); ctx.fillStyle=INK; fit(ctx,at,700,64,tw-70,34); var atw=ctx.measureText(at).width; T(ctx,at,tx,ty2);
          ctx.fillStyle=INK; F(ctx,500,30); T(ctx,'บาท',tx+atw+12,ty2+10); ty2+=62;
          ctx.fillStyle=MUTED; fit(ctx,'พร้อมเพย์ '+ppMask(d.pp),400,27,tw,18); T(ctx,'พร้อมเพย์ '+ppMask(d.pp),tx,ty2);
          y+=qH;
        }
        if(qr && hasAc){
          var lab='หรือโอนเข้าบัญชี'; F(ctx,500,28); var lw=ctx.measureText(lab).width, my=y+18;
          ctx.strokeStyle=RULE; ctx.lineWidth=2; ctx.lineCap='butt';
          ctx.beginPath(); ctx.moveTo(P+IN,my); ctx.lineTo(P+TW/2-lw/2-20,my); ctx.moveTo(P+TW/2+lw/2+20,my); ctx.lineTo(P+TW-IN,my); ctx.stroke();
          ctx.fillStyle=MUTED; T(ctx,lab,P+TW/2,my,'c'); y+=58;
        }
        if(ac){
          var ay=y+(qr?6:34);
          if(ac.bank){ ctx.fillStyle=NAVY; fit(ctx,ac.bank,600,34,CW,22); T(ctx,ac.bank,P+IN,ay+18); ay+=50; }
          ctx.fillStyle=INK; fit(ctx,ac.no,700,66,CW,36); T(ctx,ac.no,P+IN,ay+40); ay+=86;
          if(ac.name){ ctx.fillStyle=MUTED; F(ctx,400,30); var nw=ctx.measureText('ชื่อบัญชี  ').width; T(ctx,'ชื่อบัญชี',P+IN,ay+20); ctx.fillStyle=NAVY; fit(ctx,ac.name,600,32,CW-nw,20); T(ctx,ac.name,P+IN+nw,ay+20); }
          y+=aH;
        } else if(acLines){
          var ly=y+(qr?6:34); ctx.fillStyle=NAVY; F(ctx,600,34); acLines.forEach(function(l){ T(ctx,l,P+IN,ly+20); ly+=50; }); y+=aH;
        }
        y=cy0+cardH;
      }
    }
    // ---- หมายเหตุท้ายบิล
    var notes=[];
    F(ctx,400,27);
    if(/^\d/.test(d.w1) && num(d.minAmt)>0) wrap(ctx,'ค่าน้ำไม่ถึง '+d.minUnit+' หน่วย คิดขั้นต่ำ '+money(d.minAmt)+' บาท',TW-8).forEach(function(l){notes.push(l)});
    if(notes.length){ y+=32; ctx.fillStyle=MUTED; F(ctx,400,27); notes.forEach(function(l){ T(ctx,l,P+4,y+13); y+=40; }); }
    if(d.footer){ y+=notes.length?14:34; ctx.fillStyle=NAVY; F(ctx,500,30); wrap(ctx,d.footer,TW-8).forEach(function(l){ T(ctx,l,P+4,y+15); y+=44; }); }
    y+=44;
    ctx.fillStyle=INK; ctx.fillRect(0,y,W,16); y+=16;
    var c=document.createElement('canvas'); c.width=W; c.height=Math.round(y);
    c.getContext('2d').drawImage(big,0,0);
    return c;
  }
  const base=[INK,NAVY,MUTED,RULE,RULE2,TINT,PANEL];
  return (d,color)=>{ [INK,NAVY,MUTED,RULE,RULE2,TINT,PANEL]=base; theme(color); return draw(d); };
})();
export { drawNew, drawOld };
