// Product miniatures share a floor at (0, 0) and a set of materials.
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const metal='url(#steel)',white='url(#enamel)',black='url(#onyx)',ink='#111932',blue='url(#cobalt)',orange='url(#tangerine)';
const circle=(x,y,r,fill,stroke='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const rect=(x,y,w,h,r,fill,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
const footprint=`<ellipse cy="3" rx="104" ry="38" fill="#03115d" opacity=".52" filter="url(#haze)"/>`;
function objectPaint(){
 const ramp=(id,colors,dir='x2="0" y2="1"')=>`<linearGradient id="${id}" ${dir}>${colors.split(' ').map((c,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
 return `<defs>
 ${ramp('steel','93a8c9 ffffff c2d7ed eefaff a9bbd5 566b96 9eb4d9')}
 ${ramp('enamel','ffffff eff7ff caddfa 95afe6','x1=".16" y1="0" x2=".8" y2="1"')}
 ${ramp('onyx','526481 283659 111932 080e26 263159')}
 ${ramp('barrel','0d142a 2a385a 64769a 293658 131e3b 0d1432 233058')}
 ${ramp('cobalt','83e5ff 1888ff 194beb 101e99')}
 ${ramp('tangerine','fff3af ffbb48 ff643a d43821')}
 <radialGradient id="optic" cx=".42" cy=".4" r=".62">
 <stop stop-color="#78b3fe"/><stop offset=".19" stop-color="#186dd1"/><stop offset=".4" stop-color="#522ca1"/><stop offset=".62" stop-color="#12215c"/><stop offset=".82" stop-color="#070d2b"/><stop offset="1" stop-color="#437da0"/>
 </radialGradient></defs>`;
}
function camera(){
 const dial=(x,y)=>`<g transform="translate(${x} ${y})">
  <path d="M-20 0v9a20 7 0 0 0 40 0V0" fill="${black}"/>
  ${many(12,i=>`<path d="M${(i-5.5)*3.2} 4v8" stroke="#8495ad"/>`)}
  <ellipse rx="20" ry="7.3" fill="${metal}" stroke="#606e8c"/>
  <ellipse rx="17" ry="5.6" fill="#364563"/><path d="M0 0l7 -3" stroke="white" stroke-width="2"/></g>`;
 return `${footprint}<g transform="translate(4 -95) rotate(-6)" stroke-linejoin="round">
  <path d="M-130 -33Q-132 -45 -115 -51L-69 -71Q-62 -74 -50 -72L112 -42Q132 -38 132 -19V83Q132 98 118 104L73 121L-124 62Z" fill="${black}" stroke="#1c2d53" stroke-width="3"/>
  <path d="M-127 -34L59 5Q76 10 88 3L131 -17V68Q131 85 119 91L78 111L-124 59Z" fill="#7186b0"/>
  <path d="M-130 -36Q-130 -45 -113 -52L-68 -72Q-62 -75 -50 -72L113 -44Q131 -40 132 -24V16L78 42L-130 1Z" fill="${white}" stroke="#ebfcff" stroke-width="1.5"/>
  <path d="M-126 -42 60 -6Q71 -4 82 -8L127 -30" stroke="#fff" stroke-width="2"/>
  <path d="M84 -6 131 -28V15L84 39Z" fill="#91aed0"/>
  ${dial(-75,-67)}${dial(87,-40)}
  <path d="M-52 -42L-35 -84L-4 -98L54 -88L67 -47L31 -29Z" fill="${white}" stroke="white"/>
  <path d="M-52 -42L-35 -84L18 -74L31 -29Z" fill="${black}"/>
  <path d="M-35 -84L-4 -98L54 -88L18 -74Z" fill="white"/>
  <path d="M-34 -53L-29 -72L10 -65L14 -45Z" fill="#142441" stroke="#62728b" stroke-width="2"/>
  <path d="M-116 -34L-90 -28V-14L-116 -20Z" fill="#203050"/>
  <path d="M-128 -17Q-140 -8 -140 8V53Q-140 71 -124 75L-76 87L-77 0Z" fill="url(#barrel)" stroke="#2b3a55" stroke-width="2"/>
  ${many(10,i=>`<path d="M-133 ${i*5+7}l49 11" stroke="#8194b8" opacity=".27"/>`)}
  <path d="M53 26L81 32V104L43 96Z" fill="${black}"/>
  ${circle(57,9,6,'#ff723b','#fff',1.6)}
  <g transform="translate(103 38) skewY(-24)">${rect(-9,0,21,25,4,ink)}${rect(-4,4,11,15,3,metal)}</g>
  <g transform="translate(-10 40) rotate(-3)">
    ${circle(0,0,71,ink,'#ebf6ff',3)}
    ${many(29,i=>circle(-i*1.53,i*.52,67,'url(#barrel)',i===6||i===9?'#fd894d':i%3===0?'#55627b':'#17203b',i===9?2:1))}
    <g transform="translate(-44 15) scale(.93 1)">
      ${circle(0,0,67,ink,'#637592',2)}${circle(0,0,62,'#1c2542','#0a142c',2)}
      ${many(60,i=>`<path transform="rotate(${i*6})" d="M0 -61v${i%5?2:5}" stroke="#9bb9d5" opacity="${i%5?.4:.96}" stroke-width="${i%5?1:2}"/>`)}
      ${circle(0,0,53,ink,'#6e83a1')}${circle(0,0,48,'url(#optic)','#000917',4)}
      ${circle(0,0,32,'none','#729bff')}
      <g class="iris">${circle(0,0,22,'#070c22','#202a58',3)}${circle(0,0,15,'#00041a')}</g>
      <path d="M-39 -9A40 40 0 0 1 22 -35C4 -38 -9 -16 -16 -7Q-30 9 -39 -9" fill="#bdfaff" opacity=".61"/>
      <path d="M9 41Q33 40 40 9Q20 9 9 41" fill="#aa7af9" opacity=".56"/>
      ${circle(-18,-19,6,'#e5ffff')}${circle(21,21,3,'#3fffea')}
    </g>
  </g>
 </g>`;
}
function bicycle(){
 const wheel=x=>`<g transform="translate(${x} -52)"><g class="spokes">
  ${many(18,i=>`<path transform="rotate(${i*20})" d="M4 0L0 -49" stroke="#e2edff" stroke-width="1.25"/>`)}
  ${circle(0,0,54,'none','#09132f',13)}${circle(0,0,54,'none',black,9)}
  ${circle(0,0,47,'none','#b3d4ff',2.3)}<path d="M-53 2A54 54 0 0 1 -24 -48" stroke="#fe9e36" stroke-width="3"/>
  ${circle(0,0,8,metal,ink,3)}
 </g></g>`;
 return `<g transform="rotate(-5)"><ellipse rx="150" ry="17" fill="#070e68" opacity=".5" filter="url(#haze)"/>
   <g transform="skewY(8) scale(.94 1)" stroke-linecap="round" stroke-linejoin="round">
   ${wheel(-98)}${wheel(98)}
   <path d="M-100 -52L-43 -128L-18 -43Z" stroke="#28355c" stroke-width="10"/>
   <path d="M-99 -52L-43 -129L-18 -43Z" stroke="#e0f5ff" stroke-width="5"/>
   <path d="M-42 -129L-54 -160M55 -133L48 -162L71 -170" stroke="${black}" stroke-width="10"/>
   <path d="M-16 -43L-47 -134L57 -140L64 -120Z" stroke="#993721" stroke-width="15"/>
   <path d="M-16 -45L-47 -135L57 -141L64 -121Z" stroke="${orange}" stroke-width="12"/>
   <path d="M-16 -48L-47 -139L56 -144M-13 -53L58 -125" stroke="#fff5b6" stroke-width="2.4"/>
   <path d="M64 -120L75 -78L98 -52" stroke="#07132f" stroke-width="12"/>
   <path d="M65 -121L76 -79L97 -53" stroke="${metal}" stroke-width="8"/>
   <path d="M-80 -160Q-83 -170 -70 -172L-24 -169Q-13 -165 -22 -159L-61 -152Q-73 -151 -80 -160" fill="#152344" stroke="#071430" stroke-width="5"/><path d="M64 -174L87 -172Q112 -170 105 -150L91 -139" stroke="${black}" stroke-width="7"/>
   <path d="M71 -169Q108 -148 73 -100" stroke="#122345" stroke-width="2"/>
   <path d="M-97 -58L-17 -61M-100 -46L-18 -26" stroke="#152442" stroke-width="3"/>
   ${circle(-18,-43,17,ink,metal,3)}${circle(-18,-43,8,metal,ink,4)}
   <path d="M-18 -43L-3 -22H10M-18 -43L-34 -66H-49" stroke="#192443" stroke-width="6"/>
   ${circle(-18,-43,4,'#edfaff')}
   </g></g>`;
}
function workshop(){
 return `${footprint}<g transform="translate(0 -28)" stroke-linejoin="round">
   <path d="M-126 -13L-18 -70L123 -26L14 35Z" fill="#142341" stroke="#071335" stroke-width="6"/>
   <path d="M-126 -25L-18 -83L123 -39V-25L14 32L-126 -11Z" fill="${metal}"/>
   <path d="M-126 -25L-18 -83L123 -39L14 19Z" fill="${white}" stroke="white" stroke-width="2"/>
   <path d="M-25 -38V-82H28V-29L7 -21Z" fill="${black}"/>
   <path d="M-6 -30L-6 -80" stroke="#b6d2ff" stroke-width="10"/>
   <g transform="translate(5 -136) skewY(10)">
     ${rect(-107,-60,213,136,11,black,'#0b163a')}
     ${rect(-112,-58,211,135,11,'#131b37','#acbee5')}
     ${rect(-105,-51,197,109,6,'#182a56')}
     ${many(6,i=>rect(-95,-34+i*13,16,3,1,'#5f769d'))}
     ${[60,45,72,30,41,58].map((w,i)=>rect(-71+(i%3)*8,-34+i*13,w,5,2,['#8eabff','#6bffde','#ffab6b'][i%3])).join('')}
     <path d="M20 -4L53 -23L85 -5V28L53 46L20 27Z" fill="${blue}"/>
     <path d="M20 -4L53 -23L85 -5L53 14Z" fill="#8ae9ff"/>
     <path d="M53 14L85 -5V28L53 46Z" fill="#4f7bfe"/>
     <circle cx="-7" cy="67" r="3" fill="#aecefb"/>
   </g>
   <g transform="matrix(.98,.29,-.94,.5,-23,-34)">
     ${rect(-51,-18,102,36,4,'#7e91b6')}${rect(-51,-22,102,36,4,'white')}
     ${many(40,i=>rect(-48+(i%10)*9.7,-19+Math.floor(i/10)*7.8,7.1,6,1,'#516994'))}
   </g>
   <g transform="translate(96 -35)">
    <path d="M12 -26q28 0 12 18l-11 2" stroke="#ffab4c" stroke-width="6"/>
    ${rect(-17,-35,34,37,7,orange)}<ellipse cy="-33" rx="17" ry="6" fill="#ffe7b8"/>
    <ellipse cy="-33" rx="13" ry="3.7" fill="#713121"/>
    <path class="steam" d="M-5 -45q-9 -8 0 -16t-2 -16M6 -39q-6 -8 2 -18" stroke="white" stroke-width="3" stroke-linecap="round"/>
   </g>
 </g>`;
}
function printer(){
 return `${footprint}<g transform="translate(0 -40) skewY(8)" stroke-linejoin="round">
  <path d="M-134 -77L-58 -130L131 -122V-5L59 42L-133 35Z" fill="${black}" stroke="#0a142a" stroke-width="3"/>
  <path d="M-134 -77L-58 -130L131 -122L59 -65Z" fill="#4e6087"/>
  <path d="M-96 -107L-115 -202L42 -200L59 -102Z" fill="${white}" stroke="#abc3ed" stroke-width="2"/>
  <path d="M-90 -111L-105 -193L34 -191L51 -109Z" fill="white"/>
  <path d="M-85 -176L6 -174M-83 -162L21 -160" stroke="#b1caff" stroke-width="6"/>
  <path d="M-138 -90L-73 -133L134 -131V-54L65 -5L-138 -14Z" fill="${metal}" stroke="#97b1e3" stroke-width="2"/>
  <path d="M-138 -90L-73 -133L134 -131L61 -79Z" fill="#f3faff" stroke="white" stroke-width="2"/>
  <path d="M-138 -90L61 -79V-5L-138 -14Z" fill="${white}"/>
  ${rect(-119,-73,61,29,5,ink)}${rect(-115,-69,53,21,3,blue)}
  <path d="M-108 -60h34M-108 -55h24" stroke="#cff4ff" stroke-width="2"/>
  ${circle(39,-50,7,blue,'white',2)}${circle(20,-51,4,'#03da99')}
  ${rect(-119,-18,164,35,5,ink)}
  <path d="M-104 5H31L-31 64L-168 64Z" fill="${black}"/>
  <g class="printing">
   <path d="M-103 -4H29L-17 44Q-29 57 -42 57H-171Z" fill="${white}" stroke="white" stroke-width="2"/>
   <path d="M-121 42L-86 8L8 9L-31 42Z" fill="#527fff"/>
   <path d="M-121 42l56 -26 3 16L-27 21L-31 42Z" fill="#2042cb"/>
   <ellipse cx="-43" cy="18" rx="12" ry="5" fill="#ffb83f"/>
  </g>
 </g>`;
}
function objectFrame(id){
 return ({equipment:camera,repairs:bicycle,poster:printer,workshops:workshop})[id]();
}
export {objectPaint,objectFrame};
