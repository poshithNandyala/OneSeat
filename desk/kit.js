import {benchmark} from './sdk/benchmark.js';
import {allocate} from './sdk/index.js';
import {workshop} from './adapters/workshop.js';
import {$,icon,esc} from './ui.js';
import {sites} from './config.js';
export function developer(){
 const data=workshop.seed();
 $('kit').innerHTML=`
  <div class="sectionHero"><div class="kicker"><i></i> OneSeat / Developer kit</div>
    <h1>Connect your own sites.</h1>
    <p>Publish the resources your site can offer. Reuse the matching and voluntary switch code across appointments, equipment, workshops and printing.</p></div>
  <div class="double">
   <article class="panel"><div class="eyebrow">01 / Connect a provider</div><h2>Publish your offers</h2>
    <p>Supply a public agent network with a read-only catalog action. Register your units and their revisions with the event operator. Keep everything outside that pool private.</p>
    <div class="flex">${Object.values(sites).map(s=>'<a class="neutral" href="'+s.origin+'/agent-manifest.json" target="_blank" rel="noopener noreferrer">'+s.brand+icon('up',15)+'</a>').join('')}</div>
   </article>
   <article class="panel"><div class="eyebrow">02 / Select eligible options</div><h2>Use the planner</h2>
    <p>Return a cost for each acceptable pass and unit pair. A refusal removes that pair. The small-batch planner (up to six passes) first serves as many passes as possible, then minimizes total cost.</p>
    <pre><code>import { allocate, relief } from './oneseat.js';
import { resourceAdapter } from './resources.js';

const adapter = resourceAdapter('equipment');
const view = { ...adapter.seed(), holds: [
  { pass: 'asha', slot: 'south', state: 'active' }
] };
const plan = allocate(view, adapter);
console.log(plan.best);
console.log(relief(view, adapter));</code></pre>
    <a href="./sdk/index.js" download="oneseat.js">Download planner ↓</a> &nbsp; <a href="./adapters/resources.js" download>Resource adapters ↓</a> &nbsp; <a href="./sdk/event.js" download>Capacity planner ↓</a>
   </article>
  </div>
  <section class="block"><div class="eyebrow">03 / Build an adapter</div><h2>Workshop seats</h2>
   <p class="muted">A morning pass can use Lab A or Lab B. An afternoon pass is independent. Change the input to run the same planner locally. This example does not reserve seats. <a href="#plan">Try up to 200 passes in the event planner ↗</a></p>
   <div class="double"><div><label>Morning lab availability<select id="labAvailability"><option value="">Both labs available</option><option value="labA">Lab A full</option><option value="labB">Lab B full</option><option value="all">Both labs full</option></select></label></div>
   <div class="tint" id="labResult" aria-live="polite"></div></div>
   <div class="flex links"><a href="./adapters/workshop.js" download>Workshop adapter ↓</a><a href="./adapters/poster.js" download>Print adapter ↓</a><a href="./license.txt" target="_blank">License ↗</a></div>
  </section>
  <section class="block"><div class="eyebrow">04 / Enforce the limit</div><h2>Where a plan becomes a hold</h2>
    <p>Each participating provider allocates event inventory to a shared PostgreSQL service. A review binds the exact pass, slot, current terms and expiry. After approval the server enforces one active hold per pass and one per slot, then stores the receipt with the decision.</p>
    <p>The relief function checks whether one volunteer could switch to a free alternative while keeping everyone else’s existing hold fixed. A reviewed switch rechecks both the replacement and the gain before committing both changes in one transaction. The original expiry still applies.</p><p>If a response disappears, query the original operation. Never repeat an uncertain reservation. A second request with a different ID for that pass is also blocked until release or expiry.</p>
    <div class="flex links"><a href="#lab">Try the failure test</a><a href="./one_seat.network.json" target="_blank">Agent network ↗</a><a href="./sdk/README.md" target="_blank">Interface guide ↗</a></div>
  </section>
  <section class="block"><div class="eyebrow">05 / Test the planner</div>
    <h2>Does the group plan always help?</h2>
    <p>Three passes and three shops give nine possible pairs. Turn every pair on or off and you get 512 patterns. This check runs all of them in your browser and compares each plan with a separate exhaustive count.</p>
    <div class="buttons"><a href="./sdk/benchmark.js" target="_blank" rel="noopener">Read the test ↗</a><button id="benchRun" class="primary">Run 512 comparisons</button></div>
    <div id="benchScores" aria-live="polite"></div>
  </section>`;
 $('benchRun').onclick=()=>{
   const {scores,rows}=benchmark();
   const line=(key,name)=>'<div class="fact spread"><span>'+name+'</span><b>'+scores[key]+' / '+rows.length+'</b></div>';
   $('benchScores').innerHTML='<h3>Patterns reaching maximum attendance</h3>'+
     line('first','First come, first served')+line('fewest','Fewest options first')+line('best','OneSeat')+
     '<p>OneSeat found room for more people than first come, first served in '+(rows.length-scores.first)+' patterns. They tied in '+scores.first+'.</p>'+
     '<p class="muted">Every pattern counts equally. We keep the sample walking times, pickup preferences and presenter order fixed. This synthetic check measures coverage only. It cannot predict how often real customers would benefit.</p>'+
     '<div class="links flex"><a id="saveResults" download="oneseat-patterns.csv">Download 512 results ↓</a></div>';
   const csv=['mask,first,fewest,best,reference',...rows.map(r=>[r.mask,r.first,r.fewest,r.best,r.reference].join(','))].join('\n');
   $('saveResults').href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);
 };
 $('labAvailability').onchange=()=>{
    const unavailable=$('labAvailability').value;
    for(const s of data.slots)s.withdrawn=unavailable===s.id||(unavailable==='all'&&s.id!=='labC');
    const result=allocate(data,workshop);
    const name=id=>id?'Lab '+id.slice(-1):'No eligible seat';
    $('labResult').innerHTML='<b>Morning · '+esc(name(result.best.morning))+'</b><br>Afternoon · '+esc(name(result.best.afternoon));
 };
 $('labAvailability').onchange();
}

