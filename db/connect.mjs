import pg from 'pg';
import {mkdir, readFile, writeFile, access} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {resolve} from 'node:path';

export async function database({test=false}={}) {
  const url=test ? process.env.ONESEAT_TEST_DB : process.env.DATABASE_URL;
  let local, options, shutdown;
  const windows = process.platform==='win32';
  if (url) {
    options={connectionString:url};
  } else {
    if (process.env.NODE_ENV==='production') throw Error('Set DATABASE_URL in production.');
    const EmbeddedPostgres=(await import('embedded-postgres')).default;
    const root=resolve('.local', test?'test':'dev');
    await mkdir(root,{recursive:true});
    const secret=root+'/local.secret';
    const password=await readFile(secret,'utf8').catch(async e=>{
      if(e.code!=='ENOENT')throw e;
      const value=randomBytes(32).toString('hex');
      await writeFile(secret,value,{flag:'wx',mode:0o600});return value;
    });
    const port=test?55476:55475;
    const databaseDir=root+'/db';
    local=new EmbeddedPostgres({user:'postgres',password,port,databaseDir,persistent:true,
      postgresFlags:['-h','127.0.0.1'],authMethod:'scram-sha-256',initdbFlags:['--encoding=UTF8','--locale=C'],
      onLog:line=>{if(/fatal|panic|error:/i.test(line)) console.error(line.trim())}});
    if(!await access(databaseDir+'/PG_VERSION').then(()=>true,()=>false))await local.initialise();
    if(windows) {
      const {pg_ctl}=await import('@embedded-postgres/windows-x64');
      const {spawn}=await import('node:child_process');
      const ctl=(...args)=>new Promise((resolve,reject)=>{
        const cp=spawn(pg_ctl,['-D',databaseDir,'-w','-t','15',...args],{windowsHide:true,stdio:'ignore'});
        cp.on('error',reject);
        cp.on('exit',code=>code===0?resolve():reject(Error('Check '+root+'/postgres.log or the running server.')));
      });
      // A terminated terminal may leave this project's Windows postgres running.
      const running=await ctl('status').then(()=>true,()=>false);
      if(running){
        const client=new pg.Client({host:'127.0.0.1',port,database:'postgres',user:'postgres',password,connectionTimeoutMillis:3000});
        try{
          await client.connect();
          const result=await client.query('SHOW data_directory');
          if(resolve(result.rows[0].data_directory)!==resolve(databaseDir))throw Error('Another database is using this port.');
        }finally{await client.end()}
      }else await ctl('start','-o','-h 127.0.0.1 -p '+port,'-l',root+'/postgres.log');
      if(!running)shutdown=()=>ctl('stop','-m','fast');
    } else {
      await local.start();
      shutdown=()=>local.stop();
    }
    options={host:'127.0.0.1',port,database:'postgres',user:'postgres',password};
  }
  const pool=new pg.Pool({...options,max:10,connectionTimeoutMillis:4000,statement_timeout:4500});
  pool.on('error',e=>console.error('Idle connection ended',e.code));
  const stop=async()=>{await pool.end(); if(shutdown)await shutdown()};
  try {
    await pool.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
    return {pool,stop};
  } catch(e) {await stop();throw e}
}

