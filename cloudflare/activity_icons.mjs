// Decorative, local SVGs: choose from the recorded type/title without extra requests.
const shapes={
 video:'<rect x="3" y="6" width="26" height="20" rx="5"/><path d="m13 11 8 5-8 5V11Z"/>',
 food:'<path d="M4 12h24l-3 12H7L4 12Z"/><path d="M8 27h16M11 8V5m5 3V3m5 5V5"/>',
 medicine:'<path d="m10 24 14-14a6 6 0 0 0-8-8L2 16a6 6 0 0 0 8 8Z" transform="translate(3 2)"/><path d="m11 12 9 9"/>',
 walk:'<ellipse cx="10" cy="8" rx="2.5" ry="3.5"/><ellipse cx="21" cy="8" rx="2.5" ry="3.5"/><ellipse cx="5" cy="15" rx="2.3" ry="3"/><ellipse cx="26" cy="15" rx="2.3" ry="3"/><path d="M8 25c0-4 4-10 8-10s8 6 8 10c0 5-5 2-8 2s-8 3-8-2Z"/>',
 play:'<circle cx="16" cy="16" r="12"/><path d="M7 8c9 2 15 8 17 17M25 7C15 9 9 15 7 25"/>',
 rest:'<path d="M25 20A12 12 0 0 1 12 4a12 12 0 1 0 13 16Z"/><path d="m23 3 1.5 3.5L28 8l-3.5 1.5L23 13l-1.5-3.5L18 8l3.5-1.5L23 3Z"/>',
 bath:'<path d="M4 16h24v4a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7v-4Zm3 11-1 3m19-3 1 3M7 15V6a3 3 0 0 1 6 0"/><path d="M11 8h5m4 0v2m5 1v2m-5 1v2"/>',
 water:'<path d="M16 3S6 15 6 21a10 10 0 0 0 20 0C26 15 16 3 16 3Z"/><path d="M11 21a5 5 0 0 0 5 5"/>',
 checkin:'<path d="m3 15 13-11 13 11M7 13v15h18V13M13 28v-9h6v9"/>',
 custom:'<rect x="4" y="7" width="24" height="22" rx="4"/><path d="M10 3v8m12-8v8M4 15h24m-17 7 3 3 7-7"/>'
};
export function activityType(event){
 const label=String(event.activity_label||'').toLowerCase();let type=event.kind;
 if(!Object.hasOwn(shapes,type)||type==='custom')type=[['food',/อาหาร|กินข้าว|มื้อ|meal|food|feed|breakfast|lunch|dinner/],['medicine',/ยา|medicin|medicat/],['walk',/เดิน|สวน|walk|garden/],['play',/เล่น|play|เกม/],['rest',/พัก|นอน|rest|sleep|nap/],['bath',/อาบ|แปรง|bath|groom|brush/],['water',/ดื่ม|น้ำ|water|drink/],['checkin',/เช็คอิน|เช็กอิน|กลับบ้าน|check.?in|check.?out|welcome|home/]].find(([,pattern])=>pattern.test(label))?.[0]||'custom';
 return type;
}
export function activityIcon(event){
 const type=activityType(event);
 return '<span class="journal-activity-icon" data-activity-icon="'+type+'" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">'+shapes[type]+'</svg></span>';
}
export function timelineFootprint(){const paw=shapes.walk;return '<span class="journal-paw-marker" aria-hidden="true"><svg viewBox="0 0 32 34" fill="currentColor" focusable="false"><g transform="scale(.58)">'+paw+'</g><g transform="translate(13 17) scale(.55)">'+paw+'</g></svg></span>';}
export const activityIconCss=`
.journal-paw-marker{display:none}
.journal-event-title{display:inline-flex;align-items:center;gap:8px;min-width:0;max-width:100%}.journal-event-title>span:last-child{overflow-wrap:anywhere}
.journal-activity-icon{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;flex:0 0 30px;border-radius:10px;background:var(--customer-soft);color:var(--customer-charcoal)}.journal-activity-icon svg{display:block;width:22px;height:22px}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline .journal-activity-icon{background:linear-gradient(135deg,var(--vip-gold-light),var(--vip-highlight));color:var(--vip-espresso);border:1px solid var(--vip-honey)}
`;
