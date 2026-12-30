import {$,icon,esc,modal,audit,notify,confirmBox,pair} from './ui.js';
import {populatePrograms,resourceSummary,editCriteria,resourceCards,opportunity} from './programs.js';
import {specification,titles} from './resources.js';
import {program,printing,api,prepare,approve,commit,shop,person,short,amount,reasonText,pending,remember,call} from './client.js';
import {initAgent} from './agent.js';
import {sites} from './config.js';
import {source} from './site-actions.js';
import {shops,people,clock} from './poster.js';
import {storefront} from './art.js';
import {lab,clearLab} from './lab.js';
import {planner} from './planner.js';
import {developer} from './kit.js';
import {initOverview} from './overview.js';
import {readChanges} from './request.js';
let view,who='asha',quotes={},seen={},calculation=null,inTurn=false,turnPass,working=false,offset=0;
let screen='overview',refreshId=0;
const current=()=>view.passes.find(p=>p.id===who);
const active=()=>view.holds.find(h=>h.pass===who);
const option=(p,id,plan=view.plan)=>plan.choices.find(x=>x.id===p).options.find(o=>o.id===id);
const verified=id=>!!quotes[id];
const list=arr=>arr.map(shop).join(', ');
const count=obj=>Object.keys(obj).length;
let unavailable=false,checkingInventory=false;
function connection(lost){
 unavailable=lost;
 $('connection').hidden=!lost||!['desk','lab','overview'].includes(screen);
 if(lost){
   $('answer').hidden=true;
   $('connectMessage').textContent=pending()?'Check the original receipt when the connection returns. No request will be repeated.':'The inventory below may have changed. Refresh before making a decision.';
 }
 for(const id of ['cards','startHint','opportunity','activeHold','lab','settingsRow','agentForm'])$(id).inert=lost;
}
function apply(next){
  refreshId++;view=next;offset=Date.parse(next.now)-Date.now();
  connection(false);draw();
}
async function reload(){
 const id=++refreshId;
 try{
   const data=await api('inventory');
   if(id===refreshId)apply(data);
 }catch(e){
   if(id===refreshId){connection(true);draw()}
   throw e;
 }
}
$('reconnect').onclick=call(async()=>{
 if(checkingInventory)return;
 checkingInventory=true;
 $('reconnect').disabled=true;
 try{await reload();notify('Inventory refreshed.')}
 finally{checkingInventory=false;$('reconnect').disabled=false}
});
async function start(){
 const hint=setTimeout(()=>{$('loading').textContent='The free event service is waking up. This first visit can take about a minute.'},5000);
 try{
   const room=await api('session');
   if(room.kind===program)apply(room);
   else{remember(null);apply(await api('rooms',{kind:program}))}
   $('loading').hidden=true;draw();showPanel();
  }catch(e){
   $('loading').innerHTML='The event service has not responded yet. <button class="neutral" id="retry">Try again</button>';
   $('retry').onclick=()=>{$('loading').textContent='Opening the event…';start()};
 }finally{clearTimeout(hint)}
}
function profilePick(){
 if(!view||inTurn||working)return;
 const d=modal('Sample event','Choose a participant','<p>Each person has a separate pass and requirements. Switching the view leaves existing holds intact.</p><div class="picker">'+
 people.map(p=>'<button data-person="'+p.id+'"><span class="avatar '+p.id+'">'+p.name[0]+'</span><b>'+p.name+'</b><span class="muted">'+(view.holds.some(h=>h.pass===p.id)?'Slot held':'Available')+'</span>'+(p.id===who?icon('ok'):'')+'</button>').join('')+'</div>');
 d.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>{d.close();choose(b.dataset.person)});
}
function choose(id){
 who=id;$('answer').hidden=true;$('query').value='';draw();
}
function editRequest(){
 if(!view||active()||inTurn)return;
 const p=current(),c=p.constraints;
 if(!printing)return editCriteria(p,apply);
 const d=modal('Presenter · '+person(who),'Edit print request',
   '<form id="preferences"><div class="two"><label>Session time<input type="time" id="deadline" min="15:00" max="19:59" required value="'+String(Math.floor(c.deadline/60)).padStart(2,'0')+':'+String(c.deadline%60).padStart(2,'0')+'"></label><label>Budget in ₹<input value="'+c.budget/100+'" id="budget" required min="0" max="9999" type="number"></label></div><p>We allow 10 minutes to set up before your session. The demo uses the same event day for all shops.</p><h3 class="smallTitle">Shops you can use</h3>'+
   shops.map((s,i)=>'<label class="check"><input type="checkbox" name="allowed" value="'+s.id+'" '+(!c.exclude.includes(s.id)?'checked':'')+'>'+s.name+' · '+people.find(p=>p.id===who).minutes[i]+' min walk</label>').join('')+
   '<div class="buttons"><button type="button" class="neutral" data-close>Cancel</button><button class="primary">Save changes</button></div></form>');
 $('preferences').onsubmit=call(async e=>{
   e.preventDefault();const [h,m]=$('deadline').value.split(':').map(Number);
   const exclude=[...d.querySelectorAll('input[name=allowed]:not(:checked)')].map(el=>el.value);
   const data=await api('passes/'+p.id,{deadline:h*60+m,budget:Number($('budget').value)*100,exclude,version:p.version},'PATCH');
   $('answer').hidden=true;d.close();apply(data);notify('Preferences updated');
 });
}
function comparison(plan,p){
 if(!printing)return resourceSummary(plan,p,view.slots);
 const pick=plan.best[p],n=count(plan.best);
 if(!pick&&plan.choices.find(a=>a.id===p).options.some(o=>o.reason==='budget')&&
   plan.choices.find(a=>a.id===p).options.every(o=>['budget','unchecked','withdrawn','taken','excluded'].includes(o.reason)))
   return 'Every available offer checked is above the budget for '+person(p)+'. No slot was reserved.';
 if(!pick)return 'There’s no slot for this pass in the group plan. Check the time, budget and available shops.';
 const f=option(p,pick,plan),base=plan.first[p],extra=base?f.arrival-option(p,base,plan).arrival:0;
 const helped=people.find(x=>!plan.first[x.id]&&plan.best[x.id]&&x.id!==p);
 return shop(pick)+' gets '+person(p)+' to the hall at '+clock(f.arrival)+' for '+amount(f.price)+'. '+
  (extra>0&&helped?'Arriving '+extra+' minutes later leaves '+shop(plan.best[helped.id])+' for '+helped.name+'. ':'')+
  n+' of 3 presenters can make it. This plan reserves nothing.';
}
source.read_request=()=>view?{program,summary:!printing?program+' · '+person(who)+' · '+specification(current().constraints):person(who)+' needs an A0 print for a '+clock(current().constraints.deadline)+' session. Budget '+amount(current().constraints.budget)+'. Allow 10 minutes for setup.',partners:shops.map(s=>sites[s.id].origin)}:{ok:false,reason:'The desk is starting.'};
source.read_hold_status=async()=>{
 await reload();const h=active();
 return {summary:h?'Your pass has a temporary hold at '+shop(h.slot)+'. No external order has been placed.':'No active hold for this sample pass.'};
};
source.evaluate_options=async()=>{
 if(!inTurn)return {ok:false,reason:'No active turn.'};
 const ids=Object.keys(seen);
 calculation=await api('proposals',{checked:ids});
 return {summary:ids.length?comparison(calculation,turnPass):'No partner offer was verified.',checked:ids};
};
function network(){
  // The map changes only in response to consent and verified tool events.
  $('demoMap').innerHTML=`<div class="sourceNode"><img src="./mark.svg" alt=""><span>Your browser</span></div>
   <svg viewBox="0 0 170 216" aria-hidden="true" preserveAspectRatio="none">${shops.map(({id},i)=>`<path id="edge-${id}" d="M0 108C90 108 80 ${36+i*72} 170 ${36+i*72}" pathLength="100"/>`).join('')}</svg>
   <div id="websites" aria-live="polite">${shops.map(({id})=>`<div class="peer" id="peer-${id}"><i>${shop(id)[0]}</i><div>${shop(id)}<small>Not checked</small></div></div>`).join('')}</div>`;
}
function progress(id,state){
  const node=$('peer-'+id);
  if(!node)return;
  node.dataset.state=state;
  $('edge-'+id).dataset.state=state;
  node.querySelector('small').textContent=({asking:'Permission?',reading:'Reading…',verified:'Verified',skipped:'Declined',idle:'Not checked',unknown:'Unverified'})[state];
  node.querySelector('i').textContent=state==='verified'?'✓':shop(id)[0];
}
function endMap(){
 for(const {id} of shops){
   const state=$('peer-'+id).dataset.state;
   if(verified(id))progress(id,'verified');
   else if(state!=='skipped')progress(id,state==='asking'||state==='reading'?'unknown':'idle');
 }
}
const run=initAgent({
 progress,
 before:async question=>{
    if(!view)return {message:'The demo service is starting. You can try the interactive example while you wait.'};
    if(unavailable)return {message:'Refresh the inventory first.'};
    if(working||pending())return {message:'Wait for the current request or check its receipt first.'};
    if(!printing)return {question};
    const p=current(),{error,values}=readChanges(question,p.constraints);
    if(error)return {message:error};
    if(!values)return {question};
    if(active())return {message:'A slot is held. Release it before changing the session time or budget.'};
    const ok=await confirmBox('From your question','Update '+person(p.id)+'’s request?',
       '<p>Use these limits for this pass before checking any shops?</p>'+
       pair('Session starts',clock(values.deadline))+pair('Reach the hall by',clock(values.deadline-10))+
       pair('Maximum price',amount(values.budget))+'<p>Your list of allowed shops stays the same. No hold will be made.</p>',
       'Update and check','Keep current');
    if(!ok)return {message:'I kept the original settings. No shop was contacted.'};
    apply(await api('passes/'+p.id,{...values,version:p.version},'PATCH'));
    return {question:'Compare print shops for the updated request. '+question};
 },
 start:collected=>{inTurn=true;seen=collected;turnPass=who;calculation=null;draw()},
 finish:async({question,only,seen:asked,text})=>{
    if(!asked.size)return text;
    quotes=only?{...quotes,...seen}:{...seen};
    if(only&&!seen[only])delete quotes[only];
    await reload();
    const ids=Object.keys(seen);
    if(!ids.length)return 'No verified offer came back. The sample estimates are still shown. No hold was made.';
    if(only&&seen[only])return shop(only)+' shared its public offer. Review the terms before holding.';
    const plan=await api('proposals',{checked:ids});
    return (ids.length<3?'Partial check using '+list(ids)+'. ':'')+comparison(plan,turnPass);
 },
 failed:()=>{quotes={};seen={};calculation=null;for(const {id} of shops)progress(id,'idle')},
 done:()=>{inTurn=false;endMap();draw()}
});
async function review(id,releasing=false,move=null){
 if(working||inTurn||pending()||unavailable)return;
 working=true;draw();
 try{
   if(!releasing&&!verified(id)){
     const results=await run('Compare '+shop(id)+' for this request.',id);
     if(!results?.[id])return;
   }
   const op=await prepare(view,who,id,move?.hold||(releasing?active()?.id:null),!!move);
   if(await approve(op)){
     await commit(op);
     $('answer').hidden=true;
     notify(move?'Hold moved. Original timer preserved.':releasing?'Slot released':'Temporary hold confirmed');
   }
  }finally{
   try{await reload()}catch{ /* The connection banner keeps recovery available. */ }
   finally{working=false;draw()}
   if(screen==='desk'&&$('opportunity').firstChild)$('activeHold').scrollIntoView({block:'center'});
 }
}
function notice(){
 const op=pending();
 $('notice').innerHTML=op?'<div class="message warn spread"><div><b>Outcome unknown · '+short(op)+'</b><p>Check the receipt before making another request.</p></div><button class="neutral" id="recover">Check status</button></div>':'';
 if(op)$('recover').onclick=call(async()=>{
   const receipt=await api('operations/'+op);
   if(receipt.result.reason==='pending'){notify('No decision yet. Check again shortly.');return}
   await reload();remember(null);clearLab();choose(receipt.pass);
   const h=receipt.hold;
   modal('Recovered · '+short(op),'Receipt found',pair('Provider',shop(receipt.slot))+pair('Decision',receipt.result.reason)+pair('Now',h?h.state:'No hold')+'<p>This was a status read. No request was repeated.</p><div class="buttons"><button class="primary" data-close>Done</button></div>');
 });
}
function timer(){
 if(!view||!$('timer'))return;
 const h=active();if(!h)return;
 const n=Math.max(0,Math.ceil((Date.parse(h.expires_at)-Date.now()-offset)/1000));
 $('timer').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 if(n===0&&!working&&!inTurn&&!unavailable&&!checkingInventory){
   checkingInventory=true;
   reload().catch(()=>{}).finally(()=>{checkingInventory=false});
 }
}
function draw(){
 if(!view)return;
 const c=current().constraints,h=active();
 $('profile').innerHTML='<span class="avatar '+who+'">'+person(who)[0]+'</span>'+person(who)+icon('down',15);
 $('profile').disabled=inTurn||working;
 if(printing)$('query').placeholder='Can I make my '+clock(c.deadline)+' session?';
 $('query').disabled=inTurn||working;$('send').disabled=inTurn||working;
 $('send').innerHTML=inTurn?'Checking…':(printing?'Check shops ':'Check sites ')+icon('right',18);
 if(printing){
 $('settingsRow').innerHTML='<span>'+icon('sheet',16)+' A0 portrait</span><span>'+icon('clock',16)+' '+clock(c.deadline)+' session</span><span>'+icon('money',16)+c.budget/100+' budget</span><button id="edit" '+(inTurn||working||h?'disabled':'')+'>'+icon('edit',15)+' Edit</button>';
 $('edit').onclick=editRequest;
 }
 $('status').innerHTML=count(quotes)?'<span class="dot"></span>'+count(quotes)+' of 3 catalogs checked':'Preview · 1 unit per site';
 notice();
 $('activeHold').innerHTML=h?'<div class="holdRow spread"><div><b>'+icon('confirm',22)+' '+esc(shop(h.slot))+' held for '+person(who)+'</b><small>Receipt '+short(h.id)+' · '+titles[program]+' · Expires in <strong id="timer"></strong></small></div><button class="neutral" id="release" '+(pending()||inTurn||working?'disabled':'')+'>Release slot</button></div>':'';
 if(h){$('release').onclick=call(()=>review(h.slot,true));timer()}
 const plan=view.plan;
 const busy=inTurn||working||!!pending();
 opportunity(view,who,m=>review(m.to,false,m),choose,busy);
 if(!printing){
   resourceCards({view,who,hold:h,verified,busy,edit:editRequest,review});
 }else{
 $('cards').innerHTML=shops.map((s,i)=>{
   const f=option(who,s.id),best=plan.best[who]===s.id,first=plan.first[who]===s.id;
   const tag=({late:Math.abs(f.margin)+' min late',held:'Your hold',taken:'Already held',withdrawn:'Unavailable',budget:'Over budget',excluded:'Excluded'})[f.reason]||
    (best?(count(quotes)&&!verified(s.id)?'Preview pick':'Group pick'):first?'Fastest':'On time');
   const disabled=inTurn||working||f.reason==='held'||!!(f.eligible&&(h||pending()));
   const desc=f.reason==='late'?Math.abs(f.margin)+' min past cutoff':f.eligible?f.margin+' min to spare':tag;
   const btn=h&&f.eligible?'Pass in use':f.reason==='held'?'Slot held':f.reason?'View details':'Review slot';
   const chip=best&&!h?'pick':f.reason==='late'||f.reason==='budget'?'late':'standard';
   return '<article class="shop '+(best?'best':'')+'"><div class="art art'+i+'">'+storefront(i)+'<span class="tag '+chip+'">'+(chip==='pick'?icon('spark',14):'')+tag+'</span></div>'+
    '<div class="cardbody"><div class="spread"><h3>'+s.name+'</h3><b class="price">'+amount(f.price)+'</b></div>'+
    '<div class="location">'+icon('pin',14)+s.street+'<span>·</span>'+(verified(s.id)?'Catalog checked':'Sample catalog')+'</div>'+
    '<div class="metrics"><div>Pickup<b>'+clock(f.pickup)+'</b></div><div>Walk<b>'+f.walk+' min</b></div><div>At hall<b class="'+(f.reason==='late'?'bad':'')+'">'+clock(f.arrival)+'</b></div></div>'+
    '<button data-id="'+s.id+'" class="'+(best&&!h?'primary':'neutral')+'" '+(disabled?'disabled':'')+'>'+btn+' '+icon('right',16)+'</button>'+
    '<div class="sr">'+desc+'</div></div></article>';
 }).join('');
 document.querySelectorAll('[data-id]').forEach(b=>b.onclick=call(()=>{
    const id=b.dataset.id,f=option(who,id);
    if(f.eligible)return review(id);
    const d=modal('Sample request',shop(id),pair('Pickup',clock(f.pickup))+pair('At hall',clock(f.arrival))+pair('Latest arrival',clock(c.deadline-10))+
      '<p>'+esc(({late:'This leaves too little time for the 10-minute setup.',taken:'A different pass holds the slot.',withdrawn:'The shop withdrew this slot.',budget:'This offer exceeds your budget.',excluded:'Your preferences exclude this shop.'})[f.reason])+'</p><div class="buttons"><button class="neutral" data-close>Close</button>'+(!h?'<button class="primary" id="editNow">Edit request</button>':'')+'</div>');
    if($('editNow'))$('editNow').onclick=()=>{d.close();editRequest()};
 }));
 }
 $('labTeaser').innerHTML='<div class="spread strip"><div class="flex">'+icon('family',23)+'<b>'+count(plan.best)+' of 3 can make it</b><span>See how the group pick works.</span></div><a href="#lab">Compare plans '+icon('right',16)+'</a></div>';
 const first=plan.first[who];
 $('startHint').innerHTML=!h&&first&&count(plan.first)<count(plan.best)&&plan.best[who]!==first?
   '<div class="trial"><b>Try a different decision</b><span>Review '+shop(first)+' first. If that leaves someone waiting, look for a voluntary switch.</span><button class="neutral" id="tryFirst" '+(busy?'disabled':'')+'>Review '+shop(first)+' '+icon('right',15)+'</button></div>':'';
 if($('tryFirst'))$('tryFirst').onclick=call(()=>review(first));
 if(screen==='lab')lab({view,apply,reload,choose,comparison,editRequest,review});
}
const screens={overview:'Shared capacity for the agentic web',desk:'Browser agent demo',lab:'Coordination lab',plan:'Capacity planner',kit:'Developer kit'};
let requestedPanel;
function showPanel(){
 if(!requestedPanel)return;
 const panel=document.querySelector(requestedPanel);
 if(!panel)return;
 requestedPanel=null;
 panel.scrollIntoView({block:screen==='overview'||panel.offsetHeight>innerHeight?'start':'center'});
}
function route(){
 const [target,detail]=location.hash.slice(1).split('/');
 if(target==='main')return;
 requestedPanel=({'lab/recovery':'.fault','kit/benchmark':'#benchRun','overview/play':'#playground','overview/evidence':'#evidence'})[target+'/'+detail];
 screen=Object.hasOwn(screens,target)?target:'overview';
 const home=screen==='overview';
 document.body.dataset.screen=screen;
 document.title='OneSeat — '+screens[screen];
 for(const id of Object.keys(screens)){
   $(id).hidden=id!==screen;
   const link=document.querySelector('nav a[href="#'+id+'"]');
   if(id===screen)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 }
 // Share a single agent session, transcript and consent flow between the
 // homepage and the full demo, even when navigating during a turn.
 $('landingTools').hidden=!home;
 $('appTools').hidden=false;
 if(home){
   $('quickTools').append($('appTools'));
   $('tryForm').append($('agentForm'),$('loading'));
   $('quickReply').append($('agentReply'));
 }else{
   document.querySelector('header .bar').append($('appTools'));
   $('settingsRow').before($('agentForm'));
   $('notice').before($('agentReply'));
   if(screen==='desk')$('agentReply').before($('loading'));else $('main').append($('loading'));
 }
 $('profile').hidden=screen==='kit'||screen==='plan';
 if(screen==='kit')developer();
 if(screen==='plan')planner();
 if(!view){$('loading').hidden=screen==='kit'||screen==='plan';$('send').disabled=true}
 connection(unavailable);draw();window.scrollTo(0,0);showPanel();
}
$('profile').onclick=profilePick;$('spark').innerHTML=icon('spark',21);
$('logBtn').innerHTML=icon('activity',19)+'<span>Agent log</span>';$('settingsBtn').innerHTML=icon('sliders',19);
$('mode').onclick=()=>$('settingsBtn').click();
$('reset').innerHTML=icon('reset',15)+' Reset room';
$('reset').onclick=call(async()=>{
 if(inTurn||working)return;
 if(!await confirmBox('New sample','Start a fresh room?','<p>New demo data will replace this room in your browser. Current sample holds will expire automatically. No real reservations are affected.</p>','Reset room'))return;
 const v=await api('rooms',{kind:program});who='asha';quotes={};remember(null);clearLab();for(const {id} of shops)progress(id,'idle');
 $('answer').hidden=true;$('query').value='';apply(v);audit('New room started.');notify('Fresh sample room ready.');
});
document.querySelector('.skip').onclick=e=>{e.preventDefault();$('main').focus()};
window.addEventListener('hashchange',route);
window.addEventListener('focus',()=>{if(screen!=='plan'&&view&&!inTurn&&!working&&!document.querySelector('dialog'))reload().catch(()=>{})});
window.addEventListener('online',()=>{if(view&&unavailable&&screen!=='plan'&&!working&&!inTurn)$('reconnect').click()});
setInterval(timer,1000);
populatePrograms();network();initOverview();route();start();

