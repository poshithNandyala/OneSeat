// Original storefront illustrations, all drawn locally.
const palettes=[
 ['#e5eafc','#bacdee','#8484c7','#484999','#fff7e7'],
 ['#fbe4d5','#ffc9ac','#f29473','#bd523e','#fff0cf'],
 ['#fff0c8','#f6d88d','#f2ae45','#ad621e','#fffae1']
];
function row(n,fn){return Array.from({length:n},(_,i)=>fn(i)).join('')}
export function storefront(index){
  const [sky,far,mid,dark,light]=palettes[index],code=['N','C','S'][index];
  const tree=(x,y,k)=>'<g transform="translate('+x+' '+y+')scale('+k+')"><path d="M0 0v-35" stroke-width="3"/><path d="M-4-13Q-21-11-18-29Q-24-43-12-47Q-10-63 1-62T12-46Q22-41 17-30Q19-15 3-13" fill="#60a583"/><path fill="none" d="M0-13v-31m-9 11 9 8 9-12"/><path d="m-10-5 1-3H8l3 8H-12z" fill="#b9d198"/></g>';
  const window=(x,y,w,h)=>'<g transform="translate('+x+' '+y+')"><rect width="'+w+'" height="'+h+'" fill="#bbdbda"/><path d="M4 '+(h-4)+'l'+(w-8)+'-'+(h-8)+'M6 '+(h-15)+'l9-10" stroke="#eff7e6" stroke-width="3"/></g>';
  const top=[
   '<path d="M113 72V49h133v23" fill="'+light+'"/><rect x="108" y="43" width="143" height="9" rx="2" fill="'+mid+'"/><path d="M204 42V29h27v13m-22-7h15" fill="'+dark+'"/><path d="M125 60h39m34 0h37" stroke-width="3"/>',
   '<path d="M119 76V43l60-19 59 19v33" fill="'+mid+'"/><path d="M107 47l72-25 70 25v9l-70-23-72 23z" fill="'+light+'"/><path d="M129 58h25m50 0h22" stroke-width="3"/>',
   '<path d="M117 74V42q0-5 5-5h117q6 0 6 5v32" fill="'+light+'"/><path d="M107 50h145v10H107z" fill="'+dark+'"/><path d="M135 36V24h29v12m-26-7h22" fill="'+mid+'"/><path d="M210 37V21l16 5-16 5" fill="#e47752"/>'
  ][index];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 148" aria-hidden="true">
  <rect width="360" height="148" fill="${sky}"/><circle cx="${index===1?106:258}" cy="59" r="30" fill="${index===2?'#ffcc72':'#fff5d3'}"/>
  <path d="M0 130V91h18V61h35v23h22V50h21v34h27v37h103V68h22V54h27v23h24V62h27v22h34v58H0" fill="${far}" opacity=".7"/>
  <path d="M48 57q0-8 9-7 3-14 16-13t15 11q10 0 11 9M260 44q1-7 8-6 6-13 18-8t11 9q10-2 11 5" fill="#fffaf1" opacity=".9"/>
  <path d="M0 135Q19 102 53 118T107 105L200 126Q230 103 267 112T326 111Q340 101 360 118V148H0Z" fill="${far}"/>
  <ellipse cx="180" cy="137" rx="142" ry="6" fill="${dark}" opacity=".23"/>
  <g stroke="#223e39" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M41 136H318" stroke-width="2.2"/>
  ${tree(78,135,.93)}${tree(272,135,1.14)}${tree(299,135,.68)}
  <rect x="114" y="68" width="132" height="67" fill="${mid}"/>${top}
  ${window(122,83,31,44)}${window(203,83,34,44)}
  <path d="M162 134V82h32v52" fill="${light}"/>${window(167,88,22,27)}
  <path d="M163 126h31m-25-6h3" stroke-width="2.4"/>
  <path d="M116 130h40m45 0h42" stroke="${dark}" stroke-width="3"/>
  <path d="M127 127v-21h20v21z" fill="${light}"/><path d="m129 125 7-10 5 6 4-5v9" fill="${dark}" stroke="none"/>
  <path d="M209 125v-17h11v17h8v-11h7v11" fill="${light}"/>
  ${row(9,i=>`<path d="M${114+14.65*i} 65h14.8l${(i-3.5)*2.2} 14h-17Z" fill="${i%2?light:dark}"/><path d="M${106.3+i*16.85} 79h17v3q-8 9-17 0Z" fill="${i%2?light:mid}"/>`)}
  <circle cx="179" cy="51" r="16" fill="${light}"/><text x="179" y="58" text-anchor="middle" fill="${dark}" font-family="Georgia" font-size="20" font-weight="bold" stroke="none">${code}</text>
  <path d="M103 136l4-23h16l4 23M108 113l-7 22" fill="${light}"/><path d="M111 119h9m-10 5h8"/>
  <path d="M239 134l-2-14h19l-3 14z" fill="#ec966a"/><path d="M246 120q-17-11-11-14t11 9q-6-19 3-19t1 17q9-12 13-7t-12 14" fill="#5c9873"/>
  <path d="M78 76q5-2 8 3 3-6 9-5m172-9 4 2 4-4" fill="none" stroke-width="1.4"/>
  </g></svg>`;
}

