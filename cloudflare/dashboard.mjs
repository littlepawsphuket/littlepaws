import {bookingExtrasSql,stayExtrasSql} from './booking_extras.mjs';
import {effectiveBoardingSql,arrivalDaySql,arrivalTimeSql,pickupDaySql,pickupTimeSql} from './pickup_schedule.mjs';
import {stayBalance,stayCashAdjustment} from './stay_payments.mjs';
import {bookingDepositedSql,quotePending,bookingForecast,bookingForecastMonths} from './bookings.mjs';
import {dashboardFinance} from "./dashboard_finance.mjs";
import {validDogPhotoKey} from "./timeline.mjs";

export async function dashboardOverview(db,from,to,showFinance=true) {
  const finance = showFinance ? await dashboardFinance(db,from,to) : {};
  if (!finance) return null;
  const start = showFinance ? from+"-01" : null;
  let end=null;
  if(showFinance){
    const limit = new Date(to+"-01T00:00:00Z");
    limit.setUTCMonth(limit.getUTCMonth()+1);
    end=limit.toISOString().slice(0,10);
  }
  const contact = "COALESCE(NULLIF(TRIM(COALESCE(c.owner_phone,'') || ' / ' || COALESCE(c.line_id,''),' /'),''),c.contact)";
  const [overview,forecast,forecastMonths,vipCustomers]=await Promise.all([
    overviewRows(db,start,end,contact),showFinance && bookingForecast(db),showFinance && bookingForecastMonths(db),activeVipCustomers(db)
  ]);
  const [current,upcoming,categories,statistics,recent,balances]=overview;
  function overviewRows(db,start,end,contact){
   return db.batch([
    db.prepare(`SELECT s.id AS stay_id,d.id AS dog_id,d.name AS dog,c.id AS customer_id,c.name AS owner,${contact} AS contact,
         ${arrivalDaySql} AS arrival_day,${arrivalTimeSql} AS arrival_time,
         ${pickupDaySql} AS checkout,dp.object_key,${pickupTimeSql} AS pickup_time,
        MAX(0,CAST(julianday(${pickupDaySql})-julianday(date('now','+7 hours')) AS INTEGER)) AS days_left,
        (SELECT COUNT(*) FROM care_events e WHERE e.stay_id=s.id AND e.dog_id=d.id
          AND substr(e.recorded_at,1,10)=date('now','+7 hours')) AS care_count,
        (SELECT json_object('time',substr(e.recorded_at,12,5),'label',e.activity_label,'kind',e.kind,'note',e.note)
          FROM care_events e WHERE e.stay_id=s.id AND e.dog_id=d.id AND substr(e.recorded_at,1,10)=date('now','+7 hours')
          ORDER BY e.recorded_at DESC,e.id DESC LIMIT 1) AS latest_care
      FROM stays s JOIN customers c ON c.id=s.customer_id JOIN stay_dogs sd ON sd.stay_id=s.id
      JOIN dogs d ON d.id=sd.dog_id LEFT JOIN dog_photos dp ON dp.dog_id=d.id
      WHERE s.status='checked_in' AND s.cancelled_at IS NULL
        AND COALESCE(substr(s.actual_checkin_at,1,10),s.checkin)<=date('now','+7 hours')
      ORDER BY ${pickupDaySql},d.name,d.id`).bind(),
    db.prepare(`SELECT * FROM (
      SELECT a.id,'booking' AS source,a.customer_id,a.checkin,a.checkout,a.charged_nights,a.service_type,
        json_extract(bc.details,'$.checkin_time') AS checkin_time,json_extract(bc.details,'$.checkout_time') AS checkout_time,
        CASE WHEN NOT ${quotePending} THEN ROUND(a.agreed_total*100)+${bookingExtrasSql()} END AS total_cents,
        ${bookingDepositedSql} AS paid_cents,
        (SELECT COUNT(*) FROM appointment_dogs WHERE appointment_id=a.id) AS booking_dog_count,
        d.id AS dog_id,d.name AS dog,c.name AS owner,${contact} AS contact,dp.object_key,
        CAST(julianday(a.checkin)-julianday(date('now','+7 hours')) AS INTEGER) AS days_until
      FROM appointments a JOIN customers c ON c.id=a.customer_id
      LEFT JOIN boarding_charges bc ON bc.appointment_id=a.id
      JOIN appointment_dogs ad ON ad.appointment_id=a.id JOIN dogs d ON d.id=ad.dog_id
      LEFT JOIN dog_photos dp ON dp.dog_id=d.id WHERE a.status='pending' AND a.stay_id IS NULL
      UNION ALL
      SELECT s.id,'stay',s.customer_id,s.checkin,${pickupDaySql},s.charged_nights,
        json_extract(CASE WHEN json_valid(s.intake) THEN s.intake ELSE '{}' END,'$.service_type'),
        COALESCE(json_extract(bc.details,'$.checkin_time'),json_extract(CASE WHEN json_valid(s.intake) THEN s.intake ELSE '{}' END,'$.arrival_time')),
        COALESCE(${pickupTimeSql},json_extract(bc.details,'$.checkout_time')),
        ROUND(s.agreed_total*100)+${stayExtrasSql()},
        COALESCE((SELECT SUM(ROUND(t.amount*100)) FROM transactions t WHERE t.stay_id=s.id AND t.payment_type!=''),0)+${stayCashAdjustment},
        (SELECT COUNT(*) FROM stay_dogs WHERE stay_id=s.id),
        d.id,d.name,c.name,${contact},dp.object_key,
        CAST(julianday(s.checkin)-julianday(date('now','+7 hours')) AS INTEGER)
      FROM stays s JOIN customers c ON c.id=s.customer_id JOIN stay_dogs sd ON sd.stay_id=s.id
      LEFT JOIN boarding_charges bc ON bc.stay_id=s.id
      JOIN dogs d ON d.id=sd.dog_id LEFT JOIN dog_photos dp ON dp.dog_id=d.id
      WHERE s.status='booked' AND s.cancelled_at IS NULL
    ) ORDER BY checkin, time(checkin_time) ASC NULLS LAST, owner, source, id, dog, dog_id`).bind(),
    ...(showFinance ? [db.prepare(`SELECT category,SUM(CAST(ROUND(amount*100) AS INTEGER)) AS cents FROM transactions
      WHERE kind='expense' AND occurred_on>=? AND occurred_on<? GROUP BY category ORDER BY cents DESC,category`).bind(start,end),
    db.prepare(`SELECT
      COUNT(*) AS stays,COALESCE(SUM(s.charged_nights),0) AS nights,
      COALESCE(SUM((SELECT COUNT(*) FROM stay_dogs sd WHERE sd.stay_id=s.id)),0) AS dogs FROM stays s
      WHERE s.status IN ('checked_in','completed') AND s.cancelled_at IS NULL
        AND ${arrivalDaySql}>=?
        AND ${arrivalDaySql}<?`).bind(start,end),
    db.prepare(`SELECT t.id,t.occurred_on,t.kind,t.description,ROUND(t.amount*100) AS amount_cents,c.name AS customer
      FROM transactions t LEFT JOIN customers c ON c.id=t.customer_id
      WHERE COALESCE(t.payment_method,'')!='advance' AND occurred_on>=? AND occurred_on<? ORDER BY occurred_on DESC,t.id DESC LIMIT 10`).bind(start,end),
    db.prepare(`WITH unpaid AS MATERIALIZED (
      SELECT s.id, ${arrivalDaySql} AS arrival, ${effectiveBoardingSql} AS boarding_cents,
        ${stayBalance} AS outstanding_cents
      FROM stays s WHERE s.payment_tracking=1 AND s.status IN ('checked_in','completed')
        AND s.cancelled_at IS NULL AND ${arrivalDaySql} < ?
        AND (${arrivalDaySql} >= ? OR (date('now','+7 hours') >= ? AND date('now','+7 hours') < ?))
    )
    SELECT u.*, (SELECT group_concat(d.name, ', ') FROM stay_dogs sd JOIN dogs d ON d.id=sd.dog_id WHERE sd.stay_id=u.id) AS dogs,
      (SELECT json_group_array(json_object('name',json_extract(x.value,'$.name'),'cents',json_extract(x.value,'$.amount_cents')))
       FROM boarding_charges b,json_each(b.extra_charges) x
       WHERE (b.stay_id=u.id OR b.appointment_id=(SELECT a.id FROM appointments a WHERE a.stay_id=u.id LIMIT 1))
         AND json_extract(x.value,'$.voided_at') IS NULL) AS extras
    FROM unpaid u WHERE outstanding_cents>0 ORDER BY arrival,id`).bind(end,start,start,end)] : []),
  ]);
  }
  async function activeVipCustomers(db){
  const hasRewards=!!await db.prepare("SELECT name FROM sqlite_master WHERE name='rewards_memberships'").first();
  return new Set((hasRewards?await db.prepare("SELECT customer_id FROM rewards_memberships WHERE tier='vip' AND julianday(vip_starts_at)<=julianday('now') AND julianday(vip_expires_at)>julianday('now')").all():{results:[]}).results.map(m=>m.customer_id));
  }
  const withPhoto = ({object_key,...dog}) => ({...dog,is_vip:vipCustomers.has(dog.customer_id),has_photo:validDogPhotoKey(object_key,dog.dog_id)});
  const boarding={current:current.results.map((row) => ({...withPhoto(row),latest_care:row.latest_care ? JSON.parse(row.latest_care) : null})),
    upcoming:upcoming.results.map(withPhoto)};
  if(!showFinance){
    for(const dog of boarding.upcoming){delete dog.total_cents;delete dog.paid_cents;}
    return {...boarding,amounts_hidden:true};
  }
  const pending_cents=forecastMonths.reduce((sum,row)=>
    row.month>=from && row.month<=to ? sum+row.balance_cents : sum,0);
  const stats=statistics.results[0];
  const unpaid=balances.results.map(row=>({...row,extras:JSON.parse(row.extras||'[]'),carried:row.arrival<start}));
  const outstanding_cents=unpaid.reduce((sum,row)=>sum+row.outstanding_cents,0);
  const carried_cents=unpaid.reduce((sum,row)=>sum+(row.carried?row.outstanding_cents:0),0);
  const gross_cents=finance.received_cents+pending_cents+outstanding_cents;
  return {...finance,pending_cents,gross_cents,forecast,forecast_months:forecastMonths,...boarding,categories:categories.results,stats,unpaid,carried_cents,outstanding_cents,recent:recent.results};
}
