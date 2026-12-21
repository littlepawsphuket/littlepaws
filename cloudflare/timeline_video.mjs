// Only the customer journal uses this player. The existing print and staff layouts are separate.
export const timelineVideoCss=`
body[data-journal] .care-video-tile .clip-resume[hidden]{display:none}
body[data-journal] .care-video-tile .clip-resume:not([hidden]){display:block;margin:8px auto;min-height:44px;padding:8px 16px;background:#684226;color:#fff9ee;border:0;border-radius:22px}

body[data-journal] .care-video-gallery{grid-template-columns:repeat(auto-fit,minmax(min(100%,21rem),1fr));gap:1rem}
body[data-journal] .care-video-tile{padding:0;border:0;background:transparent}
body[data-journal] .care-video-tile video{
 display:block;width:100%;height:auto;max-height:78vh;max-height:78svh;margin-inline:auto;
 border-radius:1rem;object-fit:contain;background:#24170f;
}
body[data-journal] .care-video-tile video[data-shaped]{
 aspect-ratio:var(--clip-ratio);max-width:calc(78vh * var(--clip-ratio));max-width:calc(78svh * var(--clip-ratio));
}
body[data-journal] .care-video-tile video[data-padded-cover]{object-fit:cover}
body[data-journal] .clip-info{display:flex;align-items:center;justify-content:space-between;gap:.25rem .5rem;flex-wrap:wrap;margin-top:.5rem}
body[data-journal] .clip-info p,body[data-journal] .clip-info .care-video-heart{margin:0}
body[data-journal] .care-video-tile>a{display:inline-block;padding:.5rem 0;font-size:.88rem}
@media(max-width:540px){body[data-journal] .care-video-gallery{margin-inline:-.5rem}}
`;

export function installTimelineVideos(){
 // Legacy JPEGs were centered on a 960x540 mint canvas. Look for matching
 // solid bands on both sides, never crop a decoded video frame.
 function coverRatio(image){
  if(image.naturalWidth!==960||image.naturalHeight!==540)return 0;
  const canvas=document.createElement('canvas');canvas.width=960;canvas.height=9;
  const ctx=canvas.getContext('2d');if(!ctx)return 0;
  ctx.drawImage(image,0,0,960,9);
  const pixels=ctx.getImageData(0,0,960,9).data;
  function mint(x){
   for(let y=0;y<9;y++){
    const i=(y*960+x)*4;
    if(Math.abs(pixels[i]-230)>6||Math.abs(pixels[i+1]-241)>6||Math.abs(pixels[i+2]-235)>6)return false;
   }
   return true;
  }
  let left=0,right=0;
  while(left<480&&mint(left))left++;
  while(right<480&&mint(959-right))right++;
  if(Math.min(left,right)<12||Math.abs(left-right)>8||left+right>860)return 0;
  return (960-2*Math.min(left,right))/540;
 }
 // Warm just one nearby clip. Avoid competing with playback and metered connections.
 let warmed=false,active=null;
 function warm(video){
  if(warmed||active||navigator.connection?.saveData||video.readyState||!video.paused)return;
  warmed=true;video.preload='metadata';
 }
 for(const video of document.querySelectorAll('.care-video-tile video')){
  let timer,attempts=0,last=0,restore=null,bufferEnd=0,waiting=false;
  const clear=()=>{clearTimeout(timer);timer=null;};
  function buffered(){
   const b=video.buffered;
   for(let i=0;i<b.length;i++)if(b.start(i)<=video.currentTime+.25&&b.end(i)>=video.currentTime)return b.end(i);
   return 0;
  }
  const en=document.documentElement.lang==='en';
  const retry=document.createElement('button');
  retry.type='button';retry.hidden=true;
  retry.textContent=en?'Resume video':'ลองเล่นต่อจากจุดเดิม';
  retry.className='clip-resume';video.after(retry);
  function recover(manual=false){
   clear();
   if(!manual&&(active!==video||video.ended||document.hidden||!navigator.onLine))return;
   if(!manual&&(video.paused&&!video.error))return;
   if(!manual&&attempts>=2){retry.hidden=false;return;}
   const position=restore??video.currentTime;
   if(!Number.isFinite(position))return;
   attempts++;restore=position;last=position;retry.hidden=true;
   video.preload='auto';video.load();
   video.play().catch(()=>{if(active===video)retry.hidden=false;});
  }
  retry.onclick=()=>{attempts=0;recover(true);};
  function stalled(){
   if(active!==video||video.ended||document.hidden||timer)return;
   waiting=true;bufferEnd=buffered();
   timer=setTimeout(()=>{
    clear();
    if(!waiting||active!==video)return;
    if(!video.error&&buffered()>bufferEnd+.1){stalled();return;}
    recover();
   },video.error?1800:12000+attempts*4000);
  }
  video.addEventListener('play',()=>{
   if(active&&active!==video)active.pause();
   active=video;video.preload='auto';
   if(video.readyState<3)stalled();
  });
  video.addEventListener('loadedmetadata',()=>{
   if(restore!==null){video.currentTime=restore;restore=null;}
  });
  video.addEventListener('waiting',stalled);
  video.addEventListener('stalled',()=>{if(video.readyState<3)stalled();});
  video.addEventListener('error',()=>{
   clear();
   if(video.error?.code===2&&active===video)stalled();
   else retry.hidden=false;
  });
  video.addEventListener('playing',()=>{clear();waiting=false;retry.hidden=true;});
  window.addEventListener('online',()=>{if(active===video&&video.readyState<3)stalled();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active===video&&video.readyState<3)stalled();});
  video.addEventListener('timeupdate',()=>{
   if(video.currentTime>last+1){last=video.currentTime;attempts=0;}
  });
  video.addEventListener('pause',()=>{
   if(!video.error&&restore===null&&video.paused){clear();waiting=false;if(active===video)active=null;}
  });
  video.addEventListener('ended',()=>{clear();last=0;attempts=0;waiting=false;retry.hidden=true;if(active===video)active=null;});
  function fit(ratio){
   video.style.setProperty('--clip-ratio',String(ratio));
   video.setAttribute('data-shaped','');
  }
  function playback(){
   video.removeAttribute('data-padded-cover');
   if(video.videoWidth&&video.videoHeight)fit(video.videoWidth/video.videoHeight);
  }
  video.addEventListener('loadedmetadata',playback);
  video.addEventListener('resize',playback);
  if(video.readyState>=1){playback();continue;}
  function loadPoster(){
  if(video.readyState>=1)return;
  if(!video.poster&&video.dataset?.poster)video.poster=video.dataset.poster;
  if(!video.poster)return;
  const image=new Image();
  image.onload=()=>{
   if(video.readyState>=1||!video.isConnected)return;
   let ratio=0;
   try{ratio=coverRatio(image);}catch{/* Keep the original cover if pixel access is unavailable. */}
   if(ratio)video.setAttribute('data-padded-cover','');
   fit(ratio||image.naturalWidth/image.naturalHeight);
  };
  image.src=video.poster;
  }
  if('IntersectionObserver' in window&&video.dataset?.poster){
   const observer=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){observer.disconnect();loadPoster();}
   },{rootMargin:'500px'});
   observer.observe(video);
   const near=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){near.disconnect();warm(video);}
   },{rootMargin:'80px'});
   near.observe(video);
  }else loadPoster();
 }
}
