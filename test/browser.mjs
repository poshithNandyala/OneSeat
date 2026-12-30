import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {sites} from '../config.mjs';

const origins=Object.values(sites).map(s=>s.origin);
const publicRun=process.argv.includes('--deployed');
if(publicRun&&origins.join('|')!=="https://oneseat-poshith.vercel.app|https://oneseat-north-poshith.vercel.app|https://oneseat-central-poshith.vercel.app|https://oneseat-south-poshith.vercel.app")throw Error('Expected the four OneSeat deployments.');
if(!publicRun&&origins.some(o=>!['127.0.0.1','localhost','[::1]'].includes(new URL(o).hostname)))throw Error('Use local demo origins for these tests.');
const chrome=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>existsSync(p));
const b=await chromium.launch({executablePath:chrome,headless:true,args:['--disable-background-networking']});
const out=process.argv.includes('--evidence')?'evidence':'test-output';
await mkdir(out,{recursive:true});
try{
  const p=await b.newPage({viewport:{width:1360,height:950},serviceWorkers:'block'});
  p.setDefaultTimeout(publicRun?90000:10000);
  const errors=[],reads=[],deniedBefore=[],permitted=new Set();
  const key='LOCAL_FAKE_VALUE_FOR_TESTS';
  let external=0,live=false;
  p.on('pageerror',e=>errors.push(e.message));
  if(publicRun)p.on('response',res=>{if(res.status()>=400)console.log(res.status(),new URL(res.url()).pathname.slice(0,55))});
  // Deny off-machine traffic. For the key-routing test, stand in for the provider inside Playwright.
  await p.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(origins.includes(u.origin)){
      if(JSON.stringify(req.headers()).includes(key)||(req.postData()||'').includes(key))errors.push('Key disclosed locally');
      if(u.origin!==sites.desk.origin&&p.url().startsWith(sites.desk.origin)&&!permitted.has(u.origin))deniedBefore.push(u.origin);
      if(u.pathname.endsWith('/chat/completions'))reads.push(req.postDataJSON().messages.at(-1)?.name);
      return route.continue();
    }
    if(live&&u.href==='https://api.otari.ai/api/v1/chat/completions'){
      external++;
      if(req.headers().authorization!=='Bearer '+key)errors.push('Incorrect provider header');
      return route.fulfill({headers:{'access-control-allow-origin':'*','content-type':'text/event-stream'},
        body:'data: '+JSON.stringify({model:req.postDataJSON().model,choices:[{index:0,delta:{role:'assistant',content:'Local provider stand-in'},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n'});
    }
    errors.push('Unexpected external request '+u.origin);return route.abort();
  });
  const shot=async name=>{
    await p.evaluate(async()=>await document.fonts.ready);
    await p.screenshot({path:out+'/'+name+'.png',fullPage:true,animations:'disabled'});
  };
  const text=sel=>p.locator(sel).innerText();
  const wait=(sel,part)=>p.locator(sel).filter({hasText:part}).first().waitFor({state:'visible'});
  const goto=async route=>{await p.click('nav a[href="#'+route+'"]');await p.waitForSelector('#'+route)};
  const yes=()=>p.click('dialog[open] #accept');
  const no=()=>p.click('dialog[open] .buttons .neutral');
  const consent=async(id,ok=true)=>{
    const s=sites[id];
    await wait('dialog[open] h2','Ask '+s.brand);
    if(ok){permitted.add(s.origin);await yes()}else await no();
  };
  const done=()=>p.waitForSelector('#agentForm:not([aria-busy])');
  await p.goto(sites.desk.origin+'/');
  await p.waitForSelector('#overview .system-art');
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:out+'/overview.png',animations:'disabled'});
  await p.click('#motion');
  assert(await p.locator('body.still').count());
  await p.click('#motion');
  await p.click('#replay');await p.click('#replay');
  await wait('#replay','Resume');
  await p.click('#replay');await wait('#replay','Pause');
  await p.click('[data-stage="0"]');await wait('#replay','Replay');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForSelector('#motion',{state:'hidden'});
  assert.equal(await p.locator('.wafer2').evaluate(el=>getComputedStyle(el).animationName),'none');
  for(const program of ['repairs','workshops','poster','equipment']){
    await p.click('[data-preview="'+program+'"]');
    assert.equal(await p.locator('#resourceLink').getAttribute('href'),'?program='+program+'#desk');
    assert.equal(await p.locator('.model3d.on').getAttribute('data-object'),program);
    await p.click('#explore');
    assert.equal(await p.locator('#openNetwork').getAttribute('href'),'?program='+program+'#desk');
  }
  for(const domain of [0,1,2,3]){
    await p.click('[data-domain="'+domain+'"]');
    for(const stage of [0,1,2]){
      await p.click('[data-stage="'+stage+'"]');
      assert.equal(await text('#served b'),String(stage+1));
    }
  }
  await p.click('[data-domain="0"]');
  await p.locator('#playground').screenshot({path:out+'/coordination.png',animations:'disabled'});
  await p.click('#availability');await p.uncheck('#pair02');
  await p.click('#saveChoices');await wait('#consequence','1 must wait');
  assert.equal(await text('#served b'),'2');
  await p.click('#availability');await p.click('#restoreChoices');
  await p.click('#nextStage');assert.equal(await text('#served b'),'2');
  await p.click('#nextStage');assert.equal(await text('#served b'),'3');
  const legend=await p.locator('.legend span').evaluateAll(items=>items.map(el=>getComputedStyle(el,'::before').background));
  assert.equal(legend.length,2);assert.notEqual(legend[0],legend[1]);
  await p.locator('#evidence').screenshot({path:out+'/evidence.png',animations:'disabled'});
  await p.locator('#willingness').press('Home');await wait('#recovered','+0.00');
  await p.locator('#willingness').press('End');await wait('#recovered','+5.80');
  await p.locator('#willingness').press('Home');
  for(let i=0;i<3;i++)await p.locator('#willingness').press('ArrowRight');
  await wait('#recovered','+5.52');
  assert.equal(await p.locator('#windows button').count(),11);
  await p.locator('#windows button').first().click();await wait('#rangeText','No switches helped');
  await p.locator('#windows button').nth(6).click();await wait('#rangeText','96 of 2,400');
  await p.click('a[href="#lab/recovery"]');await p.waitForSelector('#testStep');
  await goto('overview');await p.click('a[href="#kit/benchmark"]');await p.waitForSelector('#benchRun');
  await goto('overview');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.waitForSelector('#tryForm #send:enabled');
  await p.fill('#query','Check my hold status.');await p.click('#send');await done();
  await wait('#quickReply','No active hold');
  await goto('desk');await wait('#answer','No active hold');
  await p.fill('#query','');
  await shot('network');
  await p.click('#deskPrograms [data-program=poster]');await p.waitForSelector('#settingsRow #edit');
  await wait('#category','Printing');
  await shot('desk');
  console.log('PASS Interactive overview, adjustable constraints, reduced motion and shared browser agent session');
  await goto('lab');await shot('lab');
  assert.deepEqual(await p.locator('.count').allTextContents(),['2 / 3','3 / 3']);
  await p.click('.explain summary');assert.equal(await p.locator('.explain td.chosen').count(),3);
  await p.click('#delay');await yes();await wait('#delay','Restore South');
  assert.deepEqual(await p.locator('.count').allTextContents(),['2 / 3','2 / 3']);
  await p.click('#delay');await yes();await wait('#delay','Delay South');
  await goto('desk');await p.click('#send');
  await consent('north');await consent('central');await consent('south',false);await done();
  assert.match(await text('#answer'),/Partial check.+2 of 3/);
  assert(!permitted.has(sites.south.origin));
  assert.deepEqual(await p.locator('.peer small').allTextContents(),['Verified','Verified','Declined']);
  await p.click('#send');for(const id of ['north','central','south'])await consent(id);
  await done();
  assert.match(await text('#answer'),/5 minutes later.+Noor.+3 of 3/);
  assert.deepEqual(deniedBefore,[]);
  assert.equal(await p.locator('.peer[data-state="verified"]').count(),3);
  assert.equal(reads.filter(n=>n==='website_read_offer').length,5);
  assert(reads.includes('website_evaluate_options'));
  await p.click('#logBtn');await wait('.log','South Hub · verified catalog');await p.keyboard.press('Escape');
  console.log('PASS Cross-origin consent, denial, browser agent tools, cutoff and group comparison');
  await p.click('[data-id=south]');await wait('dialog[open] h2','Review your hold');await no();
  await p.waitForFunction(()=>document.querySelectorAll('dialog').length===0);
  assert.equal(await text('#activeHold'),'');
  await p.click('[data-id=south]');await yes();await wait('#activeHold','South Studio held');
  await p.reload();await p.waitForSelector('#release');
  await p.fill('#query','Check my hold status.');await p.click('#send');await done();
  assert.match(await text('#answer'),/temporary hold at South Studio/);
  await p.click('#profile');await p.click('[data-person=noor]');await wait('#profile','Noor');
  await p.click('#edit');await p.fill('#budget','400');await p.click('#preferences button.primary');await wait('#settingsRow','400 budget');
  await p.click('#profile');await p.click('[data-person=asha]');
  await p.click('#release');await yes();await p.waitForSelector('#release',{state:'detached'});
  console.log('PASS Cancel, approve, reload, query status, edit another pass and release');
  await p.click('#reset');await yes();await wait('#toast','Fresh sample');await goto('lab');
  const trigger=async()=>{await p.click('#testStep');await yes();await wait('#proof','response lost')};
  await trigger();await p.click('#testStep');await yes();await wait('#proof','North refused');
  await p.click('#testStep');await wait('#proof','active at South. North is free.');
  assert.match(await text('#proof'),/Active holds on this pass · 1/);
  await p.mouse.move(0,0);await p.waitForSelector('#toast',{state:'hidden'});await p.locator('.fault').screenshot({path:out+'/recovery.png'});
  await p.click('#testStep');await p.click('#release');await yes();await p.waitForSelector('#release',{state:'detached'});
  await goto('lab');await trigger();
  await p.reload();await goto('desk');await p.click('#recover');await wait('dialog[open]','Receipt found');await p.keyboard.press('Escape');
  await p.click('#release');await yes();await p.waitForSelector('#release',{state:'detached'});
  console.log('PASS Dropped HTTP response, separate conflict, receipt recovery and reload during uncertainty');
  await p.fill('#query','My session starts at 4:45 pm and my budget is 450 rupees');
  await p.click('#send');await wait('dialog[open]','4:35 pm');await no();await wait('#answer','kept the original');
  await p.click('#send');await yes();for(const id of ['north','central','south'])await consent(id);
  await done();await wait('#answer','above the budget');await wait('#settingsRow','450 budget');
  await p.click('#reset');await yes();await wait('#settingsRow','500 budget');
  console.log('PASS Approve or cancel time and budget edits parsed from a question');
  await goto('kit');await p.selectOption('#labAvailability','labA');await wait('#labResult','Morning · Lab B');
  await p.selectOption('#labAvailability','all');await wait('#labResult','No eligible seat');
  assert.match(await text('#labResult'),/Afternoon · Lab C/);
  for(const href of await p.locator('#kit a[href]:not([href^="#"])').evaluateAll(els=>els.map(e=>e.href))){
    assert(origins.includes(new URL(href).origin));
    const res=await p.request.get(href);assert.equal(res.status(),200,href);
  }
  await p.click('#benchRun');await wait('#benchScores','512 / 512');
  const csv=decodeURIComponent((await p.locator('#saveResults').getAttribute('href')).split(',')[1]);
  assert.equal(csv.split('\n').length,513);
  const [download]=await Promise.all([p.waitForEvent('download'),p.click('#saveResults')]);
  await download.saveAs(out+'/oneseat-patterns.csv');
  await p.locator('#saveResults').evaluate(e=>e.blur());await p.locator('#benchRun').evaluate(e=>e.parentElement.parentElement.scrollIntoView({block:'center'}));
  await p.waitForSelector('#toast',{state:'hidden'});await p.locator('#kit section.block').last().screenshot({path:out+'/benchmark.png'});
  await goto('desk');await p.click('#settingsBtn');
  await p.fill('#key',key);await p.selectOption('#provider','otari');
  assert.equal(await p.inputValue('#key'),key);
  await p.click('[data-agent-check=key-save]');await wait('#mode','Live model');
  live=true;await p.click('#send');await done();await wait('#answer','Local provider stand-in');live=false;
  assert.equal(external,1);
  assert(!await p.evaluate(k=>JSON.stringify([localStorage,sessionStorage]).includes(k),key));
  await p.reload();await wait('#mode','Guided demo');await p.waitForSelector('#edit');
  console.log('PASS Workshop, developer downloads, 512-case CSV and intercepted BYOK request');
  await goto('plan');
  await wait('#shortage','3 passes can use just 2 seats');
  await shot('planner');
  await p.click('#applyPath');await wait('#transfer','5 / 7');
  await p.click('#applyPath');await wait('#transfer','6 / 7');
  await wait('#transfer','No further switch works');
  await p.click('#moveReset');await p.locator('[data-lock]').first().click();await wait('#transfer','Protected passes');
  const transmissions=[];
  const capture=req=>{if(req.url().startsWith('http'))transmissions.push(req.url())};
  p.on('request',capture);
  await p.click('#experiment');await wait('#shortage','Everyone fits');
  await p.click('#planUndo');await wait('#shortage','3 passes');
  await p.setInputFiles('#pickFile',{name:'accept.csv',mimeType:'text/csv',buffer:Buffer.from('Pass,A,B\nCapacity,1,1\nPrivate-A3,1,2\nPrivate-B4,1,')});
  await wait('#matched','Private-A3');await wait('.score1','2 / 2');
  const [saved]=await Promise.all([p.waitForEvent('download'),p.click('#savePlan')]);
  assert.equal(saved.suggestedFilename(),'oneseat-assignments.csv');
  await p.fill('#seatData','Pass,X\nCapacity,2\n=bad,1');await p.click('#runPlan');await wait('#inputError','labels');
  assert(await p.isDisabled('#savePlan'));
  await p.click('.existingHelp summary');await p.click('#useExisting');
  await wait('#transfer','Fixed in all plans · P04');
  assert.equal(await p.locator('.transferStep').count(),3);
  assert(await p.isDisabled('[data-minus="0"]'));
  await p.locator('#transfer').screenshot({path:out+'/chain.png',animations:'disabled'});
  await p.click('[data-lock="1"]');await wait('#transfer','No further switch works');
  await p.click('#moveReset');await p.click('#applyPath');await wait('#transfer','4 / 4');
  await p.click('[data-plus="0"]');await p.click('#planUndo');await wait('#transfer','Fixed in all plans · P04');
  assert((await p.inputValue('#seatData')).includes('2!'));
  assert.deepEqual(transmissions,[]);p.off('request',capture);
  await p.click('#useSample');
  console.log('PASS CSV import, capacity change, undo, export, invalid cells and no off-page requests');
  // Fresh program cookies isolate concurrent tabs and the server holds.
  for(const [program,from,to] of [
    ['repairs','north','south'],['equipment','south','north'],
    ['workshops','central','north'],['poster','north','south']
  ]){
    await p.goto(sites.desk.origin+'/?program='+program+'#desk');
    await p.waitForSelector('#edit');
    await p.click('#reset');await yes();await wait('#toast','Fresh sample');
    const before=reads.filter(n=>n==='website_read_offer').length;
    await p.click('#send');for(const id of ['north','central','south'])await consent(id);
    await done();await wait('#answer','3 of 3');
    assert.equal(reads.filter(n=>n==='website_read_offer').length-before,3,program);
    assert.equal(await p.locator('.peer[data-state=verified]').count(),3);
    await p.click('#tryFirst');await wait('dialog[open]','Review your hold');await yes();
    await wait('#opportunity','Make room for Noor');
    if(program==='repairs'){
      await p.waitForSelector('#toast',{state:'hidden'});
      await shot('switch');
    }
    await p.click('#moveHold');await wait('dialog[open]','Switch your hold');await no();
    await p.waitForSelector('dialog[open]',{state:'detached'});
    assert.equal(await p.locator('.best [data-id]').getAttribute('data-id'),from);
    await p.click('#moveHold');await wait('dialog[open]','Switch your hold');
    await yes();await wait('#takeTurn','View as Noor');
    assert.equal(await p.locator('.best [data-id]').getAttribute('data-id'),to);
    await wait('.impactMap','Available');
    await p.click('#takeTurn');
    await p.click('[data-id='+from+']');await yes();await wait('#activeHold','held for Noor');
    await wait('#opportunity','2 of 3 people have active holds');
    await p.reload();await wait('#activeHold','held for Asha');
    await p.click('#release');await yes();await p.waitForSelector('#release',{state:'detached'});
    if(program!=='poster'){
      await p.click('#edit');await p.fill('#budget','10');await p.click('#preferences button.primary');
      await wait('#settingsRow','10 max');await wait('#cards','Over budget');
      await goto('lab');await p.click('.explain summary');await wait('.explain','Eligibility');
      const available='[data-slot='+to+']';
      await p.click(available);await p.check('#withdraw');await p.click('#operator button.primary');await wait(available,'Withdrawn');
    }
    await p.click('#reset');await yes();await wait('#toast','Fresh sample');
    console.log('PASS '+program+' reads, allocation, decline, atomic switch, second participant and reload');
  }
  // Interrupt reads in this test browser. Writes use a private sample room.
  let visits=0;
  const sessionPath=sites.desk.origin+'/v1/session',stock=sites.desk.origin+'/v1/inventory';
  const unavailable=route=>route.fulfill({status:503,contentType:'text/plain',body:'Retry later'});
  await p.route(sessionPath,route=>++visits===1?unavailable(route):route.fallback());
  await p.goto(sites.desk.origin+'/?program=repairs#desk');
  await p.waitForSelector('#edit');
  assert.equal(visits,2);
  await p.unroute(sessionPath);
  await p.click('#reset');await yes();await wait('#toast','Fresh sample');
  let checks=0,holds=0;
  await p.click('#tryFirst');await consent('north');await wait('dialog[open]','Review your hold');
  // Lose the decision and the next two inventory reads after the actual commit.
  await p.route(stock,route=>{checks++;return unavailable(route)});
  await p.route(sites.desk.origin+'/v1/holds',async route=>{
    holds++;
    const res=await route.fetch({maxRetries:0,timeout:45000});
    assert(res.ok());return route.abort('failed');
  });
  await yes();
  await wait('#connection','Inventory check interrupted');
  assert(await p.locator('#cards').evaluate(el=>el.inert));
  assert.equal(holds,1);assert.equal(checks,2);
  await p.unroute(stock);
  await p.click('#reconnect');await p.waitForSelector('#connection',{state:'hidden'});
  await wait('#activeHold','held for Asha');
  await p.click('#recover');await wait('dialog[open]','Receipt found');await p.keyboard.press('Escape');
  assert.equal(holds,1);
  await p.unroute(sites.desk.origin+'/v1/holds');
  await p.click('#moveHold');await consent('south');await wait('dialog[open]','Switch your hold');
  await yes();await wait('#takeTurn','View as Noor');
  await wait('.impactMap','South Hub');
  await p.click('#release');await yes();await p.waitForSelector('#release',{state:'detached'});
  console.log('PASS Session retry, interrupted inventory, lost response, one write and selective switch');
  await p.goto(sites.desk.origin+'/#desk');await p.waitForSelector('#edit');
  for(const width of [320,390,768,1024,1280]){
    await p.setViewportSize({width,height:830});
    for(const route of ['overview','desk','lab','plan','kit']){
      await goto(route);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' overflow at '+width);
      if(route==='desk'){
        assert(await p.locator('#peer-south').evaluate(el=>el.getBoundingClientRect().right<=el.closest('.hero').getBoundingClientRect().right),'Network clipped at '+width);
        if(width===390)await shot('phone');
      }
      if(route==='overview'){
        if(width===390)await p.screenshot({path:out+'/overview-phone.png',animations:'disabled'});
        for(const sel of ['.pitch','.domainSwitch','.board','#graph','#tryForm','.studyControl','#windows','.questions']){
          assert(await p.locator(sel).evaluate(el=>el.scrollWidth<=el.clientWidth+1),sel+' clipped at '+width);
        }
      }
    }
  }
  await p.setViewportSize({width:390,height:844});
  await p.goto(sites.desk.origin+'/#overview/evidence');
  await p.waitForSelector('#tryForm #send:enabled');
  await p.evaluate(()=>document.fonts.ready);
  const top=await p.locator('#evidenceTitle').evaluate(el=>el.getBoundingClientRect().top);
  assert(top>=0&&top<250,'Evidence heading is cut off at '+top);
  await p.setViewportSize({width:1280,height:830});
  for(const s of Object.values(sites).slice(1)){
    await p.goto(s.origin+'/');await p.click('#agentForm button');await done();
    await wait('#answer',s.brand+' offers Brake service');
    if(s.id==='north')await shot('shop');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS Phone, tablet and desktop layouts and three standalone partner agents');
}finally{await b.close()}

