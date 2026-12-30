import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {access,mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {sites} from '../config.mjs';

const official=process.env.AGENTIC_WEB_DIR||join(tmpdir(),'agentic-reference-20261230-b747');
const check=resolve(official,'conformance/check_site.mjs');
await access(check).catch(()=>{throw Error('Set AGENTIC_WEB_DIR to the official agentic-web checkout. See README.md.')});
const run=promisify(execFile);
await mkdir('test-output',{recursive:true});
async function task(name,args){
  const result=await run(process.execPath,args,{maxBuffer:5e6,timeout:240000,windowsHide:true}).catch(e=>e);
  const report=result.stderr+'\n'+result.stdout;
  await writeFile('test-output/'+name+'.txt',report);
  console.log(name,report.split('\n').filter(l=>/^(FAIL|WARN|Result:|OK:|PASS +P[1356])/.test(l)).join('\n')||'See report');
  if(result instanceof Error){
    console.error(name+' failed',result.code,report.slice(-750));
    process.exitCode=1;
  }
}
async function verify(s){
  const local=['127.0.0.1','localhost','[::1]'].includes(new URL(s.origin).hostname);
  const args=[check,s.origin+'/',...(local?['--local-site']:[]),'--scripted-only'];
  if(process.env.CHROME)args.push('--chrome',process.env.CHROME);
  await task(s.id,args);
  if(s.id!=='desk')await task(s.id+'-bridge',['kit/scripts/check_partner.mjs',s.url,'--origin',sites.desk.origin]);
}
const all=Object.values(sites);
await Promise.all([verify(all[0]),verify(all[1])]);
await Promise.all([verify(all[2]),verify(all[3])]);

