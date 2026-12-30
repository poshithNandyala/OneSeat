import {hubs as peers,hubName} from './adapters/resources.js';
const hosts=['127.0.0.1','localhost','[::1]','localhost'];
export const sites=Object.fromEntries(['desk',...peers].map((id,i)=>{
  const host=hosts[i],port=4360+i;
  const origin=process.env['ONESEAT_'+id.toUpperCase()]||'http://'+host+':'+port;
  const u=new URL(origin);
  if(u.origin!==origin||(!['localhost','[::1]','127.0.0.1'].includes(u.hostname)&&u.protocol!=='https:'))throw Error('Provide an exact HTTPS origin for '+id);
  const network=i?id+'_hub':'one_seat';
  return [id,{id,port,host,origin,network,front:i?id+'_assistant':'desk_agent',
    brand:i?hubName(id):'OneSeat',read:i?'read_offer':'read_request',url:origin+'/'+network}];
}));
if(new Set(Object.values(sites).map(s=>s.origin)).size!==4)throw Error('Set four distinct site origins');

