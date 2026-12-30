export const shops=[
  {id:'north',name:'North Press',street:'North Gate',ready:985},
  {id:'central',name:'Central Print',street:'Library Square',ready:990},
  {id:'south',name:'South Studio',street:'South Arcade',ready:980}
];
export const people=[
  {id:'asha',name:'Asha',minutes:[10,25,20]},
  {id:'ravi',name:'Ravi',minutes:[30,10,25]},
  {id:'noor',name:'Noor',minutes:[15,15,35]}
];
export const clock=n=>((Math.floor(n/60)+11)%12+1)+':'+String(n%60).padStart(2,'0')+(n<720?' am':' pm');
export function catalog(id){
  const shop=shops.find(s=>s.id===id);
  return {id,provider:shop.name,ready:shop.ready,format:'A0',currency:'INR',price:48000,revision:1};
}
export function verifyQuote(id,raw){
  const expected=catalog(id);
  return raw&&Object.keys(expected).every(k=>raw[k]===expected[k]) ? expected:null;
}
export const poster={
  seed:()=>({
    passes:people.map(p=>({id:p.id,constraints:{deadline:1020,budget:50000,exclude:p.id==='noor'?['central']:[]}})),
    slots:shops.map(s=>({id:s.id,provider:s.id,terms:{...catalog(s.id),delay:0}}))
  }),
  evaluate(pass,slot){
    const c=pass.constraints,t=slot.terms;
    const walk=people.find(p=>p.id===pass.id).minutes[shops.findIndex(s=>s.id===slot.id)];
    const pickup=t.ready+t.delay;
    const arrival=pickup+walk;
    const margin=c.deadline-10-arrival;
    return {walk,pickup,arrival,margin,price:t.price,cost:arrival,
      reason:c.exclude.includes(slot.id)?'excluded':t.price>c.budget?'budget':margin<0?'late':null};
  }
};

