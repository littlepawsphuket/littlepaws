import assert from 'node:assert/strict';import{diaryHeadlines,nextDiaryHeadline,installDiaryHeadline}from'./diary_headlines.mjs';
assert.equal(diaryHeadlines.length,20);for(const lang of ['th','en']){assert.equal(new Set(diaryHeadlines.map(h=>h[lang].join(' '))).size,20);for(const h of diaryHeadlines)assert(h[lang].length===2&&h[lang].every(s=>typeof s==='string'&&s.trim()&&!/[<>]/.test(s)));}
let seed=42;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);let state,last;
for(let cycle=0;cycle<100;cycle++){const seen=new Set();for(let i=0;i<20;i++){const result=nextDiaryHeadline(state,20,rng);assert(!seen.has(result.index));if(i===0&&last!==undefined)assert.notEqual(result.index,last);seen.add(result.index);state=JSON.parse(JSON.stringify(result.state));last=result.index;}assert.equal(seen.size,20);}
for(const invalid of [null,{}, {version:1,count:20,queue:[1,1]}, {version:1,count:20,queue:[-1]}, {version:1,count:999,queue:[1]}])assert(Number.isInteger(nextDiaryHeadline(invalid,20,rng).index));
for(const lang of ['th','en']){let children;globalThis.document={documentElement:{lang},querySelector:()=>({replaceChildren(...nodes){children=nodes;},dataset:{}}),createElement:tag=>({tag,textContent:''})};globalThis.localStorage={getItem(){throw Error('storage blocked');},setItem(){throw Error('storage blocked');}};Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});installDiaryHeadline(diaryHeadlines,nextDiaryHeadline);assert.equal(children.length,3);assert(children[0].textContent);assert(children[2].textContent);}
// Alternate menu languages in one browser to exercise independent shuffle queues.
const storage=new Map();
globalThis.localStorage={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)};
const seen={th:new Set(),en:new Set()};
for(let i=0;i<40;i++){
 for(const lang of ['th','en']){
  if(lang==='en' && i>=20)continue;
  const heading={dataset:{},replaceChildren(...nodes){this.nodes=nodes;}};
  document.documentElement.lang=lang;
  document.querySelector=()=>heading;
  installDiaryHeadline(diaryHeadlines,nextDiaryHeadline);
  const [first,br,second]=heading.nodes;
  assert.equal(br.tag,'br');
  if(lang==='en')assert.equal(heading.lang,'en');
  const pair=diaryHeadlines.findIndex(h=>h[heading.lang][0]===first.textContent&&h[heading.lang][1]===second.textContent);
  assert.notEqual(pair,-1);
  seen[lang].add(heading.lang+pair);
 }
}
assert.equal(seen.th.size,40);
assert.equal(seen.en.size,20);
console.log('Diary headlines passed with 40 mixed choices in Thai, 20 English-only choices in English, paired lines and independent queues.');
