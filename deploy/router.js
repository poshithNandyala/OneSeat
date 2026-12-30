import {demo} from '../guided.mjs';
export default function handler(req,res){
  const {headers,body}=req;
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'||headers.authorization||!Array.isArray(body?.messages)||!Array.isArray(body?.tools||[])){
    return res.status(400).json({reason:'invalid_request'});
  }
  res.setHeader('x-nsdeploy-llm-route','mock');
  res.setHeader('Content-Type','text/event-stream; charset=utf-8');
  return res.end(demo(body));
}
