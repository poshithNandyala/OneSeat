import {Engine,TraceBus} from './runtime/index.js';
import {sites,here} from './config.js';
import {commands} from './intent.js';
import {verifyQuote} from './poster.js';
import {$,audit,auditLog,esc,modal,confirmBox,icon,notify} from './ui.js';
import {activeProgram,checkedOffer,promptFor,titles} from './resources.js';
const program=activeProgram(location.search);
const routers={
  otari:['https://api.otari.ai/api/v1','alibaba/qwen3.8-flash'],
  openai:['https://api.openai.com/v1','gpt-4.1-mini'],
  openrouter:['https://openrouter.ai/api/v1','openai/gpt-4.1-mini']
};
let settings={},running=false;
function configure(){
  if($('modelSettings')){$('modelSettings').querySelector('[data-close]').click();return}
  const d=document.createElement('section');
  d.id='modelSettings';
  d.setAttribute('aria-label','Model settings');
  d.innerHTML=`<div class="spread"><h2>Model settings</h2><button class="round" data-close aria-label="Close">${icon('close')}</button></div>
   <p>The guided demo uses a script to call real tools with sample data. For live language support, use your own model. Your question and tool results go to the selected provider, which may charge you.</p>
   <form id="modelForm"><label>Direct provider<select id="provider"><option value="otari">Otari</option><option value="openai">OpenAI</option><option value="openrouter">OpenRouter</option></select></label>
   <label>Model name<input required id="model" value="" maxlength="120"></label>
   <label>API key<input required data-agent-check="key" type="password" autocomplete="off" placeholder="For this tab only" id="key"></label>
   <div class="buttons"><button type="button" class="neutral" id="clearKey">Use guided demo</button><button class="primary" data-agent-check="key-save" type="submit">Save settings</button></div></form>`;
  if(here.id==='desk'&&location.origin==='http://127.0.0.1:4360'){
    d.insertAdjacentHTML('beforeend','<p>Local option · Ollama runs Llama 3 on this computer to select a read plan. The guided runner executes it. The first request can take up to three minutes.</p><div class="buttons"><button class="neutral" id="useLlama">Use local Llama 3</button></div>');
  }
  document.querySelector('header').after(d);
  const close=()=>{d.remove();$('settingsBtn').setAttribute('aria-expanded','false');$('settingsBtn').focus()};
  d.querySelector('[data-close]').onclick=close;
  d.onkeydown=e=>{if(e.key==='Escape')close()};
  $('settingsBtn').setAttribute('aria-expanded','true');
  d.scrollIntoView({block:'nearest'});
  $('provider').focus({preventScroll:true});
  const provider=$('provider'),key=$('key'),model=$('model');
  let lastProvider;
  provider.value=settings.provider||'otari';
  provider.onchange=()=>{
    if(provider.value===lastProvider)return;
    key.value='';
    lastProvider=provider.value;
    model.value=settings.provider===lastProvider?settings.modelOverride:routers[lastProvider][1];
  };
  provider.onchange();
  const done=()=>{key.value='';close();$('mode').textContent=settings.local?'Llama 3 · local':settings.byokKey?'Live model':'Guided demo';audit($('mode').textContent+' selected.');notify($('mode').textContent+' enabled')};
  if($('useLlama'))$('useLlama').onclick=()=>{settings={local:true};done()};
  $('clearKey').onclick=()=>{settings={};done()};
  $('modelForm').onsubmit=e=>{e.preventDefault();if(!key.value.trim()||!model.value.trim())return;
    settings={provider:provider.value,byokKey:key.value.trim(),routerOverride:provider.value==='otari'?'':routers[provider.value][0],modelOverride:model.value.trim()};done()};
}
export function initAgent(hooks={}){
  $('settingsBtn').onclick=configure;
  $('logBtn').onclick=()=>modal('Browser activity','Agent log','<p>See consent, network calls and tool results in this tab. Times are local.</p><div class="log">'+auditLog.map(a=>'<div><time>'+a.time+'</time>'+esc(a.message)+'</div>').join('')+'</div><div class="buttons"><a class="neutral" target="_blank" rel="noopener" href="./agent-manifest.json">Manifest ↗</a><a class="neutral" target="_blank" rel="noopener" href="./'+here.network+'.network.json">Network ↗</a></div>');
  audit(here.brand+' is ready.');
  const answer=message=>{$('answer').hidden=false;$('answer').textContent=message};
  async function run(question,only=null){
    if(!question.trim()||running)return;
    if($('modelSettings')){notify('Save or close the model settings before asking a question.');$('modelSettings').scrollIntoView({block:'nearest'});return}
    running=true;const trace=new TraceBus(),seen=new Set(),allowed=new Set(),collected={};
    const engine=new Engine({originUrl:location.origin,trace,...settings});
    let active=true,timer;
    const status=message=>{if(active)answer(message)};
    engine.onConsent=async info=>{
      const p=Object.values(sites).slice(1).find(v=>new URL(v.origin).host===info.peerOrigin);
      if(!active||!p||here.id!=='desk'||seen.has(p.id)||info.kind!=='network'||(only&&p.id!==only)||
        info.requestText!==promptFor(program)){
        audit('Stopped an unapproved destination or request.');return 'decline';
      }
      seen.add(p.id);hooks.progress?.(p.id,'asking');
      const yes=await confirmBox('Partner permission · Read only','Ask '+p.brand+'?',
        '<p>Load this site’s agent in your browser and read its public offer for '+titles[program].toLowerCase()+'. No reservation will be made.</p><div class="tint"><b>'+esc(p.origin)+'</b><p>'+esc(info.requestText)+'</p></div>',
        'Allow once','Decline');
      if(!active)return 'decline';
      audit(p.brand+(yes?' · allowed once':' · declined'));
      hooks.progress?.(p.id,yes?'reading':'skipped');
      if(!yes||!active)return 'decline';
      allowed.add(p.id);status('Reading '+p.brand+'…');return 'allow';
    };
    $('agentForm').setAttribute('aria-busy','true');$('settingsBtn').disabled=true;
    hooks.start?.(collected);audit(here.network+' · '+(settings.byokKey?'direct model':'guided demo'));
    status('Reading your request…');
    try{
      if(settings.local&&!only){
        status('Llama 3 is interpreting your question on this computer…');
        const res=await fetch('/local/interpret',{method:'POST',headers:{'X-OneSeat':'desk','content-type':'application/json'},body:JSON.stringify({question,program}),signal:AbortSignal.timeout(170000)});
        if(!res.ok)throw Error('Local inference unavailable');
        const result=await res.json();
        if(!Object.hasOwn(commands,result.route))throw Error('Unrecognized route');
        audit('Local '+result.model+' · '+result.route+' · '+result.tokens+' tokens · '+result.elapsed+' ms');
        question=program==='poster'?commands[result.route]:({all:'Compare all three providers.',north:'Compare North Hub.',central:'Compare Central Hub.',south:'Compare South Hub.'}[result.route]??commands[result.route]);
        if(!question){
          answer('This desk can read offers and check status. Only you can approve or release a hold.');return {};
        }
      }
      await engine.loadTop();
      const execute=engine.actions.execute.bind(engine.actions);
      engine.actions.execute=async(...args)=>{
        if(!active)throw Error('This comparison has ended.');
        const receipts=await execute(...args);
        for(const receipt of receipts||[]){
          if(!active||receipt.status!=='succeeded')continue;
          const p=Object.values(sites).slice(1).find(s=>receipt.action===s.url+'#'+s.read);
          if(p&&allowed.has(p.id)){
            const verified=program==='poster'?verifyQuote(p.id,receipt.result):checkedOffer(program,p.id,receipt.result);
            if(verified){collected[p.id]=verified;hooks.progress?.(p.id,'verified');audit(p.brand+' · verified catalog v'+verified.revision)}
            else audit('Rejected a mismatched catalog for '+p.brand);
          }else audit('Read · '+receipt.action.split('#').at(-1));
        }
        return receipts;
      };
      const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Timed out')),120000)});
      const out=await Promise.race([engine.runTurn('Program '+program+'. '+question),timeout]);
      const text=String(out.text||'').slice(0,1400);
      const message=await hooks.finish?.({collected,question,only,seen,text});
      answer(message||text||'No verified answer available.');
      audit('Turn finished · '+trace.events.filter(e=>e.kind==='model_call'&&e.phase==='end').length+' runtime steps');
      return collected;
    }catch(e){
      active=false;hooks.failed?.();
      audit('Turn interrupted. No new reservation.');
      if(!settings.byokKey)console.warn(e.message);
      answer(settings.local?'Could not complete a local check. Start Ollama with llama3 installed, or switch to Guided demo.':'The agent could not finish this check. Try again or choose Guided demo in Model settings.');
      return {};
    }finally{
      active=false;clearTimeout(timer);running=false;$('settingsBtn').disabled=false;
      $('agentForm').removeAttribute('aria-busy');hooks.done?.();
    }
  }
  let checking=false;
  $('agentForm').onsubmit=async e=>{
    e.preventDefault();
    if(running||checking)return;
    if($('modelSettings')){notify('Save or close the model settings first.');$('modelSettings').scrollIntoView({block:'nearest'});return}
    const question=$('query').value.trim()||$('query').placeholder;
    checking=true;
    try{
      const change=hooks.before?await hooks.before(question):{question};
      if(change.message){answer(change.message);return}
      await run(change.question);
    }catch(e){answer(e.message||'Check the displayed settings and try again.')}
    finally{checking=false}
  };
  return run;
}

