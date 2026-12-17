// Self-contained: serialized into both authenticated staff and family pages.
// Rendering is local to the browser; no ledger writes or external image service.
export async function renderRewardsCards(snapshot,assets,{kind='membership',lang='th'}={}){
 if(!['membership','stamps'].includes(kind)||!['th','en'].includes(lang))throw Error('Invalid card options');
 const en=lang==='en',vip=snapshot.member.current_tier==='vip',wallet=kind==='stamps';
 const p=assets.palette?.[vip?'vip':'member'];if(!p)throw Error('Brand palette unavailable');
 const fonts=[new FontFace('Rewards Thai',`url(${assets.thai})`),new FontFace('Rewards Serif',`url(${assets.serif})`)];await Promise.all(fonts.map(f=>f.load()));fonts.forEach(f=>document.fonts.add(f));
 const logo=new Image();logo.src=assets.logo;await logo.decode();
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');canvas.width=1080;
 ctx.font='500 48px "Rewards Thai"';const lines=[];let line='';
 for(const char of Array.from(snapshot.member.name||'—')){if(ctx.measureText(line+char).width>920&&line){lines.push(line);line=char;}else line+=char;}if(line)lines.push(line);
 canvas.height=680+Math.max(0,lines.length-1)*66;const h=canvas.height;
 const dark=wallet||vip,ink=dark?p.surface:p.ink,muted=dark?p.goldLight:p.action;
 const bg=ctx.createLinearGradient(0,0,1080,h);
 bg.addColorStop(0,dark?p.ink:p.surface);bg.addColorStop(.68,dark?p.action:p.page);bg.addColorStop(1,dark?p.ink:p.goldLight);
 ctx.fillStyle=bg;ctx.fillRect(0,0,1080,h);
 const metal=ctx.createLinearGradient(0,0,1080,h);
 for(const [stop,color]of [[0,p.gold],[.35,p.goldLight],[.65,p.gold],[1,p.goldLight]])metal.addColorStop(stop,color);
 ctx.strokeStyle=metal;ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(20,20,1040,h-40,38);ctx.stroke();
 // Fine foil curves behind the seal, kept clear of the cardholder's name.
 ctx.save();ctx.strokeStyle=dark?p.goldLight:p.gold;ctx.lineWidth=1.5;ctx.globalAlpha=.22;
 for(let i=0;i<24;i++){
  ctx.beginPath();ctx.moveTo(680+i*12,-10);ctx.bezierCurveTo(830+i*9,170,740+i*9,350,1090,420-i*10);ctx.stroke();
 }
 ctx.restore();
 ctx.save();ctx.translate(908,194);
 for(const r of [99,89]){
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.strokeStyle=dark?p.goldLight:p.gold;ctx.lineWidth=r===99?3:1;ctx.stroke();
 }
 ctx.fillStyle=dark?p.goldLight:p.action;
 for(const [x,y,angle] of [[-46,-9,-.38],[-17,-37,-.13],[17,-37,.13],[46,-9,.38]]){
  ctx.beginPath();ctx.ellipse(x,y,13,20,angle,0,Math.PI*2);ctx.fill();
 }
 ctx.beginPath();ctx.moveTo(0,-9);ctx.bezierCurveTo(24,-9,64,55,28,53);ctx.bezierCurveTo(8,52,9,43,0,45);ctx.bezierCurveTo(-9,43,-8,52,-28,53);ctx.bezierCurveTo(-64,55,-24,-9,0,-9);ctx.fill();
 ctx.textAlign='center';ctx.font='600 28px "Rewards Thai"';ctx.fillText(vip?'V I P':'M E M B E R',0,146);ctx.restore();
 const logoInk=document.createElement('canvas');logoInk.width=logo.naturalWidth;logoInk.height=logo.naturalHeight;const logoCtx=logoInk.getContext('2d');logoCtx.drawImage(logo,0,0);if(dark){logoCtx.globalCompositeOperation='source-in';const foil=logoCtx.createLinearGradient(0,0,logoInk.width,logoInk.height);for(const[stop,color]of [[0,p.goldDark],[.3,p.highlight||p.goldLight],[.5,p.gold],[.75,p.goldLight],[1,p.goldDark]])foil.addColorStop(stop,color);logoCtx.fillStyle=foil;logoCtx.fillRect(0,0,logoInk.width,logoInk.height);}const scale=Math.min(258/logo.naturalWidth,130/logo.naturalHeight);ctx.drawImage(logoInk,187-logo.naturalWidth*scale/2,116-logo.naturalHeight*scale/2,logo.naturalWidth*scale,logo.naturalHeight*scale);
 ctx.fillStyle=vip?p.goldLight:ink;ctx.font='600 80px "Rewards Serif"';
 ctx.fillText(wallet?'Paws Points Wallet':vip?'Paws VIP':'Paws Member',64,282,700);
 ctx.fillStyle=muted;ctx.font='500 30px "Rewards Thai"';ctx.fillText(en?'Cardholder':'ชื่อสมาชิก',64,361);
 ctx.fillStyle=ink;ctx.font='500 48px "Rewards Thai"';lines.forEach((text,i)=>ctx.fillText(text,64,430+i*66));
 ctx.strokeStyle=metal;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(64,h-182);ctx.lineTo(1016,h-182);ctx.stroke();
 ctx.fillStyle=muted;ctx.font='500 30px "Rewards Thai"';ctx.fillText(en?'Member number':'หมายเลขสมาชิก',64,h-125);ctx.fillText(en?'Member since':'สมาชิกตั้งแต่',620,h-125);
 const ms=Date.parse(snapshot.member.joined_at);const date=Number.isFinite(ms)?new Intl.DateTimeFormat(en?'en-GB':'th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium'}).format(new Date(ms)):'—';
 ctx.fillStyle=ink;ctx.font='38px "Rewards Thai"';ctx.fillText(snapshot.member.member_number||'—',64,h-70);ctx.fillText(date,620,h-70);
 return [canvas];
}
