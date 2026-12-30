// The matcher only knows pass IDs, resource units and preference costs.
// Exhaustive search is intentional for the tiny, inspectable demonstration.
export function evaluate({passes,slots,holds=[]},adapter,checked=null){
  const active=holds.filter(h=>h.state==='active');
  const choices=passes.map(p=>({id:p.id,options:slots.map(s=>{
    const holder=active.find(h=>h.slot===s.id);
    const facts=adapter.evaluate(p,s);
    const reason=holder ? (holder.pass===p.id?'held':'taken') : s.withdrawn ? 'withdrawn' :
      checked && !checked.includes(s.id) ? 'unchecked' : facts.reason;
    return {...facts,id:s.id,reason,eligible:!reason};
  })}));
  return {choices,active};
}

export function allocate(view,adapter,checked=null) {
  if(view.passes.length>6 || view.slots.length>6)throw RangeError('Batch limit is six passes and six units');
  const idSet=list=>{
    const ids=new Set();
    for(const {id} of list){
      if((typeof id!=='string'&&!Number.isSafeInteger(id))||String(id)===''||String(id) in Object.prototype||ids.has(String(id)))
        throw TypeError('Use distinct, non-empty pass and unit identifiers');
      ids.add(String(id));
    }
  };
  idSet(view.passes);idSet(view.slots);
  const {choices,active}=evaluate(view,adapter,checked);
  if(active.some(h=>!view.passes.some(p=>p.id===h.pass)||!view.slots.some(s=>s.id===h.slot))||
    new Set(active.map(h=>h.pass)).size!==active.length||new Set(active.map(h=>h.slot)).size!==active.length)
    throw TypeError('Active holds must be a valid one-to-one assignment');
  if(choices.some(p=>p.options.some(o=>o.eligible&&!Number.isFinite(o.cost))))throw TypeError('Each eligible pair needs a finite numeric cost');
  const fixed=Object.fromEntries(active.map(h=>[h.pass,h.slot]));
  const waiting=choices.filter(p=>!Object.hasOwn(fixed,p.id)).map(p=>({
    id:p.id,options:p.options.filter(o=>o.eligible).sort((a,b)=>a.cost-b.cost)
  }));
  function greedy(queue){
    const plan={...fixed},used=new Set(Object.values(fixed));
    for(const {id,options} of queue){
      const o=options.find(o=>!used.has(o.id));
      if(o){used.add(o.id);plan[id]=o.id}
    }
    return plan;
  }
  let best=null,total=-1,min=Infinity;
  const plan={...fixed}, used=new Set(Object.values(fixed));
  function visit(i,cost){
    if(i===waiting.length){
      if(used.size>total || (used.size===total && cost<min)){
        total=used.size;min=cost;best={...plan};
      }
      return;
    }
    const p=waiting[i];
    for(const o of p.options){
      if(used.has(o.id))continue;
      used.add(o.id);plan[p.id]=o.id;
      visit(i+1,cost+o.cost);
      used.delete(o.id);delete plan[p.id];
    }
    visit(i+1,cost);
  }
  visit(0,0);
  return {choices,first:greedy(waiting),fewest:greedy([...waiting].sort((a,b)=>a.options.length-b.options.length)),best};
}


// Consider one voluntary move at a time. Every other commitment stays fixed.
// Only offer a move if it preserves everyone in the baseline and serves more.
export function relief(view,adapter,current=allocate(view,adapter)){
 const moves=[];
 const holds=view.holds??[];
 for(const old of holds.filter(h=>h.state==='active')){
   const free={...view,holds:holds.filter(h=>h!==old)};
   const options=evaluate(free,adapter).choices.find(p=>p.id===old.pass).options;
   for(const unit of options.filter(o=>o.eligible&&o.id!==old.slot)){
     const proposed={...old,slot:unit.id};
     const next=allocate({...free,holds:[...free.holds,proposed]},adapter).best;
     if(Object.keys(current.best).some(id=>!Object.hasOwn(next,id)))continue;
     const gained=Object.keys(next).filter(id=>!Object.hasOwn(current.best,id));
     if(!gained.length)continue;
     moves.push({pass:old.pass,hold:old.id,from:old.slot,to:unit.id,gained,
       before:Object.keys(current.best).length,after:Object.keys(next).length,plan:next,cost:unit.cost});
   }
 }
 return moves.sort((a,b)=>b.after-a.after||a.cost-b.cost);
}
