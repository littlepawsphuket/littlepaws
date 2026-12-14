import {customerSiteRoute} from './customer_site.mjs';
import assert from 'node:assert/strict';
import {languageSwitch} from './language_switch.mjs';
import {timelineHeader} from './timeline_header.mjs';
import {familyPage} from './rewards/profile_page.mjs';
import {customerBookingPage} from './customer_booking_page.mjs';
import {bookingCustomerLoginPage} from './booking_customer_page.mjs';
import {staffGooglePage,staffGooglePrivacy} from './staff_google_pages.mjs';
import {rewardsPage} from './rewards/page.mjs';
import {stayPassPage} from './stay_pass/page.mjs';
import {staffHeader} from './staff_shell.mjs';
for(const lang of ['th','en']){
 const target=lang==='th'?'en':'th',token='x'.repeat(43),day='2026-12-14';
 const loginResponse=await customerSiteRoute(new Request(`https://example.test/login?lang=${lang}&next=booking`),{CUSTOMER_PASSWORD_LOGIN:'1',REWARDS_ENVIRONMENT:'production',REWARDS_ENABLED:'1',REWARDS_RELEASE:'v1.1-selected',REWARDS_PORTAL_PREVIEW:'1',DB:{prepare(){throw Error('No private reads expected');}}});
 const loginHtml=await loginResponse.text();
 assert(loginHtml.includes(`href="?lang=${target}&amp;next=booking"`),'Login retains booking destination');
 const pages=[
  ['timeline',timelineHeader({name:'Demo',route:'/updates/'+token,language:lang,day}),`/updates/${token}?day=${day}&amp;lang=${target}`],
  ['profile',await familyPage({path:'/family/'+token,language:lang,authenticated:true,back:'/updates/'+token}).text(),`/family/${token}?lang=${target}&amp;from=${token}`],
  ['booking',await customerBookingPage({path:'/family/'+token,authenticated:true,lang}).text(),`/family/${token}/booking?lang=${target}`],
  ['new family',await customerBookingPage({path:'/book/new',lang,publicRegistration:true}).text(),`/book/new?lang=${target}`],
  ['returning family',await bookingCustomerLoginPage(lang,'classic').text(),`/book/existing?lang=${target}`],
  ['staff privacy',await staffGooglePrivacy(lang).text(),`/auth/privacy?lang=${target}`],
  ['staff login',await staffGooglePage({lang}).text(),`/login?lang=${target}`],
  ['staff logout',await staffGooglePage({lang,logout:true}).text(),`/auth/logout?lang=${target}`],
  ['staff',staffHeader('classic',true,'Demo',lang),`/?lang=${target}`],
  ['Rewards',await rewardsPage({lang}).text(),`/rewards?lang=${target}`],
  ['Stay Pass',await stayPassPage({lang,catalog:{plans:[]}}).text(),`/stay-pass?lang=${target}`],
 ];
 for(const[name,html,href]of pages){const switches=[...html.matchAll(/<a\b[^>]*class="[^"]*lp-language[^>]*>[^<]*<\/a>/g)];assert.equal(switches.length,1,name);assert(switches[0][0].includes(`href="${href}"`),name+' preserves context');assert(switches[0][0].endsWith('>'+target.toUpperCase()+'</a>'),name);assert(switches[0][0].includes('aria-label='),name);for(const script of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new Function(script[1]);}
}
assert(!languageSwitch('th','/?lang=en&next="<bad>').includes('"<bad>'));
console.log('Language switches passed: TH/EN, single target control, private route/day/back context, booking paths, login/logout, Rewards/Stay Pass navigation and script parse.');
