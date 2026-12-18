// Serialized into the staff page. A lost response is not proof that a post failed.
export async function deliverCareBatch({recipients,copied,source,key,signal,report,en,sendMs=45000,checkMs=8000}){
 const text=(th,english)=>en?english:th;
 const id=r=>r.stay_id+':'+r.dog_id;
 const queue=recipients.filter(r=>!copied.has(id(r)));
 const active=new Map(),issues=new Map();
 const count=()=>text('ยืนยันแล้วรอบนี้ ','Confirmed this time ')+(1+copied.size)+' / '+(1+recipients.length);
 function update(){report([count(),...active.values()].join(' · '));}
 async function request(r,action,ms){
  const controller=new AbortController(),abort=()=>controller.abort();
  signal.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,ms);
  try{
   const response=await fetch('/api/stays/'+r.stay_id+'/dogs/'+r.dog_id+'/timeline',{
    method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
    body:JSON.stringify({action,key,source})
   });
   if(response.status===401||response.status===403)return 'access';
   if(response.status===409)return 'conflict';
   if(!response.ok)return 'unknown';
   const result=await response.json();
   return result.status==='saved'?'saved':result.status==='pending'?'pending':'unknown';
  }catch{return 'unknown';}
  finally{clearTimeout(timer);signal.removeEventListener('abort',abort);}
 }
 async function worker(){
  while(queue.length&&!signal.aborted){
   const r=queue.shift();
   active.set(r,text('กำลังส่งให้ ','Sending to ')+r.dog_name);update();
   let result=await request(r,'copy-event',sendMs);
   if(result==='unknown'&&!signal.aborted){
    active.set(r,text('กำลังตรวจผลของ ','Checking ')+r.dog_name);update();
    result=await request(r,'copy-status',checkMs);
   }
   active.delete(r);
   if(signal.aborted)return;
   if(result==='saved')copied.add(id(r));
   else issues.set(r,result);
   update();
  }
 }
 await Promise.all([worker(),worker()]);
 if(signal.aborted)return false;
 if(!issues.size)return true;
 const labels={
  access:text('กรุณาตรวจสิทธิ์หรือเข้าสู่ระบบใหม่','Check access or sign in again'),
  conflict:text('กรุณาตรวจสถานะการเข้าพักและกิจกรรมต้นทาง','Check the stay and original activity'),
  pending:text('ยังไม่พบรายการรอบนี้','Not yet recorded this time'),
  unknown:text('ยังยืนยันไม่ได้','Not confirmed')
 };
 const lines=[count()];
 for(const [code,label] of Object.entries(labels)){
  const names=recipients.filter(r=>issues.get(r)===code).map(r=>r.dog_name);
  if(names.length)lines.push(label+' · '+names.join(', '));
 }
 lines.push(text('ตรวจไทม์ไลน์ก่อนลองส่งเฉพาะรายการที่ค้าง ไม่ต้องสร้างกิจกรรมใหม่','Check the timelines before retrying pending posts. Do not create a new activity.'));
 report(lines.join('\n'));
 return false;
}
