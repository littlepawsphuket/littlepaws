// Preserve the contact string used by existing documents, searches and backups.
export function parseSocial(raw=''){
  const value=(raw||'').trim();
  const suffix=value.match(/^(.+?)\s*[（(]\s*(line|ไลน์|fb|facebook)\s*[)）]$/i);
  const prefix=value.match(/^(line|ไลน์|fb|facebook)\s*[:：]\s*(.+)$/i);
  if(suffix&&prefix)return {channel:'',name:value};
  const tag=suffix?.[2]||prefix?.[1];
  const name=(suffix?.[1]||prefix?.[2]||value).trim();
  return {channel:!tag?'':/^(fb|facebook)$/i.test(tag)?'Facebook':'LINE',name};
}

export function socialPicker(node,input,parse,en){
  const t=(th,english)=>en?english:th;
  const original=input.value.trim(),initial=parse(original);
  let channel=initial.channel;
  const box=node('fieldset'),legend=node('legend',t('ช่องทางติดต่อ','Contact channel'));
  box.className='social-picker';
  const group=node('div'),caption=node('label'),title=node('span'),hint=node('small');
  group.className='social-options';
  caption.append(title,input);
  input.value=initial.name;
  input.autocapitalize='off';input.spellcheck=false;
  hint.setAttribute('aria-live','polite');
  const buttons=['LINE','Facebook'].map(platform=>{
    const b=node('button');
    b.type='button';
    b.dataset.platform=platform;
    const icon=node('span',platform==='LINE'?'•••':'f');
    icon.setAttribute('aria-hidden','true');
    b.append(icon,node('strong',platform));
    b.onclick=()=>{channel=platform;refresh();input.focus();};
    group.append(b);
    return b;
  });
  function refresh(){
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.platform===channel));
    title.textContent=channel==='LINE'?'LINE ID':channel?t('ชื่อบน Facebook','Facebook name'):t('ชื่อหรือไอดี','Name or ID');
    input.readOnly=!channel&&!initial.name;
    input.placeholder=channel?title.textContent:t('เลือกช่องทางด้านบนก่อน','Select a channel above');
    hint.textContent=!channel&&initial.name?t('ยังไม่ระบุช่องทาง · เก็บข้อมูลเดิมไว้ได้','Unspecified · You can keep this entry unchanged.'):'';
    hint.hidden=!hint.textContent;
    input.setCustomValidity('');
  }
  input.oninput=()=>input.setCustomValidity('');
  box.append(legend,group,caption,hint);
  refresh();
  return {box,read(){
    const typed=input.value.trim();
    if(!typed)return '';
    if(typed===initial.name&&channel===initial.channel)return original;
    const parsed=parse(typed);
    const value=parsed.name+' ('+channel+')';
    if(!channel||value.length>120||parsed.channel&&parsed.channel!==channel){
      input.setCustomValidity(!channel?t('เลือก LINE หรือ Facebook','Choose LINE or Facebook'):
        value.length>120?t('ชื่อยาวเกินไป กรุณาย่อชื่อ','Please shorten this name'):
        t('ช่องทางที่พิมพ์ไม่ตรงกับที่เลือก','The typed channel differs from the selection'));
      input.reportValidity();return null;
    }
    return value;
  }};
}

export const socialCss=`
#customer-content .social-picker{padding:0;border:0;margin:0;min-width:0;display:grid;gap:9px}
#customer-content .social-picker legend{padding:0;margin:0 0 7px}
#customer-content .social-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#customer-content .social-options button{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;min-height:52px;padding:6px 3px;border-radius:16px;background:#fffaf3!important;border:1px solid #ddc8b3!important;color:#593e2c!important;box-shadow:none;font-size:clamp(13px,3.6vw,16px)}
#customer-content .social-options button span{display:grid;place-items:center;width:24px;height:24px;border-radius:8px;color:white;background:var(--social);font:bold 12px Arial}
#customer-content .social-options [data-platform=LINE]{--social:#08763f;--tint:#e7f7eb}
#customer-content .social-options [data-platform=Facebook]{--social:#1b59b7;--tint:#eaf2ff}
#customer-content .social-options [data-platform=Facebook] span{font-size:22px;border-radius:50%}
#customer-content .social-options button[aria-pressed=true]{background:var(--tint)!important;color:var(--social)!important;border-color:var(--social)!important;box-shadow:inset 0 0 0 1px var(--social)}
#customer-content .social-options button[aria-pressed=true]::after{content:'✓';font-weight:bold}
#customer-content .social-picker label{margin:0}
#customer-content .social-picker small{color:#72553b}
@media(max-width:360px){#customer-content .social-options button{gap:3px;font-size:12px}}
`;
