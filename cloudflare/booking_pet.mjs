import {validDay} from './bookings.mjs';
export function guardianPetValues(input){
 const allowed=['key','name','breed_id','size','gender','neutered','weight','birth_date','vaccinated','rabies','flea_tick'];
 if(!input||Object.keys(input).some(k=>!allowed.includes(k))||!(/^[a-f0-9]{32}$/).test(input.key||'')||typeof input.name!=='string'||!input.name.trim()||input.name.length>120||input.name.includes('\0')||typeof input.breed_id!=='string'||!['','male','female'].includes(input.gender||'')||!['','yes','no'].includes(input.neutered||'')||typeof input.weight!=='string'||input.weight&&!/^\d{1,3}(?:\.\d{1,2})?$/.test(input.weight)||typeof input.birth_date!=='string'||input.birth_date&&(!validDay(input.birth_date)||input.birth_date>new Date(Date.now()+7*3600000).toISOString().slice(0,10))||!['vaccinated','rabies','flea_tick'].every(k=>['yes','no','unknown'].includes(input[k])))throw Object.assign(Error('invalid_pet'),{code:'invalid_pet'});
 if(input.size!==undefined&&!['small','medium','large','xl'].includes(input.size))throw Object.assign(Error('invalid_pet'),{code:'invalid_pet'});
 const profile={gender:input.gender||null,neutered:input.neutered||null,weight:input.weight||null,birth_date:input.birth_date||null,customer_registered:true,health_source:'guardian',guardian_health_verified:false,health_declarations:{vaccinated:input.vaccinated,rabies:input.rabies,flea_tick:input.flea_tick}};
 for(const k of ['vaccinated','rabies','flea_tick'])profile[k]=input[k]==='unknown'?null:input[k];
 return {size:input.size,key:input.key,name:input.name.trim(),breed_id:input.breed_id,profile};
}
