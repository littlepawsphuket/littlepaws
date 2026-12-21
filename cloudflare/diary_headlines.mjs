// Editorial cover copy only: never assertions about a guest's health or activities.
export const diaryHeadlines=Object.freeze([
 {th:['วันพักเล็ก ๆ','ความทรงจำแสนอบอุ่น'],en:['A little stay.','A lovely memory.']},
 {th:['อีกหนึ่งบ้าน','อีกหลายความทรงจำ'],en:['Another little home.','More memories to keep.']},
 {th:['เรื่องราวของอุ้งเท้า','ที่เราอยากเก็บไว้'],en:['Little paw prints.','Stories worth keeping.']},
 {th:['ช่วงเวลาเล็ก ๆ','ที่มีความหมายเสมอ'],en:['Little moments.','Always meaningful.']},
 {th:['ไดอารี่ของน้อง','ส่งถึงครอบครัว'],en:['A little diary.','With love, to your family.']},
 {th:['ทุกวันมีเรื่องราว','ทุกอุ้งเท้ามีความหมาย'],en:['Every day, a story.','Every paw, a place.']},
 {th:['เก็บวันธรรมดา','ให้เป็นความทรงจำ'],en:['Ordinary little days.','Memories to treasure.']},
 {th:['เปิดอ่านทีละนิด','คิดถึงกันอีกหน่อย'],en:['A page at a time.','A little closer to home.']},
 {th:['บ้านเล็ก ๆ ของเรา','ไดอารี่เล่มโปรดของคุณ'],en:['Our little home.','Your favourite little diary.']},
 {th:['เรื่องราวระหว่างพัก','ความผูกพันระหว่างเรา'],en:['A chapter from a stay.','A bond beyond the days.']},
 {th:['อุ้งเท้าเล็ก ๆ','เติมเรื่องราวให้บ้าน'],en:['Little paws.','A home full of stories.']},
 {th:['บันทึกด้วยความใส่ใจ','เก็บไว้ด้วยความรัก'],en:['Noted with care.','Kept with love.']},
 {th:['ความคิดถึงจากบ้านนี้','ส่งถึงบ้านของคุณ'],en:['From our little home.','With love to yours.']},
 {th:['เปิดหน้าความทรงจำ','ของครอบครัวตัวน้อย'],en:['Open a little chapter.','Of your little family.']},
 {th:['ใกล้กันอีกนิด','ผ่านเรื่องราวของน้อง'],en:['A little closer.','Through your little one’s story.']},
 {th:['พักอยู่ที่บ้านเรา','อยู่ในใจครอบครัวเสมอ'],en:['Staying in our home.','Always in your heart.']},
 {th:['หนึ่งบทของการเข้าพัก','หลายเรื่องราวให้จดจำ'],en:['One little stay.','So many stories to keep.']},
 {th:['วันเวลาผ่านไป','ความทรงจำยังอยู่'],en:['Little days go by.','Lovely memories stay.']},
 {th:['บ้านหลังที่สอง','พื้นที่ของเรื่องราวดี ๆ'],en:['A home away from home.','A place for little stories.']},
 {th:['Little Paws, Big Love.','เรื่องราวเล็ก ๆ ของเรา'],en:['Little Paws, Big Love.','Our little story together.']}
]);
export function nextDiaryHeadline(previous,count,random=Math.random){
 const valid=previous?.version===1&&previous.count===count&&Array.isArray(previous.queue)&&previous.queue.every(n=>Number.isInteger(n)&&n>=0&&n<count)&&new Set(previous.queue).size===previous.queue.length;
 const last=valid?previous.last:null;let queue=valid?[...previous.queue]:[];
 if(!queue.length){queue=Array.from({length:count},(_,i)=>i);for(let i=count-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[queue[i],queue[j]]=[queue[j],queue[i]];}if(count>1&&queue[0]===last)[queue[0],queue[1]]=[queue[1],queue[0]];}
 const index=queue.shift();return {index,state:{version:1,count,queue,last:index}};
}
// Serialized into the existing private gallery script. Stores only copy IDs.
export function installDiaryHeadline(headlines,choose){
 const heading=document.querySelector('[data-diary-heading]');if(!heading||!headlines.length)return;
 const englishOnly=document.documentElement.lang==='en';
 const key='little-paws:diary-headlines:v1:'+(englishOnly?'en':'mixed');
 const count=englishOnly?headlines.length:headlines.length*2;
 const random=()=>{try{return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;}catch{return Math.random();}};
 function rotate(){let previous;try{previous=JSON.parse(localStorage.getItem(key)||'null');}catch{}
  const result=choose(previous,count,random);try{localStorage.setItem(key,JSON.stringify(result.state));}catch{}
  const lang=englishOnly||result.index>=headlines.length?'en':'th';
  const lines=headlines[result.index%headlines.length]?.[lang];if(!lines)return;
  heading.lang=lang;
  const first=document.createElement('span'),br=document.createElement('br'),second=document.createElement('em');first.textContent=lines[0];second.textContent=lines[1];heading.replaceChildren(first,br,second);heading.dataset.diaryIndex=String(result.index);
 }
 // Prevent duplicate picks when the same browser opens several tabs together.
 if(navigator.locks?.request)navigator.locks.request(key,rotate).catch(()=>rotate());else rotate();
}
