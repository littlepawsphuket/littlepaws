import {languageSwitch,languageSwitchCss} from './language_switch.mjs';
import {requiredFieldsMarkup} from './required_fields.mjs';
import {customerPaletteCss} from './customer_palette.mjs';
import {homeCss,homeHero} from './customer_home_assets.mjs';
import {publicClubData,publicClubPage,clubFiles} from './public_club.mjs';
import {portalEnabled,customerPortalSession,loginCustomerPortal,consumeCustomerPasswordLink} from './customer_portal_auth.mjs';
const secure={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff'};
const json=(d,status=200,extra={})=>new Response(JSON.stringify(d),{status,headers:{...secure,'Content-Type':'application/json; charset=utf-8',...extra}});
const redirect=path=>new Response(null,{status:303,headers:{...secure,Location:path}});
function shell(body,{lang='th',title='Little Paws Private Club',script='',index=false,next='profile',from=''}={}){return new Response(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Little Paws Homestay Phuket · A little family. A world of care."><title>${title}</title><link rel="icon" href="/family/brand/logo.png"><style>${homeCss+customerPaletteCss}${languageSwitchCss}</style><body><header class="masthead"><a class="wordmark" href="/"><img src="/family/brand/logo.png?v=royal-chocolate-20261210" width="54" height="51" alt="Little Paws"><span>Little Paws<small>HOMESTAY PHUKET</small></span></a><nav>${languageSwitch(lang,`?lang=${lang==='en'?'th':'en'}${next==='booking'?'&next=booking':''}${from?'&from='+from:''}`)}<a class="action outline" href="/login?lang=${lang}">${lang==='en'?'Sign in':'เข้าสู่ระบบ'}</a></nav></header>${body}<footer>Little Paws, Big Love.</footer>${script?`<script>${script}</script>`:''}${requiredFieldsMarkup()}</body></html>`,{headers:{...secure,...(index?{'X-Robots-Tag':'index, follow'}:{}),'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self'; font-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"}});}
function home(lang){const en=lang==='en',t=(th,enText)=>en?enText:th;return shell(`<main><section class="intro"><div class="intro-copy"><h1 lang="en">Little Paws<br>Private Club</h1><p>${t('พื้นที่พิเศษของครอบครัว Little Paws วางแผนวันเข้าพัก ดูข้อมูลน้อง ๆ และติดตามทุกความใส่ใจในที่เดียว','A private place for your little family. Plan a stay, meet your pets and keep every moment of care close.')}</p><div class="actions"><a class="action primary" href="/book?lang=${lang}">${t('จองวันเข้าพัก','Book a stay')}</a><a class="action outline" href="/book/new?lang=${lang}">${t('ลงทะเบียนลูกค้าใหม่','Register a new family')}</a></div></div><figure class="cover"><img src="/site/club-veranda.jpg" width="1536" height="1024" alt="${t('ภาพประกอบคอร์กี้พักผ่อนบนระเบียงท่ามกลางสวน','Illustration of corgis relaxing on a garden veranda')}"><figcaption>${t('ภาพประกอบ','Illustration')}</figcaption></figure></section><section class="club-access"><h2>${t('บ้านหลังที่สอง สำหรับครอบครัวคุณ','A second home for your family.')}</h2><div class="access-grid"><article class="access-card"><h3>My Family Profile</h3><p>${t('ข้อมูลน้องหมา Paws Points สิทธิ์สมาชิก และคำขอจองของคุณ','Your pets, Paws Points, membership privileges and booking requests.')}</p><a class="text-action" href="/login?lang=${lang}">${t('เข้าสู่ระบบ','Sign in')}</a><details><summary>${t('เข้าเว็บไซต์ครั้งแรก','First visit?')}</summary><p>${t('เปิดลิงก์ส่วนตัวที่ทีมงานส่งให้ แล้วตั้งรหัสผ่าน ครั้งถัดไปใช้เบอร์มือถือและรหัสผ่านได้เลย','Open the private setup link sent by our team and create your password. Next time, sign in with your phone number and password.')}</p></details></article><article class="access-card"><h3>${t('ยินดีต้อนรับครอบครัวใหม่','Welcome, little family.')}</h3><p>${t('ลงทะเบียนน้องและส่งคำขอจองในขั้นตอนเดียว ทีมงานจะตรวจสอบก่อนยืนยัน','Register your pets and request a stay together. Our team will review and confirm your request.')}</p><a class="text-action" href="/book/new?lang=${lang}">${t('ลงทะเบียนลูกค้าใหม่','Register a new family')}</a></article></div></section></main>`,{lang,index:true});}
function authUi(config){const en=config.lang==='en',form=document.querySelector('#auth-form'),status=document.getElementById('auth-status'),button=form.querySelector('button');form.onsubmit=async e=>{e.preventDefault();button.disabled=true;status.textContent='';try{
 const input=config.activation?{password:form.elements.password.value,confirm_password:form.elements.confirm_password.value}:{phone:form.elements.phone.value,password:form.elements.password.value,next:config.next,lang:config.lang};
 const response=await fetch(config.activation?location.pathname:'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}),d=await response.json();
 if(d.status==='authenticated'){location.assign(d.path);return;}
 if(d.status==='password_set'){form.replaceChildren(Object.assign(document.createElement('p'),{textContent:en?'Password saved. Sign in with your phone number and new password.':'ตั้งรหัสผ่านเรียบร้อยแล้ว เข้าสู่ระบบด้วยเบอร์มือถือและรหัสผ่านใหม่ได้เลย'}),Object.assign(document.createElement('a'),{href:'/login?lang='+config.lang,textContent:en?'Sign in':'เข้าสู่ระบบ'}));return;}
 const messages={invalid_credentials:en?'Phone number or password is incorrect.':'เบอร์มือถือหรือรหัสผ่านไม่ถูกต้อง',rate_limited:en?'Too many attempts. Please wait 15 minutes.':'ลองหลายครั้ง กรุณารอ 15 นาที',invalid_password:en?'Use at least 6 characters: numbers, letters or a mix. Both passwords must match.':'ใช้รหัสอย่างน้อย 6 ตัว เป็นตัวเลข ตัวอักษร หรือผสมกันก็ได้ และกรอกรหัสทั้งสองช่องให้ตรงกัน',invalid_or_expired:en?'This link has expired or has already been used. Please ask our team for a new link.':'ลิงก์หมดอายุหรือใช้แล้ว กรุณาขอลิงก์ใหม่จากทีมงาน'};status.textContent=messages[d.status]||(en?'Please contact our team for help.':'กรุณาติดต่อทีมงานเพื่อตรวจสอบ');
 }catch{status.textContent=en?'Connection unavailable. Please retry.':'เชื่อมต่อไม่ได้ กรุณาลองใหม่';}finally{button.disabled=false;}};}
function authPage(lang,activation,next){const en=lang==='en',t=(a,b)=>en?b:a,config={lang,activation,next};return shell(`<main class="auth-panel"><h1>${activation?'Your private access.':'Welcome home.'}</h1><h2>${activation?t('ตั้งรหัสผ่านของคุณ','Create your password'):t('เข้าสู่ระบบครอบครัว','Family sign in')}</h2><form id="auth-form">${activation?'':`<label for="phone">${t('เบอร์มือถือที่ลงทะเบียน','Registered mobile number')}</label><input id="phone" name="phone" type="tel" autocomplete="tel" maxlength="50" required>`}<label for="password">${activation?t('รหัสผ่านใหม่','New password'):t('รหัสผ่าน','Password')}</label><input id="password" name="password" type="password" autocomplete="${activation?'new-password':'current-password'}" ${activation?'minlength="6"':''} maxlength="128" required>${activation?`<label for="confirm">${t('ยืนยันรหัสผ่าน','Confirm password')}</label><input id="confirm" name="confirm_password" type="password" autocomplete="new-password" minlength="6" maxlength="128" required><p class="auth-help">${t('อย่างน้อย 6 ตัว ใช้ตัวเลข ตัวอักษร หรือผสมกันก็ได้ ลิงก์ใช้ได้ครั้งเดียวภายใน 24 ชั่วโมง','At least 6 characters. Numbers, letters or a mix are accepted. This link can be used once within 24 hours.')}</p>`:''}<button class="action primary">${activation?t('บันทึกรหัสผ่าน','Save password'):t('เข้าสู่ระบบ','Sign in')}</button><p id="auth-status" role="status" aria-live="polite"></p></form><details><summary>${t('ลืมรหัสผ่าน / เข้าใช้ครั้งแรก','Forgot password / first visit?')}</summary><p>${t('ครั้งแรกเปิด My Family Profile จากไทม์ไลน์ของน้องได้เลย หรือติดต่อทีมงานผ่านช่องทางเดิมเพื่อยืนยันตัวตน แล้วรับลิงก์ตั้งรหัสผ่านส่วนตัว','First visit? Open My Family Profile from your pet’s timeline, or contact our team through your usual channel to verify your identity and receive a private password setup link.')}</p><a href="https://lin.ee/9luEUW4" rel="noreferrer">LINE Little Paws</a></details></main>`,{lang,next,title:activation?'Little Paws · Set password':'Little Paws · Sign in',script:`(${authUi.toString()})(${JSON.stringify(config)})`});}
async function body(request){if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')throw Error();const reader=request.body?.getReader();if(!reader)throw Error();let size=0,chunks=[];try{for(;;){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>2048){await reader.cancel();throw Error();}chunks.push(r.value);}}finally{reader.releaseLock();}const bytes=new Uint8Array(size);let n=0;for(const c of chunks){bytes.set(c,n);n+=c.length;}const d=JSON.parse(new TextDecoder().decode(bytes));if(!d||typeof d!=='object'||Array.isArray(d))throw Error();return d;}
export async function customerSiteRoute(request,env){
 const url=new URL(request.url),path=url.pathname,lang=url.searchParams.get('lang')==='en'?'en':'th';
 if(path==='/site/club-veranda.jpg'&&request.method==='GET')return new Response(Uint8Array.from(atob(homeHero),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
 if(path==='/'&&request.method==='GET')return publicClubPage(await publicClubData(env.DB),{lang,preview:env.PUBLIC_CLUB_PREVIEW==='1'});
 if(path.startsWith('/site/private-club/')&&request.method==='GET'){
  const file=path.slice('/site/private-club/'.length);if(!clubFiles.has(file))return json({status:'not_found'},404);
  if(env.PUBLIC_SITE_ASSETS){const assetUrl=new URL(request.url);assetUrl.pathname='/'+file;assetUrl.search='';return env.PUBLIC_SITE_ASSETS.fetch(new Request(assetUrl,request));}
  const asset=await env.MEDIA?.get('public-site/private-club/v1/'+file);if(!asset)return json({status:'unavailable'},503);
  return new Response(asset.body,{headers:{'Content-Type':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.ttf')?'font/ttf':'image/webp','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
 }
 if(path==='/robots.txt'&&request.method==='GET')return new Response('User-agent: *\nAllow: /\nDisallow: /family/\nDisallow: /updates/\nDisallow: /activate/\nDisallow: /auth/\nDisallow: /api/\nDisallow: /book\nDisallow: /login\nDisallow: /me\nSitemap: https://littlepawsphuket.com/sitemap.xml\n',{headers:{'Content-Type':'text/plain; charset=utf-8'}});
 if(path==='/sitemap.xml'&&request.method==='GET')return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://littlepawsphuket.com/</loc></url><url><loc>https://littlepawsphuket.com/?lang=en</loc></url></urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8'}});
 if(!portalEnabled(env))return json({status:'not_found'},404);
 if(path==='/login'&&request.method==='GET'){const next=url.searchParams.get('next')==='booking'?'booking':'profile';return await customerPortalSession(env,request)?redirect('/me?lang='+lang+(next==='booking'?'&next=booking':'')):authPage(lang,false,next);}
 if(path==='/me'&&request.method==='GET'){const session=await customerPortalSession(env,request);return session?redirect('/family/'+session.link_token+(url.searchParams.get('next')==='booking'?'/booking':'' )+'?lang='+lang):redirect('/login'+(url.searchParams.get('next')==='booking'?'?next=booking':''));}
 const activation=/^\/activate\/([A-Za-z0-9_-]{43})$/.exec(path);
 if(activation&&request.method==='GET')return authPage(lang,true,'profile');
 if(request.method!=='POST'||(!activation&&path!=='/auth/login'))return json({status:'not_found'},404);
 if(request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);
 let input;try{input=await body(request);}catch{return json({status:'invalid'},400);}
 try{const {cookie,...d}=activation?await consumeCustomerPasswordLink(env,request,activation[1],input):await loginCustomerPortal(env,request,input);return json(d,['authenticated','password_set'].includes(d.status)?200:d.status==='rate_limited'?429:400,cookie?{'Set-Cookie':cookie}:{});}catch{return json({status:'temporarily_unavailable'},503);}
}

function setupUi(lang){
 const en=lang==='en',form=document.querySelector('#auth-form'),status=document.querySelector('#auth-status');
 const steps=[...form.querySelectorAll('fieldset')],button=form.querySelector('button');
 let ticket={},busy=false;
 form.onsubmit=async event=>{
  event.preventDefault();
  if(busy)return;
  const current=steps.find(s=>!s.disabled),fields=Object.fromEntries(new FormData(form));
  if(fields.confirm_password!==undefined&&fields.password!==fields.confirm_password){
   status.textContent=en?'Passwords do not match':'รหัสผ่านทั้งสองช่องไม่ตรงกัน';return;
  }
  busy=button.disabled=true;status.textContent=en?'Checking…':'กำลังตรวจสอบ…';
  try{
   const res=await fetch(location.pathname+'/first-password'+location.search,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,...ticket,step:current.id,lang})});
   const data=await res.json();
   if(data.status==='authenticated'){location.replace(data.path);return;}
   if(['verified','ready'].includes(data.status)){
    ticket={nonce:data.nonce,deadline:data.deadline,proof:data.proof};
    current.hidden=current.disabled=true;
    current.querySelectorAll('input').forEach(i=>i.value='');
    const next=steps[steps.indexOf(current)+1];
    document.querySelectorAll('.setup-meter i')[steps.indexOf(next)].classList.add('done');
    next.hidden=next.disabled=false;button.textContent=next.dataset.label;
    status.textContent='';next.querySelector('input').focus();return;
   }
   status.textContent=({
    rate_limited:en?'Please try again in 15 minutes.':'กรุณาลองใหม่ในอีก 15 นาที',
    invalid_pin:en?'Check the last four digits.':'กรุณาตรวจสอบเลข 4 ตัวท้ายอีกครั้ง',
    invalid_credentials:en?'Check your phone and password.':'กรุณาตรวจสอบเบอร์โทรและรหัสผ่าน',
    account_review_required:en?'Please contact Little Paws.':'กรุณาติดต่อทีมงาน Little Paws'
   })[data.status]||(en?'Please reload to start again.':'กรุณาโหลดหน้านี้ใหม่เพื่อเริ่มอีกครั้ง');
  }catch{status.textContent=en?'Connection failed. Please retry.':'เชื่อมต่อไม่ได้ กรุณาลองใหม่';}
  finally{busy=button.disabled=false;}
 };
}

export function timelineSetupPage(lang,from){
 const t=(th,en)=>lang==='en'?en:th;
 const advance=t('ยืนยันเบอร์โทร','Verify number');
 const password=(name,label,mode='new-password')=>`<label for="setup-${name}-${mode}">${label}</label><input id="setup-${name}-${mode}" name="${name}" type="password" minlength="6" maxlength="128" autocomplete="${mode}" required>`;
 return shell(`<main class="auth-panel" id="family-setup"><h1>My Family Profile</h1><div class="setup-meter" aria-hidden="true"><i></i><i></i><i></i></div>
 <style>
 #family-setup h1{font-size:clamp(24px,7.5vw,38px);line-height:1.15;letter-spacing:-.04em;margin:0}
 .setup-meter{display:flex;gap:6px;margin:16px 0}.setup-meter i{flex:1;height:5px;background:#eddac2;border-radius:8px}
 .setup-meter i:first-child,.setup-meter i.done,#family-setup button{background:#295b46}
 #family-setup>a{display:block;text-align:center;color:#61402a;font-size:15px;text-underline-offset:4px}
 #family-setup h2{margin:0;font-size:21px}#family-setup p{margin:0;line-height:1.55}
 #family-setup input{background:#fffdf9;border-radius:13px}
 #family-setup button{border:0;border-radius:14px}
 #auth-form fieldset{display:grid;gap:12px;border:0;margin:0;padding:0;min-width:0}#auth-form fieldset[hidden]{display:none}#setup-pin{text-align:center;letter-spacing:.5em;font-size:24px}</style>
 <form id="auth-form" method="post">
 <fieldset id="verify"><h2>1 / 3 · ${advance}</h2>
 <label for="setup-pin">${t('เลข 4 ตัวท้ายของเบอร์โทรที่ลงทะเบียนไว้','Last 4 digits of your registered phone')}</label>
 <input id="setup-pin" name="pin" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{4}" maxlength="4" required></fieldset>
 <fieldset id="password" hidden disabled data-label="${t('ไปเข้าสู่ระบบ','Continue to sign in')}"><h2>2 / 3 · ${t('ตั้งรหัสผ่าน','Create password')}</h2>
 ${password('password',t('รหัสผ่านใหม่ อย่างน้อย 6 ตัว','New password (6 or more characters)'))}
 ${password('confirm_password',t('ยืนยันรหัสผ่าน','Confirm password'))}</fieldset>
 <fieldset id="login" hidden disabled data-label="${t('เข้าสู่ระบบ','Sign in')}"><h2>3 / 3 · ${t('เข้าสู่ระบบ','Sign in')}</h2>
 <p>${t('เข้าสู่ระบบภายใน 10 นาทีหลังยืนยันเบอร์ เพื่อเปิดใช้งานบัญชี','Sign in within 10 minutes of verification to activate your account.')}</p>
 <label for="setup-phone">${t('เบอร์โทรที่ลงทะเบียน (เต็มเบอร์)','Full registered phone number')}</label><input name="phone" id="setup-phone" type="tel" autocomplete="username" maxlength="50" required>
 ${password('password',t('รหัสผ่านที่เพิ่งตั้ง','Your new password'),'current-password')}</fieldset>
 <button class="action primary" type="submit">${advance}</button><p id="auth-status" role="status"></p></form>
 <a href="/updates/${from}?lang=${lang}">${t('กลับไปที่ไทม์ไลน์','Back to timeline')}</a></main>`,
 {lang,from,title:'Little Paws · My Family Profile',script:`(${setupUi.toString()})(${JSON.stringify(lang)})`});
}
