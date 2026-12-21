import {bookingExtrasSql} from './booking_extras.mjs';
import {bookingDepositedSql} from './bookings.mjs';
import {stayCardDogs,customerCardDogs} from "./card_dogs.mjs";
import {stayBalance, authorizedStaff} from "./stay_payments.mjs";

// Allowlisted directory options; all user values remain bound SQL parameters.
export function customerDirectoryOptions(params) {
 const allowed={segment:['all','vip','current','upcoming','pass','advance'],membership:['all','member','vip','vip_expiring'],recency:['all','visited','never','30','60','90'],size:['all','small','medium','large','xl'],sort:['latest','spend_desc','spend_asc','visits_desc','days_desc','oldest_visit','newest','name']},out={};
 for(const [key,values] of Object.entries(allowed)){const v=params.get(key)||values[0];if(!values.includes(v))throw Error('invalid_customer_filter');out[key]=v;}
 out.due=params.get('due')==='1';if(params.has('due')&&!['','0','1'].includes(params.get('due')))throw Error('invalid_customer_filter');
 for(const k of ['min','max']){const v=params.get(k)||'';if(v&&!/^\d{1,9}(\.\d{1,2})?$/.test(v))throw Error('invalid_customer_filter');out[k]=v===''?null:Math.round(Number(v)*100);}if(out.min!==null&&out.max!==null&&out.min>out.max)throw Error('invalid_customer_filter');return out;
}
export async function searchCustomers(db, after, search, page=null, options=null) {
 const o=options||customerDirectoryOptions(new URLSearchParams()),legacy=page===null&&!options;
 const tables=new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN('rewards_memberships','stay_passes','stay_pass_credit_lots','customer_advance_accounts')").all()).results.map(r=>r.name));
 const vip=tables.has('rewards_memberships')?`EXISTS(SELECT 1 FROM rewards_memberships m WHERE m.customer_id=c.id AND m.tier='vip' AND julianday(m.vip_starts_at)<=julianday('now') AND julianday(m.vip_expires_at)>julianday('now'))`:'0';
 const vipSoon=tables.has('rewards_memberships')?`(${vip} AND EXISTS(SELECT 1 FROM rewards_memberships m WHERE m.customer_id=c.id AND julianday(m.vip_expires_at)<=julianday('now','+30 days')))`:'0';
 const wallet=tables.has('customer_advance_accounts')?`COALESCE((SELECT balance_cents FROM customer_advance_accounts WHERE customer_id=c.id),0)`:'0';
 const pass=tables.has('stay_passes')&&tables.has('stay_pass_credit_lots')?`EXISTS(SELECT 1 FROM stay_passes p JOIN stay_pass_credit_lots l ON l.pass_id=p.id WHERE p.customer_id=c.id AND p.status IN('active','fully_used') AND julianday(p.expires_at)>julianday('now') AND julianday(l.expires_at)>julianday('now') AND l.remaining_units-l.reserved_units-l.refund_held_units>0)`:'0';
 const base=`WITH directory AS (SELECT c.id,c.name,c.owner_phone,c.registered_at,${customerCardDogs} dog_photos,
 (SELECT COUNT(*) FROM dogs d WHERE d.customer_id=c.id AND d.archived=0) dog_count,
 ${vip} is_vip,${vipSoon} vip_expiring,${wallet} advance_cents,${pass} has_pass,
 EXISTS(SELECT 1 FROM stays s WHERE s.customer_id=c.id AND s.status='checked_in' AND s.cancelled_at IS NULL) is_current,
 EXISTS(SELECT 1 FROM appointments a WHERE a.customer_id=c.id AND a.status='pending' AND a.stay_id IS NULL AND a.checkout>=date('now','+7 hours')) has_upcoming,
 (SELECT MAX(s.checkin) FROM stays s WHERE s.customer_id=c.id AND s.status IN('checked_in','completed') AND s.cancelled_at IS NULL AND s.checkin<=date('now','+7 hours')) last_stay,
 (SELECT COUNT(*) FROM stays s WHERE s.customer_id=c.id AND s.status='completed' AND s.cancelled_at IS NULL) completed_stays,
 (SELECT COALESCE(SUM(CASE WHEN json_valid(s.intake) AND json_extract(s.intake,'$.service_type')='monthly' THEN MAX(0,julianday(s.checkout)-julianday(s.checkin)) ELSE s.charged_nights END),0) FROM stays s WHERE s.customer_id=c.id AND s.status='completed' AND s.cancelled_at IS NULL) completed_days,
 (SELECT COALESCE(SUM(CASE WHEN t.kind='income' THEN CAST(ROUND(t.amount*100) AS INTEGER) WHEN t.kind='refund' THEN -CAST(ROUND(t.amount*100) AS INTEGER) ELSE 0 END),0) FROM transactions t WHERE t.customer_id=c.id AND t.auto_stay=0 AND COALESCE(t.payment_method,'')!='advance') net_paid_cents,
 MAX(0,(SELECT COALESCE(SUM(CASE WHEN t.kind='income' THEN ROUND(t.amount*100) WHEN t.kind='refund' THEN -ROUND(t.amount*100) ELSE 0 END),0) FROM transactions t WHERE t.customer_id=c.id AND t.auto_stay=0 AND COALESCE(t.payment_method,'')!='advance')-${wallet}) spend_cents,
 ((SELECT COALESCE(SUM(${stayBalance}),0) FROM stays s WHERE s.customer_id=c.id AND s.payment_tracking=1 AND s.cancelled_at IS NULL AND s.status IN('checked_in','completed'))+(SELECT COALESCE(SUM(MAX(0,ROUND(a.agreed_total*100)+${bookingExtrasSql()}-${bookingDepositedSql})),0) FROM appointments a WHERE a.customer_id=c.id AND a.status='pending' AND a.stay_id IS NULL)) due_cents
 FROM customers c WHERE c.archived=0 AND (?='' OR instr(lower(c.name),?)>0 OR instr(c.owner_phone,?)>0 OR EXISTS(SELECT 1 FROM dogs d WHERE d.customer_id=c.id AND d.archived=0 AND instr(lower(d.name),?)>0)))`;
 const where=[],args=[search,search,search,search];
 const segments={vip:'is_vip=1',current:'is_current=1',upcoming:'has_upcoming=1',pass:'has_pass=1',advance:'advance_cents>0'};if(segments[o.segment])where.push(segments[o.segment]);
 if(o.membership==='member')where.push('is_vip=0');if(o.membership==='vip')where.push('is_vip=1');if(o.membership==='vip_expiring')where.push('vip_expiring=1');
 if(o.recency==='never')where.push('last_stay IS NULL');if(o.recency==='visited')where.push('last_stay IS NOT NULL');if(['30','60','90'].includes(o.recency)){where.push("last_stay IS NOT NULL AND is_current=0 AND julianday(date('now','+7 hours'))-julianday(last_stay)>=?");args.push(Number(o.recency));}
 if(o.due)where.push('due_cents>0');if(o.size!=='all'){where.push('EXISTS(SELECT 1 FROM dogs d WHERE d.customer_id=directory.id AND d.archived=0 AND d.size=?)');args.push(o.size);}
 if(o.min!==null){where.push('spend_cents>=?');args.push(o.min);}if(o.max!==null){where.push('spend_cents<=?');args.push(o.max);}
 const filter=where.length?' WHERE '+where.join(' AND '):'',order={latest:'last_stay IS NULL,last_stay DESC,id DESC',spend_desc:'spend_cents DESC,id DESC',spend_asc:'spend_cents ASC,id DESC',visits_desc:'completed_stays DESC,id DESC',days_desc:'completed_days DESC,id DESC',oldest_visit:'last_stay IS NULL,last_stay ASC,id DESC',newest:"COALESCE(registered_at,'') DESC,id DESC",name:'name COLLATE NOCASE,id'}[o.sort];
 const requested=page||1;
 const pageQuery=n=>db.prepare(base+' SELECT * FROM directory'+filter+(legacy?(filter?' AND':' WHERE')+' id>?':'')+
  ' ORDER BY '+(legacy?'id':order)+' LIMIT 26'+(legacy?'':' OFFSET ?')).bind(...args,legacy?after:(n-1)*25);
 const [count,firstPage,statistics]=await db.batch([
  db.prepare(base+' SELECT COUNT(*) total FROM directory'+filter).bind(...args),
  pageQuery(requested),
  db.prepare(`SELECT (SELECT COUNT(*) FROM customers WHERE archived=0) customers,(SELECT COUNT(*) FROM dogs d JOIN customers c ON c.id=d.customer_id WHERE d.archived=0 AND c.archived=0) dogs,(SELECT COUNT(*) FROM customers c WHERE c.archived=0 AND ${vip}) vip`)
 ]);
 const total=count.results[0].total,currentPage=Math.min(requested,Math.max(1,Math.ceil(total/25)));
 // Filters can shrink the result while someone is on a later page.
 const records=total && !legacy && currentPage!==requested ? await pageQuery(currentPage).all() : firstPage;
 const customers=records.results.slice(0,25);return {customers,nextAfter:records.results.length>25?customers.at(-1).id:null,page:currentPage,pageSize:25,total,totalPages:Math.max(1,Math.ceil(total/25)),stats:statistics.results[0]};
}

// Booking selectors do not need financial summaries, history or rewards.
export async function bookingOwners(db,search) {
  const {results}=await db.prepare(`SELECT c.id,c.name FROM customers c
    WHERE c.archived=0 AND (?='' OR instr(lower(c.name),?)>0 OR instr(c.owner_phone,?)>0
      OR EXISTS(SELECT 1 FROM dogs d WHERE d.customer_id=c.id AND d.archived=0 AND instr(lower(d.name),?)>0))
    ORDER BY c.id LIMIT 25`).bind(search,search,search,search).all();
  return {customers:results};
}

function activeDogs(db,id) {
  return db.prepare(`SELECT d.id,d.name,d.size,d.note,d.profile,p.dog_id IS NOT NULL AS has_photo
      FROM dogs d LEFT JOIN dog_photos p ON p.dog_id=d.id
      WHERE d.customer_id=? AND d.archived=0 ORDER BY d.name,d.id`).bind(id);
}

export async function bookingDogs(db,id) {
  const [record,pets]=await db.batch([
    db.prepare(`SELECT id,owner_phone,line_id,emergency_address FROM customers WHERE id=? AND archived=0`).bind(id),
    activeDogs(db,id)
  ]);
  const customer=record.results[0];
  return customer ? {customer,dogs:pets.results} : null;
}

export async function customerDetails(db, id, offset) {
  const [record, pets, history] = await db.batch([
    db.prepare(`SELECT id,name,owner_phone,line_id,emergency_address,note
      FROM customers WHERE id=? AND archived=0`).bind(id),
    activeDogs(db,id),
    db.prepare(`SELECT s.id,s.stay_number,s.checkin,s.checkout,s.status,${stayCardDogs} AS dog_photos,
      (SELECT group_concat(d.name, ', ') FROM stay_dogs sd JOIN dogs d ON d.id=sd.dog_id
        WHERE sd.stay_id=s.id) AS dogs,
      CASE WHEN s.payment_tracking=1 THEN ${stayBalance} ELSE 0 END AS due_cents
      FROM stays s WHERE s.customer_id=? AND s.status!='cancelled' AND s.cancelled_at IS NULL
      ORDER BY s.checkin DESC,s.id DESC LIMIT 26 OFFSET ?`).bind(id, offset),
  ]);
  const customer = record.results[0];
  if (!customer) return null;
  const stays = history.results.slice(0, 25);
  return {customer, dogs:pets.results, stays, nextOffset:history.results.length > stays.length ? offset + stays.length : null};
}

const fieldLimits = {name:120, owner_phone:50, line_id:120, emergency_address:500, note:800};

export async function saveCustomer(db, id, form, actor) {
  const fields = [];
  for (const [field, limit] of Object.entries(fieldLimits)) {
    const value = form[field];
    if (typeof value !== "string" || value.length > limit || value.includes("\0")) return {status:"invalid"};
    fields.push(value.trim());
  }
  if (!fields[0]) return {status:"invalid"};
  const identity = [actor.id, actor.email];
  if (id !== null) {
    const {meta} = await db.prepare(`UPDATE customers SET name=?,owner_phone=?,line_id=?,emergency_address=?,note=?
      WHERE id=? AND archived=0 AND ${authorizedStaff}`).bind(...fields, id, ...identity).run();
    return meta.changes === 1 ? {status:"saved", id} : {status:"not_found"};
  }
  const key = form.key;
  if (typeof key !== "string" || !/^[a-f0-9]{32}$/.test(key)) return {status:"invalid"};
  const registered = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().replace("Z", "+07:00");
  const [insert, lookup] = await db.batch([
    db.prepare(`INSERT INTO customers(name,owner_phone,line_id,emergency_address,note,registered_at,cloud_create_key)
      SELECT ?,?,?,?,?,?,? WHERE ${authorizedStaff}
      ON CONFLICT (cloud_create_key) DO NOTHING`)
      .bind(...fields, registered, key, ...identity),
    db.prepare(`SELECT id FROM customers WHERE cloud_create_key=? AND archived=0 AND ${authorizedStaff}`)
      .bind(key, ...identity),
  ]);
  const row = lookup.results[0];
  if (!row) return {status:"not_found"};
  return {status:insert.meta.changes === 1 ? "created" : "saved", id:row.id};
}

// Keep foreign-key references and historic receipts usable after removing a customer from the directory.
export async function archiveCustomer(db, id, actor) {
  const {meta} = await db.prepare(`UPDATE customers SET archived=1
    WHERE id=? AND ${authorizedStaff}`).bind(id, actor.id, actor.email).run();
  return {status:meta.changes === 1 ? "archived" : "not_found"};
}
