export function backupScreen({node,results,message,storedArchive,back}) {
  function render(){
    const panel=Object.assign(node('article'),{className:'card backup-workspace'}),save=Object.assign(node('button','ดาวน์โหลดข้อมูลและไฟล์ทั้งหมด'),{type:'button'});
    const status=node('p');status.setAttribute('role','status');
    panel.append(node('h2','สำรองข้อมูล Cloudflare'),node('p','ไฟล์ ZIP รวมข้อมูล รูปน้อง วิดีโอ กิจกรรม ลายเซ็น และ QR ชำระเงิน เก็บไฟล์ไว้ในที่ส่วนตัว เพราะมีข้อมูลลูกค้าและข้อมูลผู้ใช้'),save,status);
    const manual=node('a','คู่มือสำรองและกู้คืน');manual.href='/api/manual/backup.html';manual.target='_blank';manual.rel='noopener';panel.append(manual);
    const previous=Object.assign(node('button','กลับไปตั้งค่า'),{type:'button'});previous.onclick=back;panel.append(previous);
    save.onclick=async()=>{
      save.disabled=true;message.textContent='';const files={},manifest=[];let total=0;
      try{
        status.textContent='กำลังเตรียมสำเนาฐานข้อมูล…';
        const reply=await fetch('/api/backup/snapshot',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
        if(!reply.ok)throw Error(reply.status===413?'ข้อมูลมากเกินขนาดสำรองผ่านเว็บ กรุณาใช้คู่มือ Cloudflare':'เตรียมสำเนาข้อมูลไม่สำเร็จ');
        const snapshot=await reply.json();
        const keys=[...snapshot.required_media,...snapshot.optional_media];
        for(let index=0;index<keys.length;index++){
          const key=keys[index];status.textContent='กำลังสำรองไฟล์ '+(index+1)+' / '+keys.length;
          const response=await fetch('/api/backup/media?'+new URLSearchParams({key}));
          if(response.status===404 && snapshot.optional_media.includes(key))continue;
          if(!response.ok)throw Error('ไฟล์เปลี่ยนระหว่างสำรอง กรุณากดสำรองใหม่');
          const bytes=new Uint8Array(await response.arrayBuffer());total+=bytes.length;
          if(total>64*1024*1024)throw Error('ไฟล์แนบรวมเกิน 64 MB กรุณาใช้ขั้นตอนสำรองขนาดใหญ่ในคู่มือ รวมถึงไฟล์วิดีโอ');
          const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
          files['objects/'+key]=bytes;manifest.push({key,bytes:bytes.length,sha256:[...digest].map(v=>v.toString(16).padStart(2,'0')).join('')});
        }
        files['snapshot.json']=JSON.stringify(snapshot,null,2);
        files['objects.json']=JSON.stringify(manifest,null,2);
        const blob=storedArchive(files),url=URL.createObjectURL(blob),link=node('a');
        link.href=url;link.download='little-paws-cloud-'+new Date().toISOString().replaceAll(':','-')+'.zip';
        document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
        status.textContent='เตรียมไฟล์สำรองแล้ว · '+manifest.length+' ไฟล์ กรุณาตรวจไฟล์ในโฟลเดอร์ดาวน์โหลด';
      }catch(error){status.textContent=error.message || 'สำรองไม่สำเร็จ กรุณาลองใหม่';}finally{save.disabled=false;}
    };
    const optimize=node('button','ปรับวิดีโอเก่าเป็น 720p'),summary=node('p','เก็บต้นฉบับไว้ เปิดหน้านี้ค้างไว้จนเสร็จ ใช้ Wi-Fi และคอมพิวเตอร์เพื่อประหยัดข้อมูล');
    optimize.type='button';summary.setAttribute('role','status');panel.append(node('hr'),optimize,summary);
    optimize.onclick=async()=>{
      optimize.disabled=true;
      const path='/api/backup/optimize-video';
      let done=0,failed=0;
      try{
        if(!window.compressActivityVideo)await new Promise((ok,fail)=>{
          const script=document.createElement('script');script.nonce=document.querySelector('script[nonce]').nonce;
          script.src='/static/activity-compress-v2.js';script.onload=ok;script.onerror=fail;document.head.append(script);
        });
        const {ids}=await (await fetch(path)).json();
        const pending=ids.map((id,i)=>({id,i,tries:0})),active=new Map(),errors=[];
        const renderStatus=()=>summary.textContent=done+' / '+ids.length+' ✓ · '+failed+' × · '+[...active.values()].join(' · ')+(errors.length?' · '+errors.slice(-2).join(' '):'');
        async function work(){
          while(panel.isConnected&&pending.length){
            const item=pending.shift(),url=path+'?id='+item.id;
            let stage='GET',timer;
            const report=text=>{active.set(item.i,'#'+(item.i+1)+' '+text);renderStatus();};
            try{
              report('↓');
              const pieces=[];
              let size=Infinity,offset=0,type,skip=false;
              while(offset<size){
                let part;
                for(let retry=0;retry<4;retry++){
                  try{
                    const end=Math.min(size-1,offset+2097151);
                    const source=await fetch(url,{headers:{Range:'bytes='+offset+'-'+end},signal:AbortSignal.timeout(25000)});
                    if(source.status===204){skip=true;break;}
                    if(source.status!==206||source.redirected)throw Error(String(source.status));
                    const range=source.headers.get('Content-Range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
                    if(!range||+range[1]!==offset||+range[3]>50000000||+range[3]<=offset||+range[2]!==Math.min(end,+range[3]-1))throw Error('range');
                    size=+range[3];type=source.headers.get('Content-Type');
                    const blob=await source.blob();
                    if(blob.size!==+range[2]-offset+1)throw Error('incomplete');
                    part=blob;break;
                  }catch(err){if(retry===3)throw err;}
                }
                if(skip)break;
                pieces.push(part);offset+=part.size;report('↓ '+Math.floor(100*offset/size)+'%');
              }
              if(!skip){
                const file=new File(pieces,'clip.mp4',{type});
                stage='MP4';
                report('0%');
                const result=await Promise.race([window.compressActivityVideo(file,n=>{if(timer)report(n+'%');}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),120000);})]);
                if(result.size<file.size){
                  report('↑');stage='POST';
                  const saved=await fetch(url,{method:'POST',body:result,signal:AbortSignal.timeout(90000)});
                  if(!saved.ok||!(await saved.json()).saved)throw Error(String(saved.status));
                }
              }
              done++;
            }catch(error){
              const detail=(error.name+' '+error.message).slice(0,90);
              errors.push('#'+(item.i+1)+' '+stage+' '+detail);
              if(item.tries++<1)pending.push(item);else failed++;
            }finally{clearTimeout(timer);timer=null;active.delete(item.i);renderStatus();}
          }
        }
        await Promise.all(Array.from({length:matchMedia('(max-width: 700px)').matches?1:3},work));
        summary.textContent='พร้อมใช้งาน '+done+' / '+ids.length+' · '+'ไม่สำเร็จ '+failed+(failed?' · '+errors.slice(-3).join(' '):'');
      }catch{summary.textContent='เปิดเครื่องมือไม่สำเร็จ กรุณาเข้าสู่ระบบใหม่';}
      finally{optimize.disabled=false;}
    };
    results.replaceChildren(panel);
  }
  return {render};
}
