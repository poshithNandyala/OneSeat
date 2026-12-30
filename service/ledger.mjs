import {randomUUID} from 'node:crypto';
import {poster} from '../adapters/poster.js';
import {workshop} from '../adapters/workshop.js';
import {resourceAdapter,validPreferences} from '../adapters/resources.js';
import {allocate,relief} from '../sdk/index.js';

const adapters={poster,workshop,repairs:resourceAdapter('repairs'),equipment:resourceAdapter('equipment'),workshops:resourceAdapter('workshops')};
export class Refusal extends Error {
  constructor(status,reason){super(reason);this.status=status;this.reason=reason}
}
const requireThat=(ok,status,code)=>{if(!ok)throw new Refusal(status,code)};

async function transaction(pool,fn){
  const c=await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query('SET LOCAL search_path = oneseat, pg_catalog');
    const rows=async(text,args)=>(await c.query(text,args)).rows;
    const value=await fn(rows);
    await c.query('COMMIT');
    return value;
  }catch(e){
    await c.query('ROLLBACK').catch(()=>{});
    throw e;
  }finally{c.release()}
}

export async function createRoom(pool,kind='poster'){
  const id=randomUUID(),seed=adapters[kind].seed();
  await transaction(pool,async q=>{
    await q('INSERT INTO rooms(id,kind) VALUES ($1,$2)',[id,kind]);
    for(const p of seed.passes)await q('INSERT INTO passes(room,id,constraints) VALUES ($1,$2,$3)',[id,p.id,p.constraints]);
    for(const s of seed.slots)await q('INSERT INTO slots(room,id,provider,terms) VALUES ($1,$2,$3,$4)',[id,s.id,s.provider,s.terms]);
  });
  return id;
}

// The room lock is the serialization point for the small event. No remote I/O here.
// Uniqueness in Postgres is independent of application code and applies to every writer.
export async function run(pool,room,action='state',args={}){
  return transaction(pool,async q=>{
    const [r]=await q('SELECT kind FROM rooms WHERE id=$1 AND expires_at>clock_timestamp() FOR UPDATE',[room]);
    requireThat(r,401,'no_room');
    const adapter=adapters[r.kind];
    const event=(reason,pass=null,slot=null,op=null)=>q(
      'INSERT INTO events(room,reason,pass,slot,operation) VALUES($1,$2,$3,$4,$5)',[room,reason,pass,slot,op]);
    const bump=async(p,s)=>{
      await q('UPDATE passes SET version=version+1 WHERE room=$1 AND id=$2',[room,p]);
      await q('UPDATE slots SET version=version+1 WHERE room=$1 AND id=$2',[room,s]);
    };
    const [{now}]=await q('SELECT clock_timestamp() AS now');
    const expired=await q("UPDATE holds SET state='expired' WHERE room=$1 AND state='active' AND expires_at<=$2 RETURNING *",[room,now]);
    for(const h of expired){await bump(h.pass,h.slot);await event('expired',h.pass,h.slot,h.id)}
    const list=async(table,order,filter='')=>q('SELECT * FROM '+table+' WHERE room=$1 '+filter+' ORDER BY '+order,[room]);
    const strip=({room:ignored,...rest})=>rest;
    const load=async()=>{
      const seed=adapter.seed(), all=async (table,order)=>{
        const rows=(await list(table,'id')).map(strip);
        return order.map(t=>rows.find(o=>o.id===t.id));
      };
      return {kind:r.kind,passes:await all('passes',seed.passes),slots:await all('slots',seed.slots),
        holds:(await list('holds','created_at',"AND state='active'")).map(strip)};
    };
    const state=async()=>{
      const view=await load();
      const events=await q('SELECT seq,at,reason,pass,slot,operation FROM events WHERE room=$1 ORDER BY seq DESC LIMIT 24',[room]);
      const plan=allocate(view,adapter);
      return {...view,now,plan,events,moves:relief(view,adapter,plan)};
    };
    if(action==='state')return state();
    if(action==='proposal'){
      const view=await load();
      return allocate(view,adapter,args.checked);
    }
    if(action==='edit'){
      requireThat(r.kind!=='workshop'&&(r.kind!=='equipment'||args.delay===0),403,'wrong_domain');
      const [s]=await q('SELECT * FROM slots WHERE room=$1 AND id=$2',[room,args.slot]);
      requireThat(s&&s.version===args.version,409,'changed');
      const active=await q("SELECT 1 FROM holds WHERE room=$1 AND slot=$2 AND state='active'",[room,s.id]);
      requireThat(!active.length,409,'taken');
      const terms={...s.terms,delay:args.delay};
      await q('UPDATE slots SET terms=$3,withdrawn=$4,version=version+1 WHERE room=$1 AND id=$2',[room,s.id,terms,args.withdrawn]);
      await event(args.withdrawn?'withdrawn':'updated',null,s.id);
      return state();
    }
    if(action==='prefs'||action==='criteria'){
      requireThat(action==='prefs'?r.kind==='poster':validPreferences(r.kind,args.constraints),400,'wrong_domain');
      const [p]=await q('SELECT * FROM passes WHERE room=$1 AND id=$2',[room,args.pass]);
      requireThat(p&&p.version===args.version,409,'changed');
      const active=await q("SELECT 1 FROM holds WHERE room=$1 AND pass=$2 AND state='active'",[room,p.id]);
      requireThat(!active.length,409,'active_pass');
      const constraints=action==='criteria'?args.constraints:{budget:args.budget,deadline:args.deadline,exclude:args.exclude};
      await q('UPDATE passes SET constraints=$3,version=version+1 WHERE room=$1 AND id=$2',[room,p.id,constraints]);
      await event('preferences',p.id);
      return state();
    }

    if(action==='review'){
      const view=await load();
      const p=view.passes.find(p=>p.id===args.pass),s=view.slots.find(s=>s.id===args.slot);
      requireThat(p&&s,404,'unknown_option');
      requireThat(p.version===args.passVersion&&s.version===args.slotVersion,409,'changed');
      let move=null;
      if(args.kind==='switch'){
        move=relief(view,adapter).find(m=>m.hold===args.hold&&m.pass===p.id&&m.to===s.id);
        requireThat(move,409,'changed');
      }else if(args.kind==='release'){
        requireThat(view.holds.some(h=>h.id===args.hold&&h.slot===s.id&&h.pass===p.id),409,'inactive');
      }else{
        requireThat(!view.holds.some(h=>h.pass===p.id),409,'active_pass');
        requireThat(!view.holds.some(h=>h.slot===s.id),409,'taken');
        requireThat(!s.withdrawn&&!adapter.evaluate(p,s).reason,409,'ineligible');
      }
      requireThat(args.kind!=='hold'||!args.hold,400,'wrong_operation');
      const terms={passVersion:p.version,slotVersion:s.version,unit:s.terms,hold:args.hold||null,...(move?{move}: {})};
      const [op]=await q("INSERT INTO operations(room,id,kind,pass,slot,terms,deadline) VALUES($1,$2,$3,$4,$5,$6,clock_timestamp()+interval '60 seconds') RETURNING *",
        [room,randomUUID(),args.kind,p.id,s.id,terms]);
      return strip(op);
    }
    const [op]=await q('SELECT * FROM operations WHERE room=$1 AND id=$2',[room,args.id]);
    requireThat(op,404,'unknown_operation');
    async function receipt(replay=false){
      const [hold]=await q('SELECT * FROM holds WHERE room=$1 AND id=$2',[room,op.kind==='release'?op.terms.hold:op.id]);
      return {id:op.id,pass:op.pass,slot:op.slot,kind:op.kind,now,replay,
        result:op.result||{ok:false,reason:now>=op.deadline?'review_expired':'pending'},
        hold:hold?strip(hold):null};
    }
    if(action==='status')return receipt();
    requireThat(action===op.kind && (args.hold||null)===op.terms.hold,409,'wrong_operation');
    if(op.result)return receipt(true);
    const finish=async(ok,reason)=>{
      op.result={ok,reason};
      await q('UPDATE operations SET result=$3 WHERE room=$1 AND id=$2',[room,op.id,op.result]);
      await event(reason,op.pass,op.slot,op.id);
      return receipt();
    };
    const view=await load();
    const p=view.passes.find(p=>p.id===op.pass),s=view.slots.find(s=>s.id===op.slot);
    const active=view.holds.find(h=>h.pass===p.id);
    if(now>=op.deadline)return finish(false,'review_expired');
    if(action==='hold'&&active)return finish(false,'active_pass');
    if(action==='hold'&&view.holds.some(h=>h.slot===s.id))return finish(false,'taken');
    if(p.version!==op.terms.passVersion||s.version!==op.terms.slotVersion)return finish(false,'changed');
    if(action==='switch'){
      if(!active||active.id!==op.terms.hold)return finish(false,'inactive');
      const move=relief(view,adapter).find(m=>m.hold===active.id&&m.to===s.id);
      if(!move||JSON.stringify(move.gained)!==JSON.stringify(op.terms.move.gained)||
         move.before!==op.terms.move.before||move.after!==op.terms.move.after)return finish(false,'changed');
      // The room lock and the same transaction protect both changes. A failed
      // insert rolls back the release. A move never renews the original lease.
      await q("UPDATE holds SET state='released' WHERE room=$1 AND id=$2",[room,active.id]);
      await q('UPDATE slots SET version=version+1 WHERE room=$1 AND id=$2',[room,active.slot]);
      await q("INSERT INTO holds(room,id,pass,slot,state,created_at,expires_at) VALUES ($1,$2,$3,$4,'active',$5,$6)",[room,op.id,p.id,s.id,now,active.expires_at]);
      await event('freed_by_switch',p.id,active.slot,op.id);
    }else if(action==='release'){
      if(!active||active.id!==op.terms.hold)return finish(false,'inactive');
      await q("UPDATE holds SET state='released' WHERE room=$1 AND id=$2 AND state='active'",[room,active.id]);
    }else{
      if(s.withdrawn||adapter.evaluate(p,s).reason)return finish(false,'ineligible');
      await q("INSERT INTO holds(room,id,pass,slot,state,created_at,expires_at) VALUES ($1,$2,$3,$4,'active',$5::timestamptz,$5::timestamptz+interval '120 seconds')",
        [room,op.id,p.id,s.id,now]);
    }
    await bump(p.id,s.id);
    return finish(true,action==='hold'?'held':action==='switch'?'switched':'released');
  });
}

