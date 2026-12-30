import {findOpening,planSchedule,assignmentsCSV,scheduleCSV} from './sdk/event.js';
import {$,esc,icon,notify} from './ui.js';

const sample=`Pass,Studio A,Studio B,Studio C
Capacity,2,2,2
P01,1,,2
P02,,1,2
P03,1,,
P04,1,,
P05,,1,
P06,,1,
P07,,1,`;
const existing=`Pass,North,Central,South,East
Capacity,1,1,1,1
P01,1*,2,,
P02,,1*,2,
P03,1,,,
P04,,1,,2!`;
const download=(text,name)=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
};
const total=xs=>xs.reduce((a,b)=>a+b,0);
const plural=(v,name)=>v+' '+name+(v===1?'':name==='pass'?'es':'s');
const count=matches=>matches.filter(x=>x>=0).length;
const labels=(xs,list)=>xs.map(j=>esc(list[j])).join(', ');
function transferPanel(snapshot){
 let allocation=snapshot.first.slice(),fixed=[];
 const host=$('transfer');
 const {names,passes,first,best,current,fixed:pinned=[]}=snapshot;
 function draw(){
   const path=findOpening(snapshot,allocation,fixed);
   const gain=count(allocation)-count(first);
   const title=path?'Make room for '+esc(passes[path.steps.at(-1).pass]):count(allocation)===passes.length?'Everyone fits':'No further switch works';
   const explanation=path?(current?'Start with the assignments you marked. ':'Start with first come. ')+(path.steps.length===1?'A free option already fits this pass. No one needs to move.':'Each step frees an option for the next person. Try protecting any volunteer’s current assignment.'):
    count(allocation)<count(best)?'Someone who would need to move is staying put. Reset the exercise to consider their options again.':
    'This draft reaches maximum participation for the current capacity. The separate group plan below also minimizes the total rank.';
   const steps=path?path.steps.map(({pass,from,to},i)=>`<div class="transferStep">
     <span class="transferNumber">${i+1}</span><b>${esc(passes[pass])}</b><span>${from<0?'Waiting':esc(names[from])} → <strong>${esc(names[to])}</strong></span>
     ${from>=0?`<button data-lock="${pass}" class="quiet">Keep ${esc(passes[pass])} here</button>`:'<small>New opening</small>'}</div>`).join(''):'';
   host.innerHTML=`<div class="spread"><div class="eyebrow">Voluntary switches · Private draft</div>
    <span class="tag pick">${count(allocation)} / ${passes.length} fit${gain?' · +'+gain:''}</span></div>
    <h2>${title}</h2><p>${explanation}</p>
    ${pinned.length?'<p>Fixed in all plans · '+esc(pinned.map(i=>passes[i]).join(', '))+'</p>':''}
    ${fixed.length?'<p>Protected passes · '+esc(fixed.map(i=>passes[i]).join(', '))+'</p>':''}
    <div class="transferList">${steps}</div>
    <p>Use this as a discussion plan. Each person must agree before any real move. No reservations change here.</p>
    <div class="buttons">
    <button id="moveReset" class="quiet" ${!fixed.length&&!gain?'disabled':''}>Reset exercise</button>
    ${gain?'<button id="saveDraft" class="neutral">Download draft ↓</button>':''}
    ${path?'<button id="applyPath" class="primary">Preview these changes '+icon('right',15)+'</button>':''}</div>`;
   host.querySelectorAll('[data-lock]').forEach(el=>el.onclick=()=>{fixed.push(+el.dataset.lock);draw()});
   $('moveReset').onclick=()=>{allocation=first.slice();fixed=[];draw()};
   if(path)$('applyPath').onclick=()=>{allocation=path.next;draw()};
   if($('saveDraft'))$('saveDraft').onclick=()=>download(assignmentsCSV({...snapshot,best:allocation}),'oneseat-voluntary-draft.csv');
 }
 draw();
}

let plan,previous,history=[],baseline;
function render(csv,change=null,reset=false){
 const next=planSchedule(csv);
 if(reset){history=[];baseline=next}
 previous=change?plan:null;plan=next;
 const {names,capacities,passes,best,first,shortfall:b,ranks}=plan;
 const n=count(best),initial=count(first);
 const top=best.filter((j,i)=>j!==-1&&ranks[i][j]===1).length;
 const shift=previous?n-count(previous.best):0;
 const blocked=[...b.people].sort((a,b)=>a-b).slice(0,8);
 const isFull=total(capacities)>=200;
 const suggestion=b.options[0],problem=b.missing>0;
 const text=problem?(b.options.length?
    '<b>'+plural(b.people.length,'pass')+' can use just '+plural(b.slots,'seat')+'.</b> '+
    'The available choices for '+labels(blocked,passes)+(b.people.length>8?' and '+(b.people.length-8)+' others':'')+' are limited to '+labels(b.options,names)+'. Even after all possible switches, at least '+plural(b.missing,'pass')+' must wait.':
    'No sessions work for '+labels(blocked,passes)+(b.people.length>8?' and others':'')+'. Ask for another acceptable time before adding capacity.'):
    'Every pass has a seat it can use. '+top+' of '+passes.length+' got a first choice. Check the proposed switches below before sharing.';
 const origin=plan.current?'Current':'First come';
 const metrics=[[origin,initial],['Group plan',n],['Waiting',passes.length-n]];
 $('planOutput').innerHTML=`
 <div class="scores">${metrics.map(([key,value],i)=>'<div class="score score'+i+'"><span>'+key+'</span><b>'+value+'<small> / '+passes.length+'</small></b></div>').join('')}</div>
 <div id="shortage" class="${problem?'issue':'ready'}">
  <div class="eyebrow">${problem?'Where capacity runs out':'Everyone fits'} ${icon(problem?'family':'confirm',19)}</div>
  <p>${text}</p>
  ${problem&&b.options.length&&!isFull?'<button id="experiment" class="primary">Try one more seat in '+esc(names[suggestion])+' '+icon('right',16)+'</button>':''}
 </div>
 <div class="scheduleChanges spread"><span>${change?esc(change)+' · '+(shift>0?'+':'')+shift+' served':total(capacities)+' seats across '+plural(names.length,'session')}</span><button id="planUndo" class="quiet" ${history.length?'':'disabled'}>${icon('reset',14)} Undo</button></div>
 <div class="eventRows">${names.map((name,j)=>{
   const used=best.filter(s=>s===j).length;
   const occupied=plan.current?.filter(s=>s===j).length??0;
   return '<div class="eventRow"><b>'+esc(name)+'</b><span class="fill"><i style="width:'+(100*used/(capacities[j]||1))+'%"></i></span><span>'+used+' / '+capacities[j]+'</span><button class="round" data-minus="'+j+'" aria-label="Remove a seat from '+esc(name)+'" '+(capacities[j]>occupied?'':'disabled')+'>−</button><button class="round" data-plus="'+j+'" aria-label="Add a seat to '+esc(name)+'" '+(isFull?'disabled':'')+'>+</button></div>';
 }).join('')}</div>`;
 function adjust(j,delta){
   const copy=capacities.slice();copy[j]+=delta;
   history.push(scheduleCSV(plan));if(history.length>40)history.shift();
   render(scheduleCSV({...plan,capacities:copy}),names[j]+(delta>0?' +1':' −1'));
 }
 if($('experiment'))$('experiment').onclick=()=>adjust(suggestion,1);
 for(const k of ['plus','minus'])document.querySelectorAll('[data-'+k+']').forEach(el=>{
   el.onclick=()=>adjust(Number(el.dataset[k]),k==='plus'?1:-1);
 });
 $('planUndo').onclick=()=>{if(history.length)render(history.pop(),'Restored')};
 $('seatData').value=scheduleCSV(plan);$('inputError').hidden=true;
 $('savePlan').disabled=false;
 $('transfer').hidden=false;transferPanel(plan);
 const session=j=>j===-1?'<span class="bad">Waiting</span>':esc(names[j]);
 const changed=previous?best.filter((v,i)=>v!==previous.best[i]).length:0;
 $('matched').innerHTML='<div class="spread"><h2>Optimized assignments</h2><span class="tag standard">'+(n-count(baseline.best)>0?'+':'')+(n-count(baseline.best))+' vs original group plan</span></div>'+
    '<p class="muted">'+(previous?plural(changed,'assignment')+' changed. ':'')+'Suggestions only. No holds are created.</p>'+
    '<div class="matches"><table><thead><tr><th>Pass</th><th>'+origin+'</th><th>Group plan</th><th>Rank</th></tr></thead><tbody>'+
    passes.map((p,i)=>'<tr class="'+(previous&&best[i]!==previous.best[i]?'moved':'')+'"><td>'+esc(p)+'</td><td>'+session(first[i])+'</td><td><b>'+session(best[i])+'</b></td><td>'+(best[i]>=0?ranks[i][best[i]]:'—')+'</td></tr>').join('')+'</tbody></table></div>';
}
export function planner(){
 if($('seatData'))return;
 $('plan').innerHTML=`
  <div class="sectionHero"><div class="kicker"><i></i> Organizer / Private workspace</div>
    <h1>Where is capacity going unused?</h1>
    <p>Match people to any limited resource. Try changes to capacity or voluntary switches with your own anonymous data.</p>
  </div>
  <div class="double eventGrid">
   <div class="panel editor">
    <div class="spread"><h2>Resource data</h2><button class="quiet" id="useSample">Reset sample</button></div>
    <p>Use ranks from 1 (best) to 99. Leave a cell empty if that choice cannot work. Ties are allowed.</p>
    <details class="existingHelp"><summary>Already assigned some resources?</summary>
      <p>Mark the current choice with a star, like <b>1*</b>. Use <b>2!</b> to keep someone on their second choice in every plan. Mark one choice per holder and leave waiting passes unmarked.</p>
      <button class="neutral" id="useExisting">Load an example with existing holds</button>
    </details>
    <label for="seatData">Paste CSV or edit the sample</label>
    <textarea id="seatData" spellcheck="false" autocapitalize="off" autocomplete="off" rows="10"></textarea>
    <p hidden class="bad" role="alert" id="inputError"></p>
    <input id="pickFile" hidden type="file" accept=".csv,text/csv">
    <div class="buttons"><button class="quiet" id="openCsv">Import CSV</button><button class="primary" id="runPlan">Compare plans ${icon('right',17)}</button></div>
    <p class="privateNote">${icon('confirm',17)} The list stays in this tab. It is never sent to a provider, event service or model.</p>
    <div class="links flex"><button id="getExample" class="quiet">Sample CSV ↓</button><a href="./sdk/event.js" download>Planner code ↓</a></div>
   </div>
   <div class="panel" id="planOutput" aria-live="polite"></div>
  </div>
  <div class="block" id="transfer" aria-live="polite"></div>
  <div class="block"><div id="matched"></div><div class="buttons"><button id="savePlan" class="primary">Export proposed assignments ↓</button></div></div>
  <details class="explain"><summary>What happened with real survey preferences?</summary>
    <p>We used weekday availability from 702 completed, anonymous UMass Amherst survey responses to simulate workshops in 11 time windows. We split the responses into seven groups and gave each group 20 seats per weekday. These are hypothetical events.</p>
    <p>In the 2–3 pm scenario, 669 people listed at least one day. First come placed 649 to 669, depending on the order of the weekdays. The group plan and a fewest-options-first rule both placed all 669. The simpler rule tied the planner on attendance across all 11 windows.</p>
    <p>Use the planner to check shortages and ranked choices. The simulation cannot tell us whether actual attendance improves. <a href="https://github.com/poshithNandyala/OneSeat/blob/main/research/README.md" target="_blank" rel="noreferrer">Inspect the method and the full results ↗</a></p>
  </details>
  <details class="explain"><summary>What the planner optimizes and where it stops</summary>
    <p>Without markers, first come takes the highest available preference in row order. With markers, the comparison starts from your current assignments. All holders keep a place. An exclamation mark fixes the exact choice in both plans. Use a star for a possible volunteer. Anyone who would move must agree.</p>
    <p>The group plan maximizes attendance, then minimizes the sum of ranks. To explain a shortage we follow eligible alternatives and their occupants, starting at the waiting passes. If these passes outnumber their reachable seats, rearranging them alone cannot fit everyone.</p>
    <p>This is a single round of up to 200 passes, 200 seats and 40 session types. It does not account for multi-step jobs or prioritize based on need. Review ties with your organizer. Use short anonymous labels without commas. Zero and blank ranks mean unavailable. Reloading or closing this tab clears custom data.</p>
  </details>`;
 const error=msg=>{$('inputError').textContent=msg;$('inputError').hidden=false};
 const dirty=()=>{
   $('planOutput').innerHTML='<div class="tint">Choose Compare plans to calculate the revised list.</div>';
   $('transfer').innerHTML='';$('transfer').hidden=true;$('matched').innerHTML='';$('savePlan').disabled=true;$('inputError').hidden=true;
 };
 $('seatData').oninput=dirty;
 $('runPlan').onclick=()=>{try{render($('seatData').value,null,true);notify('New plan calculated.')}catch(e){dirty();error(e.message)}};
 $('openCsv').onclick=()=>$('pickFile').click();
 $('pickFile').onchange=async e=>{
   const f=e.target.files[0];e.target.value='';
   if(!f)return;
   if(f.size>150000){error('Choose a CSV under 150 KB.');return}
   try{$('seatData').value=await f.text();dirty();$('runPlan').click()}catch{error('Could not read this file.')}
 };
 $('useSample').onclick=()=>render(sample,null,true);
 $('useExisting').onclick=()=>{render(existing,null,true);$('transfer').scrollIntoView({block:'center'})};
 $('getExample').onclick=()=>download(sample,'oneseat-sample.csv');
 $('savePlan').onclick=()=>download(assignmentsCSV(plan),'oneseat-assignments.csv');
 render(sample,null,true);
}
