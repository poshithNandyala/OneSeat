import {planSchedule,scheduleCSV,findOpening} from '../sdk/event.js';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
let text='';
for await(const chunk of process.stdin)text+=chunk;
const data=JSON.parse(text);
const groups=Array.from({length:7},(_,i)=>data.filter((_,j)=>j%7===i));
const names=['Mon','Tue','Wed','Thu','Fri'],capacities=[20,20,20,20,20];
const perms=a=>!a.length?[[]]:a.flatMap(d=>perms(a.filter(v=>v!==d)).map(p=>[d,...p]));
const orders=perms([0,1,2,3,4]);
function greedy(rows,order){
 const left=capacities.slice();
 const assigned=[];
 for(const r of rows){
   const j=order.find(j=>r[j]&&left[j]);
   assigned.push(j??-1);
   if(j!==undefined)left[j]--;
 }
 return assigned;
}
const sum=a=>a.reduce((x,y)=>x+y,0);
const mean=a=>Number((sum(a)/a.length).toFixed(2));
const count=assigned=>assigned.filter(j=>j>=0).length;
const stats=[];
// After first come we cannot simply reassign everyone. Freeze nonvolunteers
// at their actual choices and ask how many more passes could be served.
// These willingness levels are hypothetical. Membership is nested as the
// threshold rises and repeatable across all 120 ways of breaking a tie.
const shares=[0,1,5,10,25,50,100];
const draws=20;
const series=()=>Array(orders.length*draws).fill(0);
const windows=[];
let seed;
function sample(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}


for(let h=0;h<11;h++){
 // Reuse the willingness draws for the same person in every alternative window.
 seed=573;
 const trials=shares.map(percent=>({percent,added:series(),moves:series()}));
 let exact=0,eligible=0;
 const fc=orders.map(()=>0),fewest=orders.map(()=>0);
 for(const rows of groups){
   const ranks=rows.map(r=>r[h]),passes=ranks.map((_,i)=>'P'+i);
   const sorted=ranks.slice().sort((a,b)=>sum(a)-sum(b));
   const result=planSchedule(scheduleCSV({names,capacities,passes,ranks}));
   const n=passes.length-result.waiting.length;
   assert.equal(result.shortfall.missing,result.waiting.length);
   assert(result.best.every((d,i)=>d===-1||ranks[i][d]===1));
   for(const day of [0,1,2,3,4])assert(result.best.filter(d=>d===day).length<=capacities[day]);
   eligible+=ranks.filter(row=>row.some(Boolean)).length;
   exact+=n;
   const samples=Array.from({length:draws},()=>passes.map(()=>100*sample()));
   orders.forEach((order,k)=>{
     const first=greedy(ranks,order);
     fc[k]+=count(first);fewest[k]+=count(greedy(sorted,order));
     if(count(first)===n)return; // All acceptable days tie.
     samples.forEach((willingness,d)=>{
       const index=k*draws+d;
       let last=count(first);
       for(const trial of trials){
         const fixed=first.flatMap((slot,i)=>slot>=0&&willingness[i]>=trial.percent?[i]:[]);
         let current=first;
         for(let opening;(opening=findOpening(result,current,fixed));){
           trial.moves[index]+=opening.steps.length-1;
           current=opening.next;
         }
         assert(fixed.every(i=>current[i]===first[i]));
         assert(current.every((j,i)=>j!==-1||first[i]===-1));
         const total=count(current);
         assert(total>=last&&total<=n);last=total;
         if(trial.percent===100)assert.equal(total,n);
         trial.added[index]+=total-count(first);
       }
     });
   });
 }
 assert(Math.max(...fc,...fewest)<=exact);
 windows.push({window:h+1,draws,initialMean:mean(fc),rows:trials.map(t=>({
   willingnessThresholdPct:t.percent,extraMean:mean(t.added),unchanged:t.added.filter(x=>x===0).length,extraMin:Math.min(...t.added),extraMax:Math.max(...t.added),
   matchMean:mean(t.added.map((v,i)=>v+fc[Math.floor(i/draws)])),moveMean:mean(t.moves)
 }))});
 stats.push({window:h+1,eligible,firstMean:mean(fc),firstMin:Math.min(...fc),firstMax:Math.max(...fc),fewestMean:mean(fewest),fewestMax:Math.max(...fewest),exact});
}
console.table(stats);console.table(windows.map(w=>w.rows[3]));
const report={completed:data.length,groups:groups.map(a=>a.length),seatsPerDay:20,dayOrders:orders.length,stats,windows};
await writeFile('evidence/workshop-simulation.json',JSON.stringify(report,null,2)+'\n');
