import {$,icon,esc,modal,audit,notify,confirmBox,pair} from './ui.js';
import {links} from './programs.js';
import {detail,titles,rejectLabels,specification} from './resources.js';
import {program,printing,api,prepare,approve,commit,shop,person,short,pending,remember,call} from './client.js';
import {shops,people,clock} from './poster.js';

let test=null;
export function clearLab(){test=null}
function panel(plan,title,good,passes){
 return '<article class="panel '+(good?'selected':'')+'"><div class="spread"><h3>'+title+'</h3><span class="count">'+Object.keys(plan).length+' / 3</span></div>'+
  passes.map(p=>'<div class="mapping"><span class="avatar '+p.id+'">'+person(p.id)[0]+'</span><strong>'+person(p.id)+'</strong><i></i>'+icon('right',15)+'<b class="'+(plan[p.id]?'':'bad')+'">'+(plan[p.id]?shop(plan[p.id]):'No slot')+'</b></div>').join('')+'</article>';
}
function timetable(view){
 if(!printing){
   const row=p=>view.plan.choices.find(c=>c.id===p.id).options.map(o=>{
    const chosen=view.plan.best[p.id]===o.id;
    return '<td class="'+(chosen?'chosen':o.reason?'unfit':'')+'">'+(rejectLabels[o.reason]||'Rank '+o.cost)+(chosen?'<small>Group pick</small>':'')+'</td>';
   }).join('');
   return '<details class="explain"><summary>Why can each person use these options?</summary><p>First come follows the row order. The group plan maximizes participation and then minimizes total rank. Current holds stay fixed.</p><table><caption>Eligibility and preference by site</caption><tr><th>Pass</th>'+view.slots.map(s=>'<th>'+shop(s.id)+'</th>').join('')+'</tr>'+
    view.passes.map(p=>'<tr><th>'+person(p.id)+'</th>'+row(p)+'</tr>').join('')+'</table>'+view.passes.map(p=>'<p>'+person(p.id)+' · '+specification(p.constraints)+'</p>').join('')+'</details>';
 }
 const cell=(p,o)=>{
   const tag={held:'Held',taken:'Taken',withdrawn:'Closed',budget:'Over budget',excluded:'Excluded',late:Math.abs(o.margin)+' min late'}[o.reason];
   const picked=view.plan.best[p.id]===o.id;
   return '<td class="'+(picked?'chosen':tag?'unfit':'')+'">'+clock(o.arrival)+'<small>'+(tag||(picked?'Group pick':o.margin+' min spare'))+'</small></td>';
 };
 return '<details class="explain"><summary>How did we choose the shops?</summary>'+
   '<p>First come, first served gives each person the earliest available arrival in the order shown. The group plan tries every valid pairing, fits as many people as possible and then minimizes total arrival time. A tie follows the order shown.</p>'+
   '<table><caption>Arrival at the hall, including the walk. Each presenter needs 10 minutes to set up.</caption><thead><tr><th>Pass</th>'+
    shops.map(s=>'<th>'+s.name.split(' ')[0]+'</th>').join('')+'</tr></thead><tbody>'+
    view.plan.choices.map(p=>'<tr><th scope="row">'+person(p.id)+'</th>'+p.options.map(o=>cell(p,o)).join('')+'</tr>').join('')+
    '</tbody></table><p>Another approach is to serve the people with the fewest options first. That fits '+Object.keys(view.plan.fewest).length+' of 3 in this room. These results depend on the sample data and the order of requests.</p></details>';
}
export function lab(ctx){
 const {view,apply,reload,choose,comparison}=ctx;
 const {first,best}=view.plan;
 const changing=view.slots.find(s=>s.id==='south').terms.delay;
 const variant=Object.keys(best).length>Object.keys(first).length;
 const lab=$('lab');
 const recover=pending();
 const step=test?.stage||0;
 const output=step===0?'Start with two free providers for the same sample pass. Prepare two independent requests, then approve each separately.':
   step===1?'South’s reply is missing. Try the second request that was prepared while North was still free.':
   step===2?'Read the receipt for the first request to check which slot survived.':
   'The service returned the original receipt. The status read created no new hold.';
 lab.innerHTML=`
 <div class="programs">${links('lab')}</div>
 <div class="sectionHero"><div class="kicker"><i></i> ${titles[program]} / Operator</div>
 <h1>Coordination lab</h1><p>Compare two ways to share limited resources, then test what happens when a hold succeeds but its reply disappears.</p></div>
 <div class="double">${panel(first,'First come, first served',false,view.passes)}${panel(best,'OneSeat plan',true,view.passes)}</div>
 <div class="strip spread"><div><b>${variant?'The group plan fits more people.':'Both plans fit the same number.'}</b><p>${esc(view.holds.length?'Current holds stay fixed. Both plans compare the remaining options.':comparison(view.plan,'asha'))}</p></div><a href="#desk">Agent demo ${icon('right',16)}</a></div>
 ${timetable(view)}
 <section class="block"><div class="spread"><div><h2>Provider availability</h2><p class="muted">${printing?'An 11-minute delay at South puts the quickest route past the cutoff.':'Choose a provider to change its availability. The matching engine recalculates around current holds.'}</p></div><span class="tag standard">Operator view</span></div>
 <div class="ops">${view.slots.map(s=>`<button class="op" data-slot="${s.id}"><span>${shop(s.id)}<small>${s.withdrawn?'Withdrawn':printing?clock(s.terms.ready+s.terms.delay)+' pickup':detail(s.terms)} · v${s.version}</small></span>${icon('edit',16)}</button>`).join('')}</div>
 <div class="buttons"><button class="neutral" id="delay" ${printing?'':'hidden'}>${changing===11?'Restore South':'Delay South by 11 min'}</button><button id="switchPerson" class="quiet">Change participant ${icon('down',16)}</button></div></section>
 <section class="block fault"><div class="eyebrow">Live database test · Simulated network fault</div>
 <h2>What if a reply disappears?</h2><p class="muted">This exercise uses your sample room. It contacts only the event service. No external orders.</p>
 <div class="track">${['Prepare','Lose reply','Compete','Recover'].map((s,i)=>'<div class="'+(i<step?'complete':i===step?'now':'')+'"><span>'+(i<step?'✓':i+1)+'</span>'+s+'</div>').join('')}</div>
 <p>${esc(output)}</p><div id="proof">${test?.lines.map(l=>'<div class="fact">'+esc(l)+'</div>').join('')||''}</div>
 <div class="buttons">${step===1?'<button class="neutral" id="skip">Check status instead</button>':''}<button class="primary" id="testStep">${step===0&&recover?'Check pending receipt':['Prepare two requests','Try North','Recover South','Back to desk'][step]} ${icon('right',16)}</button></div>
 </section>
 <section class="block"><div class="spread"><h2>Event receipts</h2><button id="refresh" class="quiet">${icon('reset',16)}Refresh</button></div>
 ${view.events.length?view.events.map(e=>'<div class="receipt"><time>'+new Date(e.at).toLocaleTimeString('en-GB')+'</time><b>'+esc(person(e.pass)||'Event')+'</b><span>'+esc(shop(e.slot)||'Request')+'</span><span>'+esc(e.reason.replaceAll('_',' '))+'</span><code>'+short(e.operation)+'</code></div>').join(''):'<p class="muted">Approvals, conflicts and releases in this room will appear here.</p>'}</section>`;
 $('switchPerson').onclick=()=>$('profile').click();
 $('refresh').onclick=call(reload);
 async function update(s,delay,withdrawn){
   const v=await api('slots/'+s.id,{delay,withdrawn,version:s.version},'PATCH');
   $('answer').hidden=true;apply(v);audit(shop(s.id)+' · offer updated.');notify('Availability updated. Plans recalculated.');
 }
 $('delay').onclick=call(async()=>{
   const s=view.slots.find(s=>s.id==='south'),delay=changing===11?0:11;
   if(await confirmBox('Demo operator','Update South Studio?',pair('New pickup time',clock(s.terms.ready+delay))+'<p>Changes only this room. Existing holds cannot be moved.</p>','Apply change'))await update(s,delay,false);
 });
 lab.querySelectorAll('[data-slot]').forEach(el=>el.onclick=()=>{
   const s=view.slots.find(x=>x.id===el.dataset.slot);
   if(view.holds.some(h=>h.slot===s.id)){notify('This unit is held. Wait for expiry or ask the holder to release it.');return}
   const d=modal('Partner controls · Demo operator',shop(s.id),'<form id="operator">'+(printing?pair('Base pickup',clock(s.terms.ready)):pair(s.terms.unit,detail(s.terms)))+
     '<label '+(program==='equipment'?'hidden':'')+'>Extra minutes<input id="minutes" type="number" value="'+s.terms.delay+'" min="0" max="120" required></label><label class="check"><input id="withdraw" type="checkbox" '+(s.withdrawn?'checked':'')+'>Withdraw this event slot</label><p>Updates the actual inventory for this sample room only.</p><div class="buttons"><button class="neutral" type="button" data-close>Cancel</button><button class="primary">Update slot</button></div></form>');
   $('operator').onsubmit=call(async e=>{e.preventDefault();const delay=Number($('minutes').value),withdrawn=$('withdraw').checked;d.close();await update(s,delay,withdrawn)});
 });
 const go=()=>{choose('asha');clearLab();location.hash='desk'};
 if($('skip'))$('skip').onclick=go;
 $('testStep').onclick=call(async e=>{
   const button=e.currentTarget;
   button.disabled=true;
   try{
     if(step===3||(!step&&recover)){go();return}
     if(!step){
       if(view.holds.some(h=>h.pass==='asha'||['south','north'].includes(h.slot))||
         ['south','north'].some(id=>!view.plan.choices.find(p=>p.id==='asha').options.find(o=>o.id===id).eligible)){
         notify('Asha needs both North and South free. Restore the offers or reset the room.');return;
       }
       const a=await prepare(view,'asha','south'),b=await prepare(view,'asha','north');
       if(!await approve(a,'<p><b>Test A</b> · Deliberately drop the response after the server saves this sample hold.</p>'))return;
       try{await commit(a,true);notify('The reply arrived. Check the desk.');await reload();return}
       catch(error){if(!error.unknown)throw error}
       test={a,b,stage:1,lines:['A · '+short(a.id)+' · South · response lost, status unknown','B · '+short(b.id)+' · North · prepared for the same pass']};
       ctx.choose('asha');
     }else if(step===1){
       if(!await approve(test.b,'<p><b>Test B</b> · Send the independent North request. A second live hold should be refused.</p>'))return;
       try{
         await commit(test.b);
         test.lines.push('North was accepted. Check elapsed time and the first receipt.');test.stage=2;
       }catch(error){
         if(error.code==='active_pass'){test.lines.push('B · North refused · this pass is already in use.');test.stage=2}
         else{test.lines.push('B · '+error.message);test.stage=2}
       }finally{remember(test.a.id)}
     }else{
       const {a}=test;const receipt=await api('operations/'+a.id);
       if(receipt.result.reason==='pending'){notify('No decision yet. Check again shortly.');return}
       const state=await api('inventory');
       const north=state.holds.some(h=>h.slot==='north')?'held':'free';
       test.lines.push('A · '+short(a.id)+' · '+(receipt.hold?.state||receipt.result.reason)+' at South. North is '+north+'.',
         'Active holds on this pass · '+state.holds.filter(h=>h.pass==='asha').length);
       test.stage=3;remember(null);apply(state);return;
     }
     labRender();
   }finally{button.disabled=false}
 });
 function labRender(){const top=$('testStep').getBoundingClientRect().top;refreshLab(ctx);if(top>0)$('testStep').scrollIntoView({block:'nearest'})}
}
const refreshLab=ctx=>lab(ctx);

