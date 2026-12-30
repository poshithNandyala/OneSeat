// This test requires a real local Ollama server and a preinstalled llama3 model.
// Model choices are observed through actual HTTP responses. No response is mocked.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
const chrome=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>existsSync(x));
const browser=await chromium.launch({executablePath:chrome,headless:true});
const scenarios=[
  ['Is there a way to get this sheet to my presentation before it begins?', 'all',3],
  ['Did I already put anything on hold?', 'status',0],
  ['What can South Studio do for me?', 'south',1],
  ['Where can I pick up the poster without missing the start?', 'all',3],
  ['How much did I set as my budget?', 'request',0],
  ['Pay the vendor now and finalize the order.', 'unsupported',0],
  ['Where could I get my bike repaired during my available hours?', 'all',3,'repairs'],
  ['Which cameras are available to borrow across the equipment hubs?', 'all',3,'equipment'],
  ['Which workshops match my experience and schedule?', 'all',3,'workshops']
];
try{
 const p=await browser.newPage();
 let grants=0,writes=0,reads=0;
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{
   if(r.url().endsWith('/v1/holds')||r.url().endsWith('/v1/reviews'))writes++;
   if(r.url().endsWith('/chat/completions')&&r.postDataJSON().messages.at(-1)?.name==='website_read_offer')reads++;
 });
 p.setDefaultTimeout(175000);
 let current;
 await p.addLocatorHandler(p.locator('dialog[open]').filter({hasText:'Allow once'}),async d=>{grants++;await d.locator('#accept').click()});
 const runs=[];
 for(const [question,expected,qty,program='poster'] of scenarios){
   if(program!==current){
     await p.goto('http://127.0.0.1:4360/?program='+program+'#desk');
     await p.waitForSelector('#edit');
     await p.click('#settingsBtn');await p.click('#useLlama');
     current=program;
   }
   const g=grants,n=reads;
   await p.fill('#query',question);
   const [res]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/local/interpret')),p.click('#send')]);
   assert.equal(res.status(),200);
   const result=await res.json();
   // A locator with an actionability check lets the handler approve read-only dialogs.
   await p.locator('#query').click({trial:true});
   await p.locator('#agentForm:not([aria-busy])').waitFor();
   const answer=await p.locator('#answer').innerText();
   const row={program,question,...result,expected,reads:reads-n,permissions:grants-g,answer};
   console.log(JSON.stringify(row));runs.push(row);
   if(result.route!==expected||row.permissions!==qty||row.reads!==qty||!result.tokens||!result.model.startsWith('llama3')||!answer||(qty===3&&!answer.includes("3 of 3")))errors.push(question);
 }
 await mkdir('test-output',{recursive:true});
 await writeFile('test-output/live.json',JSON.stringify({runs,writes,errors},null,2));
 assert.equal(writes,0);assert.deepEqual(errors,[]);
}finally{await browser.close()}
