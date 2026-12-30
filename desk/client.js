import {confirmBox,pair,esc,audit,notify} from './ui.js';
import {clock,people,shops} from './poster.js';
import {activeProgram,hubName,detail as describe,fee,titles} from './resources.js';
export const program=activeProgram(location.search);
export const printing=program==='poster';
export const shop=id=>!id?id:printing?shops.find(s=>s.id===id)?.name||id:hubName(id);
const pendingKey='os-pending-'+program;
export const person=id=>people.find(p=>p.id===id)?.name||id;
export const amount=n=>'₹'+(n/100).toLocaleString('en-IN');
export const short=id=>id?.slice(0,8).toUpperCase()||'';
const reasons={
 active_pass:'This pass already has an active hold.',taken:'Another participant holds this slot.',changed:'The offer or pass changed. Review it again.',
 ineligible:'This offer no longer fits your request.',inactive:'That hold is no longer active.',review_expired:'This review expired. Please review the latest terms.',
 origin:'Open the original desk URL and try again.',wrong_operation:'The review does not authorize this request.',unknown_operation:'This receipt belongs to a different room.',
 no_room:'The sample room has expired. Reset the room to begin again.',invalid_request:'Check the details and try again.',slow_down:'Too many changes. Wait one minute and try again.'
};
export const reasonText=code=>reasons[code]||'The service could not verify the outcome.';
export async function api(path,body,method,drop=false){
 const verb=method||(body?'POST':'GET');
 const until=Date.now()+(['session','rooms'].includes(path)?95000:15000);
 // Only retry a read, once, within its original timeout.
 for(let attempt=0;attempt<2;attempt++){
   try{
     const response=await fetch('/v1/'+path,{method:verb,cache:'no-store',
       headers:{'X-OneSeat':'desk','X-OneSeat-Program':program,...(body?{'Content-Type':'application/json'}:{}),...(drop?{'X-Demo-Drop':'after-commit'}:{})},
       body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(Math.max(1,until-Date.now()))});
     const data=await response.json().catch(()=>null);
     if(!response.ok||!data||typeof data!=='object'){
       const code=data?.result?.reason||data?.reason;
       const e=new Error(code?reasonText(code):'The service is unavailable. Check your connection and try again.');
       e.code=code;e.result=data;e.status=response.status;throw e;
     }
     return data;
   }catch(e){
     if(attempt===0&&verb==='GET'&&!body&&(!e.status||[502,503,504].includes(e.status))&&until-Date.now()>900){
       await new Promise(resolve=>setTimeout(resolve,480));continue;
     }
     if(e.status)throw e;
     throw Error('Could not reach the event service. Check your connection.');
   }
 }
}
export async function prepare(state,pass,slot,hold=null,moving=false){
 const p=state.passes.find(x=>x.id===pass),s=state.slots.find(x=>x.id===slot);
 return api('reviews',{kind:moving?'switch':hold?'release':'hold',pass,slot,passVersion:p.version,slotVersion:s.version,...(hold?{hold}:{})});
}
export async function approve(op,detail=''){
 const releasing=op.kind==='release',s=op.terms.unit,move=op.terms.move;
 if(move||!printing){
    const facts=printing?pair('Pickup',clock(s.ready+s.delay)):pair(s.unit,describe(s));
    const reason=move?'Your original hold stays in place unless the switch succeeds. The expiry stays the same. '+move.gained.map(person).join(' and ')+' can then review a separate hold.':
      releasing?'Free this unit for another person.':'This is a two-minute hold on sample inventory. No purchase or external order.';
    return confirmBox('OneSeat · '+titles[program],move?'Switch your hold?':releasing?'Release this slot?':'Review your hold',
      '<p>'+esc(reason)+'</p>'+pair('Participant',person(op.pass))+(move?pair('From',shop(move.from)):'')+
      pair(move?'Move to':'Provider',shop(op.slot))+facts+pair('Price',fee(s.price))+
      (move?pair('Potential coverage',move.before+' → '+move.after+' of 3'):'')+
      '<p>Review '+short(op.id)+' · valid for up to 60 seconds</p>'+detail,
      move?'Approve switch':releasing?'Release slot':'Hold slot','Go back');
 }
 return confirmBox('OneSeat · Sample event',releasing?'Release this slot?':'Review your hold',
    '<p>'+(releasing?'This frees the slot for the next presenter.':'One temporary slot for this poster. No payment, upload or print order.')+'</p>'+
    pair('Presenter',person(op.pass))+pair('Print shop',shop(op.slot))+pair('A0 poster',amount(s.price))+pair('Pickup',clock(s.ready+s.delay))+
    pair(releasing?'Hold reference':'Duration',releasing?short(op.terms.hold):'2 minutes')+
    '<p>Destination · OneSeat event desk<br>Review '+short(op.id)+' · valid for 60 seconds</p>'+detail,
    releasing?'Release slot':'Hold slot','Go back');
}
let inMemory=null;
export const pending=()=>{try{return sessionStorage.getItem(pendingKey)||inMemory}catch{return inMemory}};
export function remember(id){
 inMemory=id;
 try{if(id)sessionStorage.setItem(pendingKey,id);else sessionStorage.removeItem(pendingKey)}catch{}
}
export async function commit(op,drop=false){
 remember(op.id);
 const path=op.kind==='hold'?'holds':'holds/'+op.terms.hold+'/'+op.kind;
 try{
   const result=await api(path,{id:op.id},'POST',drop);
   remember(null);
   audit('Event receipt '+short(op.id)+' · '+result.result.reason);
   return result;
 }catch(e){
   if(e.status&&e.status<500){
     if(e.result?.id===op.id)remember(null);
     audit('Refused · '+(e.code||'unverified'));
   }else{
     audit('No response · '+short(op.id));
     const error=new Error('Outcome unknown. Check the receipt before continuing.');error.unknown=true;throw error;
   }
   throw e;
 }
}
export const call=fn=>async(...args)=>{try{return await fn(...args)}catch(e){notify(e.message||'Please try again.')}};

