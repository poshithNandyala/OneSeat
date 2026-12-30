import {createRoom,run,Refusal} from './ledger.mjs';
import {programs} from '../adapters/resources.js';
const id={type:'string',format:'uuid'};
const unit={enum:['north','central','south','labA','labB','labC']};
const person={enum:['asha','ravi','noor','morning','afternoon']};
const version={type:'integer',minimum:1,maximum:2147483647};
const int=(minimum,maximum)=>({type:'integer',minimum,maximum});
const array={type:'array',items:unit,uniqueItems:true,maxItems:3};
const schema=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
export function api(app,pool,site){
  const roomKey=req=>{
    const kind=req.headers['x-oneseat-program']||'poster';
    if(!programs.includes(kind))throw new Refusal(400,'wrong_domain');
    return kind==='poster'?'oneseat_room':'oneseat_room_'+kind;
  };
  const limit=new Map();
  const sweep=setInterval(async()=>{
    limit.clear();
    try{await pool.query('DELETE FROM oneseat.rooms WHERE expires_at < clock_timestamp()')}catch{}
  },60000);sweep.unref();
  app.addHook('onClose',async()=>clearInterval(sweep));
  app.addHook('preHandler',async(req,reply)=>{
    if(!req.url.startsWith('/v1/'))return;
    reply.header('cache-control','no-store');
    if(req.headers['x-oneseat']!=='desk'||(req.method!=='GET'&&req.headers.origin!==site.origin))throw new Refusal(403,'origin');
    if(req.method!=='GET'){
      const k=req.ip+':'+(req.url==='/v1/rooms'?'room':'action');
      const n=(limit.get(k)||0)+1;
      if(n>(req.url==='/v1/rooms'?45:600))throw new Refusal(429,'slow_down');
      limit.set(k,n);
    }
  });
  function route(method,url,action,body=null,params=null){
    app.route({url:'/v1'+url,method,schema:{...(body?{body}:{}),...(params?{params}:{})},async handler(req,reply){
      const cookie=roomKey(req);
      const token=req.headers.cookie?.split(/; */).find(v=>v.startsWith(cookie+'='))?.slice(cookie.length+1);
      if(action==='new'){
        if((req.headers['x-oneseat-program']||'poster')!==req.body.kind)throw new Refusal(400,'wrong_domain');
        const room=await createRoom(pool,req.body.kind);
        reply.header('set-cookie',cookie+'='+room+'; HttpOnly; Path=/v1; SameSite=Strict; Max-Age=86400'+(site.origin.startsWith('https:')?'; Secure':''));
        return run(pool,room);
      }
      if(action==='session'){
        if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(token||''))return {kind:null};
        try{return await run(pool,token)}catch(e){if(e.reason==='no_room')return {kind:null};throw e}
      }
      if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(token||''))throw new Refusal(401,'no_room');
      const out=await run(pool,token,action,{...req.body,...req.params});
      if(['hold','switch'].includes(action) && out.result.ok && req.headers['x-demo-drop']==='after-commit'){
        // Keep the fault active for transparent browser retries of this request.
        // The result is already durable. A status GET still has its normal response.
        reply.hijack();reply.raw.destroy();return;
      }
      if(['hold','release','switch'].includes(action)){
        if(!out.result.ok)reply.code(out.result.reason==='review_expired'?410:409);
        else if(action==='hold'&&!out.replay)reply.code(201);
      }
      return out;
    }});
  }
  route('POST','/rooms','new',schema({kind:{enum:programs}}));
  route('GET','/session','session');
  route('GET','/inventory','state');
  route('POST','/proposals','proposal',schema({checked:array}));
  route('POST','/reviews','review',schema({pass:person,slot:unit,kind:{enum:['hold','release','switch']},passVersion:version,slotVersion:version,hold:id},['pass','slot','kind','passVersion','slotVersion']));
  route('POST','/holds','hold',schema({id}));
  route('GET','/operations/:id','status',null,schema({id}));
  route('POST','/holds/:hold/switch','switch',schema({id}),schema({hold:id}));
  route('POST','/holds/:hold/release','release',schema({id}),schema({hold:id}));
  route('PATCH','/slots/:slot','edit',schema({delay:int(0,120),withdrawn:{type:'boolean'},version}),schema({slot:unit}));
  const criteria=schema({budget:int(0,999900),exclude:array,order:array,from:int(0,1439),until:int(1,1439),hours:int(1,24),resolution:int(1080,2160),level:int(1,3)},['budget','exclude','order']);
  route('PATCH','/criteria/:pass','criteria',schema({constraints:criteria,version}),schema({pass:person}));
  route('PATCH','/passes/:pass','prefs',schema({budget:int(0,999900),deadline:int(900,1199),exclude:array,version}),schema({pass:person}));
}

