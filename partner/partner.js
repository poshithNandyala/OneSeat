import {initAgent} from './agent.js';
import {$,pair} from './ui.js';
import {shops,catalog,clock} from './poster.js';
import {storefront} from './art.js';
import {here,sites} from './config.js';
const i=shops.findIndex(s=>s.id===here.id),offer=catalog(here.id);
document.title=here.brand+' · Sample print partner';
$('store').style.background=['#e5eafc','#fbe4d5','#fff0c8'][i];
$('store').innerHTML=storefront(i);
$('brand').textContent=here.brand;
$('street').textContent=shops[i].street;
$('terms').innerHTML=pair('Size','A0 portrait')+pair('Price','₹'+offer.price/100)+pair('Base pickup',clock(offer.ready));
$('back').href=$('desk').href=sites.desk.origin;
$('mode').onclick=()=>$('settingsBtn').click();
initAgent();

