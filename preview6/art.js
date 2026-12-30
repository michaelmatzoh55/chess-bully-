/* Chess Bully: original SVG art (pieces and coach portraits). */
(function(){
const P = {
  p:'<path d="M50 17a12 12 0 0 1 8.5 20.5C65 41 68 47 68 54H32c0-7 3-13 9.5-16.5A12 12 0 0 1 50 17z"/><path d="M38 54h24l5 23H33z"/>',
  r:'<path d="M33 78l3-33h28l3 33z"/><path d="M28 45V24h10v7h7.5v-7h9v7H62v-7h10v21z"/>',
  n:'<path d="M31 79c0-15 7-23 14-29-7 1-14 4-19-.5-4-4 0-10 6-14l13-11c2-6 6-10 11-10l2 6c10 4 16 16 16 31 0 12-4 20-4 27.5z"/><circle cx="55" cy="30" r="3.2" class="d"/><path d="M60 22c6 5 9 13 9 22" class="l"/>',
  b:'<path d="M37 78c0-11 5-17 7.5-21h11c2.5 4 7.5 10 7.5 21z"/><path d="M50 17c12 9 16 22 10.5 33-3 5-18 5-21 0C34 39 38 26 50 17z"/><circle cx="50" cy="13" r="5"/><path d="M55 29l-9 12" class="l"/>',
  q:'<path d="M32 78l6-28h24l6 28z"/><path d="M27 30l9 20h28l9-20-12 11-11-18-11 18z"/><circle cx="27" cy="28" r="4.5"/><circle cx="50" cy="20" r="4.5"/><circle cx="73" cy="28" r="4.5"/>',
  k:'<path d="M33 78l5-30h24l5 30z"/><path d="M35 48c-5-12 5-19 15-14 10-5 20 2 15 14z"/><path d="M47 11h6v8h7v6h-7v9h-6v-9h-7v-6h7z"/>',
};
function piece(type, color){
  const w = color === 'w';
  return `<svg viewBox="0 0 100 100" class="pc ${w?'pw':'pb'}" aria-hidden="true"><g class="ps">${P[type]}<rect x="24" y="77" width="52" height="11" rx="4"/><path d="M35 71h30" class="l"/></g></svg>`;
}

/* Coach portraits. mood: idle | smug | mad | happy | talk */
function mouth(m, x=50, y=58){
  switch(m){
    case 'smug': return `<path d="M${x-8} ${y} q8 3 14 -3" class="ln"/>`;
    case 'mad': return `<path d="M${x-8} ${y+3} q8 -7 16 0" class="ln"/>`;
    case 'happy': return `<path d="M${x-9} ${y-2} q9 11 18 0z" class="mo"/>`;
    case 'talk': return `<ellipse cx="${x}" cy="${y+1}" rx="5" ry="4" class="mo"/>`;
    default: return `<path d="M${x-7} ${y} q7 4 14 0" class="ln"/>`;
  }
}
function brows(m, y=38){
  if (m==='mad') return `<path d="M36 ${y-3}l9 4M64 ${y-3}l-9 4" class="ln"/>`;
  if (m==='smug') return `<path d="M36 ${y}l9 -2M55 ${y-3}l9 1" class="ln"/>`;
  return `<path d="M36 ${y}q4.5-3 9 0M55 ${y}q4.5-3 9 0" class="ln"/>`;
}
function eyes(dx=0, y=44){ return `<circle cx="${41+dx}" cy="${y}" r="2.6" class="dk"/><circle cx="${59+dx}" cy="${y}" r="2.6" class="dk"/>`; }
function head(skin){ return `<circle cx="29" cy="47" r="5" fill="${skin}"/><circle cx="71" cy="47" r="5" fill="${skin}"/><ellipse cx="50" cy="46" rx="20" ry="23" fill="${skin}"/>`; }
function body(shirt, skin){ return `<rect x="44" y="64" width="12" height="10" fill="${skin}"/><path d="M12 102c3-20 20-28 38-28s35 8 38 28z" fill="${shirt}"/>`; }

const FACES = {
  bully(m){ const s='#c98b5e'; return body('#f4f1ea',s)+`<path d="M36 76q14 14 28 0" fill="none" stroke="#ffd23f" stroke-width="3"/>`+head(s)+
    `<path d="M29 39c0-20 42-20 42 0z" fill="#1d1b26"/><path d="M29 37l-13 3 13 3z" fill="#1d1b26"/><rect x="46" y="22" width="8" height="5" rx="2" fill="#ff4f6d"/>`+
    brows(m)+eyes(m==='smug'?1:0)+mouth(m)+(m==='talk'||m==='happy'?'':`<path d="M58 58l12 -3" stroke="#e8c88a" stroke-width="2"/>`); },
  gertie(m){ const s='#f3caa8'; return body('#7d5bc4',s)+`<g fill="#fff">${[38,44,50,56,62].map((x,i)=>`<circle cx="${x}" cy="${75+(i===2?3:i%4===0?0:2)}" r="2.3"/>`).join('')}</g>`+
    `<circle cx="50" cy="19" r="10" fill="#dcdce4"/>`+head(s)+`<path d="M30 42c0-22 40-22 40 0c-6-9-34-9-40 0z" fill="#dcdce4"/>`+
    brows(m,37)+eyes(0)+`<g fill="none" stroke="#4a3f5c" stroke-width="2"><circle cx="41" cy="44" r="7"/><circle cx="59" cy="44" r="7"/><path d="M48 44h4"/></g>`+
    `<circle cx="37" cy="54" r="3.5" fill="#ff9aa8" opacity=".5"/><circle cx="63" cy="54" r="3.5" fill="#ff9aa8" opacity=".5"/>`+mouth(m==='mad'?'smug':m); },
  prodigy(m){ const s='#8d5a3b'; return body('#3fb6ff',s)+head(s)+
    `<path d="M30 38c0-18 40-18 40 0z" fill="#ffd23f"/><path d="M30 38c4-4 36-4 40 0" stroke="#ff4f6d" stroke-width="3" fill="none"/><path d="M50 21v-6" stroke="#1d1b26" stroke-width="2"/><path d="M38 13q12-6 24 0q-12 6-24 0z" fill="#ff4f6d"/>`+
    brows(m,36)+eyes(0,45)+`<g fill="rgba(255,255,255,.25)" stroke="#1d1b26" stroke-width="2.5"><rect x="32" y="38" width="15" height="12" rx="3"/><rect x="53" y="38" width="15" height="12" rx="3"/><path d="M47 44h6" fill="none"/></g>`+mouth(m); },
  ex(m){ const s='#e8ab80'; return `<path d="M24 50c-4-30 8-40 26-40s30 10 26 40c2 14 0 24-4 30H28c-4-6-6-16-4-30z" fill="#7a2e2e"/>`+body('#ff8a3d',s)+head(s)+
    `<path d="M30 42c2-20 38-24 40 0c-8-12-28-14-40 0z" fill="#7a2e2e"/><g fill="#1d1b26"><rect x="34" y="23" width="13" height="7" rx="3"/><rect x="53" y="23" width="13" height="7" rx="3"/></g><path d="M47 26h6" stroke="#1d1b26" stroke-width="2"/>`+
    `<circle cx="29" cy="56" r="4" fill="none" stroke="#ffd23f" stroke-width="2"/><circle cx="71" cy="56" r="4" fill="none" stroke="#ffd23f" stroke-width="2"/>`+
    brows(m==='idle'?'smug':m)+eyes(m==='happy'?0:3)+`<path d="M43 ${m==='happy'?56:58}q7 ${m==='mad'?-3:3} 14 0" stroke="#b3203a" stroke-width="3" fill="none"/>`; },
  sarge(m){ const s='#b9764f'; return body('#556b2f',s)+head(s)+`<path d="M28 42c0-26 44-26 44 0z" fill="#4b5d2a"/><path d="M26 42h48" stroke="#3a4820" stroke-width="4"/>`+
    brows(m==='idle'?'mad':m,39)+eyes(0,46)+`<path d="M38 56q6-5 12-1q6-4 12 1q-6 3-12 0q-6 3-12 0z" fill="#3b2a1f"/>`+mouth(m==='idle'?'mad':m,50,62); },
  madame(m){ const s='#d9a07a'; return body('#1d1b26',s)+`<path d="M38 74l12 8 12-8" fill="none" stroke="#ffd23f" stroke-width="2"/>`+head(s)+
    `<path d="M27 56c-4-30 6-40 23-40s27 10 23 40l-5 2c1-14-2-26-18-28-16 2-19 14-18 28z" fill="#e6e6ef"/>`+
    brows(m==='idle'?'smug':m)+eyes(0)+`<circle cx="59" cy="44" r="7" fill="none" stroke="#ffd23f" stroke-width="2"/><path d="M66 46q4 10 2 22" fill="none" stroke="#ffd23f" stroke-width="1.2"/>`+
    `<path d="M44 58q6 ${m==='happy'?5:2} 12 0" stroke="#7a1f3d" stroke-width="3" fill="none"/>`; },
};
/* The ladder's other rivals, built from parts so every face stays original. */
const HAIR = {
  cap:c=>`<path d="M29 39c0-20 42-20 42 0z" fill="${c}"/><path d="M71 37l13 3-13 3z" fill="${c}"/>`,
  capback:c=>`<path d="M29 39c0-20 42-20 42 0z" fill="${c}"/><path d="M29 37l-13 3 13 3z" fill="${c}"/><rect x="46" y="22" width="8" height="5" rx="2" fill="#fff" opacity=".7"/>`,
  beanie:c=>`<path d="M28 41c0-27 44-27 44 0z" fill="${c}"/><rect x="27" y="36" width="46" height="7" rx="3" fill="${c}" opacity=".8"/><circle cx="50" cy="16" r="5" fill="${c}"/>`,
  bald:c=>`<path d="M30 46c-1-6 0-10 2-12M70 46c1-6 0-10-2-12" stroke="${c}" stroke-width="4" fill="none"/>`,
  long:c=>`<path d="M25 70c-6-40 4-56 25-56s31 16 25 56l-6-2c2-16 0-30-19-32-19 2-21 16-19 32z" fill="${c}"/>`,
  slick:c=>`<path d="M30 42c-2-22 40-26 40-2c-8-10-30-12-40 2z" fill="${c}"/>`,
  paper:c=>`<path d="M30 36l6-14h28l6 14z" fill="#fff"/><path d="M30 36h40" stroke="${c}" stroke-width="3"/>`,
  visor:c=>`<path d="M30 36c4-8 36-8 40 0z" fill="${c}"/><path d="M66 36l16 3-16 3z" fill="${c}"/><path d="M33 30c4-10 30-10 34 0" stroke="#5a3b2a" stroke-width="5" fill="none"/>`,
  side:c=>`<path d="M30 40c0-24 40-24 40 0c-10-12-30-6-40 0z" fill="${c}"/>`,
  bun:c=>`<circle cx="50" cy="16" r="9" fill="${c}"/><path d="M29 42c0-24 42-24 42 0c-8-10-34-10-42 0z" fill="${c}"/>`,
  crown:c=>`<path d="M29 40c0-22 42-22 42 0c-8-10-34-10-42 0z" fill="${c}"/><path d="M34 24l4-10 6 7 6-9 6 9 6-7 4 10z" fill="#bfe6ff" stroke="#fff" stroke-width="1.5"/>`,
  chef:c=>`<path d="M31 38h38v-9H31z" fill="#fff" stroke="#d9d4cc" stroke-width="1.5"/><circle cx="38" cy="22" r="10" fill="#fff" stroke="#d9d4cc" stroke-width="1.5"/><circle cx="62" cy="22" r="10" fill="#fff" stroke="#d9d4cc" stroke-width="1.5"/><circle cx="50" cy="16" r="12" fill="#fff" stroke="#d9d4cc" stroke-width="1.5"/><path d="M33 28h34v6H33z" fill="#fff"/>`,
  tricorn:c=>`<path d="M20 37q30-34 60 0q-30-9-60 0z" fill="${c}"/><path d="M30 33q20-12 40 0" stroke="#ffd23f" stroke-width="2" fill="none"/>`,
  swept:c=>`<path d="M28 46c-3-14 1-26 10-31c8-5 20-6 28-1c7 4 9 12 7 20c-2-7-7-11-12-12c-8-2-17 0-23 3c-5 3-8 10-8 18c-1 1-2 2-2 3z" fill="${c}"/><path d="M36 22c8-4 18-4 26-1M40 18c6-2 13-2 19 0" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" fill="none"/><path d="M29 44c-1-5 0-9 2-12M71 44c1-5 0-9-2-12" stroke="${c}" stroke-width="3" fill="none"/>`,
  ponyhigh:c=>`<path d="M50 8c8 0 13 4 13 9c0 4-4 6-6 6l-3-6c-2-2-6-2-8 0l-3 6c-2 0-6-2-6-6c0-5 5-9 13-9z" fill="${c}"/><path d="M62 18c10 4 14 16 12 34c-1 10-2 22 2 34c-8-6-10-18-9-30c1-14-1-28-5-38z" fill="${c}"/><path d="M29 44c0-24 42-24 42 0c-6-10-14-14-21-14s-15 4-21 14z" fill="${c}"/><path d="M28 44c-1 10 0 18 3 24c-4-2-6-12-5-22z" fill="${c}"/>`,
  widow:c=>`<path d="M29 42c0-24 42-24 42 0c-6-6-14-6-21 4c-7-10-15-10-21-4z" fill="${c}"/>`,
};
const ACC = {
  beard:c=>`<path d="M31 52c2 20 36 20 38 0c-4 8-10 9-19 9s-15-1-19-9z" fill="${c}"/>`,
  stubble:()=>`<path d="M34 58c4 10 28 10 32 0" stroke="#000" stroke-opacity=".18" stroke-width="7" fill="none"/>`,
  mustache:c=>`<path d="M38 55q6-5 12-1q6-4 12 1q-6 3-12 0q-6 3-12 0z" fill="${c}"/>`,
  glasses:c=>`<g fill="none" stroke="${c}" stroke-width="2"><circle cx="41" cy="44" r="7"/><circle cx="59" cy="44" r="7"/><path d="M48 44h4"/></g>`,
  shades:()=>`<g fill="#16141c"><rect x="32" y="39" width="15" height="9" rx="3"/><rect x="53" y="39" width="15" height="9" rx="3"/></g><path d="M47 42h6" stroke="#16141c" stroke-width="2"/><path d="M35 41h5" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>`,
  headphones:c=>`<path d="M27 46c0-32 46-32 46 0" stroke="${c}" stroke-width="5" fill="none"/><rect x="21" y="40" width="10" height="16" rx="4" fill="${c}"/><rect x="69" y="40" width="10" height="16" rx="4" fill="${c}"/>`,
  chain:c=>`<path d="M36 76q14 16 28 0" fill="none" stroke="${c}" stroke-width="3.5" stroke-dasharray="3 2"/>`,
  bowtie:c=>`<path d="M42 72l8 4-8 4zM58 72l-8 4 8 4z" fill="${c}"/><circle cx="50" cy="76" r="2" fill="${c}"/>`,
  whistle:c=>`<path d="M40 74l10 10 10-10" stroke="#e8e8e8" stroke-width="1.5" fill="none"/><rect x="45" y="83" width="10" height="5" rx="2" fill="${c}"/>`,
  earrings:c=>`<circle cx="29" cy="56" r="3" fill="${c}"/><circle cx="71" cy="56" r="3" fill="${c}"/>`,
  cape:c=>`<path d="M18 102l10-34 22 10 22-10 10 34z" fill="${c}"/><path d="M28 68l-6-10 14 8M72 68l6-10-14 8" fill="#c0c0d0"/>`,
  badge:c=>`<path d="M30 86l5-4 5 4-2 6h-6z" fill="${c}"/>`,
  blush:()=>`<circle cx="37" cy="54" r="3.5" fill="#ff9aa8" opacity=".55"/><circle cx="63" cy="54" r="3.5" fill="#ff9aa8" opacity=".55"/>`,
  headband:c=>`<path d="M28 34h44v6H28z" fill="${c}"/><path d="M72 36l11 7-11-1z" fill="${c}"/>`,
  eyepatch:()=>`<path d="M30 36l40-6" stroke="#111" stroke-width="2"/><ellipse cx="59" cy="44" rx="7.5" ry="6.5" fill="#111"/>`,
  goldcrown:()=>`<path d="M33 27l4-13 7 8 6-11 6 11 7-8 4 13z" fill="#ffd23f" stroke="#7a5b00" stroke-width="1.5"/><circle cx="50" cy="20" r="2" fill="#e63946"/>`,
  pearls:c=>`<path d="M36 76q14 12 28 0" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="0.1 5" stroke-linecap="round"/>`,
  vest:c=>`<path d="M30 80l8 22M70 80l-8 22" stroke="${c}" stroke-width="5"/><path d="M33 90h34" stroke="#fff" stroke-width="3" opacity=".8"/>`,
  scarf:()=>`<path d="M35 71q15 11 30 0l2 8q-17 12-34 0z" fill="#6b4a2e"/><path d="M36 74.5q14 10 28 0M35.5 78q14.5 10 29 0" stroke="#efe3c8" stroke-width="2.4" stroke-dasharray="2 2" fill="none"/><path d="M57 79l7 17-6 2-5-15z" fill="#6b4a2e"/><path d="M58 83l4 10" stroke="#efe3c8" stroke-width="2.2" stroke-dasharray="2 2"/>`,
  tie:c=>`<path d="M47.5 74h5l1.5 4-3 17h-2l-3-17z" fill="${c}"/>`,
  watch:c=>`<rect x="15" y="94" width="8" height="5" rx="1.5" fill="${c}"/>`,
  blazer:c=>`<path d="M12 102c3-20 18-27 30-28l8 28z" fill="${c}"/><path d="M88 102c-3-20-18-27-30-28l-8 28z" fill="${c}"/><path d="M42 74l-4 9 9 3-5 16M58 74l4 9-9 3 5 16" stroke="#000" stroke-opacity=".35" stroke-width="1.6" fill="none"/><path d="M40 74q10 6 20 0" stroke="#000" stroke-opacity=".5" stroke-width="2" fill="none"/>`,
  trimbeard:c=>`<path d="M32 50c1 18 9 24 18 24s17-6 18-24c-3 6-8 9-11 10c-2-2-5-3-7-3s-5 1-7 3c-3-1-8-4-11-10z" fill="${c}"/><path d="M42 56q8-4 16 0q-8 2-16 0z" fill="${c}"/><path d="M38 62q12 6 24 0" stroke="#9aa0aa" stroke-opacity=".6" stroke-width="1.2" fill="none"/><path d="M44 60q6 2.5 12-1" stroke="#6b3f33" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  lines:()=>`<path d="M34 49q3 2 6 1M66 49q-3 2-6 1M41 30q9-2 18 0" stroke="#7a5a48" stroke-opacity=".45" stroke-width="1.2" fill="none"/>`,
  specs:c=>`<g fill="none" stroke="${c}" stroke-width="2.8"><rect x="32.5" y="38.5" width="15" height="11" rx="2.5"/><rect x="52.5" y="38.5" width="15" height="11" rx="2.5"/><path d="M47.5 43h5M32.5 42l-4-1M67.5 42l4-1"/></g>`,
  collar:c=>`<path d="M40 73l10 9 10-9 3 6-13 7-13-7z" fill="${c}" stroke="#c9ccd3" stroke-width="1"/><path d="M50 82v20" stroke="#c9ccd3" stroke-width="1"/><circle cx="50" cy="90" r="1.2" fill="#c9ccd3"/><circle cx="50" cy="97" r="1.2" fill="#c9ccd3"/>`,
  lips:c=>`<path d="M44 58.5q6 3 12 0q-6-1.6-12 0z" fill="${c}"/>`,
  suit:c=>`<path d="M12 102c3-20 18-27 30-28l8 28z" fill="${c}"/><path d="M88 102c-3-20-18-27-30-28l-8 28z" fill="${c}"/><path d="M42 74l-5 11 9 2-4 15M58 74l5 11-9 2 4 15" stroke="#fff" stroke-opacity=".14" stroke-width="1.4" fill="none"/>`,
  scowl:()=>`<path d="M46 31l2 4M54 31l-2 4" stroke="#7a4a36" stroke-opacity=".5" stroke-width="1.3"/><path d="M36 52q2 4 4 5M64 52q-2 4-4 5" stroke="#7a4a36" stroke-opacity=".45" stroke-width="1.2" fill="none"/>`,
  shine:()=>`<ellipse cx="42" cy="28" rx="7" ry="3.5" fill="#fff" opacity=".28" transform="rotate(-20 42 28)"/>`,
  kpin:c=>`<path d="M30 84h4v-2h-2v-2h4v2h-2v2h4l-1 6h-6z" fill="${c}"/>`,
  zz:()=>`<text x="74" y="24" font-size="13" font-weight="900" fill="#fff" font-family="sans-serif">z</text><text x="82" y="14" font-size="9" font-weight="900" fill="#fff" font-family="sans-serif">z</text>`,
};
function face(o){
  return m => {
    const md = o.mood && m === 'idle' ? o.mood : m;
    const sleepy = o.sleepy && m !== 'mad' && m !== 'happy';
    const eyeRow = sleepy ? `<path d="M37 44h8M55 44h8" stroke="#1d1b26" stroke-width="2.6" stroke-linecap="round"/>` : eyes(m === 'smug' ? 1 : 0, o.ey || 44);
    const under = (o.acc || []).filter(a => a[0] === 'cape').map(a => ACC.cape(a[1])).join('');
    const over = (o.acc || []).filter(a => a[0] !== 'cape').map(a => ACC[a[0]](a[1])).join('');
    return (o.hair === 'long' ? HAIR.long(o.hc) : '') + under + body(o.shirt, o.skin) + head(o.skin) +
      (o.hair && o.hair !== 'long' ? HAIR[o.hair](o.hc) : '') + (o.hair === 'long' ? `<path d="M30 42c2-22 38-24 40 0c-8-12-28-14-40 0z" fill="${o.hc}"/>` : '') +
      brows(md, o.by || 38) + eyeRow + mouth(md, 50, o.my || 58) + over;
  };
}
function robot(m){
  const eye = m === 'mad' ? '#ff3b3b' : m === 'happy' ? '#7fff9f' : '#5fe1ff';
  return `<path d="M14 102c3-20 18-27 36-27s33 7 36 27z" fill="#3a4152"/><rect x="44" y="64" width="12" height="12" fill="#8892a6"/>`+
    `<path d="M50 14v-6" stroke="#c8d0dc" stroke-width="3"/><circle cx="50" cy="7" r="4" fill="${eye}"/>`+
    `<rect x="24" y="16" width="52" height="50" rx="12" fill="#c8d0dc"/><rect x="18" y="34" width="7" height="16" rx="3" fill="#8892a6"/><rect x="75" y="34" width="7" height="16" rx="3" fill="#8892a6"/>`+
    `<rect x="30" y="28" width="40" height="18" rx="7" fill="#1b1f2a"/><circle cx="41" cy="37" r="4.5" fill="${eye}"/><circle cx="59" cy="37" r="4.5" fill="${eye}"/>`+
    `<g fill="#1b1f2a">${[0,1,2,3,4].map(i=>`<rect x="${36+i*6}" y="${m==='talk'?53:55}" width="4" height="${m==='talk'?8:5}" rx="1"/>`).join('')}</g>`+
    `<text x="50" y="96" font-size="9" font-weight="900" text-anchor="middle" fill="#5fe1ff" font-family="monospace">R-9</text>`;
}
Object.assign(FACES, {
  jimmy: face({ skin:'#f1c9a5', shirt:'#2b7de9', hair:'capback', hc:'#ff7a00', acc:[['blush']] }),
  pete: face({ skin:'#d8a782', shirt:'#6b705c', hair:'beanie', hc:'#8d99ae', acc:[['beard','#9c8f80']], mood:'smug' }),
  sal: face({ skin:'#a8714e', shirt:'#2c3e75', hair:'cap', hc:'#1f2a52', acc:[['badge','#ffd23f'],['zz']], sleepy:true }),
  ike: face({ skin:'#f3d0b0', shirt:'#ffffff', hair:'paper', hc:'#ff5d8f', acc:[['bowtie','#ff5d8f'],['blush']], mood:'happy' }),
  dave: face({ skin:'#e9b48e', shirt:'#f4f1ea', hair:'bald', hc:'#5a4636', acc:[['mustache','#3b2a1f'],['bowtie','#c0392b']] }),
  kai: face({ skin:'#c68a62', shirt:'#1d1b26', hair:'beanie', hc:'#2ec4b6', acc:[['stubble']], mood:'smug' }),
  scratch: face({ skin:'#6e4630', shirt:'#2a1f3d', hair:'side', hc:'#1d1b26', acc:[['headphones','#ff2e7a'],['shades'],['chain','#ffd23f']], mood:'smug' }),
  carl: face({ skin:'#e8b08a', shirt:'#d62828', hair:'visor', hc:'#f8f8f8', acc:[['whistle','#c0c0c0']], mood:'talk' }),
  pip: face({ skin:'#f0cdb2', shirt:'#6b4f2a', hair:'bald', hc:'#e6e6ef', acc:[['glasses','#3d2b1f'],['bowtie','#c9a227'],['mustache','#e6e6ef']] }),
  tony: face({ skin:'#d9a27a', shirt:'#fdfdfd', hair:'slick', hc:'#1d1b26', acc:[['stubble'],['mustache','#1d1b26'],['chain','#ffd23f']], mood:'happy' }),
  frost: face({ skin:'#e9c3a6', shirt:'#fbfbfd', hair:'ponyhigh', hc:'#1f1714', acc:[['collar','#ffffff'],['specs','#16141c'],['lips','#b23a48']], mood:'smug' }),
  vic: face({ skin:'#8a5a3c', shirt:'#4a1d6e', hair:'slick', hc:'#1d1b26', acc:[['shades'],['chain','#ffd23f']], mood:'smug' }),
  count: face({ skin:'#e4dce8', shirt:'#1d1b26', hair:'widow', hc:'#1d1b26', acc:[['cape','#7a1f3d']], mood:'smug' }),
  robo: robot,
  carla: face({ skin:'#c98d6b', shirt:'#ff9f1c', hair:'cap', hc:'#ff7b00', acc:[['vest','#d8ff3f'],['whistle','#c0c0c0'],['blush']], mood:'happy' }),
  mo: face({ skin:'#7b4b32', shirt:'#2f5d9e', hair:'cap', hc:'#1f3e6e', acc:[['mustache','#2a1a12'],['badge','#ffd23f']], mood:'happy' }),
  fran: face({ skin:'#f2c6a0', shirt:'#3a7d44', hair:'long', hc:'#c8682c', acc:[['blush']], mood:'happy' }),
  benny: face({ skin:'#e9b48e', shirt:'#ffffff', hair:'chef', hc:'#ffffff', acc:[['mustache','#6b4423'],['blush']], mood:'talk' }),
  brick: face({ skin:'#5c3a28', shirt:'#16141c', hair:'bald', hc:'#2b1b12', acc:[['stubble'],['shades'],['chain','#c0c0c0']], mood:'smug' }),
  sora: face({ skin:'#f0d2b4', shirt:'#f4f4f4', hair:'bun', hc:'#1d1b26', acc:[['headband','#d7263d']] }),
  delphine: face({ skin:'#f5d6c6', shirt:'#6a0dad', hair:'long', hc:'#e8d5a3', acc:[['earrings','#ffffff'],['pearls','#ffffff']], mood:'smug' }),
  winters: face({ skin:'#e6c3a8', shirt:'#16141c', hair:'swept', hc:'#cfd2d8', acc:[['blazer','#3a3d45'],['trimbeard','#d7d9de'],['lines']], mood:'smug' }),
  blitz: face({ skin:'#b97a56', shirt:'#1d3557', hair:'tricorn', hc:'#1d1b26', acc:[['stubble'],['eyepatch']], mood:'smug' }),
  pops: face({ skin:'#5a3826', shirt:'#d9b98c', hair:'cap', hc:'#c8ad78', acc:[['scarf']], mood:'happy' }),
  closer: face({ skin:'#e2b994', shirt:'#f4f4f4', hair:'side', hc:'#14121a', acc:[['suit','#16141c'],['tie','#1e2a44']], mood:'idle' }),
  vault: face({ skin:'#c9a184', shirt:'#2b3340', hair:'slick', hc:'#3a3a40', acc:[['suit','#2f3846'],['specs','#16141c'],['stubble']], mood:'smug' }),
  kingmaker: face({ skin:'#d8a58a', shirt:'#0d0c10', hair:'bald', hc:'#b98a72', acc:[['suit','#1b1a20'],['shine'],['scowl'],['kpin','#ffd23f']], mood:'mad' }),
});
/* Portraits that are pictures, not drawings. */
/* The six rivals' portraits. Each has a normal face (rivals/<id>.webp). A smug (rivals/<id>-smug.webp) or beaten
   (rivals/<id>-beaten.webp) face is used when listed here; without one, the normal face shows for every mood. */
const PORTRAITS = { pops:{}, gertie:{}, prodigy:{}, closer:{}, frost:{}, bully:{} };
const PORTRAIT_V = 1; // bump when the pictures change, so phones fetch the new ones
const MOOD_SLOT = { smug:'smug', mad:'beaten', sad:'beaten', beaten:'beaten' };
function portraitSrc(id, mood){ const p = PORTRAITS[id]; if (!p) return ''; const sl = MOOD_SLOT[mood]; return `rivals/${id}${sl && p[sl] ? '-' + sl : ''}.webp?v=${PORTRAIT_V}`; }
function avatar(id, mood='idle', bg){
  const c = ((self.CB_DATA.ALL_COACHES || self.CB_DATA.COACHES).find(x=>x.id===id)||{}).color || bg || '#888';
  const src = portraitSrc(id, mood);
  const inner = src ? `<image href="${src}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice"/>` : `<circle cx="78" cy="20" r="26" fill="#fff" opacity=".12"/>${FACES[id](mood)}`;
  return `<svg viewBox="0 0 100 100" class="av" aria-hidden="true"><defs><clipPath id="cl-${id}-${mood}"><circle cx="50" cy="50" r="49"/></clipPath></defs><g clip-path="url(#cl-${id}-${mood})"><rect width="100" height="100" fill="${c}"/>${inner}</g></svg>`;
}
/* Player pictures: eight characters, each on its own color with a gold ring and a chess piece behind them. */
const PLAYERS = [
  { name:'Hustler', bg:'#c8102e', pc:'n', f: face({ skin:'#8d5a3b', shirt:'#1d1b26', hair:'capback', hc:'#d62828', acc:[['shades'],['chain','#ffd23f']], mood:'smug' }) },
  { name:'Queen', bg:'#7a3cff', pc:'q', f: face({ skin:'#f2c6a0', shirt:'#4a148c', hair:'long', hc:'#2b1b12', acc:[['goldcrown'],['earrings','#ffd23f']], mood:'smug' }) },
  { name:'Shark', bg:'#0f8b8d', pc:'r', f: face({ skin:'#d9a27a', shirt:'#16141c', hair:'slick', hc:'#1d1b26', acc:[['stubble'],['bowtie','#2ec4b6']], mood:'smug' }) },
  { name:'Tank', bg:'#1f6fd1', pc:'r', f: face({ skin:'#5c3a28', shirt:'#ff8a00', hair:'beanie', hc:'#16141c', acc:[['beard','#16141c']], mood:'mad' }) },
  { name:'Ninja', bg:'#ff7a00', pc:'b', f: face({ skin:'#f0d2b4', shirt:'#16141c', hair:'bun', hc:'#1d1b26', acc:[['headband','#d7263d']], mood:'idle' }) },
  { name:'Rookie', bg:'#e0456f', pc:'p', f: face({ skin:'#c98d6b', shirt:'#3fb6ff', hair:'cap', hc:'#ffd23f', acc:[['blush']], mood:'happy' }) },
  { name:'Professor', bg:'#1f8a5b', pc:'b', f: face({ skin:'#e9b48e', shirt:'#6b4f2a', hair:'bald', hc:'#e6e6ef', acc:[['glasses','#1d1b26'],['mustache','#f0f0f0'],['bowtie','#ffd23f']], mood:'idle' }) },
  { name:'Boss', bg:'#2b2733', pc:'k', f: face({ skin:'#7b4b32', shirt:'#0d0c10', hair:'slick', hc:'#d8d8dc', acc:[['beard','#d8d8dc'],['shades'],['chain','#ffd23f']], mood:'smug' }) },
];
let PAN = 0;
function shade(hex, k){ const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); }
function playerAv(i){
  const P0 = PLAYERS[i]; if (!P0) return '';
  const u = 'pa' + (++PAN), c = P0.bg;
  return `<svg viewBox="0 0 100 100" class="av pav" aria-hidden="true"><defs>` +
    `<radialGradient id="${u}b" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="${shade(c, .35)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -.55)}"/></radialGradient>` +
    `<linearGradient id="${u}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c4"/><stop offset=".3" stop-color="#f2c94c"/><stop offset=".55" stop-color="#a8740f"/><stop offset=".8" stop-color="#ffe082"/><stop offset="1" stop-color="#8a5a00"/></linearGradient>` +
    `<linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>` +
    `<radialGradient id="${u}l" cx="30%" cy="25%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient><clipPath id="${u}c"><circle cx="50" cy="50" r="44"/></clipPath></defs>` +
    `<circle cx="50" cy="50" r="49.5" fill="#1a1206"/>` +
    `<g clip-path="url(#${u}c)"><rect width="100" height="100" fill="url(#${u}b)"/>` +
    `<g fill="${shade(c, .45)}" opacity=".5" transform="translate(48 -2) scale(.66)">${P[P0.pc]}</g><g fill="${shade(c, -.5)}" opacity=".35" transform="translate(-14 -2) scale(.66)">${P[P0.pc]}</g>` +
    `<g transform="translate(2 9) scale(.96)" stroke="#120c06" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke">${P0.f('idle')}</g><ellipse cx="50" cy="44" rx="30" ry="26" fill="url(#${u}l)"/>` +
    `<rect width="100" height="100" fill="url(#${u}s)"/><ellipse cx="38" cy="16" rx="30" ry="12" fill="#fff" opacity=".14"/></g>` +
    `<circle cx="50" cy="50" r="46.2" fill="none" stroke="url(#${u}r)" stroke-width="6"/>` +
    `<circle cx="50" cy="50" r="43.3" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1"/>` +
    `<path d="M14 34A38 38 0 0 1 40 9" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/></svg>`;
}
/* A plain silhouette for human players. */
function player(color){
  return `<svg viewBox="0 0 100 100" class="av" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="${color||'#2a2632'}"/><circle cx="50" cy="40" r="17" fill="#fff" opacity=".9"/><path d="M18 92c4-20 18-28 32-28s28 8 32 28z" fill="#fff" opacity=".9"/></svg>`;
}
const ICONS = {
  home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  play:'<path d="M12 3a3 3 0 0 1 2 5.2c2 1 3 3 3 5H7c0-2 1-4 3-5A3 3 0 0 1 12 3zM8 14h8l1.5 4h-11zM5 19h14v2H5z"/>',
  train:'<path d="M3 6l9-3 9 3-9 3zM6 8.5v5c3 3 9 3 12 0v-5l-6 2zM20 7v7h1.5V7z"/>',
  versus:'<path d="M3 4h5l3 6-3 6H3l3-6zM21 4h-5l-3 6 3 6h5l-3-6zM6 18h12v2H6z"/>',
  board:'<path d="M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z"/>',
  gear:'<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.5 5.4l2-1.5-2-3.4-2.4 1a7 7 0 0 0-1.9-1.1L15.8 6h-4l-.4 2.4a7 7 0 0 0-1.9 1.1l-2.4-1-2 3.4 2 1.5a7 7 0 0 0 0 2.2l-2 1.5 2 3.4 2.4-1a7 7 0 0 0 1.9 1.1l.4 2.4h4l.4-2.4a7 7 0 0 0 1.9-1.1l2.4 1 2-3.4-2-1.5a7 7 0 0 0 0-2.2z" transform="translate(-1.5 -2) scale(.95)"/>',
  flame:'<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/>',
  fist:'<path d="M6 9h11a3 3 0 0 1 3 3v3a6 6 0 0 1-6 6H10a4 4 0 0 1-4-4zM6 5h3v4H6zM10 4h3v5h-3zM14 5h3v4h-3z"/>',
  fistbump:'<g stroke="#2b1600" stroke-width="1.15" stroke-linejoin="round"><rect x="8.7" y="17.6" width="6.6" height="5.2" rx="1.2" fill="#d99a1e"/><rect x="3.3" y="8" width="17.4" height="11" rx="4.2" fill="#ffc93c"/><rect x="3.3" y="3.4" width="4.35" height="8.6" rx="2.17" fill="#ffc93c"/><rect x="7.65" y="3.4" width="4.35" height="8.6" rx="2.17" fill="#ffc93c"/><rect x="12" y="3.4" width="4.35" height="8.6" rx="2.17" fill="#ffc93c"/><rect x="16.35" y="3.4" width="4.35" height="8.6" rx="2.17" fill="#ffc93c"/><rect x="3.8" y="11.8" width="11.8" height="4.6" rx="2.3" fill="#ffd968"/></g><g fill="#fff6cf"><ellipse cx="5.5" cy="5" rx="1" ry=".6"/><ellipse cx="9.8" cy="5" rx="1" ry=".6"/><ellipse cx="14.2" cy="5" rx="1" ry=".6"/><ellipse cx="18.5" cy="5" rx="1" ry=".6"/></g>',
  flamebold:'<path d="M12 1.4c1.6 3.4 6.6 6 6.6 12.6a6.6 6.6 0 0 1-13.2 0c0-3.4 1.9-5.5 3.4-6.9 0 2 1 3.2 2.1 3.5-.5-3.4-.4-6.2 1.1-9.2z" fill="#f2452a"/><path d="M12.1 8.2c1 2.6 4.2 4.1 4.2 7.4a4.3 4.3 0 0 1-8.6 0c0-2 1.1-3.2 2.1-4 .2 1.2.8 1.9 1.5 2.1-.4-1.9-.1-3.8.8-5.5z" fill="#ff9a1f"/><path d="M12 12.9c.7 1.5 2.2 2.4 2.2 4a2.2 2.2 0 0 1-4.4 0c0-1.3 1-2.2 2.2-4z" fill="#ffe36b"/>',
  book:'<path d="M2.5 5.2c3.2-1.2 6.4-1 8.9 1v14c-2.5-2-5.7-2.2-8.9-1zM21.5 5.2c-3.2-1.2-6.4-1-8.9 1v14c2.5-2 5.7-2.2 8.9-1z"/>',
  // the settings gear in the flame's own three colors, with about as much ink, so the two buttons weigh the same
  // the settings gear drawn exactly like the streak flame: the flame's red, its orange core, and a white center with the number's dark brown outline
  gearflame:'<path d="M10.60 6.42 L10.83 4.39 L13.17 4.39 L13.40 6.42 L13.80 6.54 L14.20 6.69 L14.59 6.86 L14.96 7.07 L16.55 5.79 L18.21 7.45 L16.93 9.04 L17.14 9.41 L17.31 9.80 L17.46 10.20 L17.58 10.60 L19.61 10.83 L19.61 13.17 L17.58 13.40 L17.46 13.80 L17.31 14.20 L17.14 14.59 L16.93 14.96 L18.21 16.55 L16.55 18.21 L14.96 16.93 L14.59 17.14 L14.20 17.31 L13.80 17.46 L13.40 17.58 L13.17 19.61 L10.83 19.61 L10.60 17.58 L10.20 17.46 L9.80 17.31 L9.41 17.14 L9.04 16.93 L7.45 18.21 L5.79 16.55 L7.07 14.96 L6.86 14.59 L6.69 14.20 L6.54 13.80 L6.42 13.40 L4.39 13.17 L4.39 10.83 L6.42 10.60 L6.54 10.20 L6.69 9.80 L6.86 9.41 L7.07 9.04 L5.79 7.45 L7.45 5.79 L9.04 7.07 L9.41 6.86 L9.80 6.69 L10.20 6.54Z" fill="#f2452a"/><circle cx="12" cy="12" r="3.90" fill="#4a0d00"/><circle cx="12" cy="12" r="2.7" fill="#fff"/>',
  gearsoft:'<path d="M9.64 5.09 L9.83 5.03 L10.03 2.50 L13.97 2.50 L14.17 5.03 L14.36 5.09 L15.21 5.44 L15.39 5.54 L17.32 3.89 L20.11 6.68 L18.46 8.61 L18.56 8.79 L18.91 9.64 L18.97 9.83 L21.50 10.03 L21.50 13.97 L18.97 14.17 L18.91 14.36 L18.56 15.21 L18.46 15.39 L20.11 17.32 L17.32 20.11 L15.39 18.46 L15.21 18.56 L14.36 18.91 L14.17 18.97 L13.97 21.50 L10.03 21.50 L9.83 18.97 L9.64 18.91 L8.79 18.56 L8.61 18.46 L6.68 20.11 L3.89 17.32 L5.54 15.39 L5.44 15.21 L5.09 14.36 L5.03 14.17 L2.50 13.97 L2.50 10.03 L5.03 9.83 L5.09 9.64 L5.44 8.79 L5.54 8.61 L3.89 6.68 L6.68 3.89 L8.61 5.54 L8.79 5.44Z M15.20 12a3.2 3.2 0 1 0 -6.40 0a3.2 3.2 0 1 0 6.40 0Z" fill="#f2452a" fill-rule="evenodd"/><path d="M10.15 6.61 L10.31 6.56 L10.35 4.07 L13.65 4.07 L13.69 6.56 L13.85 6.61 L14.51 6.88 L14.65 6.95 L16.44 5.23 L18.77 7.56 L17.05 9.35 L17.12 9.49 L17.39 10.15 L17.44 10.31 L19.93 10.35 L19.93 13.65 L17.44 13.69 L17.39 13.85 L17.12 14.51 L17.05 14.65 L18.77 16.44 L16.44 18.77 L14.65 17.05 L14.51 17.12 L13.85 17.39 L13.69 17.44 L13.65 19.93 L10.35 19.93 L10.31 17.44 L10.15 17.39 L9.49 17.12 L9.35 17.05 L7.56 18.77 L5.23 16.44 L6.95 14.65 L6.88 14.51 L6.61 13.85 L6.56 13.69 L4.07 13.65 L4.07 10.35 L6.56 10.31 L6.61 10.15 L6.88 9.49 L6.95 9.35 L5.23 7.56 L7.56 5.23 L9.35 6.95 L9.49 6.88Z M16.80 12a4.800000000000001 4.800000000000001 0 1 0 -9.60 0a4.800000000000001 4.800000000000001 0 1 0 9.60 0Z" fill="#ff9a1f" fill-rule="evenodd"/><path d="M18.10 12a6.1000000000000005 6.1000000000000005 0 1 0 -12.20 0a6.1000000000000005 6.1000000000000005 0 1 0 12.20 0Z M16.80 12a4.800000000000001 4.800000000000001 0 1 0 -9.60 0a4.800000000000001 4.800000000000001 0 1 0 9.60 0Z" fill="#ffe36b" fill-rule="evenodd"/>',
  gearbold:'<path d="M19.55 9.67 L22.21 10.04 L22.21 13.96 L19.55 14.33 L18.99 15.69 L20.61 17.83 L17.83 20.61 L15.69 18.99 L14.33 19.55 L13.96 22.21 L10.04 22.21 L9.67 19.55 L8.31 18.99 L6.17 20.61 L3.39 17.83 L5.01 15.69 L4.45 14.33 L1.79 13.96 L1.79 10.04 L4.45 9.67 L5.01 8.31 L3.39 6.17 L6.17 3.39 L8.31 5.01 L9.67 4.45 L10.04 1.79 L13.96 1.79 L14.33 4.45 L15.69 5.01 L17.83 3.39 L20.61 6.17 L18.99 8.31Z M15.4 12a3.4 3.4 0 1 0-6.8 0a3.4 3.4 0 1 0 6.8 0Z" fill="#ffc93c" fill-rule="evenodd" stroke="#2b1600" stroke-width="1.15" stroke-linejoin="round"/>',
  revenge:'<path d="M5.2 13.4A6.8 6.8 0 1 0 12.8 6.65" fill="none" stroke="#2b1600" stroke-width="5.4" stroke-linecap="round"/><path d="M5.2 13.4A6.8 6.8 0 1 0 12.8 6.65" fill="none" stroke="#ffc93c" stroke-width="3.3" stroke-linecap="round"/><path d="M4.6 6.6L13 1.7V11.5z" fill="#ffc93c" stroke="#2b1600" stroke-width="1.15" stroke-linejoin="round"/>',
  swordsbold:'<g stroke="#2b1600" stroke-width="1.1" stroke-linejoin="round"><g transform="rotate(-45 12 12)"><path d="M12 1.6L13.7 4.2V15H10.3V4.2z" fill="#f3ead2"/><rect x="10.9" y="17.3" width="2.2" height="3.3" fill="#8c541e"/><rect x="7.2" y="15" width="9.6" height="2.3" rx=".8" fill="#ffc93c"/><circle cx="12" cy="21.7" r="1.5" fill="#ffc93c"/></g><g transform="rotate(45 12 12)"><path d="M12 1.6L13.7 4.2V15H10.3V4.2z" fill="#f3ead2"/><rect x="10.9" y="17.3" width="2.2" height="3.3" fill="#8c541e"/><rect x="7.2" y="15" width="9.6" height="2.3" rx=".8" fill="#ffc93c"/><circle cx="12" cy="21.7" r="1.5" fill="#ffc93c"/></g></g>',
  lock:'<path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2 0h6V7a3 3 0 0 0-6 0z"/>',
  speaker:'<path d="M4 9h4l5-4v14l-5-4H4zM16 8a5 5 0 0 1 0 8M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2"/>',
  trophy:'<path d="M7 3h10v3h3v2a4 4 0 0 1-4 4 5 5 0 0 1-3 3v2h3v3H8v-3h3v-2a5 5 0 0 1-3-3 4 4 0 0 1-4-4V6h3zm0 5V6H6v2a2 2 0 0 0 1 1.7zm10 0a2 2 0 0 0 1-1.7V6h-1z"/>',
  back:'<path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.5"/>',
};
function icon(n){ return `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><g fill="currentColor">${ICONS[n]}</g></svg>`; }
self.CB_ART = { piece, avatar, player, icon, playerAv, PLAYERS, portraitSrc };
})();
