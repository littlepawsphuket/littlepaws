import {pickupDaySql,effectiveBoardingSql} from './pickup_schedule.mjs';
import {bookingDepositedSql,quotePending} from './bookings.mjs';
import {bookingExtrasSql} from './booking_extras.mjs';
import {stayBalance} from './stay_payments.mjs';
import {rewardsConfig} from './rewards/settings.mjs';
import {rollingStart} from './rewards/rules.mjs';

export const businessNames={
  occupancy:['ปฏิทินการเข้าพัก','Occupancy calendar'],
  reservations:['พฤติกรรมการจอง','Booking patterns'],
  retention:['การกลับมาพักซ้ำ','Family retention'],
  quality:['คุณภาพการดูแล','Care quality'],
  engagement:['การมีส่วนร่วมบนไทม์ไลน์','Timeline engagement'],
  packages:['ผลการใช้ Stay Pass','Stay Pass performance'],
  loyalty:['ผลตอบรับสมาชิก Rewards','Rewards performance'],
  workload:['ภาระงานของทีม','Team workload'],
  seasons:['ฤดูกาลและแนวโน้ม','Seasonal trends'],
  alerts:['รายการที่ต้องติดตาม','Follow-up centre'],
  monthly:['สมุดสรุปประจำเดือน','Monthly review']
};
const sum=(rows,key)=>rows.reduce((n,r)=>n+(r[key]||0),0);
const round=n=>Math.round(n*100)/100;
const pct=(n,d)=>d?round(100*n/d)+'%':null;
const avg=(n,d)=>d?round(n/d):null;
const gap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
const shift=(a,n)=>new Date(Date.parse(a)+86400000*n).toISOString().slice(0,10);
const validStay="s.status IN ('checked_in','completed') AND s.cancelled_at IS NULL";
const arrival="COALESCE(date(s.actual_checkin_at,'+7 hours'),s.checkin)";
const departure=`COALESCE(date(s.actual_checkout_at,'+7 hours'),${pickupDaySql})`;
const collected="COALESCE(t.payment_method,'')!='advance' AND COALESCE(t.auto_stay,0)=0";
const schedule=`WITH RECURSIVE dates(day) AS (SELECT ? UNION ALL SELECT date(day,'+1 day') FROM dates WHERE day<?),
 slots AS (
 SELECT ${arrival} first,${departure} last,sd.dog_id,s.id, s.stay_number,0 booked
 FROM stays s JOIN stay_dogs sd ON sd.stay_id=s.id WHERE ${validStay} AND ${arrival}<=? AND ${departure}>=?
 UNION ALL SELECT a.checkin,a.checkout,ad.dog_id,a.id,a.booking_number,1
 FROM appointments a JOIN appointment_dogs ad ON ad.appointment_id=a.id
 WHERE a.status='pending' AND a.stay_id IS NULL AND a.checkin<=? AND a.checkout>=? AND a.checkin>=?
)`;
const media=`(SELECT count(*) FROM care_photos p WHERE p.event_id=e.id) photos,
 (SELECT count(*) FROM care_videos v WHERE v.event_id=e.id) videos`;
const commentVisible="NOT EXISTS(SELECT 1 FROM care_comment_state x WHERE x.comment_id=c.id AND x.deleted_at IS NOT NULL)";
const activity=`SELECT e.id,e.stay_id,e.dog_id,substr(e.recorded_at,1,10) day,e.activity_label,e.kind,e.customer_visible,
 e.cloud_create_key,${media} FROM care_events e WHERE e.recorded_at>=? AND e.recorded_at<date(?,'+1 day')`;
const origin="s.status='completed' AND s.cancelled_at IS NULL";
const visits=`SELECT s.customer_id,${arrival} day,${effectiveBoardingSql} value FROM stays s WHERE ${origin}`;

export async function businessReport(db,r,opt,limit){
  const {today,instant}=opt, {name}=r;
  const t=(a,b)=>r.lang==='en'?b:a;
  if(name==='alerts')r.start=r.end=today;
  if(name==='monthly'){
    r.start=r.start.slice(0,7)+'-01';
    r.end=shift(shift(r.start,32).slice(0,7)+'-01',-1);
  }
  const {start,end}=r;
  if(gap(start,end)>730)return {...r,error:'report_range_too_long'};
  const until=end<today?end:today;
  const q=(sql,...args)=>{
    // Keep repeated date parameters portable between D1 and SQLite.
    const values=[];
    const text=sql.replace(/\?(\d+)/g,(_,i)=>{values.push(args[Number(i)-1]);return '?';});
    return db.prepare(text).bind(...(values.length?values:args));
  };
  const batch=async(...queries)=>(await db.batch(queries)).map(x=>x.results);
  const stat=(label,value,type='number',tag)=>r.summary.push({label,value,type,tag});
  const group=(label,items,type='text')=>r.groups.push({label,type,items});
  const cols=(...columns)=>r.columns=columns.map(x=>typeof x==='string'?{label:x,type:'text'}:{label:x[0],type:x[1]});
  const row=(values,type,id,tag)=>r.rows.push({values,link:type&&id?{type,id}:null,tag});
  const chart=(label,series,months,type='number')=>r.chart={label,series,months,type};
  const daily=(a,b,details=false)=>q(schedule+`
   SELECT day,count(dog_id) dogs,coalesce(sum(booked),0) booked,
   (SELECT CAST(value AS INTEGER) FROM system_settings WHERE key='capacity') cap,
   EXISTS(SELECT 1 FROM shop_holidays WHERE day BETWEEN starts_on AND ends_on) holiday
   ${details?",json_group_array(json_array(slots.id,booked,stay_number,d.name)) FILTER (WHERE slots.id IS NOT NULL) guests":""}
   FROM dates LEFT JOIN slots ON day BETWEEN first AND last
   ${details?'LEFT JOIN dogs d ON d.id=slots.dog_id':''} GROUP BY day ORDER BY day`,a,b,b,a,b,a,today);
  const cash=(a,b)=>q(`SELECT t.occurred_on day,t.kind,sum(round(t.amount*100)) cents FROM transactions t
   WHERE ${collected} AND t.occurred_on BETWEEN ? AND ? GROUP BY 1,2`,a,b);
  const family=t('ครอบครัว','Family'),dog=t('น้อง','Dog'),day=t('วันที่','Date'),count=t('จำนวน','Count');
  const rate=t('อัตราเข้าพัก','Occupancy'),booked=t('รอเข้าพัก','Booked'),present=t('เข้าพัก','Checked in');
  const events=t('กิจกรรม','Activities'),photo=t('รูปภาพ','Photos'),video=t('วิดีโอ','Videos');
  const hearts=t('หัวใจ','Hearts'),comments=t('ความคิดเห็น','Comments'),miss=t('คิดถึง','Miss you');
  const done=t('งานเสร็จ','Tasks done'),repeat=t('กลับมาพักซ้ำ','Returning'),fresh=t('ครอบครัวใหม่','New families');
  const used=t('ใช้สิทธิ์ (วัน)','Days used'),renew=t('ต่ออายุ','Renewals');
  const earned=t('คะแนนที่ได้รับ','Points earned'),redeemed=t('คะแนนที่แลก','Points redeemed');
  const capacityNote=t('นับรวมวันรับกลับและการจองที่ยังไม่ถึงวันเข้าพัก ใช้ความจุปัจจุบันตลอดช่วง','Includes pickup days and upcoming bookings. Current capacity applies throughout.');
  const changes=t('วันปิดร้านตามการตั้งค่า','Scheduled closures');
  const money=x=>[x,'money'],date=x=>[x,'date'];
  if(name==='occupancy'){
    const [days,charges]=await batch(daily(start,end,true),q(`SELECT sum(${effectiveBoardingSql}) value FROM stays s WHERE ${origin} AND ${departure} BETWEEN ? AND ?`,start,until));
    const cap=days[0].cap>0?days[0].cap:null,slots=cap*days.length;
    stat(rate,pct(sum(days,'dogs'),slots),'text');
    stat(t('วันที่เต็มหรือเกิน','Full or over capacity'),cap?days.filter(x=>x.dogs>=cap).length:null);
    stat(t('ที่ว่างรวม (ตัว·วัน)','Open dog-days'),cap?days.reduce((n,x)=>n+Math.max(0,cap-x.dogs),0):null);
    stat(t('สูงสุดต่อวัน','Peak dogs'),Math.max(...days.map(x=>x.dogs)));
    r.calendar={capacity:cap,days:days.map(x=>[x.day,x.dogs]),basis:'occupancy'};
    group(t('จำนวนสุนัขต่อวัน','Dogs per day'),[[t('ความจุต่อวัน','Daily capacity'),cap],[present,sum(days,'dogs')-sum(days,'booked')],[booked,sum(days,'booked')],[changes,sum(days,'holiday')]]);
    group(t('ค่าฝากจากเคสที่รับกลับแล้ว','Completed boarding value'),[[t('ยอดค่าฝาก','Boarding'),charges[0].value||0],[t('ต่อที่ต่อวันที่ผ่านมารวมวันนี้','Per available dog-day through today'),avg(charges[0].value||0,cap*days.filter(x=>x.day<=today).length)]],'money');
    cols(t('เลขที่','Reference'),date(day),dog,t('สถานะ','Status'),rate,t('ที่ว่าง','Open'));
    for(const x of days){
      const guests=JSON.parse(x.guests);
      if(!guests.length)guests.push([null,null,null,null]);
      for(const [id,pending,ref,pet] of guests)row([ref||id,x.day,pet,id?(pending?booked:present):'—',pct(x.dogs,cap),cap?Math.max(0,cap-x.dogs):null],pending?'booking':'stay',id,x.day);
      if(r.rows.length>limit)break;
    }
    r.note=capacityNote+(!cap?t(' กรุณาตั้งค่าความจุเพื่อดูอัตราเข้าพัก',' Set capacity to see occupancy.'):'');
  }
  async function tracking(){
    try{return (await q('SELECT started FROM business_tracking LIMIT 1').first())?.started||null;}
    catch(error){if(/no such table.*business_tracking/i.test(error.message))return null;throw error;}
  }
  if(name==='reservations'){
    const since=await tracking();
    const [list]=await batch(q(`SELECT a.id,a.booking_number ref,c.name,a.checkin,a.checkout,a.status,a.stay_id,
      date(a.booked_at,'+7 hours') created,
      ${since?"(SELECT coalesce(sum(n),0) FROM business_staff_events WHERE kind='edit' AND record_id=a.id)":"NULL"} edits,
      EXISTS(SELECT 1 FROM stay_pass_booking_cancellations x WHERE x.booking_id=a.id AND x.cause='no_show') missed,
      CASE WHEN NOT ${quotePending} THEN round(a.agreed_total*100)+${bookingExtrasSql()} END value
      FROM appointments a JOIN customers c ON c.id=a.customer_id WHERE a.checkin BETWEEN ? AND ? ORDER BY a.checkin,a.id LIMIT ?`,start,end,limit+1));
    if(since)group(t('การแก้ไขใบจอง','Booking edits'),[[t('เริ่มบันทึก','Tracking since'),since],[t('จำนวนครั้งสะสมของใบจองที่เลือก','Lifetime edits on selected bookings'),sum(list,'edits')]]);
    const lost=t('ยกเลิก','Cancelled'),noshow=t('ไม่มาเข้าพัก','No-show'),converted=t('เปลี่ยนเป็นการเข้าพัก','Converted');
    const buckets=[0,0,0,0],months=new Map(),leads=[],lengths=[];
    let cancelled=0,missed=0,value=0,priced=0,arrived=0;
    cols(t('ใบจอง','Booking'),family,date(t('จองเมื่อ','Booked on')),date(day),t('ล่วงหน้า (วัน)','Lead days'),t('ระยะพัก (วัน)','Stay days'),t('สถานะ','Status'),money(t('มูลค่าจอง','Value')),t('แก้ไข (ครั้ง)','Edits'));
    for(const x of list){
      const cancel=x.status==='cancelled',lead=x.created?gap(x.created,x.checkin):null,n=Math.max(1,gap(x.checkin,x.checkout));
      const m=x.checkin.slice(0,7);
      if(!months.has(m))months.set(m,[0,0]);
      months.get(m)[1*cancel]++;
      if(cancel){cancelled++;if(x.value!=null){value+=x.value;priced++;}}
      else {lengths.push(n);if(x.stay_id)arrived++;}
      if(x.missed)missed++;
      if(lead!==null&&lead>=0){leads.push(lead);buckets[lead===0?0:lead<=7?1:lead<=30?2:3]++;}
      row([x.ref,x.name,x.created,x.checkin,lead,n,x.missed?noshow:cancel?lost:x.stay_id?converted:booked,x.value,x.edits],cancel?null:'booking',x.id,cancel?'cancel':'valid');
    }
    stat(t('ใบจอง','Bookings'),list.length);stat(lost,cancelled,'number','cancel');stat(noshow,missed);stat(t('มูลค่าใบจองที่ยกเลิก','Cancelled value'),cancelled&&!priced?null:value,'money');
    group(t('ระยะจองล่วงหน้า','Lead time'),[t('วันเดียวกัน','Same day'),'1–7','8–30','31+'].map((v,i)=>[v,buckets[i]]));
    group(t('ภาพรวม','Overview'),[[converted,arrived],[t('อัตรายกเลิก','Cancellation rate'),pct(cancelled,list.length)],[t('จองล่วงหน้าเฉลี่ย (วัน)','Mean lead days'),avg(leads.reduce((a,b)=>a+b,0),leads.length)],[t('วันพักเฉลี่ยไม่รวมยกเลิก','Mean days excluding cancellations'),avg(lengths.reduce((a,b)=>a+b,0),lengths.length)],[t('ยกเลิกโดยไม่ทราบราคา','Unpriced cancellations'),cancelled-priced]]);
    chart(t('ตามเดือนที่เข้าพัก','By arrival month'),[t('ไม่ยกเลิก','Kept'),lost],[...months].map(([month,values])=>({month,values})));
    r.note=t('อิงวันเข้าพัก นับไม่มาเฉพาะที่ระบุใน Stay Pass รวมกรณีบางตัว มูลค่ายกเลิกเฉพาะที่มีราคา ไม่ใช่ยอดขาดทุน ไม่มีประวัติการแก้วันครบทุกใบ','By arrival. No-shows are explicit Stay Pass flags including partial cases. Cancelled quotes exclude unknown prices and do not measure losses. Edit histories are incomplete.');
  }
  const cohorts=()=>q(`WITH v AS (${visits}), firsts AS (
    SELECT customer_id,min(day) first FROM v GROUP BY 1
  ), totals AS (
    SELECT v.customer_id,count(*) n,max(day) last,sum(value) value FROM v WHERE day BETWEEN ? AND ? GROUP BY 1
  ) SELECT f.*,a.n,a.last,a.value,c.name,min(v.day) second
    FROM totals a JOIN firsts f USING(customer_id) JOIN customers c ON c.id=f.customer_id
    LEFT JOIN v ON v.customer_id=f.customer_id AND v.day>f.first AND v.day<=?
    GROUP BY f.customer_id ORDER BY a.last DESC LIMIT ?`,start,until,until,limit+1);
  if(name==='retention'){
    const [list]=await batch(cohorts());
    const previous=list.filter(x=>x.first<start),newcomers=list.filter(x=>x.first>=start);
    const intervals=list.filter(x=>x.second).map(x=>gap(x.first,x.second));
    const rates=(rows,n)=>{
      const eligible=rows.filter(x=>gap(x.first,until)>=n);
      return pct(eligible.filter(x=>x.second&&gap(x.first,x.second)<=n).length,eligible.length);
    };
    stat(fresh,newcomers.length,'number','new');stat(repeat,previous.length,'number','repeat');
    stat(t('กลับภายใน 90 วัน','Back within 90 days'),rates(newcomers,90),'text');
    stat(t('เฉลี่ยถึงครั้งที่สอง (วัน)','Mean days to second stay'),avg(intervals.reduce((a,b)=>a+b,0),intervals.length));
    group(t('ครอบครัวใหม่ที่กลับภายใน','New families returning within'),[30,60,90].map(n=>[n+t(' วัน',' days'),rates(newcomers,n)]));
    group(t('กลับใน 90 วัน แยกตามเดือนแรก','90-day return by first month'),[...new Set(newcomers.map(x=>x.first.slice(0,7)))].sort().map(m=>[m,rates(newcomers.filter(x=>x.first.startsWith(m)),90)]));
    cols(family,date(t('ครั้งแรก','First stay')),date(t('ครั้งที่สอง','Second stay')),date(t('ล่าสุดในช่วง','Latest in range')),count,money(t('ค่าฝาก','Boarding')));
    for(const x of list)row([x.name,x.first,x.second,x.last,x.n,x.value],'customer',x.customer_id,x.first<start?'repeat':'new');
    r.note=t('นับครอบครัวตามวันเริ่มพักที่จบแล้ว ครั้งที่สองต้องคนละวัน อัตรากลับซ้ำใช้เฉพาะกลุ่มที่ครบระยะติดตามถึงวันสิ้นสุดหรือวันนี้','Completed stays by arrival. Second visits start on a different day. Rates only include families with full observation through the earlier of today or period end.');
  }
  const care=()=>q(schedule+`, posts AS (${activity}), summary AS (
    SELECT stay_id,dog_id,day,count(*) n,sum(customer_visible) visible,sum(photos) photos,sum(videos) videos,
      max(CASE WHEN customer_visible=1 THEN 1 ELSE 0 END) updated FROM posts GROUP BY 1,2,3
  ), tasks AS (SELECT stay_id,dog_id,day,sum(state='done') finished,sum(state='skipped') skipped
    FROM daily_care_tasks WHERE day BETWEEN ? AND ? GROUP BY 1,2,3)
    SELECT d.name,slots.id,slots.dog_id,dates.day,p.n,p.visible,p.photos,p.videos,p.updated,k.finished,k.skipped
    FROM dates JOIN slots ON dates.day BETWEEN first AND last JOIN dogs d ON d.id=slots.dog_id
    LEFT JOIN summary p ON p.stay_id=slots.id AND p.dog_id=d.id AND p.day=dates.day
    LEFT JOIN tasks k ON k.stay_id=slots.id AND k.dog_id=d.id AND k.day=dates.day
    WHERE booked=0 AND dates.day<=? ORDER BY dates.day DESC,d.name LIMIT ?`,start,until,until,start,until,start,today,start,until,start,until,until,limit+1);
  const pendingTasks=async()=>{
    if(!opt.actor||today<start||today>end)return null;
    const {dailyCareOverview}=await import('./daily_care.mjs');
    const detail=await dailyCareOverview(db,opt.actor,new Date(instant));
    const time=new Date(Date.parse(instant)+25200000).toISOString().slice(11,16);
    return detail.dogs.map(x=>({...x,late:x.tasks.filter(y=>y.state==='pending'&&y.time<time).length})).filter(x=>x.late);
  };
  const late=t('งานเลยเวลาวันนี้','Overdue today'),gaps=t('ยังไม่มีโพสต์ให้ลูกค้า','No visible post');
  if(name==='quality'){
    const [[list],tasks]=await Promise.all([batch(care()),pendingTasks()]);
    stat(t('กิจกรรมต่อสุนัขต่อวัน','Events per dog-day'),avg(sum(list,'n'),list.length));
    stat(gaps,list.length-sum(list,'updated'),'number','gap');stat(photo,sum(list,'photos'));stat(video,sum(list,'videos'));
    group(t('เช็กลิสต์การดูแล','Care checklist'),[[done,sum(list,'finished')],[t('ข้าม','Skipped'),sum(list,'skipped')],[late,tasks?sum(tasks,'late'):null]]);
    group(t('การสื่อสาร','Communication'),[[t('วันพักที่มีโพสต์','Dog-days with posts'),pct(sum(list,'updated'),list.length)],[events,sum(list,'n')],[t('ลูกค้าเห็น','Visible'),sum(list,'visible')]]);
    cols(dog,date(day),events,t('ลูกค้าเห็น','Visible'),photo,video,done,late);
    for(const x of list)row([x.name,x.day,x.n||0,x.visible||0,x.photos||0,x.videos||0,x.finished||0,
      x.day===today&&tasks?tasks.find(y=>y.stay_id===x.id&&y.dog_id===x.dog_id)?.late||0:null],'stay',x.id,x.updated?'updated':'gap');
    r.note=t('รวมวันเข้าและวันรับกลับ นับกิจกรรมภายในด้วย งานเลยเวลาอิงแผนปัจจุบันเฉพาะวันนี้','Includes arrival, pickup and internal activities. Overdue tasks are evaluated against today’s live plan only.');
  }
  const interactions=()=>q(`WITH reactions AS (
    SELECT p.event_id,'heart' k FROM care_photo_hearts h JOIN care_photos p ON p.id=h.photo_id WHERE date(h.created_at,'+7 hours') BETWEEN ?1 AND ?2
    UNION ALL SELECT v.event_id,'heart' FROM care_video_hearts h JOIN care_videos v ON v.id=h.video_id WHERE date(h.created_at,'+7 hours') BETWEEN ?1 AND ?2
    UNION ALL SELECT c.event_id,CASE WHEN c.request_key LIKE 'guardian-missing:%' THEN 'miss' ELSE 'comment' END
    FROM care_comments c WHERE c.author_kind='guardian' AND ${commentVisible} AND date(c.created_at,'+7 hours') BETWEEN ?1 AND ?2)
    SELECT e.stay_id id,d.name,coalesce(nullif(e.activity_label,''),e.kind) label,sum(k='heart') hearts,sum(k='miss') miss,sum(k='comment') comments
    FROM reactions JOIN care_events e ON e.id=event_id JOIN dogs d ON d.id=e.dog_id JOIN stays s ON s.id=e.stay_id
    WHERE e.customer_visible=1 AND ${validStay} GROUP BY e.stay_id,e.dog_id,label ORDER BY count(*) DESC LIMIT ?3`,start,end,limit+1);
  if(name==='engagement'){

    const since=await tracking();
    const [list,views,clicks]=await batch(interactions(),q(`SELECT sum(l.view_count) n FROM (
      SELECT stay_id,view_count FROM care_share_links
      UNION ALL SELECT stay_id,view_count FROM care_family_views
    ) l JOIN stays s ON s.id=l.stay_id WHERE ${validStay} AND s.checkin BETWEEN ? AND ?`,start,end),
      since?q("SELECT kind,sum(n) n FROM business_timeline_daily WHERE day BETWEEN ? AND ? GROUP BY 1",start,end):q('SELECT NULL kind,0 n WHERE 0'));
    const metric=k=>since&&since<=end?clicks.find(x=>x.kind===k)?.n||0:null;
    stat(t('เปิดไทม์ไลน์','Views'),metric('view'));stat(hearts,sum(list,'hearts'));stat(comments,sum(list,'comments'));stat(miss,sum(list,'miss'));
    group(t('การกดปุ่ม','Button clicks'),[['PDF',metric('pdf')],[t('แชร์','Share'),metric('share')],['Google Maps',metric('review')]]);
    group(t('ข้อมูลการเปิดดู','View history'),[[t('เริ่มเก็บรายวัน','Daily tracking since'),since],[t('ยอดเปิดสะสมของลิงก์ที่เริ่มพักในช่วง','Lifetime views for arrivals in range'),views[0].n]]);
    const top=new Map();
    cols(dog,t('ประเภท','Activity'),hearts,comments,miss);
    for(const x of list){
      row([x.name,x.label,x.hearts,x.comments,x.miss],'stay',x.id);
      top.set(x.label,(top.get(x.label)||0)+x.hearts+x.comments+x.miss);
    }
    group(t('กิจกรรมยอดนิยมตามการตอบรับ','Most interactions'),[...top].sort((a,b)=>b[1]-a[1]).slice(0,5));
    r.note=t('นับปฏิสัมพันธ์ที่ยังแสดงอยู่ตามวันที่ตอบรับ ยอดกดปุ่มไม่ยืนยันว่าแชร์ ดาวน์โหลด หรือเขียนรีวิวสำเร็จ','Current visible interactions by response date. Clicks do not confirm a share, download or posted review.');
  }
  const passes=()=>q(`WITH movements AS (
    SELECT l.pass_id,ct.delta_units,CASE WHEN ct.kind='reversal' THEN orig.kind
      WHEN ct.kind='credit_restoration' AND o.kind IN ('checkout_reconciliation','stay_shortening') THEN 'stay_consumption'
      ELSE ct.kind END k
    FROM stay_pass_credit_transactions ct JOIN stay_pass_credit_lots l ON l.id=ct.lot_id
    JOIN stay_pass_operations o ON o.id=ct.operation_id LEFT JOIN stay_pass_credit_transactions orig ON orig.id=ct.reversal_of
    WHERE date(ct.recorded_at,'+7 hours') BETWEEN ?1 AND ?2
  ), totals AS (SELECT pass_id,sum(CASE WHEN k IN ('stay_consumption','daycare_consumption') THEN -delta_units ELSE 0 END)/4.0 used,
    sum(CASE WHEN k='expiration' THEN -delta_units ELSE 0 END)/4.0 expired FROM movements GROUP BY 1),
  lots AS (SELECT pass_id,sum(remaining_units-reserved_units-refund_held_units)/4.0 available
    FROM stay_pass_credit_lots WHERE expires_at>?3 GROUP BY 1)
  SELECT p.customer_id id,c.name,p.pass_number ref,date(p.purchase_at,'+7 hours') bought,
    date(p.expires_at,'+7 hours') expires,json_extract(p.snapshot,'$.paid_cents') value,
    date(p.purchase_at,'+7 hours') BETWEEN ?1 AND ?2 sold,
    coalesce(date(z.recorded_at,'+7 hours') BETWEEN ?1 AND ?2,0) renewed,
    x.used,x.expired,CASE WHEN p.status='active' THEN l.available END available
    FROM stay_passes p JOIN customers c ON c.id=p.customer_id LEFT JOIN totals x ON x.pass_id=p.id
    LEFT JOIN lots l ON l.pass_id=p.id LEFT JOIN stay_pass_renewals z ON z.new_pass_id=p.id
    WHERE p.status NOT IN ('pending_payment','cancelled') AND (sold OR renewed OR x.pass_id IS NOT NULL
      OR (p.status='active' AND p.purchase_at<=?3 AND l.available<=2)) ORDER BY bought DESC LIMIT ?4`,start,end,instant,limit+1);
  const points=()=>q(`WITH stamps AS (
    SELECT o.member_id,sum(CASE WHEN x.kind='earn' THEN delta_units END)/10000.0 earned,
      sum(CASE WHEN x.kind='redeem' THEN -delta_units END)/10000.0 spent,
      sum(CASE WHEN x.kind='expire' THEN -delta_units END)/10000.0 expired
    FROM rewards_operations o JOIN rewards_stamp_transactions x ON x.operation_id=o.id
    WHERE date(o.recorded_at,'+7 hours') BETWEEN ?1 AND ?2 GROUP BY 1
  ), periods AS (
    SELECT member_id,sum(kind='renewal') renewed,sum(kind IN ('qualification','first_pass')) upgrades
    FROM rewards_membership_periods WHERE date(starts_at,'+7 hours') BETWEEN ?1 AND ?2 GROUP BY 1
  ) SELECT m.customer_id id,c.name,date(m.joined_at,'+7 hours') joined,m.tier,
    date(m.joined_at,'+7 hours') BETWEEN ?1 AND ?2 added,p.renewed,p.upgrades,s.earned,s.spent,s.expired
    FROM rewards_memberships m JOIN customers c ON c.id=m.customer_id LEFT JOIN stamps s ON m.id=s.member_id
    LEFT JOIN periods p ON m.id=p.member_id WHERE added OR p.member_id IS NOT NULL OR s.member_id IS NOT NULL LIMIT ?3`,start,end,limit+1);
  const comparisons=(pass)=>q(`WITH v AS (${visits}), cohort AS (
    SELECT customer_id,${pass?"min(date(purchase_at,'+7 hours')) first FROM stay_passes WHERE status NOT IN ('pending_payment','cancelled','refunded')":"date(joined_at,'+7 hours') first FROM rewards_memberships"}
    GROUP BY 1 HAVING first BETWEEN ? AND ? AND date(first,'+90 days')<=?
  ) SELECT count(DISTINCT c.customer_id) n,sum(v.day<c.first) before,sum(v.day>=c.first) after,
    sum(CASE WHEN v.day<c.first THEN value ELSE 0 END) previous,sum(CASE WHEN v.day>=c.first THEN value ELSE 0 END) current
    FROM cohort c LEFT JOIN v ON v.customer_id=c.customer_id AND v.day>=date(first,'-90 days') AND v.day<date(first,'+90 days')`,start,end,today);
  const compare=x=>{
    group(t('พักใน 90 วันก่อนและหลังสมัคร','90 days before and after joining'),[[family,x.n],[t('ครั้งก่อนสมัคร','Stays before'),x.n?x.before||0:null],[t('ครั้งหลังสมัคร','Stays after'),x.n?x.after||0:null]]);
    group(t('ค่าฝากของกลุ่มเดียวกัน','Boarding for the same cohort'),[[t('ก่อนสมัคร','Before'),x.previous],[t('หลังสมัคร','After'),x.current]],'money');
  };
  const sold=t('ขายแพ็กเกจ','Passes sold'),low=t('เหลือไม่เกิน 2 วัน','Up to 2 days left'),expiry=t('หมดอายุ','Expired');
  const added=t('สมาชิกใหม่','New members'),upgrades=t('ขึ้นระดับ VIP','VIP upgrades');
  const compareNote=t(' เปรียบเทียบผู้เริ่มครั้งแรกในช่วงที่ผ่านไปครบ 90 วันแล้ว ใช้ค่าฝากจากการพักที่จบแล้ว',' Comparison includes first-time joiners in range with 90 days of follow-up and completed boarding only.');
  if(name==='packages'){
    const [list,[pairs]]=await batch(passes(),comparisons(true));
    const sales=list.filter(x=>x.sold),near=x=>x.available!=null&&x.available<=2;
    stat(sold,sales.length);stat(used,sum(list,'used'));stat(renew,sum(list,'renewed'));stat(low,list.filter(near).length,'number','low');
    group(t('ยอดขายตามสัญญา','Gross contract sales'),[[sold,sum(sales,'value')]],'money');
    group(t('การใช้แพ็กเกจ','Package usage'),[[t('วันหมดอายุที่ไม่ได้ใช้','Days expired unused'),sum(list,'expired')],[t('สัดส่วนต่ออายุต่อยอดขาย','Renewals as share of sales'),pct(sum(list,'renewed'),sales.length)]]);
    compare(pairs);
    cols(family,'Stay Pass',date(t('วันที่ซื้อ','Purchased')),money(t('ยอดขายในช่วง','Sales in range')),used,t('หมดอายุ (วัน)','Expired days'),t('พร้อมใช้วันนี้','Available today'),date(expiry));
    for(const x of list)row([x.name,x.ref,x.bought,x.sold?x.value:null,x.used||0,x.expired||0,x.available,x.expires],'customer',x.id,near(x)?'low':'other');
    r.note=t('ยอดขายก่อนคืนเงิน ใช้สิทธิ์ตามวันที่ทำรายการ รวมบัตรที่เหลือน้อย ณ วันนี้แยกจากยอดขาย','Gross sales before refunds. Usage by transaction date. Low balances are live and separate from sales.')+compareNote;
  }
  if(name==='loyalty'){
    const config=await rewardsConfig(db,instant);
    const floor=today.endsWith('02-29')?null:new Date(rollingStart(instant)).toISOString();
    const [list,[pairs],near,[vip]]=await batch(points(),comparisons(false),q(`SELECT m.customer_id id,c.name,sum(x.amount_cents) value
      FROM rewards_memberships m JOIN customers c ON c.id=m.customer_id JOIN rewards_spending_transactions x ON x.member_id=m.id
      WHERE m.tier='member' AND x.occurred_at>=max(?,coalesce(m.assessment_floor,'')) AND x.occurred_at<=? AND x.recorded_at<=?
      AND x.sequence>coalesce(m.assessment_sequence,0) GROUP BY m.id HAVING sum(x.amount_cents) BETWEEN ? AND ? ORDER BY 3 DESC LIMIT 20`,floor,instant,instant,config.qualification_cents*.8,config.qualification_cents-1),
      q(`SELECT count(*) n,sum(EXISTS(SELECT 1 FROM rewards_membership_periods b WHERE b.member_id=a.member_id AND b.kind='renewal' AND b.starts_at=a.expires_at)) kept
      FROM rewards_membership_periods a WHERE date(a.expires_at,'+7 hours') BETWEEN ? AND ? AND a.expires_at<=?`,start,end,instant));
    stat(added,sum(list,'added'));stat(upgrades,sum(list,'upgrades'));stat(earned,round(sum(list,'earned')));stat(redeemed,round(sum(list,'spent')));
    group('Paws VIP',[[renew,sum(list,'renewed')],[t('ต่อเนื่องจากรอบที่ครบกำหนด','Continuous renewal rate'),pct(vip.kept,vip.n)],[t('คะแนนหมดอายุ','Points expired'),round(sum(list,'expired'))]]);
    group(t('อีกเท่าไรถึง VIP โดยประมาณวันนี้ (สูงสุด 20 ราย)','Estimated gap to VIP today (top 20)'),near.map(x=>[x.name,config.qualification_cents-x.value]),'money');
    compare(pairs);
    cols(family,date(t('วันที่สมัคร','Joined')),t('ระดับปัจจุบัน','Current tier'),earned,redeemed,t('คะแนนหมดอายุ','Points expired'),renew);
    for(const x of list)row([x.name,x.joined,x.tier,x.earned||0,x.spent||0,x.expired||0,x.renewed||0],'customer',x.id);
    r.note=t('แยกคะแนนรับและแลกก่อนรายการปรับปรุง ประมาณสมาชิกที่ถึง 80% จากยอดสะสมปัจจุบัน โปรดตรวจสิทธิ์ที่หน้าสมาชิก','Gross earning and redemption entries. VIP estimates use current spending from 80% of target. Verify eligibility on the member page.')+compareNote;
  }
  if(name==='workload'){
    const since=await tracking();
    const [people,posts,tasks,replies,desk]=await batch(q("SELECT id,display_name FROM app_users"),
      q(`WITH posts AS (${activity}), creators AS (
        SELECT *,CASE WHEN cloud_create_key LIKE 'bulk:%' THEN cast(substr(cloud_create_key,6) AS INTEGER)
          WHEN cloud_create_key LIKE stay_id||':'||dog_id||':%' THEN cast(substr(cloud_create_key,length(stay_id||':'||dog_id||':')+1) AS INTEGER) END actor
        FROM posts)
        SELECT actor,count(*) n,sum(photos) photos,sum(videos) videos FROM creators GROUP BY 1`,start,end),
      q("SELECT actor_id actor,sum(state='done') finished,sum(state='skipped') skipped FROM daily_care_tasks WHERE day BETWEEN ? AND ? GROUP BY 1",start,end),
      q(`SELECT c.staff_user_id actor,count(*) replies,avg((julianday(c.created_at)-julianday(p.created_at))*1440) minutes FROM care_comments c
        LEFT JOIN care_comments p ON p.id=c.parent_id AND p.author_kind='guardian'
        WHERE c.author_kind='staff' AND ${commentVisible} AND date(c.created_at,'+7 hours') BETWEEN ? AND ? GROUP BY 1`,start,end),
      since?q("SELECT actor_id actor,sum(kind='in') arrivals,sum(kind='out') departures FROM business_staff_events WHERE day BETWEEN ? AND ? GROUP BY 1",start,end):q("SELECT NULL actor WHERE 0"));
    const names=new Map(people.map(x=>[x.id,x.display_name])),all=new Map();
    for(const x of [...posts,...tasks,...replies,...desk]){
      const key=names.has(x.actor)?x.actor:0;
      const entry=all.get(key)||{};
      for(const k of Object.keys(x))if(k!=='actor'&&x[k]!=null)entry[k]=(entry[k]||0)+x[k];
      all.set(key,entry);
    }
    const reply=t('ตอบกลับ','Replies'),arrive=t('เช็กอิน','Check-ins'),leave=t('รับกลับ','Pickups');
    stat(events,sum(posts,'n'));stat(done,sum(tasks,'finished'));stat(reply,sum(replies,'replies'));stat(t('สื่อทั้งหมด','Media'),sum(posts,'photos')+sum(posts,'videos'));
    cols(t('ทีมงาน','Team'),events,photo,video,done,t('ข้าม','Skipped'),reply,t('ตอบเฉลี่ย (นาที)','Mean reply min'),arrive,leave);
    const recorded=since&&since<=end;
    for(const [id,x] of all)row([names.get(id)||t('ไม่ระบุ','Unassigned'),x.n||0,x.photos||0,x.videos||0,x.finished||0,x.skipped||0,x.replies||0,x.minutes!=null?round(x.minutes):null,recorded?x.arrivals||0:null,recorded?x.departures||0:null]);
    group(t('งานรับส่งที่ระบุผู้ทำ','Attributed front desk activity'),[[t('เริ่มบันทึก','Tracking since'),since],[arrive,recorded?sum(desk,'arrivals'):null],[leave,recorded?sum(desk,'departures'):null]]);
    r.note=t('สื่อนับตามผู้สร้างโพสต์ งานตามผู้บันทึกล่าสุด เวลาตอบวัดจากความคิดเห็นต้นทางถึงแต่ละคำตอบ ไม่ใช้จัดอันดับพนักงาน','Media by post author, tasks by last editor. Reply time measures each direct response from its parent comment. Workload is not a performance ranking.');
  }
  if(name==='seasons'){
    const lastYear=d=>(Number(d.slice(0,4))-1)+(d.endsWith('02-29')?'-02-28':d.slice(4));
    const a=lastYear(start),b=lastYear(end);
    const [days,prior,income,previous]=await batch(daily(start,end),daily(a,b),cash(start,end),cash(a,b));
    const weekday=t('จันทร์–ศุกร์','Weekdays'),weekend=t('เสาร์–อาทิตย์','Weekends');
    const buckets=new Map(),prev=new Map();
    function collect(days,receipts,map){
      for(const x of days){
        const m=x.day.slice(0,7);
        if(!map.has(m))map.set(m,{month:m,n:0,dogs:0,slots:0,peak:0,cash:0});
        const z=map.get(m);z.n++;z.dogs+=x.dogs;z.slots+=x.cap||0;z.peak=Math.max(z.peak,x.dogs);
      }
      for(const x of receipts)if(x.kind!=='expense')map.get(x.day.slice(0,7)).cash+=x.cents*(x.kind==='refund'?-1:1);
    }
    collect(days,income,buckets);collect(prior,previous,prev);
    const sorted=[...buckets.values()].sort((x,y)=>x.dogs/x.n-y.dogs/y.n);
    stat(t('เฉลี่ยสูงสุด','Highest daily average'),sorted.at(-1).month,'text');stat(t('เฉลี่ยต่ำสุด','Lowest daily average'),sorted[0].month,'text');
    stat(rate,pct(sum(days,'dogs'),sum(days,'cap')),'text');stat(t('ช่วงเดียวกันปีก่อน','Prior year'),pct(sum(prior,'dogs'),sum(prior,'cap')),'text');
    const compareDays=f=>{const selected=days.filter(f);return avg(sum(selected,'dogs'),selected.length);};
    const isWeekend=x=>[0,6].includes(new Date(x.day).getUTCDay());
    group(t('สุนัขเฉลี่ยต่อวัน','Mean dogs per day'),[[weekday,compareDays(x=>!isWeekend(x)&&!x.holiday)],[weekend,compareDays(x=>isWeekend(x)&&!x.holiday)],[changes,compareDays(x=>x.holiday)]]);
    const net=t('รับหักคืน','Receipts less refunds'),priorYear=t('ปีก่อน','Prior year');
    cols(t('เดือน','Month'),t('เฉลี่ยต่อวัน','Daily average'),t('สูงสุด','Peak'),rate,priorYear,money(net),money(net+' · '+priorYear));
    const bars=[];
    for(const [m,z] of buckets){
      const old=prev.get(lastYear(m)),values=[avg(z.dogs,z.n),avg(old.dogs,old.n)];
      bars.push({month:m,values});row([m,values[0],z.peak,pct(z.dogs,z.slots),pct(old.dogs,old.slots),z.cash,old.cash]);
    }
    chart(t('จำนวนเฉลี่ยต่อวัน','Daily averages'),[t('ช่วงที่เลือก','Selected'),priorYear],bars);
    r.note=capacityNote+' '+t('ยอดรับหักคืนอิงวันที่เงินเข้าออก ไม่รวมการหักเงินล่วงหน้าซ้ำ','Net receipts follow cash dates, excluding applications of advances.');
  }
  if(name==='alerts'){
    const since=await tracking();
    const [dues,arrivals,stays,passesDue,members,unanswered,reviewed]=await batch(
      q(`SELECT s.id,c.name,${stayBalance} due FROM stays s JOIN customers c ON c.id=s.customer_id WHERE ${validStay} AND s.payment_tracking=1 AND s.status='completed' AND (${stayBalance})>0 LIMIT ?`,limit+1),
      q(`SELECT a.id,c.name,a.checkin,${bookingDepositedSql} paid,${quotePending} unpriced FROM appointments a JOIN customers c ON c.id=a.customer_id WHERE a.status='pending' AND a.stay_id IS NULL AND a.checkin<=date(?,'+7 days') ORDER BY a.checkin LIMIT ?`,today,limit+1),
      q(`SELECT s.id,d.id dog,d.name,${departure} pickup,NOT EXISTS(SELECT 1 FROM care_events e WHERE e.stay_id=s.id AND e.dog_id=d.id AND e.customer_visible=1 AND substr(e.recorded_at,1,10)=?) quiet
         FROM stays s JOIN stay_dogs sd ON s.id=sd.stay_id JOIN dogs d ON d.id=sd.dog_id WHERE s.status='checked_in' AND s.cancelled_at IS NULL AND ${arrival}<=?`,today,today),
      q(`SELECT p.id,p.customer_id owner,c.name,p.pass_number ref,date(p.expires_at,'+7 hours') expires FROM stay_passes p JOIN customers c ON c.id=p.customer_id WHERE p.status='active' AND p.expires_at>? AND p.expires_at<=?`,instant,new Date(Date.parse(instant)+30*86400000).toISOString()),
      q(`SELECT m.customer_id id,c.name,date(m.vip_expires_at,'+7 hours') expires FROM rewards_memberships m JOIN customers c ON c.id=m.customer_id WHERE m.tier='vip' AND m.vip_expires_at>? AND m.vip_expires_at<=?`,instant,new Date(Date.parse(instant)+30*86400000).toISOString()),
      q(`SELECT e.stay_id id,d.name,c.id comment,date(c.created_at,'+7 hours') day FROM care_comments c JOIN care_events e ON e.id=c.event_id JOIN dogs d ON d.id=e.dog_id JOIN stays s ON s.id=e.stay_id
         WHERE ${validStay} AND c.author_kind='guardian' AND c.request_key NOT LIKE 'guardian-missing:%' AND ${commentVisible} AND e.customer_visible=1
         AND date(c.created_at,'+7 hours')>=date(?,'-7 days') AND NOT EXISTS(SELECT 1 FROM care_comments a WHERE a.parent_id=c.id AND a.author_kind='staff' AND NOT EXISTS(SELECT 1 FROM care_comment_state b WHERE b.comment_id=a.id AND b.deleted_at IS NOT NULL))`,today),
      since?q('SELECT alert_key FROM business_alert_reviews WHERE day=?',today):q('SELECT NULL alert_key WHERE 0'));
    if(dues.length>limit||arrivals.length>limit)return {...r,error:'report_too_large'};
    const seen=new Set(reviewed.map(x=>x.alert_key)),counts=new Map();
    const todo=t('รอตรวจ','To review'),ok=t('ตรวจแล้ว','Reviewed');
    cols(t('เปิดรายการ','Open record'),t('ติดตาม','Follow-up'),t('รายละเอียด','Detail'),money(t('ยอดค้าง','Balance')),t('สถานะวันนี้','Today'));
    function add(kind,label,x,type='stay',detail=null,key=x.id){
      const k=kind+'-'+key,checked=seen.has(k);
      counts.set(label,(counts.get(label)||0)+1);
      row([x.name,label,detail,x.due,checked?ok:todo],type,x.owner||x.id,checked?'seen':'todo');
      if(since)r.rows.at(-1).review=k;
    }
    for(const x of dues)add('due',t('รับกลับแล้วยังค้างชำระ','Outstanding after pickup'),x);
    for(const x of arrivals){
      if(x.checkin<today)add('past',t('เลยกำหนดเช็กอิน','Overdue arrival'),x,'booking',x.checkin);
      else if(x.unpriced)add('quote',t('ยังไม่ระบุราคา','Price pending'),x,'booking',x.checkin);
      else if(!x.paid)add('deposit',t('ตรวจมัดจำก่อนเข้าพัก','Check deposit'),x,'booking',x.checkin);
    }
    for(const x of stays){
      if(x.quiet)add('post',gaps,x,'stay',today,x.id+'-'+x.dog);
      if(x.pickup<today)add('pickup',t('เลยกำหนดรับกลับ','Overdue pickup'),x,'stay',x.pickup,x.id+'-'+x.dog);
    }
    for(const x of passesDue)add('pass',t('Stay Pass ใกล้หมดอายุ','Stay Pass expiring'),x,'customer',x.ref+' · '+x.expires);
    for(const x of members)add('vip',t('VIP ใกล้หมดอายุ','VIP expiring'),x,'customer',x.expires);
    for(const x of unanswered)add('reply',t('ยังไม่ได้ตอบใน 7 วันที่ผ่านมา','Awaiting reply · 7 days'),x,'stay',x.day,x.comment);
    const tasks=await pendingTasks();
    for(const x of tasks||[])add('task',late,{...x,id:x.stay_id},'stay',x.late,x.stay_id+'-'+x.dog_id);
    const waiting=r.rows.filter(x=>x.tag==='todo').length;
    stat(todo,waiting,'number','todo');stat(ok,r.rows.length-waiting,'number','seen');stat(t('ประเภท','Categories'),counts.size);stat(t('ทั้งหมด','All'),r.rows.length);
    group(t('แยกตามเรื่อง','By topic'),[...counts]);
    r.note=t('เช็กอินใน 7 วัน สิทธิ์หมดใน 30 วัน การตรวจมีผลร่วมกันเฉพาะวันนี้ ไม่เปลี่ยนสถานะรายการจริง','Arrivals within 7 days and expiry within 30 days. Reviews are shared for today only and leave source records unchanged.')+(!since?t(' ยังไม่ได้เปิดการบันทึกผลตรวจ',' Review storage is not enabled.'):'');
  }
  if(name==='monthly'){
    const last=shift(start,-1),first=last.slice(0,7)+'-01';
    const [days,flows,customers,pack,members,posts,social]=await batch(daily(first,end),cash(first,end),cohorts(),passes(),points(),care(),interactions());
    if([customers,pack,members,posts,social].some(x=>x.length>limit))return {...r,error:'report_too_large'};
    const curr=days.filter(x=>x.day>=start),prev=days.filter(x=>x.day<start);
    const cashFor=rows=>{
      const total=k=>sum(rows.filter(x=>x.kind===k),'cents');
      return [total('income'),total('expense'),total('refund')];
    };
    const [inc,out,refund]=cashFor(flows.filter(x=>x.day>=start));
    const [a,b,c]=cashFor(flows.filter(x=>x.day<start));
    const net=inc-out-refund,old=a-b-c,returning=customers.filter(x=>x.first<start).length;
    const occ=pct(sum(curr,'dogs'),sum(curr,'cap')),quiet=posts.length-sum(posts,'updated');
    const balance=t('เงินสดสุทธิ','Net cash flow'),capacity=t('วันที่เต็มหรือเกิน','Full or over capacity');
    const full=curr[0].cap>0?curr.filter(x=>x.dogs>=x.cap).length:null;
    stat(balance,net,'money');stat(rate,occ,'text');stat(family,customers.length);stat(events,sum(posts,'n'));
    group(t('ภาพรวมเดือนนี้','Month at a glance'),[[family,customers.length],[repeat,returning],[rate,occ],[events,sum(posts,'n')],[hearts,sum(social,'hearts')]]);
    group(t('กระแสเงินสด','Cash flow'),[[t('รับเงินจริง','Receipts'),inc],[t('รายจ่าย','Expenses'),out],[t('คืนเงิน','Refunds'),refund],[balance,net],[t('สุทธิเดือนก่อน','Prior month net'),old],[t('ส่วนต่าง','Difference'),net-old]],'money');
    group(t('การเข้าพัก','Occupancy'),[[rate,occ],[t('อัตราเดือนก่อน','Previous month'),pct(sum(prev,'dogs'),sum(prev,'cap'))],[capacity,full],[t('สูงสุดต่อวัน','Peak dogs'),Math.max(...curr.map(x=>x.dogs))],[t('รวมจำนวนตัว·วัน','Total dog-days'),sum(curr,'dogs')]]);
    group(t('ครอบครัวของเรา','Our families'),[[fresh,customers.length-returning],[repeat,returning],[t('สัดส่วนครอบครัวเดิม','Returning share'),pct(returning,customers.length)],[t('ครั้งที่เข้าพักเสร็จสิ้น','Completed stays'),sum(customers,'n')]]);
    group('Stay Pass & Rewards',[[sold,sum(pack,'sold')],[used,sum(pack,'used')],[renew,sum(pack,'renewed')],[added,sum(members,'added')],[earned,round(sum(members,'earned'))],[redeemed,round(sum(members,'spent'))]]);
    group(t('การดูแลและการตอบรับ','Care and engagement'),[[events,sum(posts,'n')],[gaps,quiet],[photo,sum(posts,'photos')],[video,sum(posts,'videos')],[hearts,sum(social,'hearts')],[comments,sum(social,'comments')],[miss,sum(social,'miss')]]);
    group(t('จุดที่ควรติดตาม','Next steps'),[
      [balance,end>=today?t('รอปิดเดือนก่อนเทียบยอด','Compare after month close'):net<old?t('ตรวจยอดรับและค่าใช้จ่ายที่เปลี่ยนไป','Review receipt and cost changes'):t('ตรวจยอดสุทธิกับรายการรับจ่าย','Reconcile receipts and expenses')],
      [rate,full==null?t('ตั้งค่าความจุ','Set daily capacity'):full?t('วางแผนทีมสำหรับวันที่เต็ม','Plan cover for full days'):t('ดูวันที่ยังรับเพิ่มได้','Check available days')],
      [gaps,quiet?t('เปิดรายงานคุณภาพเพื่อดูรายชื่อ','Check the care report for details'):t('ทบทวนแผนดูแลรอบถัดไป','Review upcoming care plans')],
      [repeat,customers.length?t('ดูอัตรากลับซ้ำเมื่อครบ 90 วัน','Review 90-day return rates'):t('ตรวจรายการที่ยังไม่จบการพัก','Check open stays')]
    ]);
    r.note=t('สรุป 8 หน้า · เงินสดตามวันรับจ่าย ครอบครัวตามวันเริ่มพักที่จบแล้ว ','8 pages · Cash by payment date. Families by completed arrival. ')+capacityNote+
      (end>=today?t(' เดือนยังไม่สิ้นสุด ตัวเลขอาจเปลี่ยนแปลง',' Open month, figures may change.'):'');
    cols(t('หมวด','Section'),t('ตัวชี้วัด','Metric'),t('ผลลัพธ์','Result'));
    for(const g of r.groups)for(const [k,v] of g.items)row([g.label,k,g.type==='money'?'฿'+(v/100).toFixed(2):v]);
  }
  return r.rows.length>limit?{...r,rows:[],error:'report_too_large'}:r;
}
