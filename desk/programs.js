import {$,icon,notify,pair,modal} from './ui.js';
import {api,call,program,printing,shop,person,short} from './client.js';
import {programs,programLink,titles,fee,when,hubs,detail,publicOffer,validPreferences,specification,rejectLabels} from './resources.js';
import {symbol,context} from './program-ui.js';
import {sites} from './config.js';

export function populatePrograms(){
  const description=context[program];
  $('programTitle').textContent=titles[program]+' network';
  $('networkTitle').textContent=description.title;
  $('scenarioText').textContent=description.scenario;
  $('category').textContent=titles[program];
  $('unitTitle').textContent=description.unit;
  $('intro').textContent=description.cue;
  $('deskPrograms').innerHTML=links('desk');
  $('homePrograms').innerHTML=links('desk',false);
  $('send').setAttribute('aria-label','Compare three providers');
}

export function links(screen,indicate=true){
 return programs.map(k=>`<a data-program="${k}" ${indicate&&k===program?'aria-current="page"':''} href="${programLink(k,screen)}">${symbol(k,18)}<span>${titles[k]}</span></a>`).join('');
}

export function resourceSummary(plan,pass,slots){
 const id=plan.best[pass],n=Object.keys(plan.best).length;
 const match=plan.choices.find(p=>p.id===pass);
 const affected=Object.keys(plan.best).filter(p=>!plan.first[p]);
 const lead=id?shop(id)+' · '+detail(slots.find(s=>s.id===id).terms)+' for '+person(pass)+'. ':
   person(pass)+' has no assignment in this plan. ';
 const shift=affected.length&&id&&id!==plan.first[pass]&&plan.first[pass]?
   'Choosing this instead of '+shop(plan.first[pass])+' makes room for '+affected.map(person).join(' and ')+'. ':'';
 const why=!id&&match.options.every(o=>o.reason)?'Check the budget, requirements and remaining capacity. ':'';
 return lead+shift+why+n+' of 3 people fit. This plan creates no holds.';
}

export function editCriteria(pass,apply){
 const c=pass.constraints;
 const field=(id,label,v,type='number',limit='')=>`<label>${label}<input id="${id}" required type="${type}" value="${v}" ${limit}></label>`;
 const times=program==='equipment'?
   `<label>Minimum resolution<select id="resolution"><option value="1080">1080p</option><option value="2160" ${c.resolution===2160?'selected':''}>4K</option></select></label>`+
    field('hours','Hours needed',c.hours,'number','min="1" max="24"'):
    field('from','Available from',when(c.from),'time')+field('until','Finish by',when(c.until),'time');
 const d=modal(titles[program]+' · '+person(pass.id),'Edit requirements',`<form id="preferences">
  <div class="two">${times}</div>
  <div class="two">${field('budget','Budget in ₹',c.budget/100,'number','min="0" max="9999"')}
  ${program==='workshops'?field('level','Experience level',c.level,'number','min="1" max="3"'):''}
  <label>First choice<select id="firstChoice">${c.order.map(id=>`<option value="${id}">${shop(id)}</option>`).join('')}</select></label></div>
  <h3 class="smallTitle">Providers you can use</h3>
  ${hubs.map(id=>`<label class="check"><input type="checkbox" name="allowed" value="${id}" ${c.exclude.includes(id)?'':'checked'}>${shop(id)} · ${detail(publicOffer(program,id))}</label>`).join('')}
  <p id="editError" role="alert"></p>
  <div class="buttons"><button type="button" data-close class="neutral">Cancel</button><button class="primary">Save changes</button></div></form>`);
 $('preferences').onsubmit=async e=>{
   e.preventDefault();
   const get=id=>Number($(id).value);
   const first=$('firstChoice').value;
   const constraints={...c,budget:get('budget')*100,order:[first,...c.order.filter(id=>id!==first)],
     exclude:[...d.querySelectorAll('input[name=allowed]:not(:checked)')].map(e=>e.value)};
   if(program==='equipment')Object.assign(constraints,{resolution:get('resolution'),hours:get('hours')});
   else{
     constraints.from=$('from').valueAsNumber/60000;constraints.until=$('until').valueAsNumber/60000;
     if(program==='workshops')constraints.level=get('level');
   }
   if(!validPreferences(program,constraints)){$('editError').textContent='Check that the finish time is after the start.';return}
   try{
     const view=await api('criteria/'+pass.id,{constraints,version:pass.version},'PATCH');
     d.close();$('answer').hidden=true;apply(view);notify('The group plan has been recalculated.');
   }catch(err){$('editError').textContent=err.message}
 };
}

export function resourceCards({view,who,hold,verified,busy,edit,review}){
 const pass=view.passes.find(p=>p.id===who),c=pass.constraints;
 $('query').placeholder=context[program].question;
 $('settingsRow').innerHTML='<span>'+symbol(program,17)+specification(c)+'</span><button id="edit" '+(hold||busy?'disabled':'')+'>'+icon('edit',15)+' Edit</button>';
 $('edit').onclick=edit;
 const options=view.plan.choices.find(p=>p.id===who).options;
 $('cards').innerHTML=view.slots.map((s,i)=>{
   const t=s.terms,f=options.find(o=>o.id===s.id),best=view.plan.best[who]===s.id;
   const tag=rejectLabels[f.reason]||(best?'Group pick':view.plan.first[who]===s.id?'First choice':'Eligible');
   const score=program==='equipment'?t.hours+' h':when(t.start+t.delay);
   const label=program==='equipment'?'Loan length':program==='repairs'?'Repair starts':'Session starts';
   const detailLine=program==='equipment'?(t.resolution===2160?'4K':'1080p')+' camera':
     program==='repairs'?t.minutes+' min · Finishes '+when(t.start+t.delay+t.minutes):'Level '+t.level+' · '+t.minutes+' min';
   return `<article class="shop offerCard ${best?'best':''}">
     <div class="offerCover cover${i}"><div><span>${label}</span><strong>${score}</strong></div>
     <div class="medallion">${symbol(program,38)}</div><span class="tag ${best?'pick':f.reason?'late':'standard'}">${tag}</span></div>
     <div class="cardbody"><div class="spread"><h3>${shop(s.id)}</h3><b class="price">${fee(t.price)}</b></div>
     <div class="location">${t.unit} · ${detailLine}</div>
     <div class="evidenceLine">${verified(s.id)?'Catalog verified':'Catalog preview'}<a href="${sites[s.id].origin}/${programLink(program,'catalog')}" target="_blank" rel="noreferrer">Visit hub ↗</a></div>
     <button data-id="${s.id}" class="${best&&!hold?'primary':'neutral'}" ${busy||f.reason==='held'||f.eligible&&hold?'disabled':''}>${f.reason==='held'?'Held by you':f.reason?'View details':hold?'Pass in use':'Review slot'} ${icon('right',16)}</button>
     </div></article>`;
 }).join('');
 for(const el of $('cards').querySelectorAll('[data-id]'))el.onclick=call(()=>{
   const id=el.dataset.id,f=options.find(o=>o.id===id);
   if(f.eligible)return review(id);
   const t=view.slots.find(s=>s.id===id).terms;
   const d=modal(shop(id),rejectLabels[f.reason],pair(t.unit,detail(t))+pair('Price',fee(t.price))+pair('Your requirements',specification(c))+
    '<div class="buttons"><button class="neutral" data-close>Close</button>'+(!hold?'<button class="primary" id="editNow">Edit requirements</button>':'')+'</div>');
   if($('editNow'))$('editNow').onclick=()=>{d.close();edit()};
 });
}

export function opportunity(view,pass,onMove,choose,busy){
 const m=view.moves.find(m=>m.pass===pass);
 const latest=view.events.find(e=>e.reason==='switched'&&view.holds.some(h=>h.id===e.operation));
 const slot=latest&&view.events.find(e=>e.operation===latest.operation&&e.reason==='freed_by_switch')?.slot;
 const recipient=slot&&Object.keys(view.plan.best).find(p=>view.plan.best[p]===slot&&p!==latest.pass);
 const el=$('opportunity');
 el.innerHTML='';
 if(!m&&!recipient)return;
 const effect=m?m.plan:view.plan.best;
 const rows=view.passes.map(({id},i)=>{
   const name=person(id);
   const held=view.holds.find(h=>h.pass===id);
   const previous=view.plan.best[id],next=effect[id];
   const changed=m&&previous!==next;
   const cause=changed?(previous?shop(previous):'Waiting'):held?'Held':next?'Available':'Waiting';
   return `<div class="impactRow" style="--step:${i}">
     <span class="avatar ${id}">${name[0]}</span><b>${name}</b>
     <span class="impactFrom">${cause}</span>${changed?icon('right',16):'<span></span>'}
     <strong class="${changed||held?'moved':''}">${next?shop(next):'No match'}</strong>
   </div>`;
 }).join('');
 const map=`<div class="impactMap"><div class="eyebrow">${m?'Proposed changes':'Current plan'}</div>${rows}</div>`;
 if(m){
   const names=m.gained.map(person).join(' and ');
   const unit=view.slots.find(s=>s.id===m.to).terms;
   const term=printing?when(unit.ready+unit.delay):detail(unit);
   el.innerHTML=`<section class="opportunity"><div><div class="eyebrow">Voluntary switch · ${m.before} → ${m.after} people can fit</div>
    <h2>Make room for ${names}</h2><p>${shop(m.to)} (${term}) still meets your requirements. Moving there frees ${shop(m.from)} for ${names}. Your timer stays the same.</p>
    <button class="primary" id="moveHold" ${busy?'disabled':''}>Review switch ${icon('right',17)}</button></div>${map}</section>`;
   $('moveHold').onclick=call(()=>onMove(m));
 }else{
   const taken=view.holds.some(h=>h.pass===recipient);
   const count=view.holds.length;
   const title=taken?person(recipient)+' now holds '+shop(slot):shop(slot)+' is free';
   const detailText=taken?person(recipient)+' took the opening after '+person(latest.pass)+' moved. '+count+' of '+view.passes.length+' people have active holds.':
    'The switch kept '+person(latest.pass)+'’s original timer. '+person(recipient)+' can now review the opening separately.';
   el.innerHTML=`<section class="opportunity"><div><div class="eyebrow">Switch confirmed · ${short(latest.operation)}</div><h2>${title}</h2>
    <p>${detailText}</p>${!taken&&pass!==recipient?`<button id="takeTurn" class="primary" ${busy?'disabled':''}>View as ${person(recipient)} ${icon('right',17)}</button>`:''}</div>${map}</section>`;
   if($('takeTurn'))$('takeTurn').onclick=()=>choose(recipient);
 }
}
