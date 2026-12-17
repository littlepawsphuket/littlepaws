import {Input,BlobSource,MP4,QTFF,Output,Mp4OutputFormat,BufferTarget,Conversion} from 'mediabunny';

// Only loaded for oversized clips. The browser reads the source in ranges.
window.compressActivityVideo=async function(file,progress){
 const input=new Input({source:new BlobSource(file),formats:[MP4,QTFF]});
 try{
  const track=await input.getPrimaryVideoTrack(),audio=await input.getPrimaryAudioTrack();
  if(!track)throw Error('missing video');
  const width=await track.getDisplayWidth(),height=await track.getDisplayHeight();
  for(const [edge,bitrate] of [[1280,4_500_000],[960,2_500_000]]){
   const scale=Math.min(1,edge/Math.max(width,height));
   const target=new BufferTarget();
   const output=new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target});
   const job=await Conversion.init({
    input,output,tracks:'primary',trim:{end:60},
    video:{codec:'avc',width:2*Math.round(width*scale/2),height:2*Math.round(height*scale/2),
     fit:'contain',allowTransformationMetadata:false,bitrate,forceTranscode:true},
    audio:{codec:'aac'},showWarnings:false
   });
   if(!job.isValid||!job.utilizedTracks.includes(track)||(audio&&!job.utilizedTracks.includes(audio)))throw Error('unsupported tracks');
   job.onProgress=value=>progress(Math.floor(value*100));
   await job.execute();
   if(target.buffer?.byteLength>0&&target.buffer.byteLength<=50_000_000){
    return new File([target.buffer],file.name.replace(/\.[^.]+$/,'')+'.mp4',{type:'video/mp4'});
   }
  }
  throw Error('too large');
 }finally{input.dispose();}
};
