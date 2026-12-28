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

export function socialPicker(node,input,parse,en,mark){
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
    const icon=node('span');icon.innerHTML=mark(platform);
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
body.staff-app .social-contact{overflow-wrap:anywhere}
body.staff-app svg.contact-mark{display:inline-block;vertical-align:-.28em;width:1.35em;height:1.35em;flex:none}
#customer-content .social-picker{padding:0;border:0;margin:0;min-width:0;display:grid;gap:9px}
#customer-content .social-picker legend{padding:0;margin:0 0 7px}
#customer-content .social-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#customer-content .social-options button{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;min-height:52px;padding:6px 3px;border-radius:16px;background:#fffaf3!important;border:1px solid #ddc8b3!important;color:#593e2c!important;box-shadow:none;font-size:clamp(13px,3.6vw,16px)}
#customer-content .social-options button span{display:grid;place-items:center;width:24px;height:24px;border-radius:8px;color:white;background:transparent;font:bold 12px Arial}
#customer-content .social-options [data-platform=LINE]{--social:#08763f;--tint:#e7f7eb}
#customer-content .social-options [data-platform=Facebook]{--social:#1b59b7;--tint:#eaf2ff}
#customer-content .social-options button svg.contact-mark{width:24px;height:24px}
#customer-content .social-options button[aria-pressed=true]{background:var(--tint)!important;color:var(--social)!important;border-color:var(--social)!important;box-shadow:inset 0 0 0 1px var(--social)}
#customer-content .social-options button[aria-pressed=true]::after{content:'✓';font-weight:bold}
#customer-content .social-picker label{margin:0}
#customer-content .social-picker small{color:#72553b}
@media(max-width:360px){#customer-content .social-options button{gap:3px;font-size:12px}}
`;

// Inline vector marks also work in printed documents and the booking image.
export function socialMark(channel){
  const common='xmlns="http://www.w3.org/2000/svg" class="contact-mark" viewBox="0 0 32 32" width="1.35em" height="1.35em" role="img"';
  if(channel==='LINE')return `<svg ${common} aria-label="LINE"><title>LINE</title><rect width="32" height="32" rx="8" fill="#06b955"/><path fill="white" d="M28.8 14.2c0-5.6-5.7-10-12.8-10S3.2 8.6 3.2 14.2c0 5 4.6 9.2 10.7 9.9 1.2.3 1.1.8.9 2.1l-.2 1.3c-.1.8.4.9 1.3.5 4.2-2 12.9-7.6 12.9-13.8Z"/><path stroke="#069c48" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" fill="none" d="M7.1 11.6v5.2h2.7m2-5.2v5.2m2.6 0v-5.2l3.7 5.2v-5.2m6 0h-3.3v5.2h3.3m-3.3-2.6h3"/></svg>`;
  if(channel==='Facebook')return `<svg ${common} aria-label="Facebook"><title>Facebook</title><circle cx="16" cy="16" r="16" fill="#1877f2"/><path fill="white" d="M18.5 31.8V19.6h4l.8-4.8h-4.8v-3.1c0-1.4.7-2.6 2.8-2.6h2.2V5a27 27 0 0 0-3.8-.3c-3.9 0-6.4 2.4-6.4 6.6v3.5H9v4.8h4.3v12.2a16 16 0 0 0 5.2 0"/></svg>`;
  return '';
}

export function contactHtml(value,parse,mark){
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const raw=String(value??'');
  const parts=raw.match(/^([+0-9() .-]+\s+\/\s+)(.+)$/);
  const {name,channel}=parse(parts?.[2]??raw);
  if(!channel)return escape(raw);
  return escape(parts?.[1]||'')+'<span class="social-contact">'+mark(channel)+'&nbsp;'+escape(name)+'</span>';
}
