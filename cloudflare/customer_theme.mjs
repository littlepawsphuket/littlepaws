import {staffWordmark as bundledWordmark} from './staff_build.mjs';
import {themePalettes,presentationThemeCss} from './presentation_theme.mjs';
import {storedUiAssetBytes} from './ui_asset_storage.mjs';
import {uiAssets} from './ui_assets.mjs';
const palettes=Object.fromEntries(Object.entries(themePalettes).map(([name,p])=>[name,[p.accent,p.page,p.soft,p.border]]));
export function customerTheme(raw){let theme;try{theme=JSON.parse(raw);}catch{}return Object.hasOwn(palettes,theme)?theme:'classic';}
export function customerThemeCss(theme){const [accent,page,wash,line]=palettes[theme] || palettes.classic;
return `:root{--brand-teal:${accent};--accent:${accent};--season-card:${wash};--season-border:${line}}
body{background:linear-gradient(140deg,${wash},${page} 60%);color:#253b34}header,article{border-color:${line};box-shadow:0 4px 18px #273e3410}
a,.section-label,h2{color:${accent}}nav a[aria-current]{background:${accent}}time{background:${wash}}
.customer-banner{position:relative;isolation:isolate;overflow:hidden;border-radius:20px;min-height:170px;background:${wash};margin-bottom:14px;border:1px solid ${line}}
.customer-landscape{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
.customer-mascot{position:absolute;bottom:8px;right:10px;width:clamp(110px,26vw,210px);max-height:150px;object-fit:contain}
.customer-brand{display:flex;align-items:center;gap:10px;padding:16px;width:60%;font-size:16px;color:#fff;text-shadow:0 1px 3px #000,0 0 14px #000b}
.customer-brand img{width:55px;height:55px;object-fit:contain;flex:none}.customer-brand strong{line-height:1.4}
.customer-banner[data-theme=classic] .customer-brand{color:${accent};text-shadow:none}.customer-banner[data-theme=classic]{min-height:130px}
@media(max-width:480px){main{padding:12px}.customer-banner{min-height:145px}.customer-brand{padding:12px;font-size:14px}.customer-brand img{width:44px;height:44px}.customer-mascot{width:135px}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}${presentationThemeCss}`;
}
export function customerThemeBanner(theme,route){
 const asset=name=>route+'/theme/'+name;
 return `<section class="customer-banner" data-theme="${theme}" aria-label="Little Paws Homestay Phuket">
 ${theme==='classic'?'':`<img class="customer-landscape" src="${asset('theme-'+theme+'.webp')}" alt="" fetchpriority="high">`}
 <div class="customer-brand"><img src="${asset('little-paws-logo.png')}" alt=""><strong>Little Paws<br>Homestay Phuket</strong></div>
 <img class="customer-mascot" src="${asset(theme==='classic'?'balen-gucci-relax.webp':'mascot-'+theme+'.webp')}" alt=""></section>`;
}
export function customerThemeAsset(name,env){
 if(!/^(?:theme-(?:christmas|valentine|halloween|songkran|buddhist|japan)\.webp|mascot-(?:christmas|valentine|halloween|songkran|buddhist|japan)\.webp|balen-gucci-relax\.webp|little-paws-logo\.png)$/.test(name))return null;
 if(name==='little-paws-logo.png'&&bundledWordmark)return {bytes:Uint8Array.from(atob(bundledWordmark[1]),c=>c.charCodeAt(0)),type:'image/png'};
 if(typeof LITTLE_PAWS_EMBED_UI_ASSETS!=='undefined'&&!LITTLE_PAWS_EMBED_UI_ASSETS)return storedUiAssetBytes(name,env);
 const asset=uiAssets[name];return asset ? {bytes:Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0)),type:name.endsWith('.png')?'image/png':'image/webp'} : null;
}
