import {here} from './config.js';
import {catalog,clock} from './poster.js';
import {programs,publicOffer,detail,fee} from './resources.js';

export const offer={
 name:'read_offer',description:'Read the selected program’s public terms. Only the shared service can confirm availability.',
 effect:'read',inputSchema:{type:'object',properties:{program:{type:'string',enum:programs}},required:['program'],additionalProperties:false},
 execute({program}){
   if(program==='poster'){
     const c=catalog(here.id);
     return {...c,summary:c.provider+' offers A0 for '+fee(c.price)+', ready at '+clock(c.ready)+' before event-specific delays. The organizer checks availability.'};
   }
   const t=publicOffer(program,here.id);
   return {...t,summary:t.provider+' offers '+t.unit+' · '+detail(t)+' for '+fee(t.price)+'. Check remaining capacity with the program.'};
 }
}
