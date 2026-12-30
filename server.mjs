import Fastify from 'fastify';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sites} from './config.mjs';
import {database} from './db/connect.mjs';
import {Refusal} from './service/ledger.mjs';
import {api} from './service/http.mjs';
import {localModel} from './service/local-model.mjs';
import {demo} from './service/demo.mjs';

export async function start(){
  const selected=process.env.SITE?[sites[process.env.SITE]]:Object.values(sites);
  const db=selected.includes(sites.desk)?await database():null;
  const servers=[];
  const close=async()=>{for(const s of servers)await s.close();if(db)await db.stop()};
  try{
    for(const s of selected){
      const app=Fastify({logger:false,bodyLimit:256000,ajv:{customOptions:{removeAdditional:false,coerceTypes:false}}});
      const base=fileURLToPath(new URL('./dist/'+s.id+'/',import.meta.url));
      const artifact=JSON.parse(await fs.readFile(path.join(base,'agent-manifest.json')));
      if(artifact.llm_router.base_url!==s.origin+'/demo/v1')throw Error('Build again with the correct site origins.');
      app.setErrorHandler((e,req,reply)=>{
        if(e instanceof Refusal)return reply.code(e.status).send({reason:e.reason});
        if(e.statusCode&&e.statusCode<500)return reply.code(e.statusCode).send({reason:'invalid_request'});
        console.error('Request failed',e.code||e.name);
        reply.code(503).send({reason:'unavailable'});
      });
      app.addHook('onRequest',async(req,reply)=>{
        reply.header('x-content-type-options','nosniff').header('referrer-policy','no-referrer').header('cache-control','no-store');
        reply.header('content-security-policy',"frame-ancestors 'self' "+(s.id==='desk'?'':sites.desk.origin)+"; object-src 'none'; base-uri 'none'");
      });
      if(s.id==='desk'){api(app,db.pool,s);localModel(app,s)}
      app.get('/health',async()=>{if(s.id==='desk')await db.pool.query('SELECT 1');return {site:s.id,ready:true}});
      app.post('/demo/v1/chat/completions',async(req,reply)=>{
        if(req.headers.authorization||(req.headers.origin&&req.headers.origin!==s.origin))throw new Refusal(403,'no_credentials');
        if(!Array.isArray(req.body?.messages))throw new Refusal(400,'invalid_request');
        return reply.header('x-nsdeploy-llm-route','mock').type('text/event-stream; charset=utf-8').send(demo(req.body));
      });
      const media={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',json:'application/json',woff2:'font/woff2',pdf:'application/pdf',txt:'text/plain',md:'text/plain',hocon:'text/plain',wasm:'application/wasm'};
      app.get('/*',async (req,reply)=>{
        const rel=req.params['*']||'index.html';
        if(rel==='favicon.ico')return reply.code(204).send();
        const file=path.resolve(base,rel),ext=path.extname(file).slice(1);
        if(!file.startsWith(base)||!Object.hasOwn(media,ext)||rel.includes(':')||rel.includes('\\'))throw new Refusal(404,'not_found');
        reply.header('access-control-allow-origin','*').type(media[ext]);
        if(ext==='woff2')reply.header('cache-control','public, max-age=3600');
        return fs.readFile(file).catch(()=>{throw new Refusal(404,'not_found')});
      });
      const host=process.env.SITE?'0.0.0.0':s.host==='[::1]'?'::1':'127.0.0.1';
      await app.listen({port:process.env.SITE?Number(process.env.PORT||s.port):s.port,host});
      servers.push(app);console.log(s.brand+'  '+s.origin+'/');
    }
    return close;
  }catch(e){await close();throw e}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const close=await start();
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>close().then(()=>process.exit(0)));
}

