// Serialized into the staff pages. Only format display values, never form data.
export function createDisplayDate(lang) {
  const locale=lang==='en'?'en-GB':'th-TH';
  const options={day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Bangkok'};
  const day=new Intl.DateTimeFormat(locale,options);
  const stamp=new Intl.DateTimeFormat(locale,{...options,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const weekday=new Intl.DateTimeFormat(locale,{weekday:'long',timeZone:'Asia/Bangkok'});
  return (value,withWeekday=false)=>{
    if(!value)return '—';
    if(!/^\d{4}-\d{2}-\d{2}(?:$|[T ])/.test(value))return value;
    const date=new Date(value.length===10?value+'T00:00:00+07:00':value);
    if(!Number.isFinite(date.getTime()))return value;
    return (withWeekday?weekday.format(date)+' ':'')+(value.length===10?day:stamp).format(date);
  };
}
