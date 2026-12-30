import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const study=JSON.parse(readFileSync(new URL('../evidence/workshop-simulation.json',import.meta.url)));
test('interactive study reports all settings, both zero-gain windows and feasible totals',()=>{
 assert.equal(study.completed,702);
 assert.equal(study.stats.length,11);
 assert.equal(study.windows.length,study.stats.length);
 for(const [i,w] of study.windows.entries()){
   const s=study.stats[i],runs=w.draws*study.dayOrders;
   assert.equal(runs,2400);
   assert.equal(w.window,s.window);
   assert.equal(w.initialMean,s.firstMean);
   assert.deepEqual(w.rows.map(r=>r.willingnessThresholdPct),[0,1,5,10,25,50,100]);
   let last=0;
   for(const r of w.rows){
     assert(r.extraMin>=0&&r.extraMin<=r.extraMean&&r.extraMean<=r.extraMax);
     assert(r.unchanged>=0&&r.unchanged<=runs);
     assert(Math.abs(r.matchMean-w.initialMean-r.extraMean)<.011);
     assert(r.extraMean>=last&&r.matchMean<=s.exact);
     assert.equal(r.extraMax===0,r.unchanged===runs);
     last=r.extraMean;
   }
   assert.equal(w.rows[0].matchMean,w.initialMean);
   assert.equal(w.rows.at(-1).matchMean,s.exact);
 }
 assert.deepEqual(study.windows.filter(w=>w.rows.at(-1).extraMax===0).map(w=>w.window),[1,11]);
 assert.equal(study.windows[6].rows[3].unchanged,96);
});
