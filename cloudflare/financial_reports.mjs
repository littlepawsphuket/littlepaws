import {bookingDepositedSql,quotePending} from './bookings.mjs';
import {bookingExtrasSql,extraTypes} from './booking_extras.mjs';
import {effectiveBoardingSql} from './pickup_schedule.mjs';
import {stayBalance} from './stay_payments.mjs';
import {refundValueSlice} from './stay_pass/rules.mjs';

export const financialNames={
  overview:['สรุปการเงินผู้บริหาร','Financial overview'],
  services:['มูลค่าบริการ','Service mix'],
  advances:['เงินล่วงหน้าและสิทธิ์คงเหลือ','Advances and remaining credits'],
  expenses:['วิเคราะห์รายจ่าย','Expense analysis'],
  forecast:['ประมาณการรับเงิน','Receipt forecast'],
  families:['มูลค่าลูกค้า','Customer value'],
  benefits:['ส่วนลดและสิทธิประโยชน์','Discounts and benefits'],
  closing:['สรุปยอดประจำวัน','Daily closing']
};

const sum=(rows,key)=>rows.reduce((total,row)=>total+(row[key]??0),0);
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
const shift=(day,n)=>new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10);
const ratio=(n,d)=>d>0?(100*n/d).toFixed(1)+'%':'—';
const amount="CAST(ROUND(t.amount*100) AS INTEGER)";
const cash="COALESCE(t.payment_method,'')!='advance' AND COALESCE(t.auto_stay,0)=0";
const pending="a.status='pending' AND a.stay_id IS NULL";
const departure="COALESCE(date(s.actual_checkout_at,'+7 hours'),s.checkout)";
const completed=`s.status='completed' AND s.cancelled_at IS NULL AND ${departure} BETWEEN ? AND ?`;
const serviceType="COALESCE(CASE WHEN json_valid(s.intake) THEN json_extract(s.intake,'$.service_type') END,'overnight')";
const upcoming=`SELECT a.id,a.booking_number,a.checkin,a.checkout,c.name,a.service_type,
  CASE WHEN NOT ${quotePending} THEN ROUND(a.agreed_total*100)+${bookingExtrasSql()} END total,
  ${bookingDepositedSql} paid FROM appointments a JOIN customers c ON c.id=a.customer_id WHERE ${pending}`;

// Use the same origin-lot rounding and reversal sign as Stay Pass reporting.
const creditValue=x=>(x.delta_units<0?1:-1)*refundValueSlice(x.origin_value_cents,x.issued_units,
      x.issued_units-Math.max(x.before_units,x.after_units),x.issued_units-Math.min(x.before_units,x.after_units));

function tally(map,key,value){
  map.set(key,(map.get(key)||0)+value);
}

export async function financialReport(db,r,{today,instant,filters},limit){
  const {start,end,name,lang}=r;
  const t=(th,en)=>lang==='en'?en:th;
  const columns=(...fields)=>{r.columns=fields.map(([th,en,type='text'])=>({label:t(th,en),type}));};
  const stat=(label,value,type='money',extra={})=>r.summary.push({label,value,type,...extra});
  const group=(label,items,type='money')=>r.groups.push({label,type,items:[...items]});
  const row=(values,type,id,tag)=>r.rows.push({values,link:type?{type,id}:null,tag});
  const query=(sql,...args)=>db.prepare(sql).bind(...args);
  const large={name,error:'report_too_large'};
  const batch=async (...statements)=>(await db.batch(statements)).map(result=>result.results);
  const range=days(start,end)+1;
  const previousEnd=shift(start,-1);
  const previousStart=start.endsWith('-01-01')&&end===start.slice(0,4)+'-12-31'
    ?previousEnd.slice(0,4)+'-01-01' : start.endsWith('-01')&&end.slice(0,7)===start.slice(0,7)&&shift(end,1).endsWith('-01')
    ?previousEnd.slice(0,7)+'-01':shift(start,-range);
  const comparison=t('เทียบกับ ','Compared with ')+previousStart+' – '+previousEnd;
  const family=['ครอบครัว','Family'],day=['วันที่','Date','date'],ref=['อ้างอิง','Reference'];
  const value=['มูลค่า','Value','money'],kind=['ประเภท','Type'];
  const service=key=>({overnight:t('ฝากค้างคืน','Overnight'),daycare:t('ฝากระหว่างวัน','Day care'),monthly:t('ฝากรายเดือน','Monthly')})[key]||key;
  const cashLabels={income:t('รับเงิน','Receipts'),expense:t('รายจ่าย','Expenses'),refund:t('คืนเงิน','Refunds')};
  const methods={cash:t('เงินสด','Cash'),transfer:t('เงินโอน','Transfer'),qr:'QR',card:t('บัตร','Card'),other:t('อื่น ๆ','Other')};
  const unknown=t('ไม่ระบุ','Unspecified');
  const cashNote=t('เฉพาะรายการรับจ่ายที่บันทึกโดยตรง ไม่รวมการตัดเงินฝากเดิมและยอดอัตโนมัติจากระบบเก่า','Recorded payments only. Stored credit applications and automatic legacy entries excluded.');
  if(['overview','closing','expenses'].includes(name)){
    const expenses=name==='expenses', overview=name==='overview';
    const detail=query(`SELECT t.id,t.occurred_on day,t.kind,t.category,t.description,t.payment_method,
      c.name,${amount} cents,COALESCE(t.receipt,'')!='' proof FROM transactions t LEFT JOIN customers c ON c.id=t.customer_id
      WHERE ${cash} AND t.occurred_on BETWEEN ? AND ? ${expenses?"AND t.kind='expense' AND (?='' OR t.category=?)":''}
      ORDER BY t.occurred_on DESC,t.id DESC LIMIT ?`,start,end,...(expenses?[filters.category,filters.category]:[]),limit+1);
    const statements=[detail];
    if(overview||expenses)statements.push(query(`SELECT t.kind,t.category,SUM(${amount}) cents FROM transactions t
      WHERE ${cash} AND t.occurred_on BETWEEN ? AND ? GROUP BY t.kind,t.category`,previousStart,previousEnd));
    if(overview)statements.push(query(`SELECT SUM(${stayBalance}) due FROM stays s
      WHERE s.payment_tracking=1 AND s.status IN ('completed','checked_in') AND s.cancelled_at IS NULL`),
      query(`SELECT SUM(CASE WHEN checkin>=? THEN total END) booked,
        SUM(CASE WHEN checkin>=? THEN paid END) paid,
        SUM(CASE WHEN checkin BETWEEN ? AND ? AND total IS NOT NULL THEN MAX(0,total-paid) ELSE 0 END) remaining
        FROM (${upcoming} AND (a.checkin>=? OR a.checkin BETWEEN ? AND ?))`,today,today,start,end,today,start,end));
    if(expenses)statements.push(query(`SELECT SUM(${amount}) income FROM transactions t WHERE ${cash}
      AND t.kind='income' AND t.occurred_on BETWEEN ? AND ?`,start,end),
      query(`SELECT SUM(MAX(1, julianday(MIN(?,COALESCE(date(s.actual_checkout_at,'+7 hours'),s.checkout)))-
        julianday(MAX(?,COALESCE(date(s.actual_checkin_at,'+7 hours'),s.checkin))))) dogdays
        FROM stays s JOIN stay_dogs sd ON sd.stay_id=s.id WHERE s.status='completed' AND s.cancelled_at IS NULL
        AND COALESCE(date(s.actual_checkin_at,'+7 hours'),s.checkin)<=? AND MAX(${departure},date(COALESCE(date(s.actual_checkin_at,'+7 hours'),s.checkin),'+1 day'))>?`,shift(end,1),start,end,start));
    const [data,prior,extra,other]=await batch(...statements);
    if(data.length>limit)return large;
    const totals={income:0,refund:0,expense:0},before={...totals};
    const trend=new Map(),categories=new Map(),oldCategories=new Map(),channels=new Map(),daily=new Map();
    const interval=range<=31?10:range<=1096?7:4;
    const period=d=>d.slice(0,interval);
    const zero=()=>[0,0,0];
    for(const x of prior||[]){
      if(expenses&&filters.category&&x.category!==filters.category)continue;
      before[x.kind]+=x.cents;
      if(x.kind==='expense')tally(oldCategories,x.category||unknown,x.cents);
    }
    columns(day,kind,['ช่องทาง','Method'],['หมวดหมู่','Category'],family,['รายละเอียด','Description'],['ยอดสุทธิ','Net','money'],['หลักฐาน','Attachment']);
    for(const x of data){
      const method=methods[x.payment_method]||x.payment_method||unknown;
      const net=x.kind==='income'?x.cents:-x.cents;
      totals[x.kind]+=x.cents;
      const key=period(x.day);
      if(!trend.has(key))trend.set(key,zero());
      const idx=['income','expense','refund'].indexOf(x.kind);
      trend.get(key)[idx]+=x.cents;
      if(x.kind==='expense')tally(categories,x.category||unknown,x.cents);
      if(!channels.has(method))channels.set(method,zero());
      channels.get(method)[idx]+=x.cents;
      tally(daily,x.day,net);
      row([x.day,cashLabels[x.kind],method,x.category,x.name,x.description,net,x.proof?t('มี','Yes'):t('ไม่มี','None')],'transaction',x.id,x.kind);
    }
    if(expenses){
      stat(cashLabels.expense,totals.expense,'money',{previous:before.expense});
      stat(t('เฉลี่ยต่อวัน','Daily average'),Math.round(totals.expense/range));
      stat(t('ต่อวันพักของสุนัข','Per dog-day'),other[0].dogdays?Math.round(totals.expense/other[0].dogdays):null);
      stat(t('เทียบยอดรับ','Share of receipts'),ratio(totals.expense,extra[0].income),'text');
      const keys=[...new Set([...categories.keys(),...oldCategories.keys()])].sort((a,b)=>(categories.get(b)||0)-(categories.get(a)||0));
      group(t('รายจ่ายตามหมวด','By category'),keys.map(k=>[k,categories.get(k)||0]));
      group(t('เพิ่มหรือลดจากรอบก่อน','Change from previous period'),keys.map(k=>[k,(categories.get(k)||0)-(oldCategories.get(k)||0)]));
      const rising=keys.filter(k=>oldCategories.get(k)>0 && categories.get(k)>=1.2*oldCategories.get(k));
      if(rising.length)group(t('เพิ่มขึ้นอย่างน้อย 20% จากรอบก่อน','Up at least 20% from previous period'),rising.map(k=>[k,ratio(categories.get(k)-oldCategories.get(k),oldCategories.get(k))]),'text');
      r.note=comparison+' · '+t('วันพักนับเฉพาะรอบที่จบแล้วในช่วงนี้ ขั้นต่ำหนึ่งวันต่อตัว เป็นค่าเฉลี่ยรายจ่ายรวม','Dog-days count completed stays overlapping this period, minimum one day per dog. Blended expenses only.');
    }else{
      const net=o=>o.income-o.expense-o.refund;
      for(const key of ['income','expense','refund','net'])stat(cashLabels[key]||t('เงินสุทธิ','Net cash'),
        key==='net'?net(totals):totals[key],'money',{tag:key,...(overview?{previous:key==='net'?net(before):before[key]}:{})});
      r.note=cashNote;
      if(overview){
        const remaining=other[0].remaining||0;
        stat(t('ยอดจองรอรับในช่วงนี้','Pending booking balance'),remaining);
        stat(t('รับแล้ว + ยอดจองรอรับ','Receipts + pending balance'),totals.income+remaining);
        stat(t('ยอดรวมก่อนหักค่าใช้จ่าย (หลังคืนเงิน)','Before expenses, after refunds'),totals.income+remaining-totals.refund);
        stat(t('สุทธิรวมยอดจอง','Projected net incl. bookings'),net(totals)+remaining,'money',{projectedNet:true});
        r.note+=' · '+comparison+' · '+t(
          'รวมเงินที่รับในช่วงนี้กับยอดที่ยังต้องรับจากการจองที่มีกำหนดเช็กอินในช่วงเดียวกัน เฉพาะรายการที่มีราคาและยังไม่เช็กอิน หักมัดจำแล้ว ยอดสุทธิรวมยอดจองหักรายจ่ายและเงินคืนในช่วงนี้ด้วย',
          'Receipts during this period plus unpaid balances on priced bookings still awaiting check-in with arrivals in the same period. Deposits are deducted from booking balances. Projected net also deducts expenses and refunds for the period.');
        group(t('สถานะล่าสุด ณ ','Current position at ')+today,[
          [t('ค้างชำระจากการเข้าพัก','Outstanding stays'),extra[0].due||0],
          [t('ยอดจองรอเข้าพักที่มีราคา','Priced upcoming bookings'),other[0].booked||0],
          [t('รับล่วงหน้าสำหรับการจองข้างต้น รวมการใช้เงินฝาก','Upcoming deposits incl. stored credit'),other[0].paid||0]]);
      }else{
        for(const [method,[income,expense,refund]] of channels)
          group(method,[[cashLabels.income,income],[cashLabels.expense,expense],[cashLabels.refund,refund],[t('สุทธิ','Net'),income-expense-refund]]);
        group(t('ยอดสุทธิรายวัน','Net by day'),daily);
        group(t('ตรวจสอบหลักฐาน','Attachment review'),[[t('รายการไม่มีไฟล์แนบ','Without attachment'),data.filter(x=>!x.proof).length]],'number');
        r.note+=' · '+t('ใช้ตรวจยอดก่อนปิดวัน ยังไม่มีการยืนยันยอด','For reconciliation only. No closing entry is posted.');
      }
    }
    if(trend.size){
      // Only dates with transactions are plotted. Never extrapolate missing records.
      const months=[...trend].reverse().map(([month,values])=>({month,values:expenses?[values[1]]:values}));
      r.chart={months,type:'money',series:expenses?[cashLabels.expense]:[cashLabels.income,cashLabels.expense,cashLabels.refund],
        label:interval===10?t('รายวันที่มีรายการ','Days with entries'):interval===7?t('แนวโน้มรายเดือน','Monthly trend'):t('แนวโน้มรายปี','Annual trend')};
    }
    if(overview||expenses)group(comparison,r.summary.filter(x=>x.previous!==undefined).map(x=>[x.label,x.previous]));
    return r;
  }

  if(name==='forecast'){
    const basis=filters.basis==='checkout'?'checkout':'checkin';
    const [data]=await batch(query(`${upcoming} AND a.${basis} BETWEEN ? AND ? ORDER BY a.${basis},a.id LIMIT ?`,start,end,limit+1));
    if(data.length>limit)return large;
    columns(ref,family,['เข้าพัก','Arrival','date'],['รับกลับ','Pickup','date'],['บริการ','Service'],['ยอดจอง','Booked','money'],['รับแล้ว','Paid','money'],['รอรับ','Remaining','money']);
    const calendar=new Map();
    let remaining=0;
    for(const b of data){
      const due=b.total==null?null:Math.max(0,b.total-b.paid);
      if(due!==null){remaining+=due;tally(calendar,b[basis],due);}
      row([b.booking_number,b.name,b.checkin,b.checkout,service(b.service_type),b.total,b.paid,due],'booking',b.id,b[basis]);
    }
    stat(t('ยอดจองมีราคา','Priced bookings'),sum(data,'total'));
    stat(t('รับแล้วทุกใบจอง','Paid on all bookings'),sum(data,'paid'));
    stat(t('คาดว่าจะรับเพิ่ม','Expected receipts'),remaining);
    stat(t('รอยืนยันราคา','Unpriced'),data.filter(b=>b.total==null).length,'number');
    r.calendar={basis,days:[...calendar]};
    group(basis==='checkout'?t('ยอดรอรับตามวันรับกลับ','Remaining by pickup'):t('ยอดรอรับตามวันเข้าพัก','Remaining by arrival'),calendar);
    r.note=t('เฉพาะการจองที่ยังไม่เช็กอิน ใช้วันที่เลือกเป็นประมาณการ ไม่รวมใบจองที่รอราคาในยอดคาดรับ','Pending check-ins only. Selected dates are estimates. Unpriced bookings are excluded from expected receipts.');
    return r;
  }

  if(name==='advances'){
    r.start=r.end=today;
    const [deposits,wallets,lots,refunds,expired]=await batch(
      query(`SELECT * FROM (${upcoming}) WHERE paid>0 ORDER BY checkin LIMIT ?`,limit+1),
      query(`SELECT c.id,c.name,w.balance_cents FROM customer_advance_accounts w JOIN customers c ON c.id=w.customer_id
        WHERE w.balance_cents>0 ORDER BY w.balance_cents DESC LIMIT ?`,limit+1),
      query(`SELECT p.id,p.pass_number,c.id owner,c.name,l.expires_at,l.origin_value_cents,l.issued_units,l.remaining_units,
        l.reserved_units,l.refund_held_units,date(l.expires_at,'+7 hours','-1 second') last_day
        FROM stay_pass_credit_lots l JOIN stay_passes p ON p.id=l.pass_id JOIN customers c ON c.id=p.customer_id
        WHERE l.remaining_units>0 AND p.status IN ('active','fully_used','refund_pending') AND l.expires_at>?
        ORDER BY l.expires_at,p.id,l.id LIMIT ?`,instant,limit+1),
      query(`SELECT status,SUM(amount_cents) cents FROM stay_pass_refunds WHERE status IN ('requested','approved') GROUP BY status`),
      query(`SELECT l.origin_value_cents,l.issued_units,t.before_units,t.after_units,t.delta_units
        FROM stay_pass_credit_transactions t JOIN stay_pass_credit_lots l ON l.id=t.lot_id
        LEFT JOIN stay_pass_credit_transactions orig ON orig.id=t.reversal_of
        WHERE COALESCE(orig.kind,t.kind)='expiration' AND t.recorded_at<=? LIMIT ?`,instant,limit+1));
    if(expired.length>limit)return large;
    if(deposits.length+wallets.length+lots.length>limit)return large;
    const deposit=t('มัดจำรอเข้าพัก','Pending deposits'),wallet=t('เงินฝากคงเหลือ','Stored credit');
    columns(family,kind,ref,['เข้าพัก / ใช้ได้ถึง','Arrival / valid through','date'],['วันคงเหลือ','Days','number'],['กันไว้ / รอคืน (วัน)','Reserved / held days','number'],value);
    for(const b of deposits)row([b.name,deposit,b.booking_number,b.checkin,null,null,b.paid],'booking',b.id,'deposit');
    for(const w of wallets)row([w.name,wallet,null,null,null,null,w.balance_cents],'customer',w.id,'wallet');
    let passes=0,expiring=0;
    for(const l of lots){
      const cents=refundValueSlice(l.origin_value_cents,l.issued_units,l.issued_units-l.remaining_units,l.issued_units);
      passes+=cents;
      if(days(today,l.last_day)<30)expiring+=cents;
      row([l.name,'Stay Pass',l.pass_number,l.last_day,l.remaining_units/4,(l.reserved_units+l.refund_held_units)/4,cents],'customer',l.owner,'pass');
    }
    stat(deposit,sum(deposits,'paid'),'money',{tag:'deposit'});
    stat(wallet,sum(wallets,'balance_cents'),'money',{tag:'wallet'});
    stat('Stay Pass',passes,'money',{tag:'pass'});
    stat(t('รวมมูลค่าคงเหลือ','Total remaining'),sum(deposits,'paid')+sum(wallets,'balance_cents')+passes);
    group(t('รวมอยู่ในยอด Stay Pass แล้ว','Included in Stay Pass'),[[t('หมดอายุใน 30 วัน','Expiring within 30 days'),expiring]]);
    group(t('ติดตามแยก ไม่บวกเข้ายอดรวม','Tracked separately, not added to balances'),[
      [t('รออนุมัติคืนเงิน','Requested refunds'),refunds.find(x=>x.status==='requested')?.cents||0],
      [t('อนุมัติรอจ่าย','Approved, not paid'),refunds.find(x=>x.status==='approved')?.cents||0],
      [t('หมดอายุโดยไม่ได้ใช้สะสม','Cumulative unused expirations'),expired.reduce((n,x)=>n+creditValue(x),0)]
    ]);
    r.note=t('ยอดปัจจุบัน รวมโควตาที่กันไว้และรอคืนตามมูลค่าต้นทาง ไม่ใช่ยอดคืนเงินที่อนุมัติ','Live balances include reserved and refund-held credit at original value. Refunds are not implied.');
    return r;
  }

  if(name==='families'){
    const [data]=await batch(query(`WITH payments AS (
      SELECT t.customer_id,MAX(occurred_on BETWEEN ? AND ?) has_activity,SUM(CASE WHEN kind='income' THEN ${amount} ELSE -${amount} END) lifetime,
        SUM(CASE WHEN occurred_on BETWEEN ? AND ? THEN CASE WHEN kind='income' THEN ${amount} ELSE -${amount} END ELSE 0 END) net
      FROM transactions t WHERE ${cash} AND kind IN ('income','refund') GROUP BY t.customer_id
    ), visits AS (
      SELECT customer_id,MIN(checkin) first_day,MAX(${departure}) last_day,
        SUM(CASE WHEN checkin BETWEEN ? AND ? THEN 1 ELSE 0 END) visits FROM stays s
        WHERE s.status='completed' AND s.cancelled_at IS NULL GROUP BY customer_id
    )
    SELECT c.id,c.name,(c.archived=0 AND v.last_day IS NOT NULL AND NOT EXISTS(
      SELECT 1 FROM stays y WHERE y.customer_id=c.id AND y.status='checked_in' AND y.cancelled_at IS NULL)) inactive,
      p.has_activity,COALESCE(v.visits,0) visits,v.first_day,v.last_day,COALESCE(p.net,0) net,
      MAX(0,COALESCE(p.lifetime,0)-COALESCE(w.balance_cents,0)) lifetime,
      EXISTS(SELECT 1 FROM rewards_memberships m WHERE m.customer_id=c.id AND m.tier='vip' AND m.vip_starts_at<=? AND m.vip_expires_at>?) vip
    FROM customers c LEFT JOIN payments p ON p.customer_id=c.id LEFT JOIN visits v ON v.customer_id=c.id
    LEFT JOIN customer_advance_accounts w ON w.customer_id=c.id
    WHERE p.has_activity=1 OR v.visits>0 OR (c.archived=0 AND v.last_day IS NOT NULL AND v.last_day<=?
      AND NOT EXISTS(SELECT 1 FROM stays x WHERE x.customer_id=c.id AND x.status='checked_in' AND x.cancelled_at IS NULL))
    ORDER BY net DESC,lifetime DESC,c.id LIMIT ?`,start,end,start,end,start,end,instant,instant,shift(today,-30),limit+1));
    if(data.length>limit)return large;
    const active=data.filter(x=>x.has_activity||x.visits),net=sum(active,'net');
    const cohorts=new Map(),tiers=new Map();
    columns(family,['ระดับปัจจุบัน','Tier today'],['กลุ่ม','Cohort'],['รอบพัก','Visits','number'],['พักล่าสุดถึง','Last checkout','date'],['รับสุทธิ','Net receipts','money'],['สะสมถึงปัจจุบัน','Lifetime spend','money']);
    for(const x of data){
      const cohort=!x.first_day||x.first_day>end?t('ยังไม่จบรอบในช่วงนี้','No completed stay by end'):x.first_day>=start?t('ใหม่','New'):t('เคยเข้าพัก','Returning');
      const tier=x.vip?'VIP':t('ทั่วไป','Non-VIP');
      if(x.has_activity||x.visits){tally(cohorts,cohort,x.net);tally(tiers,tier,x.net);}
      row([x.name,tier,cohort,x.visits,x.last_day,x.net,x.lifetime],'customer',x.id);
    }
    stat(t('รับสุทธิจากครอบครัว','Net receipts'),net);
    stat(t('ครอบครัวในช่วง','Active families'),active.length,'number');
    stat(t('เฉลี่ยต่อครอบครัว','Average per family'),active.length?Math.round(net/active.length):null);
    stat(t('รอบพักที่เสร็จสิ้น','Completed stays'),sum(active,'visits'),'number');
    group(t('รับสุทธิตามกลุ่ม','Receipts by cohort'),cohorts);
    group(t('รับสุทธิตามระดับปัจจุบัน','Receipts by current tier'),tiers);
    group(t('10 อันดับยอดรับสุทธิ','Top 10 net receipts'),active.filter(x=>x.net>0).slice(0,10).map(x=>[x.name,x.net]));
    group(t('10 ครอบครัวที่มาพักบ่อย','Top 10 by visits'),active.filter(x=>x.visits).sort((a,b)=>b.visits-a.visits).slice(0,10).map(x=>[x.name,x.visits]),'number');
    for(const n of [30,60,90]){
      const list=data.filter(x=>x.inactive&&days(x.last_day,today)>=n).sort((a,b)=>b.lifetime-a.lifetime);
      if(list.length)group(t('ยอดสะสมสูงสุดที่ห่างไปอย่างน้อย ','Highest lifetime spend absent ≥ ')+n+t(' วัน',' days'),list.slice(0,10).map(x=>[x.name,x.lifetime]));
    }
    r.note=t('รับสุทธิตามวันรับและคืนเงิน นับรอบตามวันเข้าพักครั้งแรกของแต่ละรอบที่จบแล้ว ยอดสะสมหักเงินฝากคงเหลือ รวมรายชื่อที่ห่างไปจากวันนี้เพื่อการติดตาม','Net cash by transaction date. Completed visits by arrival. Lifetime spend excludes unused stored credit. Inactive families are also listed as of today.');
    return r;
  }

  if(name==='services'){
    const [stays,credits]=await batch(
      query(`SELECT s.id,s.stay_number,c.name,${departure} day,${serviceType} service,
        ${effectiveBoardingSql} agreed,
        MAX(1,julianday(${departure})-julianday(COALESCE(date(s.actual_checkin_at,'+7 hours'),s.checkin))) duration,
        (SELECT COUNT(*) FROM stay_dogs WHERE stay_id=s.id) dogs,
        (SELECT group_concat(DISTINCT COALESCE(d.size,'?')) FROM stay_dogs sd JOIN dogs d ON d.id=sd.dog_id WHERE sd.stay_id=s.id) sizes,
        json_extract(b.details,'$.fee_cents') fee,
        (SELECT bx.extra_charges FROM appointments a JOIN boarding_charges bx ON bx.appointment_id=a.id WHERE a.stay_id=s.id LIMIT 1) extras, (SELECT extra_charges FROM boarding_charges WHERE stay_id=s.id) stay_extras
        FROM stays s JOIN customers c ON c.id=s.customer_id LEFT JOIN boarding_charges b ON b.stay_id=s.id
        WHERE ${completed} AND (?='' OR ${serviceType}=?) ORDER BY day DESC,s.id DESC LIMIT ?`,start,end,filters.service,filters.service,limit+1),
      query(`SELECT s.id,l.origin_value_cents,l.issued_units,t.before_units,t.after_units,t.delta_units
        FROM stay_pass_credit_transactions t JOIN stay_pass_credit_lots l ON l.id=t.lot_id
        JOIN stay_pass_operations o ON o.id=t.operation_id LEFT JOIN stay_pass_credit_transactions orig ON orig.id=t.reversal_of
        LEFT JOIN appointments a ON a.id=t.booking_id JOIN stays s ON s.id=COALESCE(t.stay_id,orig.stay_id,a.stay_id)
        WHERE ${completed} AND (?='' OR ${serviceType}=?) AND
        (COALESCE(orig.kind,t.kind) IN ('stay_consumption','daycare_consumption') OR
          (COALESCE(orig.kind,t.kind)='credit_restoration' AND o.kind IN ('checkout_reconciliation','stay_shortening')))
        LIMIT ?`,start,end,filters.service,filters.service,limit+1));
    if(stays.length>limit||credits.length>limit)return large;
    const byStay=new Map(),types=new Map(),sizes=new Map(),week=new Map(),extras=new Map();
    for(const x of credits)tally(byStay,x.id,creditValue(x));
    columns(ref,day,family,['บริการ','Service'],['ขนาด','Size'],['ค่าบริการสุทธิ','Net charge','money'],['บริการเสริม','Extras','money'],['Stay Pass','Stay Pass','money'],value);
    let total=0,dogdays=0,fees=0;
    for(const x of stays){
      const other=[...extraTypes(x.extras),...extraTypes(x.stay_extras)].filter(e=>!e.voided_at);
      for(const e of other)tally(extras,e.name||unknown,e.amount_cents);
      const add=sum(other,'amount_cents'),pass=byStay.get(x.id)||0,price=x.agreed+add+pass;
      const size=x.sizes?.includes(',')?t('หลายขนาด','Mixed'):({small:'S',medium:'M',large:'L',xl:'XL'})[x.sizes]||unknown;
      total+=price;fees+=x.fee||0;
      dogdays+=x.dogs*x.duration;
      tally(types,service(x.service),x.agreed);
      tally(sizes,size,price);
      tally(week,new Date(x.day+'T00:00:00Z').toLocaleDateString(lang==='en'?'en-GB':'th-TH',{weekday:'long',timeZone:'UTC'}),price);
      row([x.stay_number,x.day,x.name,service(x.service),size,x.agreed,add,pass,price],'stay',x.id);
    }
    const passTotal=[...byStay.values()].reduce((a,b)=>a+b,0);
    stat(t('มูลค่ารวม','Service value'),total);
    stat(t('เฉลี่ยต่อรอบ','Per stay'),stays.length?Math.round(total/stays.length):null);
    stat(t('เฉลี่ยต่อวันต่อตัว','Per dog-day'),dogdays?Math.round(total/dogdays):null);
    stat(t('ใช้ Stay Pass','Pass redeemed'),passTotal);
    types.set('Stay Pass',passTotal);
    types.set(t('บริการเสริม','Extras'),[...extras.values()].reduce((a,b)=>a+b,0));
    group(t('สัดส่วนบริการ','Service mix'),[...types].map(([k,v])=>[k+' · '+ratio(v,total),v]));
    group(t('ตามขนาดสุนัข','By dog size'),sizes);
    group(t('ตามวันรับกลับ','By checkout weekday'),[...week].sort((a,b)=>b[1]-a[1]));
    group(t('รายการที่รวมไว้แล้ว','Already included'),[[t('รับล่าช้าตามใบราคา','Late pickup on price sheet'),fees],...extras]);
    r.note=t('ตามวันรับกลับของรอบที่จบแล้ว รวมค่าบริการสุทธิและมูลค่าโควตาที่ใช้ ไม่รวมยอดขายบัตร นับวันตามช่วงเข้าพัก ขั้นต่ำหนึ่งวันต่อตัว','Completed stays by checkout. Includes net charges and redeemed credit value, excluding pass sales. Minimum one day per dog.');
    return r;
  }

  if(name==='benefits'){
    const [stays,passes,gifts]=await batch(
      query(`SELECT s.id,s.stay_number,c.name,${departure} day,s.discount_cents,${effectiveBoardingSql} agreed,
        (SELECT SUM(discount_cents) FROM coupon_uses WHERE stay_id=s.id) coupon,
        (SELECT json_extract(r.snapshot,'$.vip_discount_applied') FROM rewards_service_agreements r
          WHERE r.direct_stay_id=s.id OR r.booking_id IN (SELECT id FROM appointments WHERE stay_id=s.id)
          ORDER BY r.rowid DESC LIMIT 1) vip,
        json_extract(b.details,'$.rewards_redemption.free_value_cents') free
        FROM stays s JOIN customers c ON c.id=s.customer_id LEFT JOIN boarding_charges b ON b.stay_id=s.id
        WHERE ${completed} ORDER BY day DESC LIMIT ?`,start,end,limit+1),
      query(`SELECT p.customer_id id,p.pass_number,c.name,date(p.purchase_at,'+7 hours') day,
        json_extract(p.snapshot,'$.regular_cents') regular,json_extract(p.snapshot,'$.paid_cents') paid
        FROM stay_passes p JOIN customers c ON c.id=p.customer_id
        WHERE date(p.purchase_at,'+7 hours') BETWEEN ? AND ? AND p.status NOT IN ('pending_payment','cancelled','refunded')
        AND EXISTS(SELECT 1 FROM stay_pass_payment_links l WHERE l.pass_id=p.id AND l.purpose='sale') LIMIT ?`,start,end,limit+1),
      query(`SELECT c.id,c.name,d.name pet,date(g.delivered_at,'+7 hours') day,g.actual_cost_cents cost
        FROM rewards_birthday_gifts g JOIN dogs d ON d.id=g.dog_id JOIN customers c ON c.id=d.customer_id
        WHERE date(g.delivered_at,'+7 hours') BETWEEN ? AND ? LIMIT ?`,start,end,limit+1));
    if([stays,passes,gifts].some(list=>list.length>limit))return large;
    columns(day,family,ref,kind,['ส่วนลด','Discount','money'],['มูลค่าสิทธิ์','Reward value','money'],['ต้นทุนจริง','Actual cost','money']);
    const totals=new Map();
    let discount=0,free=0,base=0;
    for(const s of stays){
      const coupon=s.coupon||0,vip=s.vip?Math.max(0,(s.discount_cents||0)-coupon):0;
      base+=s.agreed+coupon+vip+(s.free||0);
      for(const [label,d,f] of [[t('คูปอง','Coupon'),coupon,0],['VIP',vip,0],['Paws Points',0,s.free||0]]){
        if(!d&&!f)continue;
        row([s.day,s.name,s.stay_number,label,d,f,null],'stay',s.id);
        discount+=d;free+=f;tally(totals,label,d+f);
      }
    }
    for(const p of passes){
      if(!p.regular||!p.paid)continue;
      base+=p.regular;
      const d=Math.max(0,p.regular-p.paid);
      if(d){discount+=d;tally(totals,'Stay Pass',d);row([p.day,p.name,p.pass_number,'Stay Pass',d,null,null],'customer',p.id);}
    }
    for(const g of gifts)row([g.day,g.name,g.pet,t('ของขวัญวันเกิด','Birthday gift'),null,null,g.cost],'customer',g.id);
    if(r.rows.length>limit)return large;
    r.rows.sort((a,b)=>b.values[0].localeCompare(a.values[0]));
    stat(t('ส่วนลดรวม','Discounts'),discount);
    stat(t('มูลค่าคืนฟรี','Free nights'),free);
    stat(t('ค่าของขวัญที่บันทึก','Recorded gift costs'),sum(gifts,'cost'));
    stat(t('สัดส่วนลดและคืนฟรี','Discount and free share'),ratio(discount+free,base),'text');
    group(t('มูลค่าแยกตามสิทธิ์','Value by benefit'),totals);
    r.note=t('อิงวันรับกลับ วันขายบัตร และวันส่งของขวัญ สัดส่วนเทียบยอดสุทธิที่บวกส่วนลดที่ระบุได้และคืนฟรีกลับ รวมราคาปกติของบัตรที่ขาย ไม่รวมค่าของขวัญและค่าล่าช้าที่ไม่มีบันทึกยกเว้น','By checkout, pass sale and gift delivery. Share uses net charges plus identified discounts and free value, plus regular pass prices. Excludes gifts and undocumented waivers.');
    return r;
  }
}
