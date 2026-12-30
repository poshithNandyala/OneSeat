// A program describes the terms each hub publishes and the rules its operator
// reciprocally checks. A request ID (pass) and a unit ID are local to a room.
export const hubs=['north','central','south'];
export const titles={repairs:'Bike repairs',equipment:'Equipment',workshops:'Workshops',poster:'Printing'};
export const programs=Object.keys(titles);
export function activeProgram(search){
 const selected=new URLSearchParams(search).get('program');
 return programs.includes(selected)?selected:'repairs';
}
export const promptFor=kind=>'Read the public '+kind+' offer.';
export const programLink=(kind,screen='desk')=>'?program='+kind+'#'+screen;
export const hubName=id=>id[0].toUpperCase()+id.slice(1)+' Hub';
export const when=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
export const fee=price=>'₹'+price/100;
export const rejectLabels={
  time:'Outside your hours',budget:'Over budget',resolution:'Resolution too low',
  duration:'Loan too short',level:'Level required',excluded:'Excluded',held:'Your hold',
  taken:'In use',withdrawn:'Unavailable',unchecked:'Not checked'
};
const general={budget:50000,exclude:[]};
const cases={
 repairs:{
  offers:[
   {unit:'Brake service',start:540,minutes:45,price:45000},
   {unit:'Brake service',start:660,minutes:45,price:35000},
   {unit:'Brake service',start:840,minutes:45,price:40000}
  ],
  passes:[{from:480,until:930},{from:480,until:600},{from:660,until:750}],
  order:['north','central','south'],
  reason:(c,t)=>t.start+t.delay<c.from||t.start+t.delay+t.minutes>c.until?'time':null
 },
 equipment:{
  offers:[
   {unit:'Studio A',resolution:1080,hours:4,price:28000},
   {unit:'Studio B',resolution:1080,hours:6,price:32000},
   {unit:'Studio C',resolution:2160,hours:2,price:48000}
  ],
  passes:[{resolution:1080,hours:2},{resolution:2160,hours:2},{resolution:1080,hours:3}],
  order:['south','north','central'],
  reason:(c,t)=>t.resolution<c.resolution?'resolution':t.hours<c.hours?'duration':null
 },
 workshops:{
  offers:[
   {unit:'Lab A',start:900,minutes:60,level:3,price:35000},
   {unit:'Lab B',start:540,minutes:60,level:1,price:20000},
   {unit:'Lab C',start:720,minutes:60,level:2,price:30000}
  ],
  passes:[{from:480,until:1020,level:3},{from:480,until:1020,level:1},{from:720,until:1020,level:2}],
  order:['central','south','north'],
  reason:(c,t)=>t.level>c.level?'level':t.start+t.delay<c.from||t.start+t.delay+t.minutes>c.until?'time':null
 }
};
export function publicOffer(kind,id){
 const base=cases[kind]?.offers[hubs.indexOf(id)];
 if(!base)throw Error('Unknown resource');
 return {kind,id,provider:hubName(id),currency:'INR',revision:1,...base};
}
export function checkedOffer(kind,id,raw){
 const expected=publicOffer(kind,id);
 return raw&&Object.keys(expected).every(key=>raw[key]===expected[key])?expected:null;
}
export function detail(t){
 const start=t.start+(t.delay||0);
 return t.kind==='equipment'?(t.resolution===2160?'4K':'1080p')+' camera · '+t.hours+' h loan':
   when(start)+'–'+when(start+t.minutes)+(t.kind==='workshops'?' · Level '+t.level:'');
}
export function specification(c){
 return (c.hours?(c.resolution===2160?'4K':'1080p')+' or better · '+c.hours+' h minimum':
   when(c.from)+'–'+when(c.until)+(c.level?' · Level '+c.level:''))+' · '+fee(c.budget)+' max';
}
export function validPreferences(kind,c){
 const number=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 if(!Object.hasOwn(cases,kind)||!number(c.budget,0,999900)||!Array.isArray(c.exclude)||
    !c.exclude.every(x=>hubs.includes(x))||new Set(c.exclude).size!==c.exclude.length||
    !Array.isArray(c.order)||c.order.length!==3||!hubs.every(x=>c.order.includes(x)))return false;
 const sample=cases[kind].passes[0];
 if(Object.keys(c).some(k=>!Object.hasOwn(sample,k)&&!['budget','exclude','order'].includes(k)))return false;
 if(kind==='equipment')return [1080,2160].includes(c.resolution)&&number(c.hours,1,24);
 return number(c.from,0,1439)&&number(c.until,c.from+1,1439)&&(kind!=='workshops'||number(c.level,1,3));
}
export function resourceAdapter(kind){
 if(!Object.hasOwn(cases,kind))throw Error('Unknown program');
 const domain=cases[kind];
 return {
  seed:()=>({
   passes:['asha','noor','ravi'].map((id,i)=>({id,constraints:{...general,exclude:[],...domain.passes[i],order:[...domain.order]}})),
   slots:hubs.map(id=>({id,provider:id,terms:{...publicOffer(kind,id),delay:0}}))
  }),
  evaluate({constraints:c},{id,terms:t}){
   return {cost:c.order.indexOf(id)+1,price:t.price,reason:c.exclude.includes(id)?'excluded':t.price>c.budget?'budget':domain.reason(c,t)};
  }
 };
}
