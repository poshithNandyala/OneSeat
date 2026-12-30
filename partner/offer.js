import {here} from './config.js';
import {catalog,clock} from './poster.js';
export const offer={name:'read_offer',description:'Read the base A0 poster price and the ready time for this print shop. Event delays and capacity are checked by OneSeat.',effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},
  execute(){const c=catalog(here.id);return {...c,summary:here.brand+' offers A0 for ₹'+c.price/100+', ready at '+clock(c.ready)+' before event-specific delays. The organizer checks availability.'}}};

