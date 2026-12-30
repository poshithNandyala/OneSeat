import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {sites} from './config.mjs';
import {parseHocon} from './kit/runtime/hocon.js';
const read=p=>fs.readFile(p,'utf8');
const save=(file,data)=>fs.writeFile(file,JSON.stringify(data,null,2)+'\n');
const rules=parseHocon(await read('kit/templates/network.hocon')).commondefs.replacement_strings;
const fn=description=>({description,parameters:{type:'object',properties:{request:{type:'string',description:'The question in plain language.'}},additionalProperties:false,required:['request']}});
for(const site of Object.values(sites)){
  const {id,network,front,origin,brand}=site,dir=(process.env.ONESEAT_STAGE==='yes'?'test-output/stage/':'dist/')+id+'/';
  const desk=id==='desk',peers=desk?Object.values(sites).slice(1):[];
  const description=desk?'Coordinate bike repair appointments, camera loans, workshop seats and print slots across three sites. Compare eligible assignments and check held capacity.':'Read '+brand+' public offers for repairs, equipment, workshops and printing.';
  const sample_queries=desk?['Compare all three providers for my request.', 'Which options work for everyone?', 'Check my hold status.', 'Can you pay the provider?']:['What does the current offer cost?', 'What are the terms?', 'What is available?', 'Can you book it?'];
  await fs.mkdir(dir+'bridge/',{recursive:true});
  for(const [src,dst] of [['kit/runtime','runtime'],['shared',''],[desk?'desk':'partner','']])await fs.cp(src,dir+dst,{recursive:true});
  for(const [src,dst] of [['node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','dm.woff2'],['node_modules/@fontsource-variable/dm-sans/LICENSE','font-license.txt'],['kit/LICENSE','runtime-license.txt'],['adapters/poster.js','poster.js'],['adapters/resources.js','resources.js'],['desk/mark.svg','mark.svg']])await fs.copyFile(src,dir+dst);
  if(desk){
    // Only aggregate results are published. The browser needs no survey rows.
    const evidence=JSON.parse(await read('evidence/workshop-simulation.json'));
    await fs.writeFile(dir+'survey.js','export const survey='+JSON.stringify(evidence)+';\n');
    await fs.cp('sdk',dir+'sdk',{recursive:true});
    await fs.cp('adapters',dir+'adapters',{recursive:true});
    await fs.copyFile('LICENSE',dir+'license.txt');
  }
  await fs.writeFile(dir+'config.js','export const sites='+JSON.stringify(sites)+';\nexport const here=sites.'+id+';\n');
  const manifest=JSON.parse((await read('kit/templates/agent-manifest.json')).replaceAll('<protocol_name>','nsdeploy').replaceAll('<network_name>',network).replaceAll('<front_agent_name>',front));
  manifest.brand=brand;
  Object.assign(manifest.networks[0],{description,sample_queries,tags:['OneSeat','repairs','equipment','workshops','printing','allocation','temporary reservations']});
  manifest.llm_router={base_url:origin+'/demo/v1',mock:true,byok_router:'https://api.otari.ai/api/v1'};
  manifest.allowed_peers=peers.map(s=>s.origin);
  manifest.peer_policy.note=desk?'Only the three participating resource hubs, with user consent.':'Read-only public offer. No onward links.';
  manifest.theme.primary='#2c51ee';
  manifest.actions.agentTools=desk?['read_request','read_hold_status','evaluate_options']:['read_offer'];
  const strings={grounding_rules:rules.grounding_rules.replace(/TODO: list what this site cannot do[^\n]+/,'Never submit a hold, release, change an offer, print a file or pay. Only reviewed user controls can change the demo.').replace('website_<read_action>','website_'+site.read)};
  if(desk)strings.calc_rules=strings.grounding_rules.replaceAll('website_read_request','website_evaluate_options');
  if(desk)strings.partner_rules=rules.partner_rules.replace('website_<read_action>','website_read_request');
  const request='Read the public PROGRAM offer.';
  const agent={name:front,function:fn(description),instructions:desk?
    'You are the OneSeat desk. {grounding_rules}\nFor a hold status call website_read_hold_status. Otherwise start with website_read_request. The displayed settings are authoritative. The program is one of repairs, equipment, workshops or poster and is named by website_read_request. For an offer comparison call north_hub, central_hub, south_hub with exactly "'+request+'" replacing PROGRAM with that one lowercase program ID and no private data. When a single hub is requested, only call that one. Then delegate to feasibility with request "Evaluate the verified offers." Describe why the recommended slot works, the tradeoff and who benefits. Never treat estimates as holds. {partner_rules}':
    'Answer questions about the sample catalog at '+brand+'. {grounding_rules}\nAlways read website_read_offer with program set to the exact ID from the request (repairs, equipment, workshops or poster). Describe the verified public terms and price. OneSeat checks remaining inventory.',
    tools:desk?['website_read_request','website_read_hold_status',...peers.map(s=>s.url),'feasibility']:['website_read_offer']};
  const tools=[agent];
  if(desk)tools.push({name:'feasibility',function:fn('Check feasibility after all requested public offers arrive.'),
    instructions:'You check a small waiting list. {calc_rules}\nCall website_evaluate_options once. Report only its exact summary. Never guess missing data.',tools:['website_evaluate_options']});
  const graph={metadata:{description,sample_queries},llm_config:{model_name:'alibaba/qwen3.8-flash'},max_steps:10,commondefs:{replacement_strings:strings},tools};
  if(desk)graph.link_labels=Object.fromEntries(peers.map(p=>[p.url,p.brand]));
  await save(dir+'agent-manifest.json',manifest);
  await save(dir+'links.json',{version:1,networks:{[network]:{}}});
  await save(dir+network+'.hocon',graph);
  const args=['kit/scripts/build_network.mjs',dir+network+'.hocon','--manifest',dir+'agent-manifest.json'];
  for(const extra of [[],['--check']])execFileSync(process.execPath,[...args,...extra],{stdio:'inherit'});
}

