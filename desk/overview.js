import {$,icon,modal} from './ui.js';
import {planSchedule} from './sdk/event.js';
import {sculpture} from './sculpture.js';
import {symbol} from './program-ui.js';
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
  why:'Only Studio C has the 4K camera Noor needs. Ravi needs a longer loan. Asha can use any camera.'},
 {name:'Workshops',title:'Makerspace · 3 sessions',asset:'seat',
  glyph:'M3 5h18v16H3zM3 10h18M7 3v5m10-5v5M7 14h2m4 0h2m-8 3h2',
  slots:['Lab A','Lab B','Lab C'],ranks:[[3,1,2],[0,1,0],[0,0,1]],
  why:'Noor needs the beginner class in Lab B. Ravi can only make Lab C. Asha qualifies for all three.'},
 {name:'Printing',title:'Poster · 3 print slots',asset:'print slot',slots:['North','Central','South'],
  glyph:'M6 8V3h12v5m-12 9H2V8h20v9h-4M6 13h12v8H6zM18 11h.1',
  ranks:[[1,3,2],[1,0,0],[0,1,2]],why:'Noor must collect at North. Ravi can use Central or South. In this example Asha can reach any shop.'}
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
       'Each person’s agents hold every remaining option that works.',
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

function resourceGallery(art,paused){
 const ids=['equipment','repairs','workshops','poster'];
 const titles=['Camera loan','Bike repair','Workshop seat','Poster printing'];
 const positions=[[13.3,35],[82,32],[14.9,77],[83.2,77]];
 art.innerHTML=sculpture()+ids.map((id,i)=>`<button class="orbit" type="button" data-preview="${id}" aria-label="Preview ${titles[i].toLowerCase()}" style="left:${positions[i][0]}%;top:${positions[i][1]}%">${symbol(id,29)}</button>`).join('')+
   `<div class="carousel"><button id="backArt" aria-label="Previous resource">${icon('right',16)}</button><a id="resourceLink"></a><button id="forwardArt" aria-label="Next resource">${icon('right',16)}</button></div>`;
 let current=0,timer=0,auto=true;
 const manual=i=>{auto=false;show(i)};
 function show(index){
   current=(index+ids.length)%ids.length;
   const active=ids[current];
   for(const obj of art.querySelectorAll('[data-object]'))obj.classList.toggle('on',obj.dataset.object===active);
   for(const btn of art.querySelectorAll('[data-preview]'))btn.setAttribute('aria-pressed',btn.dataset.preview===active);
   for(const el of $('homePrograms').children)el.classList.toggle('featured',el.dataset.program===active);
   $('resourceLink').textContent=titles[current]+' ↗';
   $('resourceLink').setAttribute('aria-label','Open '+titles[current].toLowerCase()+' agents');
   $('resourceLink').href='?program='+active+'#desk';
   $('runCurrent').href=$('resourceLink').getAttribute('href');
   art.dataset.current=active;
   clearTimeout(timer);
   if(auto)timer=setTimeout(advance,6200);
 }
 function advance(){
   if(!auto)return;
   if(paused()||document.querySelector(".actions").matches(":hover,:focus-within")||document.hidden||art.classList.contains('offscreen')||art.matches(':hover,:focus-within')){
     timer=setTimeout(advance,1300);return;
   }
   show(current+1);
 }
 art.querySelectorAll('.orbit').forEach((node,i)=>node.onclick=()=>manual(i));
 $('forwardArt').onclick=()=>manual(current+1);
 $('backArt').onclick=()=>manual(current-1);
 for(const el of $('homePrograms').children){
   el.onpointerenter=e=>{if(e.pointerType==='mouse')show(ids.indexOf(el.dataset.program))};
   el.onfocus=()=>show(ids.indexOf(el.dataset.program));
 }
 let x,y;
 art.addEventListener('touchstart',e=>{x=e.touches[0]?.clientX;y=e.touches[0]?.clientY},{passive:true});
 art.addEventListener('touchend',e=>{
   const dx=e.changedTouches[0]?.clientX-x,dy=e.changedTouches[0]?.clientY-y;
   if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.6)manual(current+(dx>0?-1:1));
 },{passive:true});
 show(current);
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
    `If Asha agrees to switch, Noor can take ${slots[plan.first[0]]}. All three fit with the same resources.`
   ];
   if(overrides[domain])({descriptions,outcomes,why}=customSummary(plan,baseline,slots,names));
   $('assignments').textContent=slots.map((s,j)=>s+' '+(names[owners[j]]||'free')).join(', ');
   for(const button of pick.children)button.setAttribute('aria-pressed',+button.dataset.domain===domain);
   rules.forEach((button,i)=>{
     button.setAttribute('aria-pressed',i===stage);
     button.querySelector('small').textContent=descriptions[i];
   });
   $('domainTitle').textContent=title;
   const chosen=['repairs','equipment','workshops','poster'][domain];
   $('openNetwork').href='?program='+chosen+'#desk';
   $('openNetwork').textContent='Run the '+['repair','equipment','workshop','printing'][domain]+' agents →';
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
   $('playground').dataset.step=stage;
   $('served').innerHTML=`<b>${served}</b> / 3 <span>people served</span>`;
   $('consequence').textContent=outcomes[stage];
   graph.querySelectorAll('.party').forEach((node,i)=>node.dataset.state=owners.includes(i)?'matched':'waiting');
   const next=$('nextStage');
   next.innerHTML=stage===2?icon('reset',16)+' Compare again':(stage?'Plan for the group':'Limit to one hold')+icon('right',16);
 }
 let playTimer,playing=false,paused=false,started,remaining;
 function stop(){
   clearTimeout(playTimer);
   playing=paused=false;
   $('replay').innerHTML=icon('reset',14)+'Replay';
   $('playground').classList.remove('playing','paused');
 }
 function schedule(ms){
   remaining=ms;started=performance.now();
   playTimer=setTimeout(()=>{
     if(document.hidden||graph.classList.contains('offscreen')||document.body.classList.contains('still')){stop();return}
     stage++;update();
     if(stage===2)stop();else schedule(3600);
   },ms);
 }
 function play(){
   if(document.body.classList.contains('still')){stop();stage=0;update();return}
   if(!playing){
     playing=true;stage=0;update();
     $('playground').classList.add('playing');
     schedule(3600);
   }else if(paused){
     paused=false;schedule(remaining);
   }else{
     clearTimeout(playTimer);
     remaining=Math.max(0,remaining-(performance.now()-started));paused=true;
   }
   $('playground').classList.toggle('paused',paused);
   $('replay').textContent=paused?'▶ Resume':'Ⅱ Pause';
 }
 $('replay').onclick=play;
 $('availability').onclick=()=>{stop();customize()};
 for(const button of pick.children)button.onclick=()=>{stop();domain=+button.dataset.domain;update()};
 for(const button of rules)button.onclick=()=>{stop();stage=+button.dataset.stage;update()};
 $('nextStage').onclick=()=>{stop();stage=(stage+1)%3;update()};
 $('explore').onclick=()=>{
   const still=document.body.classList.contains('still');
   domain=['repairs','equipment','workshops','poster'].indexOf($('artwork').dataset.current);
   $('playground').scrollIntoView({behavior:still?'instant':'smooth'});
   stop();play();
 };
 addEventListener('hashchange',stop);
 $('motion').addEventListener('click',stop);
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
 const {windows,stats,dayOrders}=survey;
 const input=$('willingness');
 let selected=6;
 const hours=['Before 9 am','9–10 am','10–11 am','11 am–noon','Noon–1 pm','1–2 pm','2–3 pm','3–4 pm','4–5 pm','5–6 pm','After 6 pm'];
 const ticks=['<9','9','10','11','12','1','2','3','4','5','6+'];
 const gap=i=>+(stats[i].exact-stats[i].firstMean).toFixed(2);
 const peak=Math.max(...stats.map((_,i)=>gap(i)));
 const runs=dayOrders*windows[0].draws;
 const chart=$('windows');
 chart.innerHTML=hours.map((label,i)=>`<button type="button" aria-label="${label}, average gap ${gap(i)}" title="${label} · ${gap(i)} places">
   <span style="height:${Math.max(3,100*gap(i)/peak)}%"><i></i></span><b>${ticks[i]}</b></button>`).join('');
 $('shareLabels').innerHTML=windows[0].rows.map(r=>'<span>'+r.willingnessThresholdPct+'%</span>').join('');
 const number=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:2});
 function show(){
   const row=i=>windows[i].rows[input.valueAsNumber];
   const t=stats[selected],r=row(selected),pct=r.willingnessThresholdPct+'%',missing=gap(selected);
   const fraction=i=>gap(i)===0?0:Math.min(100,row(i).extraMean*100/gap(i));
   $('gapValue').textContent='Gap '+number(missing);
   $('share').textContent=pct;
   input.setAttribute('aria-valuetext',pct+' chance of volunteering');
   $('windowTime').textContent=hours[selected];
   $('baselineStudy').textContent=number(t.firstMean);
   $('afterStudy').textContent=number(r.matchMean);
   $('bestStudy').textContent=number(t.exact);
   $('recovered').textContent='+'+r.extraMean.toFixed(2);
   $('rangeText').textContent=missing===0?'First come already fit everyone who had a day available. No switches helped.':
    !r.extraMax?'All current choices stay fixed. Nobody can free a place for another participant.':
    `The gain ranged from ${r.extraMin} to ${r.extraMax} placements. ${number(r.unchanged)} of ${number(runs)} runs gained nothing.`;
   Array.from(chart.children).forEach((b,i)=>{
     b.setAttribute('aria-pressed',selected===i);
     const value=hours[i]+', '+number(row(i).extraMean)+' extra placements on average out of a gap of '+number(gap(i));
     b.title=value;b.setAttribute('aria-label',value);
     b.querySelector('i').style.height=fraction(i)+'%';
   });
 }
 Array.from(chart.children).forEach((b,i)=>b.onclick=()=>{selected=i;show()});
 input.oninput=show;
 show();
}
export function initOverview(){
 evidence();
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

 const art=$('artwork');
 resourceGallery(art,()=>paused);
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
