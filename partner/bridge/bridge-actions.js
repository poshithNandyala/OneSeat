import {offer} from '../offer.js';
import {sites} from '../config.js';
export function registerActions(actions){actions.register({...offer,availability:'bridge',callerOrigins:[sites.desk.origin]})}

