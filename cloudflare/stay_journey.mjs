// Use the Bangkok calendar for stay days and keep each pet's visible history separate.
export async function petMilestones(db,owner,dog=null,keyForPet=null){
 const {results}=await db.prepare(`WITH visits AS (
 SELECT d.id dog,d.name,s.id stay,
 CASE WHEN s.status='completed' THEN COALESCE(date(s.actual_checkout_at,'+7 hours'),s.checkout) ELSE date('now','+7 hours') END last_day,
 COALESCE(date(s.actual_checkin_at,'+7 hours'),s.checkin) first_day
 FROM stays s JOIN stay_dogs sd ON sd.stay_id=s.id JOIN dogs d ON d.id=sd.dog_id
 WHERE s.customer_id=? AND d.customer_id=? AND (? IS NULL OR d.id=?) AND s.cancelled_at IS NULL AND s.status IN ('checked_in','completed')
 ), events AS (
 SELECT v.dog,e.id,e.activity_label,e.kind,substr(e.recorded_at,1,10) day FROM visits v JOIN care_events e ON e.stay_id=v.stay AND e.dog_id=v.dog WHERE e.customer_visible=1
 ), activity_history AS (
 SELECT dog,'visits' metric,first_day day,1 units FROM visits
 UNION ALL SELECT dog,'days',first_day,MAX(1,CAST(julianday(last_day)-julianday(first_day) AS INTEGER)+1) FROM visits
 UNION ALL SELECT dog,CASE WHEN kind='food' OR activity_label='ทานอาหาร' THEN 'meals' WHEN activity_label='เดินเล่น' THEN 'walks' ELSE 'plays' END,day,1 FROM events WHERE kind='food' OR activity_label IN ('ทานอาหาร','เดินเล่น','เล่น')
 ), history AS (
 SELECT * FROM activity_history
 UNION ALL SELECT dog,'photos',day,1 FROM events e JOIN care_photos p ON p.event_id=e.id
 UNION ALL SELECT dog,'videos',day,1 FROM events e JOIN care_videos v ON v.event_id=e.id
 UNION ALL SELECT dog,'hearts',date(h.created_at,'+7 hours'),1 FROM events e JOIN care_photos p ON p.event_id=e.id JOIN care_photo_hearts h ON h.photo_id=p.id
 UNION ALL SELECT dog,'hearts',date(h.created_at,'+7 hours'),1 FROM events e JOIN care_videos v ON v.event_id=e.id JOIN care_video_hearts h ON h.video_id=v.id
 ), running AS (
 SELECT *,SUM(units) OVER(PARTITION BY dog,metric ORDER BY day ROWS UNBOUNDED PRECEDING) n FROM history
 ), goals(metric,goal) AS (
 SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each('[["visits",1],["walks",10],["plays",20],["hearts",50],["visits",5],["days",30],["meals",20],["photos",100],["videos",10],["days",100],["visits",15],["walks",200],["photos",1000],["hearts",500],["days",365],["videos",100]]')
 )
 SELECT d.id,d.name,r.metric,g.goal,MAX(n) value,
 MAX(CASE WHEN n>=goal AND n-units<goal THEN date(day,'+'||(goal-n+units-1)||' days') END) earned
 FROM running r JOIN goals g ON g.metric=r.metric JOIN dogs d ON d.id=r.dog GROUP BY d.id,r.metric,g.goal ORDER BY d.name,d.id`).bind(owner,owner,dog,dog).all();
 const pets=new Map();
 for(const row of results){
  if(!pets.has(row.id))pets.set(row.id,{name:row.name,dates:{}});
  const pet=pets.get(row.id);
  pet[row.metric]=row.value;
  pet.dates[row.metric+row.goal]=row.earned;
 }
 return Promise.all([...pets].map(async ([id,r])=>({name:r.name,medals:medals(r),...(keyForPet?{resource:await keyForPet(id)}:{})})));
}
export function medals(r){
 return [
  ['visits',1,'Bronze','First Stay','เข้าพักครั้งแรก','First visit','🏡'],
  ['walks',10,'Bronze','Explorer','เดินเล่น','Walks','🐾'],
  ['plays',20,'Silver','Playful Star','เล่น','Play sessions','🎾'],
  ['hearts',50,'Silver','Most Loved','หัวใจบนภาพและวิดีโอ','Photo and video hearts','♥'],
  ['visits',5,'Gold','Familiar Face','เข้าพัก','Visits','★'],
  ['days',30,'Gold','Little Paws Family','วันพักสะสม','Stay days','♛'],
  ['meals',20,'Bronze','Happy Tummy','บันทึกมื้ออาหาร','Meal updates','🍽'],
  ['photos',100,'Gold','Little Superstar','ภาพกิจกรรม','Activity photos','📷'],
  ['videos',10,'Silver','Movie Star','คลิปกิจกรรม','Activity videos','🎬'],
  ['days',100,'Diamond','Forever Paws','วันพักสะสม','Stay days','💎'],
  ['visits',15,'Diamond','Second Home','เข้าพัก','Visits','🏠'],
  ['walks',200,'Diamond','Adventure Master','เดินเล่น','Walks','🐾'],
  ['photos',1000,'Diamond','Memory Millionaire','ภาพกิจกรรม','Activity photos','📸'],
  ['videos',100,'Diamond','Movie Legend','คลิปกิจกรรม','Activity videos','🎬'],
  ['hearts',500,'Legendary','Hearts of Gold','หัวใจบนภาพและวิดีโอ','Photo and video hearts','❤️'],
  ['days',365,'Legendary','Little Paws Legend','วันพักสะสม','Stay days','🏆']
 ].map(([key,goal,tier,title,th,en,icon])=>({icon,title,th,en,tier,value:Math.min(goal,r[key]||0),goal,earned:r.dates?.[key+goal]||null}));
}
export function journeyPanel(link,today,lang,badges=[]){
 const en=lang==='en',t=(th,eng)=>en?eng:th;
 const diff=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
 const home=link.status==='completed',last=home&&link.actual_checkout_at?new Date(Date.parse(link.actual_checkout_at)+25200000).toISOString().slice(0,10):link.checkout;
 const total=Math.max(1,diff(last,link.checkin)+1),left=home?0:diff(last,today);
 if(!Number.isFinite(total+left))return '';
 const day=Math.max(1,Math.min(total,total-left)),pct=total===1?100:Math.round(100*(day-1)/(total-1));
 const caption=home?t('กลับบ้านแล้ว แล้วพบกันใหม่นะครับ','Home again. See you next time!'):left<0?t('ผ่านวันรับกลับตามกำหนดแล้ว','Scheduled pickup date has passed'):left===0?t('วันนี้ได้เจอครอบครัวแล้วนะครับ','Homecoming day is here!'):left===1?t('พรุ่งนี้ก็ได้เจอกันแล้วครับ','Just one more sleep until home'):t('อีก '+left+' วันก็ได้เจอกันแล้วครับ',left+' days until home');
 const earned=badges.filter(m=>m.value===m.goal).length;
 return `<section class="stay-route"><div class="route-heading"><strong>${t('วันที่ '+day+' จาก '+total+' วัน','Day '+day+' of '+total)}</strong><span>${caption}</span></div>
 <div class="paw-path" style="--pos:${pct}%" aria-hidden="true"><i></i><b>🐾</b></div>
 <div class="route-labels"><span>${t('เช็กอิน','Check-in')}</span><span>${t('กลับบ้าน','Home')}</span></div>
 ${badges.length?`<details id="pet-medals"><summary>${t('เหรียญความทรงจำ','Little Paws achievements')} · ${earned} / ${badges.length}</summary><div class="paw-medals" data-medals='${JSON.stringify(badges).replaceAll("'","&#39;")}'></div><small>${t('สะสมจากการเข้าพักทุกครั้งและกิจกรรมที่แชร์ ไม่เกี่ยวกับคะแนนแลกรางวัล','Across visits and shared activities. Separate from reward points.')}</small></details>`:''}</section>`;
}
export function medalShortcut(lang,badges){
 const count=badges?.length?' '+badges.filter(m=>m.value===m.goal).length+'/'+badges.length:'';
 const label=(lang==='en'?'Medals':'เหรียญของน้อง')+count;
 return `<button type="button" class="timeline-medals" aria-haspopup="dialog" aria-label="${label}" title="${label}">${count.trim()}</button>`;
}
export const routeCss=`
body[data-customer-brand][data-journal][data-theme] main .timeline-header .timeline-header-actions{display:flex;flex-wrap:nowrap;gap:7px}
body[data-customer-brand][data-journal][data-theme] main .timeline-header .timeline-header-actions :is(a,button.timeline-medals){display:flex;align-items:center;justify-content:center;flex:1 1 0;min-width:44px;height:46px;box-sizing:border-box;margin:0;padding:4px;gap:4px;border-radius:12px}
body[data-customer-brand][data-journal][data-theme] main .timeline-header .timeline-header-actions button.timeline-medals{flex:1.45 0 32px;background:linear-gradient(110deg,#fff4da,#f4d799);color:#543017;border:1px solid #c39c60;font:inherit;font-size:14px;font-weight:600;white-space:nowrap;cursor:pointer}
body[data-customer-brand][data-journal][data-theme] main .timeline-header .timeline-header-actions svg{width:21px;height:21px;flex:none}


body[data-journal]{--route-ink:#492914;--sky:#f7e5cb;--sun:#fffbef}
body[data-journal][data-hour=day]{--sky:#e4ede1;--sun:#fff9ea}
body[data-journal][data-hour=dusk]{--sky:#f1d3bc;--sun:#fff1d8}
body[data-journal][data-hour=night]{--sky:#dfdbe8;--sun:#faf1df}
body[data-journal][data-customer-brand][data-theme] .journal-cover{display:block;overflow:hidden}
body[data-journal][data-customer-brand][data-theme] .journal-cover>a{position:relative;inset:auto;width:100%;height:auto;display:block;min-height:0;border-radius:0}
body[data-journal][data-customer-brand][data-theme] .journal-cover-photo{width:100%;height:clamp(210px,60vw,420px);min-height:0;max-height:none;object-fit:cover;object-position:center 40%}
body[data-journal][data-customer-brand][data-theme] .journal-cover-meta{padding-left:0;min-height:0}
body[data-journal][data-customer-brand] .stay-route{margin:18px 0;padding:clamp(16px,4vw,28px);border:1px solid #d9bb94;border-radius:22px;color:var(--route-ink);background:linear-gradient(120deg,var(--sun),var(--sky));box-shadow:0 8px 28px #683c1310}
body[data-journal][data-customer-brand] .journal-stories{padding:clamp(14px,3vw,24px);border-radius:22px;background:linear-gradient(130deg,#694024,#382216);color:#fff4de}
body[data-journal][data-customer-brand] .journal-stories :is(h2,.journal-heading>span,.journal-muted){color:#fff4de!important}
body[data-journal][data-customer-brand] .journal-stories .journal-heading button{background:#ffedcf!important;color:#512e19!important}
.route-heading,.route-labels{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:4px 12px;font-size:14px}
.route-heading strong{font-size:21px}.route-labels{font-size:13px}
.paw-path{position:relative;height:4px;background:#c8aa80;margin:28px 18px 22px;border-radius:5px}
.paw-path i,.paw-path b{position:absolute;background:#804521;border-radius:50px}
.paw-path i{inset:0 auto 0 0;width:var(--pos)}
.paw-path b{left:var(--pos);top:50%;transform:translate(-50%,-50%);font-size:18px;display:grid;place-items:center;width:36px;height:36px;background:#fff9ed;border:2px solid #995825;box-shadow:0 3px 10px #754e2733}
.stay-route details{margin-top:14px;padding-top:12px;border-top:1px solid #b58d6055}.stay-route summary{cursor:pointer;font-weight:600}
body[data-journal][data-customer-brand][data-theme]{background-image:linear-gradient(165deg,var(--sun),var(--sky))!important;background-attachment:fixed;padding-bottom:calc(96px + env(safe-area-inset-bottom))}
body[data-journal] .journal-event,body[data-journal] .stay-route{scroll-margin-bottom:98px}
body[data-journal]:has(dialog[open],[aria-modal=true]) .route-tools{display:none!important}
body[data-journal] .route-tools:not([hidden]){position:fixed;left:max(12px,env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom));display:flex;z-index:39}
body[data-journal] .route-tools button{background:#fff7e4;color:#563114;border:1px solid #b28457;min-height:46px;min-width:46px;width:auto;max-width:30vw;padding:6px;border-radius:24px;font:inherit;font-size:13px;box-shadow:0 4px 16px #42220f26}
body[data-journal] .route-tools button{font-size:22px}
body[data-journal][data-customer-brand] :is(.route-tools button,.timeline-review-float){background:rgba(255,246,224,.76)!important;color:#452711!important;border-color:#87552c99;box-shadow:0 3px 12px #36221322;transition:background-color .18s}
body[data-journal][data-customer-brand] :is(.route-tools button,.timeline-review-float):is(:active,:focus-visible){background:#fff6e0!important}
@media(prefers-reduced-transparency:reduce){body[data-journal][data-customer-brand] :is(.route-tools button,.timeline-review-float){background:#fff6e0!important}}
@media(prefers-reduced-motion:no-preference){
 .paw-path b{animation:walk-home 1.1s ease-out}.paw-path i{animation:fill-path 1.1s ease-out}
 .journal-event.journal-reveal:before{animation:paw-step .55s ease-out}
 @keyframes walk-home{from{left:0}}@keyframes fill-path{from{width:0}}@keyframes paw-step{from{transform:translateY(-9px) rotate(-22deg);opacity:0}}
}
`;
