import {Input,BlobSource,MP4,QTFF,Output,Mp4OutputFormat,BufferTarget,Conversion} from 'mediabunny';

// The backup tool also converts existing clips up to one minute long.
window.compressActivityVideo=async function(file,progress,maxSeconds=60){
 const input=new Input({source:new BlobSource(file),formats:[MP4,QTFF]});
 try{
  const track=await input.getPrimaryVideoTrack(),audio=await input.getPrimaryAudioTrack();
  if(!track)throw Error('missing video');
  const width=await track.getDisplayWidth(),height=await track.getDisplayHeight();
  for(const [edge,bitrate] of [[1280,1_800_000],[960,1_200_000]]){
   const scale=Math.min(1,edge/Math.max(width,height),720/Math.min(width,height));
   const target=new BufferTarget();
   const output=new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target});
   const job=await Conversion.init({
    input,output,tracks:'primary',trim:{end:maxSeconds},
    video:{codec:'avc',width:2*Math.round(width*scale/2),height:2*Math.round(height*scale/2),
     frameRate:30,fit:'contain',allowTransformationMetadata:false,bitrate,forceTranscode:true},
    audio:{codec:'aac',bitrate:96000},showWarnings:false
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
