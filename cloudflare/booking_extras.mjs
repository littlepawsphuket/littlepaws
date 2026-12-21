import {authorizedStaff,stayBalance} from './stay_payments.mjs';
export function bookingExtrasSql(id='a.id') {return `(SELECT COALESCE(SUM(CAST(json_extract(x.value,'$.amount_cents') AS INTEGER)),0) FROM boarding_charges bx,json_each(bx.extra_charges) x WHERE bx.appointment_id=${id} AND json_extract(x.value,'$.voided_at') IS NULL)`;}
export function stayExtrasSql(id='s.id') {
 return `(${bookingExtrasSql(`(SELECT ax.id FROM appointments ax WHERE ax.stay_id=${id} LIMIT 1)`)} + ${directExtrasSql(id)})`;
}
export function directExtrasSql(id='s.id'){
 return `(SELECT COALESCE(SUM(CAST(json_extract(x.value,'$.amount_cents') AS INTEGER)),0)
  FROM boarding_charges bx,json_each(bx.extra_charges) x WHERE bx.stay_id=${id} AND json_extract(x.value,'$.voided_at') IS NULL)`;
}
export const stayChargeFields=`s.cloud_revision AS stay_revision,
  (SELECT extra_charges FROM boarding_charges WHERE stay_id=s.id) AS stay_extra_snapshot,
  (s.status='checked_in' AND s.cancelled_at IS NULL AND s.actual_checkout_at IS NULL AND s.payment_tracking=1) AS can_add_extra`;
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

// Keep the booking invoice intact. New charges belong to the active stay,
// including walk-ins with no appointment. Both screens use the stay snapshot.
export async function addStayExtra(db,id,form,actor){
 if(!Number.isSafeInteger(id)||id<1||form?.action!=='add'||typeof form.key!=='string'||!/^[a-f0-9]{32}$/.test(form.key)||
    !Number.isSafeInteger(form.amount_cents)||form.amount_cents<1||form.amount_cents>99999999)return {status:'invalid'};
 const current=await db.prepare(`SELECT s.status,s.cancelled_at,s.actual_checkout_at,s.payment_tracking,s.cloud_revision,b.extra_charges
   FROM stays s LEFT JOIN boarding_charges b ON b.stay_id=s.id WHERE s.id=? AND ${authorizedStaff}`).bind(id,actor.id,actor.email).first();
 if(!current)return {status:'not_found'};
 const rows=extraTypes(current.extra_charges);
 const prior=rows.find(x=>x.id===form.key);
 const custom=form.type_id===null;
 const name=typeof form.name==='string'?form.name.trim():'';
 if(prior){
  const same=prior.created_by===actor.id&&prior.amount_cents===form.amount_cents&&prior.type_id===form.type_id&&(!custom||prior.name===name);
  return same?{status:'saved',replayed:true}:{status:'conflict'};
 }
 if(current.status!=='checked_in'||current.cancelled_at||current.actual_checkout_at||current.payment_tracking!==1)return {status:'stay_closed'};
 if(current.cloud_revision!==form.revision||current.extra_charges!==form.snapshot)return {status:'conflict'};
 const type=custom?{id:null,name}:(await extraCatalog(db)).find(t=>t.id===form.type_id&&t.active);
 if(!type?.name?.trim()||type.name.length>100||rows.length>=50)return {status:'invalid'};
 rows.push({id:form.key,type_id:type.id,name:type.name.trim(),amount_cents:form.amount_cents,created_at:new Date().toISOString(),created_by:actor.id});
 const result=await db.prepare(`INSERT INTO boarding_charges(stay_id,details,extra_charges)
   SELECT s.id,'{}',? FROM stays s LEFT JOIN boarding_charges b ON b.stay_id=s.id
   WHERE s.id=? AND s.status='checked_in' AND s.cancelled_at IS NULL AND s.actual_checkout_at IS NULL
   AND s.payment_tracking=1 AND s.cloud_revision IS ? AND b.extra_charges IS ? AND ${authorizedStaff}
   ON CONFLICT(stay_id) DO UPDATE SET extra_charges=excluded.extra_charges`)
   .bind(JSON.stringify(rows),id,current.cloud_revision,current.extra_charges,actor.id,actor.email).run();
 return {status:result.meta.changes?'saved':'conflict'};
}

// Only correct rows added during this stay. Preserve the original booking and receipts.
export async function correctStayExtra(db,id,form,actor){
 const validKey=k=>typeof k==='string'&&/^[a-f0-9]{32}$/.test(k);
 const remove=form?.action==='void';
 const name=typeof form?.name==='string'?form.name.trim():'';
 if(!Number.isSafeInteger(id)||id<1||!validKey(form?.id)||!validKey(form.key)||
    (!remove&&(form.action!=='edit'||!name||name.length>100||!Number.isSafeInteger(form.amount_cents)||
      form.amount_cents<1||form.amount_cents>99999999)))return {status:'invalid'};
 const unallocated=`NOT EXISTS(SELECT 1 FROM rewards_receipt_allocations WHERE line_key=? AND amount_cents>0)`;
 const line='booking-extra:'+form.id;
 const current=await db.prepare(`SELECT s.cloud_revision,b.extra_charges,${stayBalance} due,${unallocated} unlocked
   FROM stays s JOIN boarding_charges b ON b.stay_id=s.id
   WHERE s.id=? AND s.status='checked_in' AND s.cancelled_at IS NULL AND s.actual_checkout_at IS NULL
   AND s.payment_tracking=1 AND ${authorizedStaff}`).bind(line,id,actor.id,actor.email).first();
 if(!current)return {status:'stay_closed'};
 const rows=extraTypes(current.extra_charges);
 const row=rows.find(x=>x.id===form.id);
 if(!row||row.voided_at||current.cloud_revision!==form.revision||current.extra_charges!==form.snapshot)return {status:'conflict'};
 const reduction=row.amount_cents-(remove?0:form.amount_cents);
 if(!current.unlocked||reduction>current.due)return {status:'payment_exceeds'};
 const at=new Date().toISOString();
 if(remove)Object.assign(row,{voided_at:at,voided_by:actor.id,void_key:form.key});
 else{
  const {history=[],...previous}=row;
  row.history=[...history,previous];
  if(name!==row.name)row.type_id=null;
  Object.assign(row,{name,amount_cents:form.amount_cents,edited_at:at,edited_by:actor.id,edit_key:form.key});
 }
 const result=await db.prepare(`UPDATE boarding_charges SET extra_charges=? WHERE stay_id=? AND extra_charges=?
   AND EXISTS(SELECT 1 FROM stays s WHERE s.id=? AND s.status='checked_in' AND s.payment_tracking=1
    AND s.cancelled_at IS NULL AND s.actual_checkout_at IS NULL AND s.cloud_revision IS ?
    AND ${stayBalance}>=? AND ${unallocated} AND ${authorizedStaff})`)
   .bind(JSON.stringify(rows),id,current.extra_charges,id,current.cloud_revision,reduction,line,actor.id,actor.email).run();
 return {status:result.meta.changes?'saved':'conflict'};
}
