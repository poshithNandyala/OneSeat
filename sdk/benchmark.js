import {allocate} from './index.js';

// Each of the nine eligibility decisions is independent. These are artificial
// combinations, not a distribution fitted to a shop or a population.
export function benchmark(){
  const ids=[0,1,2];
  const view={passes:ids.map(id=>({id})),slots:ids.map(id=>({id}))};
  const count=plan=>Object.keys(plan).length;
  const costs=[[995,1015,1000],[1015,1000,1005],[1000,1005,1015]];
  const rows=[];
  for(let mask=0;mask<512;mask++){
    const allowed=(p,s)=>!!(mask&(1<<(3*p+s)));
    const adapter={evaluate:({id:p},{id:s})=>({cost:costs[p][s],reason:allowed(p,s)?null:'blocked'})};
    const {first,fewest,best}=allocate(view,adapter);
    // Independent, simple reference: enumerate (-, A, B, C) for each pass.
    let reference=0;
    for(let a=-1;a<3;a++)for(let b=-1;b<3;b++)for(let c=-1;c<3;c++){
      const assignment=[a,b,c],units=assignment.filter(s=>s!==-1);
      if(units.length!==new Set(units).size)continue;
      if(assignment.every((s,p)=>s===-1||allowed(p,s)))reference=Math.max(reference,units.length);
    }
    rows.push({mask,first:count(first),fewest:count(fewest),best:count(best),reference});
  }
  const score=key=>rows.filter(r=>r[key]===r.reference).length;
  return {scores:{first:score('first'),fewest:score('fewest'),best:score('best')},rows};
}

