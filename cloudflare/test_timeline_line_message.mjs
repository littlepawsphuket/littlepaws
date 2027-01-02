import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {englishFunctions} from './ui_english_generated.mjs';

const source=await readFile(new URL('./staff_ui.mjs',import.meta.url),'utf8');
for(const [lang,src] of [['th',source],['en',englishFunctions.main]]){
  const start=src.indexOf('function timelineLineMessage(');
  const fn=src.slice(start,src.indexOf('function familyLink()',start));
  let copied,selection;
  const navigator={clipboard:{writeText:async text=>{copied=text}}};
  const node=()=>({
    append(...children){this.children=children},setAttribute(){},focus(){},select(){},
    setSelectionRange(a,b){selection=this.value.slice(a,b)}
  });
  const render=runInNewContext('('+fn+')',{navigator,node,document:{documentElement:{lang}}});
  for(const family of [false,true]){
    const link='https://example.org/'+(family?'family':'single');
    const names=family?['A','น้องB']:['A'];
    const [label,button]=render(names,link,family).children;
    await button.onclick();
    assert.equal(copied,label.children[0].value);
    assert.equal(copied.split('\n')[1],link);
    assert.ok(copied.includes(lang==='th'?'น้องA':'with A'));
    assert.equal(copied.includes(' & น้องB'),family);
    const clipboard=navigator.clipboard;
    navigator.clipboard=null;
    await button.onclick();
    assert.equal(selection,copied);
    navigator.clipboard=clipboard;
  }
}
