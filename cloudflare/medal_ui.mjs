// Shared by the public diary and authenticated family passport.
export function mountMedals(host,pet,photo){
 if(!host||host.dataset.ready)return;
 host.dataset.ready='1';
 const target=host.closest('#pet-medals'),shortcut=document.querySelector('.timeline-medals');
 const en=document.documentElement.lang==='en',t=(a,b)=>en?b:a;
 const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;};
 const button=(text,cls)=>Object.assign(make('button',text,cls),{type:'button'});
 if(target&&shortcut){
  shortcut.onclick=()=>{
   const modal=make('dialog',null,'lp-collection'),bar=make('div'),close=button(t('ปิด','Close'));
   const name=pet.name+' · '+t('เหรียญของน้อง','Medals');
   modal.setAttribute('aria-label',name);
   bar.append(make('strong',name),close);
   close.onclick=()=>modal.close();
   const marker=document.createComment('collection');
   host.before(marker);
   modal.append(bar,host,target.querySelector('small').cloneNode(true));
   modal.onclose=()=>{marker.replaceWith(host);modal.remove();shortcut.focus({preventScroll:true});};
   document.body.append(modal);modal.showModal();celebrate();
  };
 }
 const palette={Bronze:['#ffe1be','#b16a39','#63341d'],Silver:['#ffffff','#a6b3c4','#414959'],Gold:['#fff5bd','#daa33d','#744218'],Diamond:['#fffaff','#92dbe8','#274069'],Legendary:['#fff1a9','#d9a443','#191411']};
 const date=m=>m.earned?new Intl.DateTimeFormat(en?'en-GB':'th-TH',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(m.earned+'T00:00:00Z')):'';
 const unlocked=m=>m.value===m.goal;
 const marks=['M4 12L16 3L28 12M7 10V28H13V19H19V28H25V10','M10 14Q16 6 22 14L26 21Q29 29 20 27Q16 25 12 27Q3 29 6 21Z M5 9V11M12 4V7M20 4V7M27 9V11','M16 3A13 13 0 1 0 16.1 3M6 8Q16 10 12 28M20 4Q16 21 26 24','M16 28L5 17C-4 6 10 0 16 10C22 0 36 6 27 17Z','M16 2L20 11L30 12L22 19L25 29L16 24L7 29L10 19L2 12L12 11Z','M4 8L11 16L16 5L21 16L28 8L25 24H7ZM8 28H24','M3 14H29Q27 26 16 26Q5 26 3 14ZM10 9V7M16 9V4M22 9V7','M3 9H10L12 5H20L22 9H29V26H3ZM16 12A5 5 0 1 0 16.1 12','M3 8H20V24H3ZM20 13L29 8V24L20 19','M3 12L9 4H23L29 12L16 28ZM3 12H29M9 4L12 12L16 28L20 12L23 4M12 12L16 4L20 12'];
 marks.push(
  'M3 15L16 4L29 15M7 13V28H25V13M16 23Q7 17 13 15L16 17L19 15Q25 17 16 23Z',
  'M16 2A14 14 0 1 0 16.01 2M23 9L18 18L9 23L14 14Z M14 14L18 18',
  'M4 10H27V28H4ZM8 6H24M12 2H20M5 24L12 17L16 21L21 16L27 23M10 14H11',
  'M3 12H29V28H3ZM3 12L2 7L27 2L28 7ZM8 6L13 10M17 4L22 8M13 16L21 20L13 24Z',
  'M16 28C-9 10 9 4 16 14C23 4 41 10 16 28ZM10 3L13 7H19L22 3M16 2V6',
  'M8 9H24V14Q24 22 16 22Q8 22 8 14ZM8 11H3Q3 18 9 18M24 11H29Q29 18 23 18M16 22V27M10 28H22M10 2L13 6L16 2L19 6L22 2'
 );
 function stamp(c,m,i,x,y,r){
  const [light,mid,dark]=palette[m.tier];
  c.save();c.translate(x,y);c.scale(r/50,r/50);
  for(const [radius,reverse] of [[49,0],[46,1],[42,0],[38,1]]){
   const g=c.createLinearGradient(-32,-40,35,45);
   [dark,light,mid,light,dark].forEach((v,j)=>g.addColorStop(j/4,v));
   c.fillStyle=g;c.beginPath();c.arc(0,0,radius,0,2*Math.PI);c.fill();c.rotate(Math.PI/2);
  }
  c.fillStyle=m.tier==='Legendary'?dark:light;c.beginPath();c.arc(0,0,36,0,2*Math.PI);c.fill();
  c.translate(-23,-23);c.scale(46/32,46/32);c.strokeStyle=m.tier==='Legendary'?light:dark;c.lineWidth=i===1?3.7:2.1;c.lineJoin=c.lineCap='round';c.stroke(new Path2D(marks[i]));
  c.restore();
 }
 const grid=make('div',null,'lp-medals');host.replaceChildren(grid);
 function coin(m,i){
  const wrap=make('span',null,'lp-coin'),canvas=make('canvas');canvas.width=canvas.height=216;
  stamp(canvas.getContext('2d'),m,i,108,108,107);wrap.append(canvas);return wrap;
 }
 const remaining=m=>t('อีก '+(m.goal-m.value)+' '+({'เข้าพัก':'ครั้ง','เดินเล่น':'ครั้ง','เล่น':'ครั้ง','วันพักสะสม':'วัน','ภาพกิจกรรม':'ภาพ','คลิปกิจกรรม':'คลิป','บันทึกมื้ออาหาร':'มื้อ'}[m.th]||'ดวง')+' จะปลดล็อก',(m.goal-m.value)+' more to unlock');
 const dedication=[t('365 วันที่เราได้ดูแลกัน','365 days of care'),t('จากแขกตัวน้อย กลายเป็นครอบครัวของเรา 🤎','From a little guest to part of our family 🤎')];
 function open(m,i){
  const dialog=make('dialog',null,'lp-prize'),close=button(t('ปิด','Close'));
  dialog.setAttribute('aria-label',m.title);
  dialog.append(coin(m,i),make('small',m.tier.toUpperCase()),make('h2',m.title),make('strong',pet.name),
   make('p',(en?m.en:m.th)+' · '+m.value+' / '+m.goal));
  dialog.dataset.tier=m.tier;
  if(!unlocked(m))dialog.append(make('p',remaining(m)));
  else if(m.title==='Little Paws Legend')for(const text of dedication)dialog.append(make('p',text));
  close.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
  if(unlocked(m)){
   if(date(m))dialog.append(make('p',t('ได้รับเมื่อ ','Earned ')+date(m)));
   const card=make('canvas'),status=make('small'),download=make('a',t('บันทึกภาพ','Save image')),share=button(t('แชร์เหรียญ','Share medal'));
   card.width=1080;card.height=1350;card.hidden=true;download.hidden=share.hidden=true;
   dialog.append(card,status,download,share);
   let generation=0,file,url;
   const release=()=>{if(url)URL.revokeObjectURL(url);};
   dialog.addEventListener('close',()=>{generation++;release()});
   async function draw(src){
    const run=++generation;download.hidden=share.hidden=true;
    const img=new Image();let loaded=false;
    if(src){img.src=src;try{await img.decode();loaded=true;}catch{}}
    if(run!==generation)return;
    const c=card.getContext('2d'),[light,mid,dark]=palette[m.tier];
    const g=c.createLinearGradient(0,0,1080,1350);g.addColorStop(0,m.tier==='Legendary'?'#382c20':'#fffaf1');g.addColorStop(1,m.tier==='Legendary'?dark:light);
    c.fillStyle=g;c.fillRect(0,0,1080,1350);c.strokeStyle=mid;c.lineWidth=4;c.strokeRect(36,36,1008,1278);
    function line(text,y,font){c.font=font;c.fillStyle=m.tier==='Legendary'?light:dark;c.textAlign='center';c.fillText(text,540,y,930);}
    line('Little Paws',145,'bold 74px Georgia,serif');line('H O M E S T A Y   ·   P H U K E T',200,'26px sans-serif');
    if(loaded){
     const size=Math.min(img.naturalWidth,img.naturalHeight);
     c.save();c.beginPath();c.arc(540,502,250,0,2*Math.PI);c.clip();
     c.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,290,252,500,500);c.restore();
     stamp(c,m,i,728,685,107);
    }else stamp(c,m,i,540,502,236);
    line(pet.name,855,'bold 64px sans-serif');line(m.tier.toUpperCase(),932,'bold 34px sans-serif');
    line(m.title,1038,'bold 86px Georgia,serif');line(date(m),1120,'40px sans-serif');if(m.title==='Little Paws Legend')dedication.forEach((text,j)=>line(text,1200+55*j,'38px sans-serif'));else line('Little Paws, Big Love.',1240,'italic 40px Georgia,serif');
    card.toBlob(blob=>{
     if(!blob||run!==generation)return;
     status.textContent=src&&!loaded?t('เปิดรูปไม่ได้ เลือกรูปอื่นได้ครับ','Could not open the photo. Choose another image.') : '';
     release();url=URL.createObjectURL(blob);download.href=url;download.download='Little-Paws-'+m.title+'.png';
     file=new File([blob],download.download,{type:'image/png'});
     share.hidden=!navigator.canShare?.({files:[file]});download.hidden=card.hidden=false;
    });
   }
   share.onclick=async()=>{try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')status.textContent=t('บันทึกภาพเพื่อแชร์ได้เลย','Save the image to share it.');}};
   const choose=make('label',t('เลือกรูปน้องจากเครื่อง','Choose a pet photo')),input=make('input');input.type='file';input.accept='image/*';
   input.onchange=async()=>{if(!input.files[0])return;const src=URL.createObjectURL(input.files[0]);try{await draw(src);}finally{URL.revokeObjectURL(src);}};
   choose.append(input);dialog.append(choose);draw(photo);
  }
  dialog.append(close);document.body.append(dialog);dialog.showModal();
 }
 const fresh=[];
 pet.medals.forEach((m,i)=>{
  const win=unlocked(m),tile=button('',win?'won':'locked');tile.dataset.tier=m.tier;
  const bar=make('progress');bar.max=m.goal;bar.value=m.value;
  tile.append(coin(m,i),make('small',m.tier.toUpperCase()),make('strong',m.title),make('span',(en?m.en:m.th)+' · '+m.value+'/'+m.goal),bar);
  if(!win)tile.append(make('span',remaining(m)));
  tile.onclick=()=>open(m,i);grid.append(tile);
  if(win)fresh.push([m,tile]);
 });
 async function celebrate(){
  if(!host.closest('details[open],dialog[open]'))return;
  const names=[];
  const identity=document.querySelector('#journal-sources')?.dataset.demo?'demo':pet.name+'|'+pet.medals[0].earned;
  if(!globalThis.crypto?.subtle)return;
  const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identity)))).slice(0,16).join('-');
  for(const [m,tile] of fresh){
   const key=['lp-award',fingerprint,m.title,m.earned].join('|');
   try{if(localStorage.getItem(key))continue;localStorage.setItem(key,'1');}catch{continue;}
   names.push(m.title);tile.classList.add('celebrate');
  }
  if(fresh.some(([m,tile])=>m.tier==='Legendary'&&tile.classList.contains('celebrate'))&&names.length){
   const stars=make('div','✦  ✧  ♛  ✧  ✦','lp-stars');stars.setAttribute('aria-hidden','true');grid.before(stars);setTimeout(()=>stars.remove(),4000);
  }
  if(names.length){
   const msg=make('p',t('ยินดีด้วย! ได้รับเหรียญ ','Congratulations! You earned ')+names.join(' · '),'lp-award-news');
   msg.setAttribute('role','status');grid.before(msg);setTimeout(()=>msg.remove(),5500);
  }
 }
 host.closest('details')?.addEventListener('toggle',celebrate);celebrate();
}
export const medalCss=`
html:has(dialog:is(.lp-collection,.family-trophy)[open]){overflow:hidden}
body dialog.lp-collection{box-sizing:border-box;width:min(94vw,600px);max-height:85dvh;overflow:auto;overscroll-behavior:contain;background:#fff9ee;color:#462814;border:1px solid #c9a473;border-radius:22px;padding:0 14px 16px}
.lp-collection::backdrop{background:#26150888}
.lp-collection>div:first-child{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;top:0;z-index:4;background:#fff9ee;padding:12px 0;overflow-wrap:anywhere}
body dialog.lp-collection>div:first-child button{flex:none;width:auto;min-height:44px;padding:6px 16px;border-radius:22px;color:white;background:#684226;border:0;font:inherit}

.lp-medals{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0}
@container medals (min-width:500px){.lp-medals{grid-template-columns:repeat(4,minmax(0,1fr))}}
.paw-medals,.concierge-medals>div{container:medals / inline-size}
body .lp-medals button{overflow-wrap:anywhere;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:start;gap:5px;white-space:normal;min-width:0;max-width:100%;width:100%;padding:14px 6px;font:inherit;font-size:13px;line-height:1.5;border:1px solid #d6b88d;border-radius:18px;background:#fff8e9;color:#452917;cursor:pointer;text-align:center}
body .lp-medals .locked{background:#fffdfa;border-color:#d9d1c9;color:#584f48}
.lp-medals .locked .lp-coin{filter:grayscale(1);opacity:.65}
.lp-medals [data-tier=Diamond].won{background:linear-gradient(145deg,#fff,#d4eff5,#ebe3ff);border-color:#87b4c9}
.lp-medals [data-tier=Silver].won{background:linear-gradient(145deg,#fff,#e2e8ef)}
.lp-medals [data-tier=Gold].won{background:linear-gradient(145deg,#fffbed,#ffe3a3)}
.lp-medals small,.lp-prize small{letter-spacing:.14em;font-size:10px;color:#644429}
.lp-medals progress{width:85%;height:6px;accent-color:#96612c;margin-top:auto}
.lp-coin{position:relative;display:block;overflow:hidden;width:76px;max-width:100%;border-radius:50%;box-shadow:0 5px 10px #522f181f}
.lp-coin canvas{display:block;width:100%;height:auto}
body dialog.lp-prize{box-sizing:border-box;text-align:center;max-height:90dvh;overflow:auto;width:min(92vw,420px);background:#fff9ee;color:#462814;border:1px solid #d7b888;border-radius:22px;padding:22px;overflow-wrap:anywhere}
.lp-prize::backdrop{background:#24150dbc}
.lp-prize .lp-coin{margin:0 auto 12px}.lp-prize h2,.lp-prize p{margin:6px 0}
.lp-prize>canvas{width:70%;height:auto;margin:10px auto;border-radius:14px}
.lp-prize :is(a,button):not([hidden]){display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin:4px;padding:0 14px;background:#64391f;color:white;border-radius:16px;font:inherit;text-decoration:none;cursor:pointer}
.lp-prize [hidden]{display:none!important}.lp-prize label{display:block;font-size:14px;margin:12px 0}.lp-prize input{display:block;max-width:100%;margin:auto}
.lp-award-news{background:#fff1ca;color:#623b16;padding:12px;border-radius:12px}
@media(prefers-reduced-motion:no-preference){
 .won .lp-coin:after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,#ffffffbf 50%,transparent 65%);animation:lp-glint 7s ease-in-out infinite}
 .celebrate .lp-coin{animation:lp-unlock .85s ease-out}
 @keyframes lp-glint{0%,78%{transform:translateX(-110%)}100%{transform:translateX(110%)}}
 @keyframes lp-unlock{0%{transform:scale(.6) rotate(-20deg)}65%{transform:scale(1.14) rotate(6deg)}100%{transform:none}}
}

body .lp-medals button[data-tier=Legendary],body dialog.lp-prize[data-tier=Legendary]{background:linear-gradient(135deg,#382c20,#13110f);border-color:#dbb664;color:#fff1ce}
body [data-tier=Legendary] small{color:#ffdb84}
body [data-tier=Legendary] progress{accent-color:#ebbb58}
body .lp-medals [data-tier=Legendary].locked .lp-coin{filter:none;opacity:.83}
.lp-stars{text-align:center;color:#976318;font-size:26px;letter-spacing:5px}
@media(prefers-reduced-motion:no-preference){
 [data-tier=Legendary] .lp-coin:before{content:'✦';position:absolute;top:9%;right:16%;color:white;text-shadow:0 0 6px #ffc547;animation:lp-spark 2.6s infinite alternate}
 .lp-stars{animation:lp-spark 1s 4 alternate}
 @keyframes lp-spark{from{opacity:.35;transform:scale(.8)}to{opacity:1;transform:scale(1.12)}}
}
`;
