import {vipSignatureCss} from '../vip_signature.mjs';
// Authenticated family UI only. No customer data is embedded in public pages.
export async function mountVirtualCards(parent,{data,api,renderCards,language}){
 const en=language==='en',pick=(th,eng)=>en?eng:th;
 const n=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
 if(!data.membership)return;
 const snapshot=await api('/card-data?kind=membership'),m=snapshot.member,vip=m.current_tier==='vip';
 const date=(value,exclusive=false)=>{if(!value)return '—';const ms=Date.parse(value);return Number.isFinite(ms)?new Intl.DateTimeFormat(en?'en-GB':'th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'}).format(new Date(ms-(exclusive?1:0))):'—';};
 const points=value=>new Intl.NumberFormat(en?'en-GB':'th-TH',{maximumFractionDigits:4}).format(value/10000);
 const money=value=>new Intl.NumberFormat(en?'en-GB':'th-TH',{style:'currency',currency:'THB'}).format(value/100);
 const grid=n('div',undefined,'virtual-collection');parent.append(grid);
 let assetsPromise;
 for(const kind of ['membership',...(data.stamps?['stamps']:[])]){
  const s=kind==='membership'?snapshot:await api('/card-data?kind=stamps'),wallet=kind==='stamps',label=wallet?'Paws Points Wallet':'Little Paws Membership';
  const item=n('article',undefined,'virtual-item'),card=n('div',undefined,'virtual-rendered-card');card.setAttribute('aria-label',label+' · '+m.name+' · '+m.member_number);item.append(card);
  if(wallet){
   const balance=n('div',undefined,'virtual-balance');
   balance.append(n('span',pick('คะแนนคงเหลือ','Available points')),n('strong',points(s.wallet.balance_units)+' '+pick('คะแนน','points')));
   item.append(balance);
  }
  const actions=n('div',undefined,'virtual-actions');item.append(actions);
  const error=n('p',undefined,'virtual-status');error.setAttribute('role','status');item.append(error);
  let filePromise;
  async function file(){if(!filePromise)filePromise=(async()=>{assetsPromise??=api('/card-assets');const canvases=await renderCards(s,await assetsPromise,{kind,lang:language});const blob=await new Promise(resolve=>canvases[0].toBlob(resolve,'image/png'));if(!blob)throw Error('PNG unavailable');return new File([blob],kind+'-'+m.member_number+'.png',{type:'image/png'});})().catch(e=>{filePromise=null;throw e;});return filePromise;}
  function action(label,fn){const b=n('button',label);b.type='button';b.onclick=async()=>{b.disabled=true;error.textContent='';try{await fn();}catch(e){if(e.name!=='AbortError')error.textContent=pick('บันทึกภาพไม่สำเร็จ กรุณาลองอีกครั้ง','Unable to save. Please try again.');}finally{b.disabled=false;}};actions.append(b);return b;}
  action(pick('บันทึกภาพบัตร','Save card image'),async()=>{const f=await file(),url=URL.createObjectURL(f),a=n('a');a.href=url;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);});
  let imageUrl;
  const loading=n('p',pick('กำลังเตรียมบัตร…','Preparing your card…'));card.append(loading);
  async function show(){loading.textContent=pick('กำลังเตรียมบัตร…','Preparing your card…');try{const f=await file();imageUrl??=URL.createObjectURL(f);const img=n('img');img.src=imageUrl;img.alt=label+' · '+m.name+' · '+m.member_number;img.className='virtual-card-image';await img.decode();card.replaceChildren(img);error.textContent='';}catch(e){loading.textContent=pick('ยังแสดงบัตรไม่ได้ กรุณาลองอีกครั้ง','Card unavailable. Please try again.');card.replaceChildren(loading);const retry=n('button',pick('ลองอีกครั้ง','Try again'));retry.type='button';retry.onclick=show;card.append(retry);}}
  if(navigator.canShare?.({files:[new File([''],'card.png',{type:'image/png'})]}))action(pick('แชร์บัตร','Share card'),async()=>{const f=await file();await navigator.share({files:[f]});});
  addEventListener('pagehide',()=>{if(imageUrl)URL.revokeObjectURL(imageUrl);},{once:true});
  // One authoritative local PNG is reused for display, save and share.
  show();
  const details=n('details',undefined,'virtual-details');details.append(n('summary',pick('รายละเอียดเพิ่มเติม','Card details')));
  const body=n('div');const fact=(key,value)=>{if(value!==undefined&&value!==null)body.append(n('p',key+' · '+value));};
  fact(pick('ระดับสมาชิก','Membership tier'),vip?'Paws VIP':'Paws Member');
  if(vip)fact(pick('VIP ใช้ได้ถึง','VIP valid through'),date(m.vip_expires_at,true));
  if(wallet){fact(pick('คะแนนคงเหลือ','Available points'),points(s.wallet.balance_units)+' Paws Points');if(s.wallet.earliest_expiry)fact(pick('คะแนนหมดอายุก่อน','Next points expiry'),points(s.wallet.earliest_expiry_units)+' · '+date(s.wallet.earliest_expiry,true));for(const [size,cost]of Object.entries(s.defaults.redemption_units))fact(size.toUpperCase(),points(cost)+' Paws Points / '+pick('คืน','night'));}
  else{if(s.show_spending!==false&&Number.isFinite(s.progress.spending_cents)){fact(pick('ยอดสะสมที่เข้าเกณฑ์','Qualifying spending'),money(s.progress.spending_cents));fact(pick('เป้าหมาย VIP','VIP spending goal'),money(s.defaults.qualification_cents));fact(pick('ยอดที่ต้องสะสมเพิ่ม','Remaining spending'),money(s.progress.remaining_cents));}fact(pick('สิทธิสมาชิก','Membership benefits'),vip?pick('ดูสิทธิประโยชน์ VIP ด้านล่าง','See your VIP benefits below'):pick('สมาชิกฟรี · ใช้คะแนนร่วมกันทั้งครอบครัว','Free membership · shared family points'));}
  details.append(body);item.append(details);grid.append(item);
 }
}
export const virtualCardCss=`
.family-private .virtual-collection{display:grid;gap:28px;grid-template-columns:minmax(0,1fr);max-width:1000px;margin:auto}
.family-private .virtual-item{min-width:0;width:100%;max-width:490px;margin-inline:auto}
.family-private .family-pass-card{max-width:430px;margin:18px auto}
.family-private .family-pass-card .virtual-card-image{max-width:100%;margin:14px auto}
.family-private .virtual-rendered-card{min-width:0;min-height:120px;overflow:hidden;border-radius:5% / 8%;box-shadow:0 12px 26px -16px #29180f88}
.family-private .virtual-card-image{display:block;width:100%;height:auto;border-radius:18px;-webkit-touch-callout:default;user-select:auto;box-shadow:0 12px 30px -20px #29180f77}
.family-private .virtual-card{position:relative;isolation:isolate;overflow:hidden;border-radius:22px;padding:24px;color:var(--customer-charcoal);background:linear-gradient(125deg,var(--customer-surface),var(--customer-ivory));border:1px solid var(--customer-rose);box-shadow:0 16px 32px -24px color-mix(in srgb,var(--customer-charcoal) 30%,transparent);min-height:260px;display:flex;flex-direction:column;gap:18px}
.family-private .virtual-card::before{content:'';position:absolute;inset:8px;border:1px solid color-mix(in srgb,var(--customer-rose) 40.0%,transparent);border-radius:16px;pointer-events:none;z-index:-1}
.family-private .virtual-card::after{content:'';position:absolute;z-index:-1;right:-90px;top:-50px;width:290px;height:290px;border:1px solid color-mix(in srgb,var(--customer-rose-light) 26.67%,transparent);border-radius:50%;box-shadow:0 0 0 18px color-mix(in srgb,var(--customer-rose-light) 3.92%,transparent),0 0 0 38px color-mix(in srgb,var(--customer-rose-light) 3.92%,transparent),0 0 0 59px color-mix(in srgb,var(--customer-rose-light) 3.53%,transparent);pointer-events:none}
.family-private .virtual-points{background:radial-gradient(ellipse at 90% 0%,var(--customer-surface),transparent 70%),linear-gradient(120deg,var(--customer-surface),var(--customer-ivory));color:var(--customer-charcoal)}
.family-private .virtual-points::after{border-color:color-mix(in srgb,var(--customer-rose) 40.0%,transparent);box-shadow:0 0 0 18px color-mix(in srgb,var(--customer-rose) 3.92%,transparent),0 0 0 38px color-mix(in srgb,var(--customer-rose) 3.92%,transparent),0 0 0 59px color-mix(in srgb,var(--customer-rose) 3.53%,transparent)}
.family-private .virtual-card-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
.family-private .virtual-brand{display:flex;align-items:center;gap:10px;min-width:0}
.family-private.family-vip .virtual-card:not(.virtual-points) .virtual-brand img{filter:brightness(0) invert(1)}
.family-private .virtual-brand img{width:128px;height:66px;object-fit:contain;flex:none;background:transparent;border-radius:0;padding:0}
.family-private .virtual-wordmark{font-size:13px;letter-spacing:.13em;display:block;font-weight:650}
.family-private .virtual-brand small{display:block;font-size:8px;letter-spacing:.1em;color:inherit;opacity:.8}
.family-private .virtual-tier{flex:none;border:1px solid color-mix(in srgb,var(--customer-rose) 60.0%,transparent);border-radius:30px;padding:5px 10px;font-size:10px;letter-spacing:.1em;color:var(--customer-charcoal)}
.family-private .virtual-points .virtual-tier{color:var(--customer-rose-dark)}
.family-private .virtual-card h3{font-family:'Cormorant Garamond',Georgia,serif;font-size:34px;line-height:1.1;letter-spacing:.01em;color:inherit!important;margin:0!important;font-weight:500}
.family-private .virtual-identity{margin-top:auto;min-width:0}
.family-private .virtual-card small{display:block;font-size:10px;line-height:1.5;opacity:.85;color:inherit}
.family-private .virtual-identity strong{display:block;font-size:20px;line-height:1.5;overflow-wrap:anywhere;font-weight:500}
.family-private .virtual-card-bottom{display:flex;justify-content:space-between;gap:20px;padding-top:12px;border-top:1px solid color-mix(in srgb,var(--customer-rose) 40.0%,transparent)}
.family-private .virtual-card-bottom span{display:block;font-size:13px;line-height:1.7;overflow-wrap:anywhere}
.family-private .virtual-rendered-card .virtual-card-image{border-radius:0;box-shadow:none;margin:0}
.family-private .virtual-balance{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px;margin-top:14px;font-size:14px}
.family-private .virtual-balance strong{font-size:18px;overflow-wrap:anywhere}
.family-private .virtual-actions button+button{background:transparent;color:inherit;border:1px solid var(--customer-line)}
.family-private .virtual-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}
.family-private .virtual-actions button{flex:1;min-height:44px;font-size:13px;padding:10px 14px}
.family-private .virtual-details{margin-top:14px;border-top:1px solid var(--customer-line);padding:12px 0;color:var(--customer-charcoal);font-size:14px}
.family-private .virtual-details summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:12px}
.family-private .virtual-details summary::after{content:'＋';margin-left:auto}.family-private .virtual-details[open] summary::after{content:'−'}
.family-private .virtual-details p{margin:8px 0}.virtual-status:empty{display:none}
@media(min-width:760px){.family-private .virtual-collection{grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}.family-private .virtual-card{padding:24px 22px;min-height:278px}}
@media(max-width:360px){.family-private .virtual-card{padding:22px 18px}.family-private .virtual-brand{gap:6px}.family-private .virtual-wordmark{font-size:11px}.family-private .virtual-card h3{font-size:30px}}
.family-private.family-vip .virtual-card:not(.virtual-points){background:linear-gradient(125deg,var(--customer-charcoal),var(--customer-deep));color:var(--customer-ivory)}
.family-private.family-vip .virtual-card:not(.virtual-points) .virtual-tier{color:var(--customer-rose)}
`+vipSignatureCss;
