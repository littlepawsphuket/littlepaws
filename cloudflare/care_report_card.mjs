// Shared by the staff review step and customer timeline. Render only explicit report fields.
export function careReportCard({name,start,end,content},photoBase,en,print=false){
 const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const t=(th,eng)=>en?eng:th;
 const date=d=>new Intl.DateTimeFormat(en?'en-GB':'th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'}).format(new Date(d+'T12:00:00+07:00'));
 const days=1+Math.max(0,Math.round((Date.parse(end)-Date.parse(start))/86400000));
 const periodText=date(start)+(start===end?'':' – '+date(end))+' · '+days+t(' วัน',days===1?' day':' days');
 const labels={highlight:t('ช่วงเวลาที่ชอบ','Favourite moments'),care:t('ฝากถึงที่บ้าน','For the family'),message:t('ข้อความจากทีม','A note from the team')};
 const photos=content.photos.filter(n=>Number.isSafeInteger(n)&&n>0).map(id=>
  `<img src="${esc(photoBase)}/photos/${id}" alt="${esc(name)}" loading="${print?'eager':'lazy'}">`).join('');
 const lines=Object.entries(labels).filter(([key])=>content[key]).map(([key,label])=>
  `<div class="lp-report-line"><b>${label}</b><p>${esc(content[key])}</p></div>`).join('');
 return `<div class="lp-report-paper"><div class="lp-report-top">
   <strong>Little Paws</strong><span>${t('สรุปวันกลับบ้าน','Going Home Report')}</span>
   <h3>${esc(name)}</h3><div>${periodText}</div></div>
   ${photos?'<div class="lp-report-shots">'+photos+'</div>':''}${lines}
   <div class="lp-report-sign">Little Paws, Big Love. ♡</div></div>`;
}
export const careReportCss=`
.lp-report-paper{border:1px solid #d9c6ab;border-radius:20px;background:#fffaf2;color:#482b1b;overflow:hidden;margin:14px 0;overflow-wrap:anywhere;line-height:1.55;break-inside:avoid}
.lp-report-top{padding:20px;background:linear-gradient(117deg,#4e2c19,#815131);color:#fffbec}
.lp-report-paper .lp-report-top>:is(strong,span,div){color:#fffbec!important}
.lp-report-top>strong{font:700 23px Georgia,serif;margin-right:12px}
.lp-report-top>span{display:inline-block;font-size:15px}
.lp-report-paper .lp-report-top h3{font-weight:700;line-height:1.4;color:#fff9eb!important;margin:14px 0 0;font-size:24px}
.lp-report-shots{display:flex;gap:5px;padding:10px 10px 0}
.lp-report-paper .lp-report-shots img{flex:1 1 0;min-width:0;width:0;height:clamp(110px,32vw,220px);object-fit:cover;border-radius:11px}
.lp-report-line{margin:0 18px;border-bottom:1px solid #ecdfcf;padding:12px 0}
.lp-report-line b{color:#2f6049;font-size:15px}
.lp-report-paper .lp-report-line p{margin:3px 0;color:#462e20;white-space:pre-wrap}
.lp-report-sign{padding:15px;text-align:center;font:italic 17px Georgia;color:#714727}
@media print{.lp-report-top{print-color-adjust:exact}.lp-report-paper{overflow:visible}}
`;

// The caller has already checked the currently valid link or exact family roster.
// Never join staff-only preferences, private activity notes or report drafts.
export async function publishedReports(db,link,pets){
 const rows=await db.prepare(`SELECT r.dog_id,r.content,d.name,
    (SELECT json_group_array(p.id) FROM care_photos p JOIN care_events e ON e.id=p.event_id
     WHERE p.id IN (SELECT value FROM json_each(r.content,'$.photos')) AND e.stay_id=r.stay_id
       AND e.dog_id=r.dog_id AND e.customer_visible=1
    ) photos
    FROM care_home_reports r JOIN dogs d ON d.id=r.dog_id AND d.customer_id=r.customer_id
    WHERE r.stay_id=? AND r.customer_id=? AND r.published=1 AND d.archived=0
    AND r.dog_id IN (SELECT value FROM json_each(?)) ORDER BY d.id`)
   .bind(link.stay_id,link.customer_id,JSON.stringify(pets.map(p=>p.dog_id))).all();
 return rows.results.map(r=>{
  const content=JSON.parse(r.content),allowed=new Set(JSON.parse(r.photos));
  content.photos=content.photos.filter(id=>allowed.has(id));
  return {name:r.name,dogId:r.dog_id,content,start:content.start,end:content.end};
 });
}
