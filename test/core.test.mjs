import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {database} from '../db/connect.mjs';
import {createRoom,run} from '../service/ledger.mjs';
import {allocate} from '../sdk/index.js';
import {poster,verifyQuote,catalog} from '../adapters/poster.js';

let db;const rooms=[];
before(async()=>{db=await database({test:true})});
after(async()=>{if(db){await db.pool.query('DELETE FROM oneseat.rooms WHERE id=ANY($1::uuid[])',[rooms]);await db.stop()}});
async function setup(kind){
  const id=await createRoom(db.pool,kind);
  rooms.push(id);
  const doIt=(action,args)=>run(db.pool,id,action,args);
  async function review(pass,slot,hold){
    const s=await doIt();
    return doIt('review',{kind:hold?'release':'hold',pass,slot,hold,passVersion:s.passes.find(p=>p.id===pass).version,slotVersion:s.slots.find(t=>t.id===slot).version});
  }
  return {id,doIt,review};
}
test('all 512 eligibility matrices, independent reference table, including no choices',()=>{
  const ids=[0,1,2], passes=ids.map(id=>({id})), slots=ids.map(id=>({id}));
  for(let bits=0;bits<512;bits++){
    const valid=(p,s)=>Boolean(bits&(1<<(3*p+s)));
    const cost=(p,s)=>(p+1)*(s+1);
    const got=allocate({passes,slots},{evaluate:(p,s)=>({cost:cost(p.id,s.id),reason:valid(p.id,s.id)?null:'invalid'})}).best;
    const assignments=Object.entries(got);
    assert.equal(new Set(Object.values(got)).size,assignments.length);
    assert(assignments.every(([p,s])=>valid(+p,s)));
    let score=Infinity;
    for(let a=-1;a<3;a++)for(let b=-1;b<3;b++)for(let c=-1;c<3;c++){
      const units=[a,b,c].filter(n=>n!==-1);
      if(new Set(units).size!==units.length)continue;
      let v=0;
      [a,b,c].forEach((s,p)=>v+=s===-1?100:valid(p,s)?cost(p,s):Infinity);
      score=Math.min(v,score);
    }
    assert.equal(100*(3-assignments.length)+assignments.reduce((r,[p,s])=>r+cost(+p,s),0),score);
  }
});
test('2 to 3 and the one-minute boundary, decline, untrusted price',()=>{
  const view=poster.seed(), calc=()=>allocate(view,poster);
  assert.deepEqual(calc().first,{asha:'north',ravi:'central'});
  assert.deepEqual(calc().best,{asha:'south',ravi:'central',noor:'north'});
  assert.equal(Object.keys(allocate(view,poster,['north','central']).best).length,2);
  view.slots[2].terms.delay=10;assert.equal(Object.keys(calc().best).length,3);
  view.slots[2].terms.delay++;assert.equal(Object.keys(calc().best).length,2);
  assert.equal(verifyQuote('north',{...catalog('north'),price:10}),null);
});
for(const samePass of [true,false])test(samePass?'100 simultaneous different slots, one pass':'100 simultaneous passes, same unit',async()=>{
  for(let i=0;i<100;i++){
    const {id,doIt,review}=await setup();
    const [a,b]=await Promise.all([review('asha','north'),samePass?review('asha','south'):review('noor','north')]);
    const results=await Promise.all([doIt('hold',{id:a.id}),doIt('hold',{id:b.id})]);
    assert.deepEqual(results.map(r=>r.result.reason).sort(),[samePass?'active_pass':'taken','held'].sort());
    const counts=await db.pool.query("SELECT id FROM oneseat.holds WHERE room=$1 AND state='active'",[id]);
    assert.equal(counts.rowCount,1);
    assert.equal(counts.rows[0].id,results.find(r=>r.result.ok).id);
  }
});
test('drop first answer, compete, recover, release and block stale requests',async()=>{
  const {doIt,review}=await setup();
  const a=await review('asha','south'),b=await review('asha','north'),old=await review('asha','north');
  await doIt('hold',{id:a.id});
  assert.equal((await doIt('hold',{id:b.id})).result.reason,'active_pass');
  assert.equal((await doIt('status',{id:a.id})).hold.state,'active');
  assert.equal((await doIt('hold',{id:a.id})).replay,true);
  const r=await review('asha','south',a.id);
  await assert.rejects(doIt('release',{id:r.id,hold:b.id}),/wrong_operation/);
  await doIt('release',{id:r.id,hold:a.id});
  assert.equal((await doIt('hold',{id:old.id})).result.reason,'changed');
  assert.equal((await doIt('hold',{id:a.id})).hold.state,'released');
  assert.equal((await doIt()).holds.length,0);
});
test('expiry, new availability, isolation, and terms changing before approval',async()=>{
  const {id,doIt,review}=await setup(),other=await setup();
  const a=await review('asha','south');
  await assert.rejects(other.doIt('status',{id:a.id}),/unknown_operation/);
  await doIt('edit',{slot:'south',version:1,delay:11,withdrawn:false});
  assert.equal((await doIt('hold',{id:a.id})).result.reason,'changed');
  await assert.rejects(review('asha','south'),/ineligible/);
  const b=await review('asha','north');
  await doIt('hold',{id:b.id});
  await db.pool.query("UPDATE oneseat.holds SET expires_at=clock_timestamp()-interval '1 second' WHERE room=$1",[id]);
  assert.equal((await doIt('status',{id:b.id})).hold.state,'expired');
  assert((await doIt('hold',{id:(await review('noor','north')).id})).result.ok);
});
test('workshops use the unchanged ledger, second time block independent',async()=>{
  const {doIt,review}=await setup('workshop');
  const a=await review('morning','labA'),b=await review('morning','labB'),c=await review('afternoon','labC');
  await doIt('hold',a);
  assert.equal((await doIt('hold',b)).result.reason,'active_pass');
  assert((await doIt('hold',c)).result.ok);
  const loss=await review('morning','labA',a.id);
  await doIt('release',{id:loss.id,hold:a.id});
  assert((await doIt('hold',await review('morning','labB'))).result.ok);
  assert.equal((await doIt()).holds.length,2);
});

test('read an afternoon time, budget, ambiguity, and reject out-of-event times',async()=>{
  const {readChanges}=await import('../desk/request.js');
  const current=poster.seed().passes[0].constraints;
  assert.deepEqual(readChanges('Can I make my 5:00 pm session?',current),{});
  assert.deepEqual(readChanges('Session at 4:45 pm, budget ₹480',current).values,{deadline:1005,budget:48000,exclude:[]});
  assert.equal(readChanges('My talk starts at 17:30',current).values.deadline,1050);
  assert(readChanges('Session at 9 am',current).error);
  assert(readChanges('Start at 4 pm or 5 pm?',current).error);
  assert(readChanges('Budget ₹480 or ₹500?',current).error);
});
test('a review past its deadline never reserves even when replayed',async()=>{
  const {id,review,doIt}=await setup();
  const op=await review('asha','south');
  await db.pool.query("UPDATE oneseat.operations SET deadline=clock_timestamp()-interval '1 second' WHERE room=$1",[id]);
  assert.equal((await doIt('status',{id:op.id})).result.reason,'review_expired');
  assert.equal((await doIt('hold',{id:op.id})).result.reason,'review_expired');
  assert((await doIt('hold',{id:op.id})).replay);
  assert.equal((await doIt()).holds.length,0);
});

test('inspectable benchmark, fixed unit zero and invalid snapshots',async()=>{
  const {benchmark}=await import('../sdk/benchmark.js');
  const {scores,rows}=benchmark();
  assert.equal(rows.length,512);
  assert.equal(scores.best,512);
  assert(scores.first<scores.best);assert(scores.fewest<=scores.best);
  const holds=[{state:'active',pass:1,slot:0}];
  const view={passes:[{id:1}],slots:[{id:0},{id:2}],holds};
  const adapter={evaluate:()=>({cost:1})};
  assert.deepEqual(allocate(view,adapter).best,{'1':0});
  assert.throws(()=>allocate({...view,holds:[...holds,...holds]},adapter));
  assert.throws(()=>allocate({...view,slots:[{id:'__proto__'}]},adapter));
  assert.throws(()=>allocate(view,{evaluate:()=>({cost:NaN})}));
});

