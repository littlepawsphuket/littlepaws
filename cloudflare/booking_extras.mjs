import {authorizedStaff} from './stay_payments.mjs';
export function bookingExtrasSql(id='a.id') {return `(SELECT COALESCE(SUM(CAST(json_extract(x.value,'$.amount_cents') AS INTEGER)),0) FROM boarding_charges bx,json_each(bx.extra_charges) x WHERE bx.appointment_id=${id} AND json_extract(x.value,'$.voided_at') IS NULL)`;}
export function stayExtrasSql(id='s.id') {return bookingExtrasSql(`(SELECT ax.id FROM appointments ax WHERE ax.stay_id=${id} LIMIT 1)`);}
export function extraTypes(value) {try{const rows=typeof value==='string'?JSON.parse(value):value;return Array.isArray(rows)?rows:[];}catch{return [];}}
export function validExtraTypes(rows){return Array.isArray(rows)&&rows.length<=60&&new Set(rows.map(r=>r.id)).size===rows.length&&rows.every(r=>r&&/^[a-f0-9]{32}$/.test(r.id)&&typeof r.name==='string'&&r.name.trim().length>0&&r.name.length<=100&&Number.isSafeInteger(r.amount_cents)&&r.amount_cents>=0&&r.amount_cents<=99999999&&typeof r.active==='boolean')&&new Set(rows.map(r=>r.name.trim().toLowerCase())).size===rows.length;}
export async function bookingExtras(db,id){const r=await db.prepare('SELECT extra_charges FROM boarding_charges WHERE appointment_id=?').bind(id).first();return extraTypes(r?.extra_charges);}
export async function extraCatalog(db){const r=await db.prepare("SELECT value FROM system_settings WHERE key='extra_charge_types'").first();return extraTypes(r?.value);}
export async function writeBookingExtra(db,id,form,actor){
 if(!Number.isSafeInteger(id)||id<1||!form||!['add','void'].includes(form.action)||!/^[a-f0-9]{32}$/.test(form.key||''))return {status:'invalid'};
 const source=await db.prepare(`SELECT a.status,a.stay_id,a.cloud_revision,ROUND(a.agreed_total*100) base_cents,b.extra_charges,
 COALESCE((SELECT SUM(ROUND(t.amount*100)) FROM transactions t WHERE t.deposit_appointment_id=a.id AND t.payment_type!=''),0)+COALESCE(json_extract(b.details,'$.booking_cash_adjustment_cents'),0) paid_cents
 FROM appointments a LEFT JOIN boarding_charges b ON b.appointment_id=a.id WHERE a.id=? AND ${authorizedStaff}`).bind(id,actor.id,actor.email).first();
 if(!source)return {status:'not_found'};
 const rows=extraTypes(source.extra_charges),existing=rows.find(r=>r.id===form.key||r.void_key===form.key);
 if(existing){const same=form.action==='add'?existing.id===form.key&&existing.type_id===form.type_id&&existing.amount_cents===form.amount_cents:existing.id===form.id&&existing.void_key===form.key;return {status:same?'saved':'conflict',replayed:same};}
 if(source.status!=='pending'||source.stay_id)return {status:'booking_closed'};
 if(source.cloud_revision!==form.revision||source.extra_charges!==(form.snapshot??null))return {status:'conflict'};
 const at=new Date().toISOString();
 if(form.action==='add'){
  const type=(await extraCatalog(db)).find(t=>t.id===form.type_id&&t.active);
  if(!type||!Number.isSafeInteger(form.amount_cents)||form.amount_cents<0||form.amount_cents>99999999||rows.filter(r=>!r.voided_at).length>=50||rows.length>=500)return {status:'invalid'};
  rows.push({id:form.key,type_id:type.id,name:type.name.trim(),amount_cents:form.amount_cents,created_at:at,created_by:actor.id});
 }else{const allocated=await db.prepare("SELECT 1 FROM rewards_receipt_allocations WHERE line_key=? AND amount_cents>0 LIMIT 1").bind('booking-extra:'+form.id).first();if(allocated)return {status:'payment_exceeds'};const row=rows.find(r=>r.id===form.id&&!r.voided_at);if(!row)return {status:'conflict'};row.voided_at=at;row.voided_by=actor.id;row.void_key=form.key;}
 const total=source.base_cents+rows.filter(r=>!r.voided_at).reduce((n,r)=>n+r.amount_cents,0);if(total<source.paid_cents)return {status:'payment_exceeds'};
 const serialized=JSON.stringify(rows);
 const result=await db.prepare(`INSERT INTO boarding_charges(appointment_id,details,extra_charges)
 SELECT a.id,'{}',? FROM appointments a LEFT JOIN boarding_charges b ON b.appointment_id=a.id
 WHERE a.id=? AND a.status='pending' AND a.stay_id IS NULL AND a.cloud_revision IS ? AND b.extra_charges IS ? AND ${authorizedStaff}
 AND ? >= COALESCE((SELECT SUM(ROUND(t.amount*100)) FROM transactions t WHERE t.deposit_appointment_id=a.id AND t.payment_type!=''),0)+COALESCE(json_extract(b.details,'$.booking_cash_adjustment_cents'),0)
 ON CONFLICT(appointment_id) DO UPDATE SET extra_charges=excluded.extra_charges`).bind(serialized,id,source.cloud_revision,source.extra_charges,...[actor.id,actor.email],total).run();
 return {status:result.meta.changes?'saved':'conflict'};
}
