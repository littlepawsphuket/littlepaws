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
 const bg=ctx.createLinearGradient(0,0,1080,h);bg.addColorStop(0,vip?p.ink:p.surface);bg.addColorStop(.65,vip?p.action:p.page);bg.addColorStop(1,vip?p.ink:p.surface);ctx.fillStyle=bg;ctx.fillRect(0,0,1080,h);
 const metal=ctx.createLinearGradient(0,0,1080,h);for(const [stop,color]of [[0,p.goldDark],[.35,p.goldLight],[.65,p.gold],[1,p.goldLight]])metal.addColorStop(stop,color);ctx.strokeStyle=metal;ctx.lineWidth=3;ctx.strokeRect(18,18,1044,h-36);ctx.lineWidth=1;ctx.strokeRect(30,30,1020,h-60);
 ctx.save();ctx.globalAlpha=.15;ctx.strokeStyle=p.gold;for(const radius of [200,245,290,335]){ctx.beginPath();ctx.arc(1030,80,radius,0,Math.PI*2);ctx.stroke();}ctx.restore();
 const ink=vip?p.page:p.ink,muted=vip?p.gold:p.action;
 const logoInk=document.createElement('canvas');logoInk.width=logo.naturalWidth;logoInk.height=logo.naturalHeight;const logoCtx=logoInk.getContext('2d');logoCtx.drawImage(logo,0,0);if(vip){logoCtx.globalCompositeOperation='source-in';const foil=logoCtx.createLinearGradient(0,0,logoInk.width,logoInk.height);for(const[stop,color]of [[0,p.goldDark],[.3,p.highlight||p.goldLight],[.5,p.gold],[.75,p.goldLight],[1,p.goldDark]])foil.addColorStop(stop,color);logoCtx.fillStyle=foil;logoCtx.fillRect(0,0,logoInk.width,logoInk.height);}const scale=Math.min(258/logo.naturalWidth,130/logo.naturalHeight);ctx.drawImage(logoInk,203-logo.naturalWidth*scale/2,116-logo.naturalHeight*scale/2,logo.naturalWidth*scale,logo.naturalHeight*scale);
 ctx.textAlign='right';ctx.fillStyle=muted;ctx.font='500 28px "Rewards Thai"';ctx.fillText(vip?'VIP':'MEMBER',1016,104);ctx.textAlign='left';
 ctx.fillStyle=vip?metal:ink;ctx.font='500 78px "Rewards Serif"';ctx.fillText(wallet?'Paws Points Wallet':vip?'Paws VIP':'Paws Member',64,284);
 if(vip){ctx.fillStyle=muted;ctx.font='20px \"Rewards Thai\"';ctx.fillText('SIGNATURE COLLECTION',64,318);}
 ctx.fillStyle=muted;ctx.font='24px "Rewards Thai"';ctx.fillText(en?'CARDHOLDER':'ชื่อสมาชิก',64,361);
 ctx.fillStyle=ink;ctx.font='500 48px "Rewards Thai"';lines.forEach((text,i)=>ctx.fillText(text,64,425+i*66));
 ctx.strokeStyle=metal;ctx.beginPath();ctx.moveTo(64,h-180);ctx.lineTo(1016,h-180);ctx.stroke();
 ctx.fillStyle=muted;ctx.font='24px "Rewards Thai"';ctx.fillText(en?'MEMBER NUMBER':'หมายเลขสมาชิก',64,h-125);ctx.fillText(en?'MEMBER SINCE':'สมาชิกตั้งแต่',650,h-125);
 const ms=Date.parse(snapshot.member.joined_at);const date=Number.isFinite(ms)?new Intl.DateTimeFormat(en?'en-GB':'th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium'}).format(new Date(ms)):'—';
 ctx.fillStyle=ink;ctx.font='34px "Rewards Thai"';ctx.fillText(snapshot.member.member_number||'—',64,h-70);ctx.fillText(date,650,h-70);
 return [canvas];
}
