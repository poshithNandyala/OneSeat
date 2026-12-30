// Offline model for reproducible sample turns. The browser Engine still loads the
// network, asks the visitor, delegates and executes the real registered reads.
export function demo({messages,tools=[]}){
  const offered=tools.map(t=>t.function.name);
  const i=messages.findLastIndex(m=>m.role==='user');
  const q=String(messages[i]?.content||'');
  const replies=messages.slice(i+1).filter(m=>m.role==='tool');
  const called=name=>replies.some(x=>x.name===name);
  const result=name=>{
    const text=replies.find(m=>m.name===name)?.content;
    try{return JSON.parse(text)?.result?.summary||text}catch{return text}
  };
  let call=null,content='';
  const ask=(name,args={})=>call={index:0,id:'os_'+replies.length,type:'function',function:{name,arguments:JSON.stringify(args)}};
  const read=offered.find(n=>['website_read_offer','website_evaluate_options'].includes(n));
  if(read){
    if(!called(read))ask(read);
    else content=result(read)||'No verified result is available.';
  }else if(offered.includes('website_read_request')){
    const names=['north','central','south'].filter(n=>new RegExp(n,'i').test(q));
    const queue=(names.length?names:['north','central','south']).map(n=>n+'_print');
    const next=queue.find(n=>offered.includes(n)&&!called(n));
    if(/\b(status|my hold|receipt|reserved)\b/i.test(q)&&offered.includes('website_read_hold_status')){
      if(!called('website_read_hold_status'))ask('website_read_hold_status');
      else content=result('website_read_hold_status');
    }else if(!called('website_read_request'))ask('website_read_request');
    else if(/\b(pay|order|book|reserve|cancel|release|purchase)\b/i.test(q))content='Only you can approve or release a temporary hold. Use Review slot to check the terms. No payment or print order is taken.';
    else if(!/north|south|central|print|deadline|make|on time|compare|arriv|fast|options|match|poster|where|cost|budget|available|shop|rush|review/i.test(q))content=result('website_read_request');
    else if(next)ask(next,{request:'Read the public A0 price and ready time.'});
    else if(offered.includes('feasibility')&&!called('feasibility'))ask('feasibility',{request:'Evaluate the verified offers.'});
    else content=result('feasibility')||result('website_read_request');
  }else content='I can compare print shops or check your hold.';
  return 'data: '+JSON.stringify({model:'oneseat-guided',choices:[{index:0,delta:call?{role:'assistant',tool_calls:[call]}:{role:'assistant',content:String(content||'No result.')},finish_reason:call?'tool_calls':'stop'}]})+'\n\ndata: [DONE]\n\n';
}

