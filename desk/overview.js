import {$,icon,modal} from './ui.js';
import {planSchedule} from './sdk/event.js';
import {sculpture} from './sculpture.js';
import {survey} from './survey.js';

// Rows describe what a person can use, in preference order. Zero rules out a
// pairing. Only the uncoordinated example grants one person's entire wishlist.
const scenarios=[
 {name:'Repairs',title:'Bike repair · 3 appointments',asset:'appointment',
  glyph:'M13 6a6 6 0 0 0 1 6L4 22l-2-2 10-10a6 6 0 0 1 7-8l-4 4 3 3 4-4a6 6 0 0 1-8 7',
  slots:['09:00','11:00','14:00'],ranks:[[1,2,3],[1,0,0],[0,1,0]],
  why:'Noor starts work at 10 am. Ravi can only come at 11 am. Asha can come at any time.'},
 {name:'Equipment',title:'Media lab · 3 cameras',asset:'camera',
  glyph:'M2 6h5l2-3h6l2 3h5v14H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  slots:['Studio A','Studio B','Studio C'],ranks:[[2,3,1],[0,0,1],[1,2,0]],
  why:'Noor can only collect at C. Ravi can reach A or B. Asha can pick up anywhere.'},
 {name:'Workshops',title:'Makerspace · 3 sessions',asset:'seat',
  glyph:'M3 5h18v16H3zM3 10h18M7 3v5m10-5v5M7 14h2m4 0h2m-8 3h2',
  slots:['Lab A','Lab B','Lab C'],ranks:[[3,1,2],[0,1,0],[0,0,1]],
  why:'Noor can only attend Lab B and Ravi needs Lab C. All three labs work for Asha.'}
];

function customSummary(plan,baseline,slots,names){
   const covered=owners=>new Set(owners.filter(i=>i!==-1)).size;
   const assigned=row=>row.filter(j=>j>=0).length;
   const n=assigned(plan.best),start=assigned(plan.first);
   const duplicate=baseline.filter(i=>i>=0).length-covered(baseline);
   const missing=plan.shortfall;
   const prefs=plan.ranks.map((row,i)=>{
     const labels=slots.filter((_,j)=>row[j]);
     return names[i]+' can use '+(labels.length===3?'any option':labels.length===0?'no options':labels.join(' or '))+'.';
   });
   return {
     why:prefs.join(' '),
     descriptions:[
       'Each agent holds every available option its person can use.',
       'In order, give each person their favorite remaining option that works.',
       'Plan everyone’s options together, serving as many people as possible.'
     ],
     outcomes:[
       duplicate?`${duplicate} extra ${duplicate===1?'hold takes':'holds take'} up space. A person needs only one.`:'Nobody holds a spare option with these choices.',
       start<n?`First come leaves ${3-start} waiting. A different order of assignments can help.`:'With these choices, first come already serves as many people as possible.',
       n<3?`${new Intl.ListFormat('en').format(missing.people.map(i=>names[i]))} ${missing.people.length===1?'has':'have'} just ${missing.slots} usable ${missing.slots===1?'spot':'spots'}. ${3-n} must wait.`:n===start?'All three fit. First come also worked here.':`All three fit. Planning together makes room for ${n-start} more.`
     ]
   };
}

function simulator(){
 const overrides={};
 let domain=0,stage=0;
 const names=['Asha','Noor','Ravi'];
 const pick=document.querySelector('.domainSwitch');
 pick.innerHTML=scenarios.map(({name,glyph},i)=>`<button data-domain="${i}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${glyph}"/></svg>${name}</button>`).join('');
 $('replay').innerHTML=icon('reset',14)+'Replay';
 const rules=document.querySelectorAll('[data-stage]');
 const graph=$('graph');
 graph.innerHTML=`<div class="lane">${names.map((n,i)=>`<div class="party" data-person-index="${i}"><i>${n[0]}</i>${n}</div>`).join('')}</div>
   <svg class="paths" viewBox="0 0 200 180" preserveAspectRatio="none" fill="none"></svg>
   <div class="lane units">${names.map(()=>'<div class="unit"></div>').join('')}</div>`;
 function customize(){
   const {slots,ranks,title}=scenarios[domain];
   const choices=(overrides[domain]||ranks).map(row=>[...row]);
   const d=modal(title,'Who can use each option?',
     `<p>Each checked box is an option that works for that person. Try giving two people just one option in common.</p>
      <table class="eligibility"><thead><tr><th>Pass</th>${slots.map(s=>`<th scope="col">${s}</th>`).join('')}</tr></thead>
       <tbody>${names.map((name,i)=>`<tr><th scope="row">${name}</th>${slots.map((s,j)=>`<td><label><input type="checkbox" id="pair${i}${j}" aria-label="${name} can use ${s}" ${choices[i][j]?'checked':''}></label></td>`).join('')}</tr>`).join('')}</tbody>
      </table>
      <p>Each option has one spot. The first person to ask is Asha, followed by Noor and Ravi. Added options come last in each person’s preferences.</p>
      <div class="buttons"><button class="neutral" id="restoreChoices">Reset example</button><button class="primary" id="saveChoices">Compare again ${icon('right',16)}</button></div>`);
   $('restoreChoices').onclick=()=>{delete overrides[domain];stage=0;d.close();update()};
   $('saveChoices').onclick=()=>{
     const changed=choices.map((row,i)=>{
       const next=row.map((r,j)=>!$('pair'+i+j).checked?0:r||Math.max(...row)+1+j);
       const order=next.filter(Boolean).sort((a,b)=>a-b);
       return next.map(r=>r?order.indexOf(r)+1:0);
     });
     if(JSON.stringify(changed)===JSON.stringify(ranks))delete overrides[domain];
     else overrides[domain]=changed;
     stage=2;d.close();update();
   };
 }
 $('availability').innerHTML=icon('sliders',15)+'Change availability';
 $('availability').onclick=customize;
 function update(){
   const {title,slots,asset}=scenarios[domain];
   const ranks=overrides[domain]||scenarios[domain].ranks;
   let {why}=scenarios[domain];
   const csv=['Pass,First,Second,Third','Capacity,1,1,1',...names.map((n,i)=>[n,...ranks[i]].join(','))].join('\n');
   const plan=planSchedule(csv);
   const allocation=stage===1?plan.first:plan.best;
   const baseline=slots.map((_,j)=>ranks.findIndex(row=>row[j]>0));
   const owners=stage===0?baseline:slots.map((_,i)=>allocation.indexOf(i));
   const served=new Set(owners.filter(p=>p>=0)).size;
   let descriptions=[
    `Asha needs one ${asset}. Her three agents each put a different option on hold.`,
    `Give each person one hold. Asha gets her first choice, ${slots[plan.first[0]]}, but Noor needs it too.`,
    `Offer Asha ${slots[plan.best[0]]} instead. Now all three get a spot they can use.`
   ];
   let outcomes=[
    'Two people are waiting while one person holds three spots.',
    `One spot is free, but Noor can only use ${slots[plan.first[0]]}.`,
    `Everyone has an option they can use. This is a proposed plan, ready for review.`
   ];
   if(overrides[domain])({descriptions,outcomes,why}=customSummary(plan,baseline,slots,names));
   $('assignments').textContent=slots.map((s,j)=>s+' '+(names[owners[j]]||'free')).join(', ');
   for(const button of pick.children)button.setAttribute('aria-pressed',+button.dataset.domain===domain);
   rules.forEach((button,i)=>{
     button.setAttribute('aria-pressed',i===stage);
     button.querySelector('small').textContent=descriptions[i];
   });
   $('domainTitle').textContent=title;
   const chosen=['repairs','equipment','workshops'][domain];
   $('openNetwork').href='?program='+chosen+'#desk';
   $('openNetwork').textContent='Run the '+['repair','equipment','workshop'][domain]+' agents →';
   $('constraints').textContent=why;
   graph.querySelectorAll('.party').forEach((node,i)=>node.classList.toggle('waiting',!owners.includes(i)));
   graph.querySelectorAll('.unit').forEach((node,j)=>{
     const owner=owners[j];
     node.className='unit '+(owner<0?'free':'person'+owner);
     node.innerHTML=`<b>${slots[j]}</b><small>${owner<0?'Free':names[owner]}</small>`;
   });
   graph.querySelector('.paths').innerHTML=owners.map((owner,j)=>{
     if(owner<0)return '';
     const y=30+60*owner,z=30+60*j,d=`M0 ${y} C92 ${y} 108 ${z} 200 ${z}`;
     return `<g class="person${owner}" style="--delay:${j*.095}s"><path class="rail" d="${d}"/><path class="travel" d="${d}" pathLength="100"/><path class="pulse" d="${d}" pathLength="100"/></g>`;
   }).join('');
   $('served').innerHTML=`<b>${served}</b> / 3 <span>people served</span>`;
   $('consequence').textContent=outcomes[stage];
   const next=$('nextStage');
   next.innerHTML=stage===2?icon('reset',16)+' Compare again':(stage?'Plan for the group':'Limit to one hold')+icon('right',16);
 }
 $('replay').onclick=update;
 for(const button of pick.children)button.onclick=()=>{domain=+button.dataset.domain;update()};
 for(const button of rules)button.onclick=()=>{stage=+button.dataset.stage;update()};
 $('nextStage').onclick=()=>{stage=(stage+1)%3;update()};
 update();
}

function miniatures(){
 const frame=body=>`<svg viewBox="0 0 320 144" fill="none" aria-hidden="true">${body}</svg>`;
 const box=(x,y,motif)=>`<g transform="translate(${x},${y})"><rect x="-27" y="-26" width="54" height="54" rx="15" fill="#d5e0ff"/><rect x="-27" y="-30" width="54" height="54" rx="15" fill="#fff" stroke="#c6d6ff"/><path d="${motif}" stroke="#3659f5" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></g>`;
 $('retryArt').innerHTML=frame(`<path d="M56 76H264" stroke="#7c93fb" stroke-dasharray="3 5" stroke-width="2"/>
  <path class="signal" d="M58 76H265" stroke="#3158ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="15 195"/>
  ${box(62,76,'M-11 -14h22v21l-5-3-6 3-6-3-5 3zm6 6H5M-5 -2h6')}
  ${box(258,76,'M-9 -3l6 6L10 -10')}
  <circle cx="160" cy="76" r="18" fill="#fff"/><path d="m155 71 10 10m0-10-10 10" stroke="#f17858" stroke-width="3" stroke-linecap="round"/>`);
 $('planArt').innerHTML=frame(Array.from({length:24},(_,i)=>{
   const x=58+(i%8)*29,y=34+Math.floor(i/8)*30;
   return `<g class="miniSeat" style="--ix:${i%8}"><rect x="${x}" y="${y+4}" width="22" height="22" rx="6" fill="${i===13?'#91b2ff':'#b8cefe'}"/><rect x="${x}" y="${y}" width="22" height="22" rx="6" fill="${i===13?'#3659f8':'#fff'}"/></g>`;
 }).join('')+'<path d="M209 75h10m-5-5v10" stroke="white" stroke-width="2"/>');
 $('testArt').innerHTML=frame(Array.from({length:512},(_,i)=>{
   const x=i%32,y=Math.floor(i/32);
   return `<circle cx="${50+7*x}" cy="${19+7*y}" r="2.35" fill="${i%19===0?'#bfd4ff':'#4466ff'}"/>`;
 }).join('')+'<path class="signalSweep" d="M-30 2H14L64 144H20Z" fill="white" opacity=".52"/>');
}

function evidence(){
 const {rows,window,initialMean}=survey.change;
 const gap=survey.stats[window-1].exact-initialMean;
 const input=$('willingness');
 $('shareLabels').innerHTML=rows.map(r=>'<span>'+r.willingnessThresholdPct+'%</span>').join('');
 input.oninput=()=>{
   const r=rows[input.valueAsNumber],pct=r.willingnessThresholdPct+'%';
   $('share').textContent=pct;
   input.setAttribute('aria-valuetext',pct+' chance of volunteering');
   $('recovered').textContent='+'+r.extraMean.toFixed(2);
   document.querySelector('.studyBar i').style.width=Math.min(100,100*r.extraMean/gap)+'%';
   $('rangeText').textContent=Math.round(r.extraMean/gap*100)+'% of the initial gap closed. '+(r.extraMax?'Individual runs gained '+r.extraMin+' to '+r.extraMax+' places.':'With no volunteers, the initial assignments stand.');
 };
 input.oninput();
}
export function initOverview(){
 evidence();
 $('artwork').innerHTML=sculpture();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let paused=false;
 function motion(off){
   paused=off;
   document.body.classList.toggle('still',off);
   const control=$('motion');
   control.title=off?'Play animations':'Pause animations';
   control.setAttribute('aria-label',control.title);
   control.innerHTML=`<svg width="16" height="16" aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path d="${off?'M4 2 14 8 4 14Z':'M4 3h3v10H4zm5 0h3v10H9z'}"/></svg>`;
 }
 reduced.addEventListener('change',e=>{motion(e.matches);$('motion').hidden=e.matches});
 motion(reduced.matches);
 $('motion').hidden=reduced.matches;
 $('motion').onclick=()=>motion(!paused);
 $('explore').onclick=()=>$('playground').scrollIntoView({behavior:paused?'instant':'smooth'});
 const art=$('artwork');
 art.onpointermove=e=>{
   if(paused||e.pointerType!=='mouse')return;
   const box=art.getBoundingClientRect();
   art.style.setProperty('--shiftX',((e.clientX-box.left)/box.width-.5)*16+'px');
   art.style.setProperty('--shiftY',((e.clientY-box.top)/box.height-.5)*12+'px');
 };
 art.onpointerleave=()=>{art.style.removeProperty('--shiftX');art.style.removeProperty('--shiftY')};
 simulator();
 miniatures();
 const observer=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries)target.classList.toggle('offscreen',!isIntersecting);
 });
 for(const el of document.querySelectorAll('#artwork,.miniArt,#graph'))observer.observe(el);
}
