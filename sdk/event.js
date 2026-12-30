// One event, one pass per row. No network, DOM, dependencies or global state.
// A larger batch uses rectangular minimum-cost assignment (Hungarian algorithm).
// Each capacity unit has one column. An extra dummy column per pass represents
// waiting. Its penalty exceeds the sum of all possible ranks in the event.
export function parseSchedule(text){
  if(typeof text!=='string'||text.length>150000)throw Error('Use a CSV under 150,000 characters.');
  const rows=text.trim().split(/\r?\n/).filter(l=>l.trim()).map(l=>l.split(',').map(s=>s.trim()));
  if(rows.length<3||rows.length>202)throw Error('Use 1 to 200 pass rows after the header and capacity.');
  if(rows[0][0].toLowerCase()!=='pass'||rows[1][0].toLowerCase()!=='capacity')
    throw Error('Start the first two rows with Pass and Capacity.');
  const width=rows[0].length-1;
  if(width<1||width>40)throw Error('Use between 1 and 40 choices.');
  const bad=rows.findIndex(r=>r.length!==width+1);
  if(bad!==-1)throw Error('Row '+(bad+1)+' needs '+(width+1)+' cells. Include empty cells.');
  const clean=(labels,kind)=>{
    if(labels.some(id=>!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,29}$/u.test(id)))throw Error('Use short '+kind+' labels starting with a letter or number. No email addresses or formulas.');
    if(new Set(labels.map(s=>s.toLowerCase())).size!==labels.length)throw Error('Each '+kind+' label must be unique.');
  };
  const names=rows[0].slice(1),passes=rows.slice(2).map(r=>r[0]);
  clean(names,'session');clean(passes,'pass');
  const capacities=rows[1].slice(1).map(n=>{
    if(!/^\d{1,3}$/.test(n))throw Error('Capacity must be a whole number, including zero.');
    return Number(n);
  });
  if(capacities.reduce((a,b)=>a+b,0)>200)throw Error('Use at most 200 seats across all sessions.');
  // A star is a current assignment and an exclamation mark pins it.
  // Without markers the caller gets the original first-come comparison.
  const current=passes.map(()=>-1),fixed=[],used=capacities.map(()=>0);
  const ranks=rows.slice(2).map((r,i)=>r.slice(1).map((n,j)=>{
    if(n===''||n==='0')return 0;
    const cell=/^([1-9]\d?)([*!]?)$/.exec(n);
    if(!cell)throw Error('Use a rank from 1 to 99, optionally followed by * or !. Leave unavailable choices blank.');
    if(cell[2]){
      if(current[i]!==-1)throw Error(passes[i]+' has two current assignments. Mark just one choice.');
      if(++used[j]>capacities[j])throw Error('Current assignments exceed capacity in '+names[j]+'.');
      current[i]=j;
      if(cell[2]==='!')fixed.push(i);
    }
    return Number(cell[1]);
  }));
  return {names,capacities,passes,ranks,...(current.some(j=>j>=0)?{current,fixed}:{})};
}
export function scheduleCSV({names,capacities,passes,ranks,current,fixed=[]}){
  const cell=(i,j,n)=>!n?'':current?.[i]===j?n+(fixed.includes(i)?'!':'*'):n;
  return [['Pass',...names],['Capacity',...capacities],...passes.map((p,i)=>[p,...ranks[i].map((v,j)=>cell(i,j,v))])].map(r=>r.join(',')).join('\n');
}
function solve(matrix){
  const n=matrix.length,m=matrix[0].length;
  const u=new Float64Array(n+1),v=new Float64Array(m+1);
  const owner=new Int32Array(m+1),via=new Int32Array(m+1);
  for(let row=1;row<=n;row++){
    owner[0]=row;
    const seen=new Uint8Array(m+1),dist=new Float64Array(m+1).fill(Infinity);
    let col=0;
    do{
      seen[col]=1;
      const p=owner[col];
      let value=Infinity,next=0;
      for(let j=1;j<=m;j++)if(!seen[j]){
        const d=matrix[p-1][j-1]-u[p]-v[j];
        if(d<dist[j]){dist[j]=d;via[j]=col}
        if(dist[j]<value){value=dist[j];next=j}
      }
      for(let j=0;j<=m;j++){
        if(seen[j]){u[owner[j]]+=value;v[j]-=value}
        else dist[j]-=value;
      }
      col=next;
    }while(owner[col]!==0);
    do{const prev=via[col];owner[col]=owner[prev];col=prev}while(col);
  }
  const result=new Int32Array(n).fill(-1);
  for(let j=1;j<=m;j++)if(owner[j])result[owner[j]-1]=j-1;
  return Array.from(result);
}

export function planSchedule(input){
  const parsed=parseSchedule(input);
  const {ranks,capacities,names,passes,current,fixed=[]}=parsed;
  const allowed=ranks.map((row,i)=>fixed.includes(i)?row.map((v,j)=>j===current[i]?v:0):row);
  const seats=capacities.flatMap((n,j)=>Array(n).fill(j));
  const penalty=99*passes.length+1;
  // A validated current assignment is already feasible. Losing one existing
  // participant costs more than every ordinary waiting and preference cost.
  const matrix=allowed.map((row,i)=>{
    const miss=current?.[i]>=0?penalty*(passes.length+1):penalty;
    return [...seats.map(j=>row[j]||miss*2),...Array(passes.length).fill(miss)];
  });
  const best=solve(matrix).map(c=>seats[c]??-1);
  const remaining=capacities.slice();
  const first=current?.slice()??ranks.map(row=>{
    const j=row.reduce((winner,r,i)=>r&&remaining[i]&&(winner===-1||r<row[winner])?i:winner,-1);
    if(j!==-1)remaining[j]--;
    return j;
  });
  // Starting at unmatched passes, follow acceptable sessions and assigned
  // occupants. Every reached session is full, otherwise there is an augmenting path.
  const waiting=best.flatMap((s,i)=>s===-1?[i]:[]);
  const reached=new Set(waiting),options=new Set();
  for(const p of reached){
    allowed[p].forEach((rank,j)=>{
      if(!rank||options.has(j))return;
      options.add(j);
      best.forEach((s,i)=>{if(s===j)reached.add(i)});
    });
  }
  const slots=[...options].reduce((a,j)=>a+capacities[j],0);
  const shortfall={people:[...reached],options:[...options],slots,missing:reached.size-slots};
  return {...parsed,first,best,waiting,shortfall};
}
export function assignmentsCSV(plan){
  const {names,passes,best,ranks}=plan;
  return ['Pass,Session,Rank,Status',...passes.map((id,i)=>best[i]<0?id+',,,Waiting':
    [id,names[best[i]],ranks[i][best[i]],'Proposed'].join(','))].join('\r\n');
}

export function findOpening(plan,assignments=plan.first,fixed=[]){
 const {capacities,ranks,passes}=plan;
 if(!Array.isArray(assignments)||assignments.length!==passes.length||
    fixed.some(i=>!Number.isInteger(i)||i<0||i>=passes.length))throw Error('Check pass indices');
 const owners=capacities.map(()=>[]),queue=[],parent=new Map(),locked=new Set([...(plan.fixed??[]),...fixed]);
 for(let i=0;i<passes.length;i++){
   const unit=assignments[i];
   if((plan.fixed?.includes(i)&&unit!==plan.current[i])||(plan.current?.[i]>=0&&unit<0))throw Error('Current commitments must be kept');
   if(unit===-1){
     if(!locked.has(i)){queue.push(i);parent.set(i,null)}
     continue;
   }
   if(!Number.isInteger(unit)||!ranks[i][unit]||!owners[unit]||owners[unit].length>=capacities[unit])throw Error('Invalid current assignment');
   owners[unit].push(i);
 }
 // Multi-source BFS starts at the waiting passes. Following a full option
 // costs one voluntary move. First spare unit reached uses the fewest moves.
 const seen=new Set();
 for(const i of queue){
   const preferred=ranks[i].map((_,j)=>j).filter(j=>ranks[i][j]).sort((a,b)=>ranks[i][a]-ranks[i][b]);
   for(const j of preferred){
     if(seen.has(j))continue;
     seen.add(j);
     if(owners[j].length<capacities[j]){
       const steps=[],next=assignments.slice();
       let pass=i,to=j;
       while(pass!==null){
         const from=assignments[pass];
         steps.push({pass,from,to});next[pass]=to;
         to=from;pass=parent.get(pass);
       }
       return {steps,next};
     }
     for(const occupant of owners[j]){
       if(parent.has(occupant)||locked.has(occupant))continue;
       parent.set(occupant,i);queue.push(occupant);
     }
   }
 }
 return null;
}
