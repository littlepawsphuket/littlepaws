import {selectReceiptPayment} from './stay_receipt.mjs';
import {bookingAmendment} from './stay_pass/effective_booking.mjs';
import {staffWordmark} from './staff_build.mjs';
import {storedUiAssetBytes} from './ui_asset_storage.mjs';
import {bookingDetails} from "./bookings.mjs";
import {staySummary} from "./stay_summary.mjs";
import {validDogPhotoKey} from "./timeline.mjs";
import {selectedTheme} from "./system_settings.mjs";
import {uiAssets} from "./ui_assets.mjs";

function base64(bytes) {
  let text = "";
  for (let start=0; start<bytes.length; start+=16384) {
    text += String.fromCharCode(...bytes.subarray(start,start+16384));
  }
  return btoa(text);
}

async function inlineAsset(media,key,type,limit) {
  if (!media) return null;
  const object = await media.get(key);
  if (!object || (object.size !== undefined && object.size > limit)) {
    if (object?.body?.cancel) await object.body.cancel();
    return null;
  }
  const bytes = new Uint8Array(await new Response(object.body).arrayBuffer());
  return bytes.length <= limit ? "data:"+type+";base64,"+base64(bytes) : null;
}

export async function documentAssets(env,{includeMascot=true}={}) {
  const theme = await selectedTheme(env.DB);
  let budget = 5 * 1024 * 1024;
  async function asset(key,type,limit) {
    if (budget < 64) return null;
    let value = key === "brand/little-paws-logo.png" ? null : await inlineAsset(env.MEDIA,key,type,Math.min(limit,Math.floor((budget-64)*3/4)));
    const embedded = (typeof LITTLE_PAWS_EMBED_UI_ASSETS==='undefined'||LITTLE_PAWS_EMBED_UI_ASSETS) && key.startsWith("brand/") ? uiAssets[key.slice(6)] : null;
    const bundled = key === "brand/little-paws-logo.png" ? staffWordmark || embedded : embedded;
    if (!value && bundled && bundled[1].length*3/4<=limit && bundled[1].length+64<=budget) {
      value = "data:"+type+";base64,"+bundled[1];
    }
    if(!value && typeof LITTLE_PAWS_EMBED_UI_ASSETS!=='undefined'&&!LITTLE_PAWS_EMBED_UI_ASSETS && key.startsWith('brand/')){
      const stored=await storedUiAssetBytes(key.slice(6),env);
      if(stored&&stored.bytes.length<=limit&&stored.bytes.length*4/3+64<=budget)value='data:'+type+';base64,'+base64(stored.bytes);
    }
    if (value) budget -= value.length;
    return value;
  }
  const font = await asset("brand/sukhumvit-set.woff2","font/woff2",512*1024);
  const logo = await asset("brand/little-paws-logo.png","image/png",512*1024);
  const mascot = includeMascot ? await asset("brand/"+(theme === "classic" ? "balen-gucci-relax" : "mascot-"+theme)+".webp","image/webp",768*1024) : null;
  return {theme,font,logo,mascot,asset};
}

export async function documentData(env, kind, id, paymentId, format, lang) {
  const receipt=kind==='receipt';
  if(receipt)kind='stay';
  const db = env.DB;
  const record = kind === "stay" ? await staySummary(db,id) : await bookingDetails(db,id);
  if (!record) return null;
  const receiptPayment=receipt?selectReceiptPayment(record,paymentId):null;
  if(receipt&&!receiptPayment)return null;
  try{
    const pass=await db.prepare(`SELECT l.booking_id,p.pass_number,s.snapshot FROM stay_pass_booking_links l JOIN stay_passes p ON p.id=l.pass_id JOIN stay_pass_booking_settlements s ON s.id=l.hold_operation_id
     WHERE l.booking_id=${kind==='stay'?'(SELECT booking_id FROM stay_pass_checkin_commits WHERE stay_id=?)':'?'}`).bind(id).first();
    if(pass){const amendment=kind==='booking'?await bookingAmendment(db,pass.booking_id):null;const snap=JSON.parse(amendment?.remaining_snapshot||pass.snapshot);record.stay_pass=kind!=='deposit'&&record.pricing?.stay_pass ? record.pricing.stay_pass : {pass_number:pass.pass_number,pass_usage:snap.pass_usage,credit_units:snap.settlement.covered_units,cancellation_cash_fees_cents:snap.cancellation_cash_fees_cents||0,settlement:snap.settlement};}
  }catch(error){if(!/no such table.*stay_pass_/i.test(String(error)))throw error;}
  let deposit;
  if (kind === "deposit") {
    deposit = record.payments.find((payment) => payment.id === paymentId && payment.payment_type === "deposit");
    if (!deposit) return null;
  }
  const compactDeposit=receipt||kind==="deposit" && format==="png";
  const dogIds = compactDeposit ? [] : record.dogs.map((dog) => dog.id);
  const [photos,stayExtras] = await db.batch([
    db.prepare(`SELECT dog_id,object_key FROM dog_photos WHERE dog_id IN (SELECT value FROM json_each(?))`)
      .bind(JSON.stringify(dogIds)),
    db.prepare(`SELECT c.owner_phone,c.line_id,
      (SELECT ${lang === "en" ? "COALESCE(terms_en,terms)" : "terms"} FROM stay_consents WHERE stay_id=s.id ORDER BY id DESC LIMIT 1) AS terms
      FROM stays s JOIN customers c ON c.id=s.customer_id WHERE s.id=?`).bind(kind === "stay" ? id : null),
  ]);
  const {theme,font,logo,mascot,asset} = await documentAssets(env,{includeMascot:!compactDeposit&&!(kind==='booking'&&format==='png')});
  const extras = stayExtras.results[0] || {};
  const photoMap = new Map(photos.results.map((row) => [row.dog_id,row.object_key]));
  const dogs = [];
  for (const dog of record.dogs) {
    const key = photoMap.get(dog.id);
    dogs.push({...dog,image:validDogPhotoKey(key,dog.id) ? await asset(key,"image/jpeg",512*1024) : null});
  }
  const qr = !receipt && kind === "stay" && record.status !== "cancelled" && record.due_cents > 0 ? await asset("payment/payment-qr.jpg","image/jpeg",512*1024) : null;
  function parse(value,fallback) {
    try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
  }
  return {
    ...record, receiptPayment, kind, format, lang, theme, dogs, logo, mascot, font, qr, deposit,
    terms:format === "pdf" ? parse(extras.terms,null) : null, refunds:kind==='deposit'?[]:record.refunds || [],
    contact:record.contact || [extras.owner_phone,extras.line_id].filter(Boolean).join(" / "),
  };
}
