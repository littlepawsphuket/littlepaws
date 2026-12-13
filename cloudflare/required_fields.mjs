// Visual guidance only. Does not change field values, required attributes, validity or form submission.
export function installRequiredIndicators(){
 if(document.documentElement.dataset.requiredIndicators)return;document.documentElement.dataset.requiredIndicators='1';
 const hints=new Map();let frame=0;
 function scan(){frame=0;const wanted=new Set(),forms=new Set();for(const input of document.querySelectorAll('input[required],select[required],textarea[required],input[aria-required="true"],select[aria-required="true"],textarea[aria-required="true"]')){
  if(input.type==='hidden'||input.matches(':disabled')||input.readOnly)continue;
  for(const label of input.labels||[]){let caption=label.querySelector(':scope>.lp-field-caption');if(!caption){const texts=[...label.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim());if(texts.length){caption=document.createElement('span');caption.className='lp-field-caption';texts[0].before(caption);for(const text of texts)caption.append(text);}else caption=[...label.children].find(e=>!e.matches('input,select,textarea,button,img,svg'));}if(caption){caption.classList.add('lp-required-caption');wanted.add(caption);}}
  if(input.form)forms.add(input.form);
 }
 for(const el of document.querySelectorAll('.lp-required-caption'))if(!wanted.has(el))el.classList.remove('lp-required-caption');
 for(const [form,hint] of hints)if(!forms.has(form)||!form.isConnected){hint.remove();hints.delete(form);}
 for(const form of forms){let hint=hints.get(form);if(!hint){hint=document.createElement('p');hint.className='lp-required-hint';const star=document.createElement('span');star.textContent='*';star.setAttribute('aria-hidden','true');hint.append(star,document.createTextNode(document.documentElement.lang==='en'?' Required fields':' ช่องที่ต้องระบุข้อมูล'));form.before(hint);hints.set(form,hint);}const hidden=!form.getClientRects().length;if(hint.hidden!==hidden)hint.hidden=hidden;}
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(scan);};scan();new MutationObserver(queue).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['required','aria-required','disabled','readonly','hidden','id','for','type']});
}
export const requiredFieldsCss=`@media(min-width:641px){.rewards-points-table label:has(>.lp-required-caption){position:relative}.rewards-points-table label:has(>.lp-required-caption)::after{content:'*';position:absolute;right:-10px;top:50%;transform:translateY(-50%);color:#b42318!important;font-size:14px;font-weight:700}}.lp-required-caption::after{content:' *';color:#b42318!important;font-weight:700;font-style:normal;white-space:nowrap}.lp-required-hint{display:block;grid-column:1/-1;margin:10px 0!important;padding:0!important;font-size:12px!important;line-height:1.5!important;color:var(--customer-muted,var(--muted,#71523d))!important}.lp-required-hint[hidden]{display:none!important}.lp-required-hint>span{color:#b42318!important;font-weight:700;margin-inline-end:4px}.lp-field-caption{min-width:0}`;
export function requiredFieldsMarkup(nonce=''){const attr=nonce?' nonce="'+nonce+'"':'';return `<style${attr}>${requiredFieldsCss}</style><script${attr}>(${installRequiredIndicators.toString()})();</script>`;}
