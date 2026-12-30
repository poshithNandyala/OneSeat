export function sculpture(){
  // Each layer is drawn in the same local coordinates. The grid is the
  // projection of the imaginary floor, shared by the signal paths and tiles.
  const gradient=(id,stops,angle='')=>`<linearGradient id="${id}" ${angle}>${stops.split(' ').map(pair=>{
    const [t,color,opacity=1]=pair.split(':');
    return `<stop offset="${t}%" stop-color="#${color}" stop-opacity="${opacity}"/>`;
  }).join('')}</linearGradient>`;
  const top='M-191 -12  -23 -104 Q0 -116 23 -104 L191 -12 Q212 0 191 12 L23 104 Q0 116 -23 104 L-191 12 Q-212 0 -191 -12 Z';
  const rim='M-201.5 0 Q-201 6 -191 12 L-23 104 Q0 116 23 104 L191 12 Q201 6 201.5 0 V24 Q201 30 191 36 L23 128 Q0 140 -23 128 L-191 36 Q-201 30 -201.5 24Z';
  const lines='M-201.5 0 Q-201 6 -191 12 L-23 104 Q0 116 23 104 L191 12 Q201 6 201.5 0';
  const pins=[[-157,-86],[-157,86],[157,-86],[157,86]];
  const thick=i=>`<g transform="translate(369 ${373-i*77})"><g class="wafer wafer${i}">
    <path d="${top}" transform="translate(0 24)" fill="${i===2?'#1539eb':'url(#underGlass)'}" stroke="#6da9ff"/>
    <path d="${rim}" fill="${i===2?'url(#sapphireEdge)':'url(#glassEdge)'}"/>
    <path d="${lines}" fill="none" transform="translate(0 22)" stroke="#fff" stroke-opacity=".77" stroke-width="1.5"/>
    <path d="${lines}" fill="none" transform="translate(0 19)" stroke="#446cff" stroke-opacity=".55"/>
    <path d="${top}" fill="${i===2?'url(#sapphire)':'url(#glass)'}" stroke="#fff" stroke-width="2"/>
    <path d="${top}" transform="scale(.991 .983)" fill="none" stroke="${i===2?'#8cdaff':'#91baff'}" stroke-width="1.5"/>
    <path d="${top}" transform="scale(.93)" fill="none" stroke="white" stroke-opacity=".64" stroke-width="1.2"/>
    ${i===2?`<path d="${top}" fill="url(#halo)" opacity=".8"/>
      <path d="M-172 -17 -22 -99 Q0 -110 22 -99 L67 -74 -112 47 -174 14 Q-197 0 -172 -17" fill="url(#reflection)" opacity=".42"/>
      <path class="glint" d="${lines}" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="3.2" stroke-dasharray="45 415"/>
      <g transform="scale(1 .67)" fill="none" stroke-width="25" stroke-linejoin="round" stroke-linecap="round">
        <path d="M-61 -3 -21 36 65 -42" transform="translate(0 12)" stroke="#1129df" filter="url(#haze)"/>
        <path d="M-61 -3 -21 36 65 -42" transform="translate(0 6)" stroke="#abcfff"/>
        <path d="M-61 -3 -21 36 65 -42" stroke="white"/>
      </g>`:`<path d="${top}" transform="scale(.83)" fill="#375dfa" opacity=".3" filter="url(#soft)"/>
      ${pins.map(([x,y])=>`<ellipse cx="${x}" cy="${y*.79}" rx="5" ry="2.65" fill="#fff"/>`).join('')}
      <g fill="none" stroke="#fff" stroke-width=".95" opacity=".64">${[.76,.69,.62,.55,.48].map(scale=>`<path d="${top}" transform="scale(${scale})"/>`).join('')}</g>`}
    <g transform="translate(124 56) skewY(-29)">
      ${[0,9,18].map((x,j)=>`<rect class="led led${j}" x="${x}" y="-2" width="5" height="6" rx="2" fill="#fff"/>`).join('')}
    </g>
   </g></g>`;
  const paths=[
    'M-50 96 83 169 Q98 177 98 193 V237 Q98 255 114 264 L290 362',
    'M849 34 622 158 Q606 167 606 183 V230 Q606 246 590 255 L450 332',
    'M-24 541 240 398','M839 586 506 403',
    'M-40 311 43 357 Q62 367 81 357 L139 325 Q156 316 174 326 L280 385',
    'M845 316 724 382 Q708 391 692 382 L632 349 Q616 340 600 349 L478 415'
  ];
  const bits=[[98,200,'M-12 -8h24v19h-24zm0 6h24M-6 -12v8m12-8v8M-6 2h3m5 0h3M-6 6h3'],
              [606,183,'M-14 9 0 -5A9 9 0 0 1 12 -16l-6 6 1 5 5 1 5-6A9 9 0 0 1 5 0L-9 14Z'],
              [110,470,'M-14 -8 0 -15 14 -8v16L0 15 -14 8zM-14 -8 0 0l14-8M0 0v15M-7 -12 7 -4'],
              [616,463,'M-13 -7h26v18h-26zm9 0v-5h8v5M-13 0Q0 6 13 0M0 1v4']];
  const satellite=([x,y,d],i)=>`<g transform="translate(${x} ${y})"><g class="satellite sat${i}">
    <ellipse rx="53" ry="25" cy="9" fill="#2156c9" opacity=".2" filter="url(#haze)"/>
    <ellipse rx="43" ry="28" cy="2" fill="#fff" stroke="#9bbbff" stroke-width="1.5"/>
    <path d="M-43 -9v10a43 28 0 0 0 86 0v-10" fill="url(#disc)"/>
    <ellipse rx="43" ry="28" cy="-9" fill="url(#porcelain)" stroke="#fff" stroke-width="2"/>
    <path d="${d}" transform="translate(0 -10) scale(1.07 .9)" fill="none" stroke="#3251d9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g></g>`;
  return `<svg viewBox="0 0 740 590" aria-hidden="true" class="system-art" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
   ${gradient('sapphire','0:55ceff 15:2b94ff 42:295aff 68:313dff 83:384aff 100:88d8ff','x1=".17" y1="0" x2=".8" y2="1"')}
   ${gradient('sapphireEdge','0:84dfff 2:157eff 5:244dff 27:1325eb 43:2857ff 48:4077ff 51:5da1ff 56:1425de 74:1a23bf 94:244fff 98:1d68ff 100:75dcff')}
   ${gradient('glassEdge','0:6a9eff 1:e8fbff 4:adcdff 8:79a5ff:.7 15:edf8ff:.95 29:82baff:.6 42:4c8eff:.46 48:b6ddff:.75 50:ffffff 51:b2ddff 54:376aff:.55 61:5894ff:.63 73:76a9ff:.7 89:92c6ff:.5 97:f0feff 100:5d8bfe')}
   ${gradient('underGlass','0:94c5ff:.72 25:d5edff:.5 48:6299ff:.62 57:ccf5ff:.9 100:a4c9ff:.86')}
   ${gradient('glass','0:e6f8ff:.97 24:ffffff:.72 43:72adff:.65 66:bbdaff:.83 81:ecfaff:.85 100:9ecaff:.9','x1="0" y1="0" x2=".7" y2="1"')}
   ${gradient('reflection','0:ffffff:.84 96:ffffff:0','x1=".25" y1="0" x2=".5" y2=".9"')}
   ${gradient('porcelain','0:ffffff 67:f9fcff 100:dfedff','x1="0" y1="0" x2=".9" y2="1"')}
   ${gradient('disc','0:adc7ff 12:ecf6ff 53:d0e4ff 94:8ab5ff 100:b7d4fe')}
   <radialGradient id="halo"><stop offset="47%" stop-color="#264aff" stop-opacity="0"/><stop offset="88%" stop-color="#749dff" stop-opacity=".1"/><stop offset="100%" stop-color="#a2f6ff" stop-opacity=".79"/></radialGradient>
   <radialGradient id="fade"><stop offset="50%" stop-color="white"/><stop offset="100%" stop-color="white" stop-opacity="0"/></radialGradient>
   <mask id="fadeArt"><ellipse cx="383" cy="311" rx="440" ry="300" fill="url(#fade)"/></mask>
   <filter id="soft" x="-70%" y="-100%" height="300%" width="240%"><feGaussianBlur stdDeviation="21"/></filter>
   <filter id="haze" x="-60%" y="-80%" height="260%" width="220%"><feGaussianBlur stdDeviation="7"/></filter>
   <pattern id="matrix" patternUnits="userSpaceOnUse" width="94" height="51">
    <path d="M0 0 94 51M0 51 94 0" stroke="#84a0ea" stroke-opacity=".43" stroke-width=".85"/>
    <circle cx="47" cy="25.5" r="1.3" fill="#759efa"/>
   </pattern>
  </defs>
  <g mask="url(#fadeArt)">
    <path d="M-80 0h910v630h-910z" fill="url(#matrix)"/>
    ${paths.map((d,i)=>`<g class="trace trace${i}">
      <path d="${d}" stroke="#829cff" stroke-width="1.65"/>
      <path d="${d}" class="current" pathLength="100" stroke="#285bff" stroke-dasharray="12 88" stroke-width="2.8" stroke-linecap="round"/>
      <path d="${d}" class="current" pathLength="100" stroke="#1854ff" stroke-dasharray=".15 99.85" stroke-width="7" stroke-linecap="round"/>
    </g>`).join('')}
  </g>
  <g transform="translate(369 414)"><path d="${top}" fill="#3762ed" filter="url(#soft)" opacity=".48"/>
    <path d="${top}" transform="scale(1.09)" stroke="#8daaff" stroke-width="1.5" stroke-dasharray="3 5"/>
  </g>
  <g class="assembly">${thick(0)}${thick(1)}${thick(2)}</g>
  ${bits.map(satellite).join('')}
  </svg>`;
}
