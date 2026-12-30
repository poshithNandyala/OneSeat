export const $=id=>document.getElementById(id);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shapes={
  right:'M4 12h16m-6-6 6 6-6 6',send:'M5 12h14m-6-6 6 6-6 6',up:'M6 18 18 6M7 6h11v11',down:'m5 9 7 7 7-7',close:'m6 6 12 12M18 6 6 18',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
  sheet:'M6 2h9l4 4v16H5V2zM14 2v5h5M9 12h6m-6 4h4',
  money:'M6 4h12M6 9h12M6 4h3a5 5 0 0 1 0 10H6l8 7',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  activity:'M2 12h5l4-9 4 18 3-9h4',
  sliders:'M4 7h10m4 0h2M4 17h2m4 0h10M18 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  walk:'M14 5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 1 1 0 3M6 13V9l5-2 3 5 4 1m-7-6-1 7 5 3 1 5m-6-8-2 5-4 3',
  edit:'m15 5 4 4m-16 12 5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16z',
  ok:'m4 12 5 5L20 6',info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.2',
  spark:'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9zM19 2v6m-3-3h6',
  desk:'M4 9V4h16v5M6 17H2V9h20v8h-4M6 14h12v7H6zM18 12h.2',
  lab:'M8 3h8m-6 0v6l-7 11q0 1 2 1h14q2 0 2-1L14 9V3M7 14h10',
  code:'m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18',
  confirm:'m12 2 8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6',
  pin:'M5 10a7 7 0 1 1 14 0q0 5-7 12-7-7-7-12M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  menu:'M3 6h18M3 12h18M3 18h18',family:'M1 19v-2q0-4 7-4t7 4v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 4q6 3 0 7m2 3q5 1 5 5'
};
export const icon=(name,n=18)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[name]+'"/></svg>';
export const auditLog=[];
export function audit(message){auditLog.unshift({time:new Date().toLocaleTimeString('en-GB'),message});auditLog.length=Math.min(70,auditLog.length)}
export function modal(kicker,title,content,kind=''){
  const d=document.createElement('dialog');
  d.className=kind;
  d.setAttribute('aria-label',title);
  d.innerHTML='<div class="spread"><span class="eyebrow">'+esc(kicker)+'</span><button class="round" type="button" data-close aria-label="Close">'+icon('close')+'</button></div><h2>'+esc(title)+'</h2>'+content;
  document.body.appendChild(d);
  d.addEventListener('click',e=>{if(e.target.closest('[data-close]'))d.close()});
  d.addEventListener('close',()=>d.remove());
  d.showModal();
  return d;
}
export function confirmBox(label,title,body,button='Confirm',cancel='Cancel'){
  const d=modal(label,title,body+'<div class="buttons"><button class="neutral" data-close>'+cancel+'</button><button class="primary" id="accept">'+button+icon('right',17)+'</button></div>');
  d.querySelector('#accept').onclick=()=>d.close('yes');
  return new Promise(resolve=>d.addEventListener('close',()=>resolve(d.returnValue==='yes')));
}
let timer;
export function notify(message){
  clearTimeout(timer);
  const t=$('toast');t.textContent=message;t.hidden=false;timer=setTimeout(()=>t.hidden=true,4200);
}
export const pair=(label,value)=>'<div class="spread fact"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';

