import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findOpening,planSchedule,assignmentsCSV,scheduleCSV} from '../sdk/event.js';
const fixture=(ranks,capacities)=>scheduleCSV({ranks,capacities,names:capacities.map((_,j)=>'S'+j),passes:ranks.map((_,p)=>'P'+p)});
function independent(ranks,capacity,current=[],fixed=[]){
 const free=[...capacity];let served=-1,rank=Infinity;
 function visit(i,total,cost){
   if(i===ranks.length){
     if(total>served||(total===served&&cost<rank)){served=total;rank=cost}
     return;
   }
   if(!(current[i]>=0))visit(i+1,total,cost);
   for(const [j,r] of ranks[i].entries()){
     if(!r||!free[j]||(fixed.includes(i)&&current[i]!==j))continue;
     free[j]--;visit(i+1,total+1,cost+r);free[j]++;
   }
 }
 visit(0,0,0);return [served,rank];
}
function verify(ranks,capacities){
 const s=planSchedule(fixture(ranks,capacities)),used=capacities.map(()=>0);
 let cost=0;
 for(const [i,j] of s.best.entries()){
   if(j<0)continue;
   assert(ranks[i][j]>0);
   used[j]++;assert(used[j]<=capacities[j]);
   cost+=ranks[i][j];
 }
 assert.deepEqual([s.best.length-s.waiting.length,cost],independent(ranks,capacities));
 let allocation=s.first;
 let size=allocation.filter(x=>x!==-1).length;
 for(let path;(path=findOpening(s,allocation));){
   allocation=path.next;
   assert.equal(allocation.filter(x=>x!==-1).length,++size);
   assert(size<=ranks.length);
 }
 assert.equal(size,s.best.length-s.waiting.length);
 const w=s.shortfall;
 assert.equal(w.missing,s.waiting.length);
 assert.equal(w.people.length-w.slots,s.waiting.length);
 for(const p of w.people)ranks[p].forEach((r,j)=>{if(r)assert(w.options.includes(j))});
 for(const j of w.options)assert.equal(used[j],capacities[j]);
 if(w.options.length){
   const next=capacities.slice();next[w.options[0]]++;
   const revised=planSchedule(fixture(ranks,next));
   assert.equal(revised.waiting.length,s.waiting.length-1);
 }
}
test('batch assignment matches exhaustive optimum on all 512 matrices and 600 ranked groups',()=>{
 for(let k=0;k<512;k++)verify(Array.from({length:3},(_,i)=>[0,1,2].map(j=>k&(1<<(i*3+j))?1+i+j:0)),[1,1,1]);
 let s=113;
 const rand=n=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(s*n/4294967296)};
 for(let i=0;i<600;i++){
   const capacities=Array.from({length:1+rand(4)},()=>rand(4));
   verify(Array.from({length:1+rand(6)},()=>capacities.map(()=>rand(3)?1+rand(99):0)),capacities);
 }
});
test('200-pass event handles full capacity, empty rows, deterministic ties and export',()=>{
 const ranks=Array.from({length:200},(_,i)=>[1,i<90?2:0]);
 const s=planSchedule(fixture(ranks,[110,90]));assert.equal(s.waiting.length,0);
 assert.equal(assignmentsCSV(s).split('\n').length,201);
 assert.deepEqual(planSchedule(scheduleCSV(s)),s);
 verify([[0,0],[0,0]],[2,2]);
});
test('reject invalid, ambiguous and formula-like data',()=>{
 for(const data of ['Pass,A\nCapacity,201\nA,2','Pass,A\nCapacity,0\n=X,1','Pass,B\nCapacity,1\nP,1\np,2','Pass,A,A\nCapacity,2,1\nP,1,2','Pass,A\nCapacity,1\nP,-1','Pass,A\nCapacity,1\nP'])assert.throws(()=>planSchedule(data));
});
test('shortest voluntary chain, protected participants and invalid assignments',()=>{
 const plan=planSchedule(fixture([[1,2,0],[0,1,2],[1,0,0]],[1,1,1]));
 const path=findOpening(plan);
 assert.deepEqual(path.next,[1,2,0]);
 assert.deepEqual(path.steps.map(s=>s.pass),[1,0,2]);
 assert.equal(findOpening(plan,plan.first,[0]),null);
 assert.equal(findOpening(plan,plan.first,[1]),null);
 assert.throws(()=>findOpening(plan,[0,1,0]));
 assert.throws(()=>findOpening(plan,[2,1,0]));
});
test('existing and fixed assignments round trip and never displace a holder',()=>{
 const csv='Pass,A,B,C\nCapacity,1,1,1\nP1,1*,2,\nP2,,1*,2\nP3,1,,';
 const flexible=planSchedule(csv);
 assert.equal(scheduleCSV(flexible),csv);
 assert.deepEqual(flexible.first,[0,1,-1]);
 assert.deepEqual(flexible.best,[1,2,0]);
 assert.deepEqual(findOpening(flexible).next,flexible.best);
 const pinned=planSchedule(csv.replace('1*','1!'));
 assert.deepEqual(pinned.best,pinned.first);
 assert.equal(findOpening(pinned),null);
 assert.throws(()=>findOpening(pinned,flexible.best));
 assert.throws(()=>planSchedule(csv.replace('1*,2','1*,2!')),/two current/);
 assert.throws(()=>planSchedule(csv.replace('P3,1','P3,1!')),/capacity/);
 assert.deepEqual(planSchedule('Pass,A\nCapacity,1\nP1,1\nP2,99*').best,[-1,0]);
});
test('all 512 eligibility patterns with partially fixed existing assignments',()=>{
 for(let k=0;k<512;k++){
   const ranks=[0,1,2].map(i=>[0,1,2].map(j=>k&(1<<(i*3+j))?1+((i*19+j*71+k)%99):0));
   const capacities=[1,1,1],p=planSchedule(fixture(ranks,capacities));
   const current=p.first.map((v,i)=>(i+k)%4===0?-1:v);
   for(const mask of [0,1,2,3,4,5,6,7]){
     const fixed=current.flatMap((v,i)=>v>=0&&(mask&(1<<i))?[i]:[]);
     const s=planSchedule(scheduleCSV({...p,current,fixed}));
     assert.deepEqual([s.best.filter(v=>v>=0).length,s.best.reduce((cost,j,i)=>cost+(j>=0?ranks[i][j]:0),0)],independent(ranks,capacities,current,fixed));
     assert(current.every((v,i)=>v<0||s.best[i]>=0));
     assert(fixed.every(i=>s.best[i]===current[i]));
     assert.equal(s.shortfall.missing,s.waiting.length);
     let currentPlan=s.first;
     for(let path;(path=findOpening(s,currentPlan));)currentPlan=path.next;
     assert.equal(currentPlan.filter(v=>v===-1).length,s.waiting.length);
   }
 }
});
