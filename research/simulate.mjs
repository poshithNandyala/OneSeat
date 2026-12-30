import {planSchedule,scheduleCSV} from '../sdk/event.js';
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
 let count=0;
 for(const r of rows){
   const j=order.find(j=>r[j]&&left[j]);
   if(j!==undefined){left[j]--;count++}
 }
 return count;
}
const sum=a=>a.reduce((x,y)=>x+y,0);
const mean=a=>Number((sum(a)/a.length).toFixed(2));
const stats=[];
for(let h=0;h<11;h++){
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
   orders.forEach((order,k)=>{fc[k]+=greedy(ranks,order);fewest[k]+=greedy(sorted,order)});
 }
 assert(Math.max(...fc,...fewest)<=exact);
 stats.push({window:h+1,eligible,firstMean:mean(fc),firstMin:Math.min(...fc),firstMax:Math.max(...fc),fewestMean:mean(fewest),fewestMax:Math.max(...fewest),exact});
}
console.table(stats);
const report={completed:data.length,groups:groups.map(a=>a.length),seatsPerDay:20,dayOrders:orders.length,stats};
await writeFile('evidence/workshop-simulation.json',JSON.stringify(report,null,2)+'\n');
