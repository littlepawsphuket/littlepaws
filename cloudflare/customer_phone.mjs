const fail=()=>{throw Object.assign(Error('invalid_phone'),{code:'invalid_phone'});};
export function normalizedPhone(raw){if(typeof raw!=='string'||raw.length>50||!/^[+\d\s()-]+$/.test(raw))fail();let n=raw.replace(/\D/g,'');if(n.startsWith('66')&&n.length===11)n='0'+n.slice(2);if(!/^\d{8,15}$/.test(n))fail();return n;}
// Historical contact fields sometimes contain a Thai mobile plus LINE/FB notes.
// Accept one unambiguous mobile only; never choose among multiple numbers.
export function registeredMobile(raw){
 try{return normalizedPhone(raw);}catch{}
 if(typeof raw!=='string'||raw.length>1000)fail();
 const matches=[...raw.matchAll(/(?<!\d)(?:0[689](?:[ -]?\d){8}|\+?66[ -]?[689](?:[ -]?\d){8})(?!\d)/g)];
 if(matches.length!==1)fail();return normalizedPhone(matches[0][0]);
}
