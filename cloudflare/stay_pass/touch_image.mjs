// Render the authoritative card HTML, rather than maintaining a second card layout.
// The capture document is authenticated, read-only and cannot run scripts.
export function capturePassHtml(html){
 return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>/gi,'');
}
export const captureImageHeaders={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; frame-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"};
export async function renderExactPassImage(url,format='png'){
 const deadline=(promise,ms=30000)=>{let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Image rendering timed out. Please try again.')),ms);})]).finally(()=>clearTimeout(timer));};
 const frame=document.createElement('iframe');frame.setAttribute('sandbox','allow-same-origin');frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.style.cssText='position:fixed;left:-20000px;top:0;width:1080px;height:1600px;border:0;pointer-events:none';
 try{
  await deadline(new Promise((resolve,reject)=>{frame.onload=resolve;frame.onerror=()=>reject(Error('Image preview unavailable'));frame.src=url;document.body.append(frame);}));
  const doc=frame.contentDocument,card=doc?.getElementById('image-card');if(!card)throw Error('Image preview unavailable');
  const fonts=await deadline(Promise.all([doc.fonts.load('400 36px WalletThai','ภาษาไทย'),doc.fonts.load('600 82px WalletSerif','STAY PASS')]));if(fonts.some(f=>!f.length))throw Error('Image fonts unavailable');await deadline(doc.fonts.ready);await deadline(Promise.all([...doc.images].map(i=>i.decode())));
  const height=Math.ceil(card.getBoundingClientRect().height);if(height<100||height>12000)throw Error('Image dimensions invalid');frame.style.height=height+'px';
  const root=doc.documentElement.cloneNode(true);root.setAttribute('xmlns','http://www.w3.org/1999/xhtml');const xml=new XMLSerializer().serializeToString(root),svg='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="'+height+'"><foreignObject x="0" y="0" width="1080" height="'+height+'">'+xml+'</foreignObject></svg>',picture=new Image();picture.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await deadline(picture.decode());const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=height;const context=canvas.getContext('2d');if(format==='jpg'){context.fillStyle='#FFF8EF';context.fillRect(0,0,1080,height);}context.drawImage(picture,0,0);
  return await deadline(new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Image export failed')),format==='jpg'?'image/jpeg':'image/png',.95)));
 }finally{frame.remove();}
}
