import assert from 'node:assert/strict';
import {releases,releaseHistory} from './staff_releases.mjs';
import {staffFooter,installStaffNavigation} from './staff_shell.mjs';
const versions=releases.map(r=>r.version);
assert.deepEqual([...new Set(versions)].sort((a,b)=>b.localeCompare(a,'en',{numeric:true})),versions);
for(const entry of releases){
  assert.match(entry.version,/^\d+\.\d+\.\d+$/);
  const notes=[...entry.features||[],...entry.fixes||[]];
  assert.ok(notes.length);
  for(const [th,en] of notes)assert.ok(th.trim()&&en.trim());
}
const {webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await webkit.launch({executablePath:process.env.WEBKIT_BIN});
try{
  for(const lang of ['th','en']){
    const page=await browser.newPage({viewport:{width:375,height:680}});
    page.setDefaultTimeout(3000);
    assert.match(staffFooter(lang),/staff-history/);
    await page.setContent(releaseHistory(lang,versions[0]));
    await page.evaluate(installStaffNavigation);
    const button=page.locator('.staff-build-version'), dialog=page.getByRole('dialog');
    await button.click();
    assert.equal(await dialog.locator('section').count(),versions.length);
    assert.equal(await dialog.locator('small').innerText(),lang==='th'?'ปัจจุบัน':'Current');
    assert.ok((await dialog.innerText()).includes(lang==='th'?'แก้ไขปัญหา':'Fixes'));
    await dialog.getByRole('button').click();
    assert.equal(await dialog.count(),0);
    await button.click();
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
  }
}finally{await browser.close();}
console.log('Staff release history passed in Thai and English');
