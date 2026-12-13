import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {journalParts,journalModel} from './timeline_journal.mjs';
import {installTimelineDelight} from './timeline_delight_ui.mjs';
const events=[{id:1,recorded_at:'2026-12-01T09:00:00+07:00',activity_label:'Walk',note:'Exact garden note <script>secret()</script>',photos:'1,2'},{id:2,recorded_at:'2026-12-02T12:00:00+07:00',activity_label:'Meal',note:'Exact meal note',photos:'3'},{id:3,recorded_at:'2026-12-02T13:00:00+07:00',customer_visible:0,note:'HIDDEN NOTE',photos:'4'}];
const args={events,link:{name:'Mali <demo>',checkin:'2026-12-01',checkout:'2026-12-03',status:'completed'},route:'/updates/synthetic',favorites:[2],day:'2026-12-01'};
for(const lang of ['th','en']){
 const p=journalParts({...args,lang}),html=p.cover+p.story+p.end+p.manifest;
 for(const marker of ['journal-postcard','journal-favorites','journal-memorybook','data-journal-story-play','data-story-date="2026-12-01"','data-time="09:00"'])assert(html.includes(marker),marker);
 assert(!html.includes('HIDDEN NOTE'));assert(!html.includes('/photos/4'));assert(html.includes('Exact garden note &lt;script&gt;secret()&lt;/script&gt;'));assert(!html.includes('<script>secret()'));
 assert.equal((p.end.match(/data-journal-book-page/g)||[]).length,2);
 const active=journalParts({...args,link:{...args.link,status:'checked_in'},lang});assert(!active.end.includes('data-journal-book-page'));
 const empty=journalParts({...args,events:[],lang});assert(!empty.cover.includes('journal-postcard'));assert(!empty.end.includes('data-journal-book-page'));
}
assert.equal(journalModel(events,{favorites:[2]}).cover.id,'2');
new Script('('+installTimelineDelight.toString()+')();');
console.log('Timeline delight passed: exact scoped notes, chronological date metadata, postcard, favourite cover, completed-stay-only Memory Book, hidden event exclusion, escaping, empty state and self-contained UI syntax.');
