// Fresh for one read operation. Never shared across requests, accounts or writes.
export function requestReadDb(source){
 const cache=new Map();
 return {prepare(sql){
  if(!/^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql))throw Error('read_context_only');
  let args=[];
  const read=async(method,extra=[])=>{
   const key=JSON.stringify([sql,args,method,extra]);
   if(!cache.has(key))cache.set(key,source.prepare(sql).bind(...args)[method](...extra));
   return structuredClone(await cache.get(key));
  };
  return {bind(...values){args=values;return this;},first(...extra){return read('first',extra);},all(){return read('all');}};
 }};
}
export async function mapReadLimited(items,fn,limit=4){
 const output=new Array(items.length);let cursor=0;
 await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(cursor<items.length){const i=cursor++;output[i]=await fn(items[i],i);}}));
 return output;
}
