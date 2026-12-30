
// ============================ 7. UI ============================
// Four places (Home, When, Map, Animals) in a fixed menu: along the bottom on phones, along the top on wide screens.
// On phones every screen is a full page except the map, which has a list you can pull up over it. On wide screens the page sits beside the map.
const WORD = { live: 'Live', cached: 'Saved copy', computed: 'Calculated', static: 'Checked', sample: 'SAMPLE' };
function badge(env, label) {
  if (!env) return '<span class="badge">Loading</span>';
  const when = env.status === 'sample' ? '' : env.status === 'static' ? ' · checked ' + date(env.fetchedAt) : env.status === 'cached' && env.source === 'NOAA tide tables' ? ' · fetched ' + date(env.fetchedAt) : ' · ' + ago(env.fetchedAt);
  return `<span class="badge ${env.status}" title="${esc(env.source)}${env.error ? ' · live failed: ' + esc(env.error) : ''}">${WORD[env.status]} · ${esc(label || env.source)}${when}</span>`;
}
const crFor = id => S.cr[id]?.data || sampleCreatures(id);
const wxSample = key => ({ data: sampleWeather(key), source: 'Sample weather', sourceUrl: '', fetchedAt: Date.now(), status: 'sample' });
const lowTxt = e => (e.calc ? '≈' : '') + ft(e.h);
const ALGAE = new Set(['kelp', 'lettuce', 'grass', 'barnacle']);
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const SHORT = { constellation: 'Constellation', richey: 'Richey Viewpoint', emma: 'Emma Schmitz', lincoln: 'Lincoln Park', discovery: 'Discovery Park', golden: 'Golden Gardens', carkeek: 'Carkeek', sculpture: 'Sculpture Park', seahurst: 'Seahurst', desmoines: 'Des Moines', saltwater: 'Saltwater', redondo: 'Redondo', richmond: 'Richmond Beach', mukilteo: 'Mukilteo', dash: 'Dash Point', titlow: 'Titlow', 'edmonds-olympic': 'Olympic Beach', 'edmonds-marina': 'Marina Beach' };
const shortName = s => SHORT[s.id] || s.name.split(',')[0];
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 4200); }
const wide = () => innerWidth >= 760;

// Original illustrated creature icons (simple shapes, no outside art). The detailed plates live in ART.
function icon(g, c, sz = 34) {
  const st = `stroke="${c}" stroke-linecap="round" stroke-linejoin="round"`;
  const star = n => { let d = ''; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? 6.5 : 16, a = -Math.PI / 2 + i * Math.PI / n; d += (i ? 'L' : 'M') + (20 + r * Math.cos(a)).toFixed(1) + ' ' + (21 + r * Math.sin(a)).toFixed(1); } return d + 'Z'; };
  const body = {
    star: `<path d="${star(5)}" fill="${c}" ${st} stroke-width="3.5"/><g fill="#fff" opacity=".7"><circle cx="20" cy="21" r="1.4"/><circle cx="20" cy="12" r="1"/><circle cx="27" cy="19" r="1"/><circle cx="14" cy="25" r="1"/></g>`,
    anemone: `<path d="M12 36c0-8 2-13 8-13s8 5 8 13z" fill="${c}"/>${[...Array(9)].map((_, i) => { const a = Math.PI * (1.05 + i * .1125), x = 20 + 13 * Math.cos(a), y = 20 + 13 * Math.sin(a); return `<path d="M20 22Q${(20 + 7 * Math.cos(a)).toFixed(1)} ${(22 + 7 * Math.sin(a) - 3).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" ${st} stroke-width="2.6"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8" fill="#e2557f"/>`; }).join('')}`,
    plume: `<path d="M15 37V22h10v15z" fill="${c}" stroke="#bfb6a3"/>${[[13, 14], [20, 10], [27, 14], [16, 18], [24, 18], [20, 15], [11, 19], [29, 19]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${c}" stroke="#bfb6a3" stroke-width=".8"/>`).join('')}`,
    crab: `<g ${st} stroke-width="2.4" fill="none"><path d="M10 24l-6 4M10 27l-5 6M30 24l6 4M30 27l5 6M13 20L9 13M27 20l4-7"/></g><ellipse cx="20" cy="24" rx="11" ry="7.5" fill="${c}"/><circle cx="8" cy="11" r="4" fill="${c}"/><circle cx="32" cy="11" r="4" fill="${c}"/><circle cx="17" cy="18" r="1.6" fill="#111"/><circle cx="23" cy="18" r="1.6" fill="#111"/>`,
    hermit: `<circle cx="24" cy="21" r="11" fill="${c}"/><path d="M24 21m-6 0a6 6 0 1 0 6-6a3 3 0 1 1-3 3" fill="none" stroke="#f3e4cc" stroke-width="2"/><path d="M13 24l-7 3M13 27l-6 6M12 21l-5-3" stroke="#c0392b" stroke-width="2.6" stroke-linecap="round"/><circle cx="9" cy="19" r="3" fill="#c0392b"/>`,
    snail: `<ellipse cx="20" cy="31" rx="16" ry="5" fill="#d9c7a7"/><circle cx="20" cy="21" r="11.5" fill="${c}" stroke="#a8936d"/><path d="M20 21m-5 0a5 5 0 1 0 5-5a2.5 2.5 0 1 1-2.5 2.5" fill="none" stroke="#8c7754" stroke-width="2"/>`,
    chiton: `<ellipse cx="20" cy="21" rx="16" ry="11" fill="#6d5a40"/><ellipse cx="20" cy="21" rx="12" ry="8" fill="${c}"/>${[10, 13, 16, 19, 22, 25, 28].map(x => `<path d="M${x + 1} 14v14" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>`).join('')}`,
    limpet: `<path d="M4 30Q20 6 36 30z" fill="${c}"/>${[10, 15, 20, 25, 30].map(x => `<path d="M20 14L${x} 30" stroke="#fff" stroke-opacity=".45" stroke-width="1.3"/>`).join('')}`,
    mussel: `<path d="M9 33C5 24 12 8 22 5c5 2 6 8 4 16-3 9-9 15-17 12z" fill="${c}"/><path d="M12 30C11 22 15 12 21 8" stroke="#7f95b5" stroke-width="1.5" fill="none"/>`,
    barnacle: `${[[11, 30, 8], [25, 31, 9], [19, 21, 7]].map(([x, y, r]) => `<path d="M${x - r} ${y}L${x - r / 3} ${y - r}h${r * .66}L${x + r} ${y}z" fill="${c}" stroke="#a39a88"/><path d="M${x - r / 4} ${y - r + 1}h${r / 2}" stroke="#555" stroke-width="1.4"/>`).join('')}`,
    nudi: `<path d="M4 29c4-6 12-9 18-9s11 3 14 8c-6 3-25 4-32 1z" fill="${c}"/>${[10, 15, 20, 25, 30].map((x, i) => `<path d="M${x} ${24 - (i % 2)}q1-7 3-9" stroke="#e8801f" stroke-width="2.6" stroke-linecap="round" fill="none"/>`).join('')}<path d="M33 24l3-6M30 23l1-6" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
    cucumber: `<path d="M8 32c2-8 10-12 18-12 6 0 8 4 6 8-3 5-16 7-24 4z" fill="#7b4a2a"/>${[0, 1, 2, 3, 4].map(i => `<path d="M28 20q${-6 + i * 3} -9 ${-5 + i * 3.5} -15" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('')}`,
    urchin: `<g ${st} stroke-width="2">${[...Array(16)].map((_, i) => { const a = i * Math.PI / 8; return `<path d="M${(20 + 9 * Math.cos(a)).toFixed(1)} ${(22 + 9 * Math.sin(a)).toFixed(1)}L${(20 + 16 * Math.cos(a)).toFixed(1)} ${(22 + 16 * Math.sin(a)).toFixed(1)}"/>`; }).join('')}</g><circle cx="20" cy="22" r="10" fill="${c}"/>`,
    fish: `<path d="M5 21c6-8 18-9 25 0-7 9-19 8-25 0z" fill="${c}"/><path d="M29 21l8-6v12z" fill="${c}"/><circle cx="11" cy="19" r="1.8" fill="#111"/><path d="M14 15l4 3M19 14l3 4" stroke="#fff" stroke-opacity=".5"/>`,
    eel: `<path d="M4 26c6-8 10 4 16-4s10 4 16-4" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>${[9, 17, 25].map(x => `<path d="M${x} 22a2 2 0 0 1 3 0" stroke="#fff" fill="none" stroke-width="1.4"/>`).join('')}`,
    kelp: `<path d="M20 38C14 28 26 20 18 10 15 6 17 2 20 2c4 4 2 9 4 14 3 8-2 14-4 22z" fill="${c}"/><path d="M20 36C18 26 22 18 19 6" stroke="#fff" stroke-opacity=".35" fill="none"/>`,
    lettuce: `<path d="M6 30c-4-8 4-16 10-12 2-8 12-8 13 0 7-2 10 8 4 12-6 5-21 5-27 0z" fill="${c}"/><path d="M12 28c5-3 10-3 16 0" stroke="#fff" stroke-opacity=".4" fill="none"/>`,
    grass: `${[8, 14, 20, 26, 32].map((x, i) => `<path d="M${x} 38C${x - 2} 26 ${x + 4} 14 ${x + (i % 2 ? 5 : -3)} 3" stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`).join('')}`,
    octopus: `<ellipse cx="20" cy="14" rx="10" ry="10" fill="${c}"/>${[-12, -6, 0, 6, 12].map(d => `<path d="M${20 + d / 2} 22q${d} 6 ${d * 1.2} 12q-3 2 -4 -1" stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`).join('')}<circle cx="16" cy="14" r="2" fill="#fff"/><circle cx="24" cy="14" r="2" fill="#fff"/>`
  };
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 40 40" aria-hidden="true">${body[g] || body.star}</svg>`;
}
const SVGI = { // small line icons for facts and the Explore list
  pin: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 15s5-4.7 5-8.5a5 5 0 0 0-10 0C3 10.3 8 15 8 15z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="6.5" r="1.8" fill="currentColor"/></svg>',
  cal: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2 7h12M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" stroke-width="1.6"/></svg>',
  share: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 10V2M5 4.5L8 1.5l3 3M4 7H3v7h10V7h-1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  clock: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4.5V8l2.5 1.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  play: '<svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z" fill="currentColor"/></svg>',
  pause: '<svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 2h3v10H3zM8 2h3v10H8z" fill="currentColor"/></svg>',
  dusk: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10a4 4 0 0 1 8 0z" fill="currentColor"/><path d="M1 12.5h14M8 2v2M2.5 5.5l1.4 1.2M13.5 5.5l-1.4 1.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  temp: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 9.5V3a2 2 0 0 1 4 0v6.5a3.2 3.2 0 1 1-4 0z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="12" r="1.6" fill="currentColor"/></svg>',
  rain: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 9.5a3 3 0 0 1 0-6 4 4 0 0 1 7.4 1A2.6 2.6 0 0 1 12 9.5zM5 12l-.7 2M8 12l-.7 2M11 12l-.7 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  moon: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.2A6 6 0 1 0 13.8 11 5 5 0 0 1 10.5 2.2z" fill="currentColor"/></svg>',
  sun: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3.2" fill="currentColor"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  hand: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 9.4 6l4.6.1-3.7 2.8 1.4 4.6L8 10.7l-3.7 2.8 1.4-4.6L2 6.1 6.6 6z" fill="currentColor"/></svg>',
  wind: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 6h8.5a2 2 0 1 0-2-2M1.5 10h11a2 2 0 1 1-2 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  book: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4c3-1 5-1 7 1v12c-2-2-4-2-7-1zM17 4c-3-1-5-1-7 1v12c2-2 4-2 7-1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  wave: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M1 12c3 0 3-3 6-3s3 3 6 3 3-3 6-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M1 16c3 0 3-2 6-2s3 2 6 2 3-2 6-2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".6"/></svg>',
  bell: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 14V9a5 5 0 0 1 10 0v5l1.5 2h-13zM8 17.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  gem: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 7l3-4h6l3 4-6 10z M4 7h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  chat: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4h14v9H8l-4 3v-3H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="7" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 17c1-3.5 4-5 6.5-5s5.5 1.5 6.5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  leaf: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16C4 8 9 4 17 3c0 8-4 13-12 13zM4 16l7-7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 13l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  compass: '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M13.5 6.5l-2 5-5 2 2-5z" fill="currentColor"/></svg>',
  drop: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5C5.5 5 4 7.2 4 9.5a4 4 0 0 0 8 0c0-2.3-1.5-4.5-4-8z" fill="currentColor"/></svg>',
  info: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 9v5M10 6.2v.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
};


// QR codes: lean-qr nano 2.7.4, (c) David Evans, MIT License, https://github.com/davidje13/lean-qr
const QR = (() => {const t=[.2,3/8,5/9,2/3],o=(o,r)=>e=>{const n=4*o+e-4,f="*-04-39?2$%%$%%'$%''%'''%')(%'))%(++'(++'(+.'+-.',/3',33)-/5)-43).36)058*18<+37<+4:<,4:E,5<A-7>C/8@F/:EH/<EK0=FM1?IP2@KS3BNV4DPY5FS\\6HV_6IXb7K[e8N^i9Pam;Rdp<Tgt".charCodeAt(n)-35,s=n>8?f:1,l=r/s|0,c=r%s,a=s-c,i=n>8?l*t[e]+(o>5)&-2:f,d=l-i;return{t:a*d+c*d+c,o:[[a,d],[c,d+1]],l:i}},r={L:0,M:1,Q:2,H:3},e=t=>new Uint8Array(t),n=t=>{const o=new Error(`lean-qr error ${t}`);throw o.code=t,o},f=(t,o=t*t,r=e(o))=>({size:t,i:r,get:(o,e)=>o>=0&&o<t&&!!(1&r[e*t+o]),u(o,{on:r=[0,0,0],off:e=[0,0,0,0],pad:n=4,padX:f=n,padY:s=n}={}){const l=t+2*f,c=t+2*s,a=o.createImageData(l,c),i=new Uint32Array(a.data.buffer);a.data.set([...r,255]);const d=i[0];a.data.set([...e,255]);const u=i[0];for(let t=0;t<c;++t)for(let o=0;o<l;++o)i[t*l+o]=this.get(o-f,t-s)?d:u;return a},toCanvas(t,o){const r=t.getContext("2d"),e=this.u(r,o);t.width=e.width,t.height=e.height,r.putImageData(e,0,0)}}),s=[(t,o)=>1&(t^o),(t,o)=>1&o,t=>t%3,(t,o)=>(t+o)%3,(t,o)=>1&(t/3^o>>1),(t,o)=>(t&o&1)+t*o%3,(t,o)=>(t&o)+t*o%3&1,(t,o)=>(t^o)+t*o%3&1],l=e(511);for(let t=0,o=1;t<255;o=2*o^285*(o>127))l[l[o+255]=t++]=o;const c=t=>l[t%255],a=t=>l[t+255],i=(t,o)=>{const r=e(t.length+o.length-1);for(let e=0;e<t.length;++e)for(let n=0;n<o.length;++n)r[e+n]^=c(t[e]+o[n]);return r.map(a)},d=(t,o)=>{const r=e(t.length+o.length-1);r.set(t,0);for(let e=0;e<t.length;++e)if(r[e]){const t=a(r[e]);for(let n=0;n<o.length;++n)r[e+n]^=c(o[n]+t)}return r.slice(t.length)},u=[[0],[0,0]];for(let t=1;t<30;++t)u.push(i(u[t],[0,t]));const _=(t,o)=>{const r=[[],[]];let n=0,f=0;for(const[e,s]of o.o)for(let l=0;l<e;++l,n+=s){const e=t.slice(n,n+s);r[0].push(e),r[1].push(d(e,u[o.l])),f+=s+o.l}const s=e(f);f=0;for(const t of r)for(let o=0,r=-1;r<f;++o){r=f;for(const r of t)o<r.length&&(s[f++]=r[o])}return s},p=(t,o,r)=>{let e=t<<=r;for(let t=134217728;t>>=1;)e&t&&(e^=o*(t>>r));return e|t},z=({size:t,i:o},r)=>{const e=(r,e,n,f)=>{for(;n-- >0;r+=t)o.fill(f,r,r+e)},n=(o,r,n)=>{for(let f=0;f++<3;n-=2)e(r*t+o-(n>>1)*(t+1),n,n,2|f)},f=2*((t-13)/(1+(r/7|0))/2+.75|0);if(r>1)for(let o=t-7;o>8;o-=f){for(let t=o;t>8;t-=f)n(o,t,5);o<t-7&&n(o,6,5)}if(r>6)for(let e=p(r,7973,12),n=1;n<7;++n)for(let r=12;r-- >9;e>>=1)o[n*t-r]=2|1&e;e(7,2,9,2),e(t-8,8,9,2);for(let r=0;r<t;++r)o[6*t+r]=3^1&r;n(3,3,7),n(t-4,3,7);for(let r=0;r<t;++r)for(let e=r;e<t;++e)o[e*t+r]=o[r*t+e];o[(t-8)*t+8]=3},g=({size:t,i:o})=>{const r=[];for(let e=t-2,n=t,f=-1;e>=0;e-=2){for(5===e&&(e=4);n+=f,-1!==n&&n!==t;){const f=n*t+e;o[f+1]||r.push(f+1),o[f]||r.push(f)}f*=-1}return r},w=({i:t},o,r)=>o.forEach((o,e)=>t[o]=r[e>>3]>>(7&~e)&1),y=({size:t,i:o},r,e,n)=>{for(let e=0;e<t;++e)for(let n=0;n<t;++n){const f=e*t+n;o[f]^=!(r(n,e)||2&o[f])}let f=21522^p((1^n)<<3|e,1335,10);for(let r=0;r++<8;f>>=1)o[(r-(r<7))*t+8]=1&f,o[9*t-r]=1&f;for(let r=8;--r,f;f>>=1)o[8*t+r-(r<7)]=1&f,o[(t-r)*t+8]=1&f},E=({size:t,i:o},r=0,e=0)=>{for(let n=0;n<t;++n){for(let f=0;f<2;++f)for(let s,l=0,c=0,a=2;l<t;++l){const i=1&o[f?n*t+l:l*t+n];e+=i,c=(c>>1|2098176)&(3047517^i-1),2049&c&&(r+=40),i^a&&(s=0),a=i,r+=5===++s?3:s>5}if(n)for(let e=t+n,f=5*o[n-1]^o[n];e<t*t;e+=t){const t=5*o[e-1]^o[e];r+=3*!(1&(f|t)|4&(f^t)),f=t}}return r+10*(10*Math.abs(e/(t*t)-1)|0)},h=[],m=(t=n(1),{minCorrectionLevel:r=0,minVersion:l=1}={})=>{"string"!=typeof t&&n(5),t=(new TextEncoder).encode(t);const c=e(2957);c.set([113,164,t.length>>8]);for(let e=l;e<41;++e){let n=h[e];n||(h[e]=n=f(4*e+17),z(n,e),n.p=g(n));const l=o(e,n.p.length>>3)(r);if(l.t>=3+(e>9)+t.length){let o=e>9?3:2;for(c[o++]=t.length,c.set(t,o),o+=t.length-1;o<2954;c.set([236,17],o+=2));const a=f(n.size,n.i);return w(a,n.p,_(c,l)),s.map((t,o)=>{const e=f(a.size,a.i);return y(e,t,o,r),e.s=E(e),e}).sort((t,o)=>t.s-o.s)[0]}}n(4)};return { generate: m };})();

// ---------- Words people use ----------
const lowWord = h => h <= -2 ? 'Extremely low tide' : h < 0 ? 'Very low tide' : h < 1 ? 'Low tide' : 'Mild low tide';
const dayIcon = L => L === 'night' ? SVGI.moon : L === 'twilight' ? SVGI.dusk : SVGI.sun;
const dayWord = L => L === 'night' ? 'After dark' : L === 'twilight' ? 'Dawn or dusk' : 'Daylight';
const fMD = new Intl.DateTimeFormat('en-US', { timeZone: TZ, month: 'short', day: 'numeric' });
const nightT = t => la(t).h < 4 ? t - 4 * HOUR : t; // a 12:40 AM low belongs to the evening before
const dayName = t => { const r = cap(relDay(t)); return /^(This|Tonight|Tomorrow)/.test(r) ? r : `${r}, ${fMD.format(nightT(t))}`; };
const dayShort = t => { const r = relDay(t); return r === 'tonight' ? 'Tonight' : /^this/.test(r) ? 'Today' : fWD.format(nightT(t)).slice(0, 3) + ' ' + fMD.format(nightT(t)); };
const plural = (n, a, b = a + 's') => `${n.toLocaleString()} ${n === 1 ? a : b}`;
const areaOf = s => s.area.split(', ').pop();
const miles = s => S.loc ? km(S.loc, [s.lat, s.lon]) * .6214 : null;
const milesTxt = s => { const m = miles(s); return m == null ? '' : m < 10 ? `${m.toFixed(1)} mi` : `${Math.round(m)} mi`; };

// ---------- Weather: the same icon and words wherever a low tide appears ----------
const WXI = (() => {
  const cloud = y => `<path transform="translate(0 ${y})" d="M7 18.4a4.1 4.1 0 0 1-.6-8.1 5.7 5.7 0 0 1 11-1 4.6 4.6 0 0 1 .2 9.1z" class="c"/>`, sun = (x, y, r) => `<g class="s"><circle cx="${x}" cy="${y}" r="${r}"/>${[...Array(8)].map((_, i) => { const a = i * Math.PI / 4, q = n => `${(x + n * Math.cos(a)).toFixed(1)} ${(y + n * Math.sin(a)).toFixed(1)}`; return `<path d="M${q(r + 1.6)}L${q(r + 3.6)}"/>`; }).join('')}</g>`;
  const moonP = (x, y, k) => `<path class="m" transform="translate(${x} ${y}) scale(${k})" d="M14 3.2A9 9 0 1 0 20.8 15 7.4 7.4 0 0 1 14 3.2z"/>`, drops = l => l.map(([x, y]) => `<path class="d" d="M${x} ${y}l-1.3 3.4"/>`).join('');
  return { sun: sun(12, 12, 4.6), moon: moonP(0, 0, 1), psun: sun(16, 8, 3.4) + cloud(2.4), pmoon: moonP(9, .5, .6) + cloud(2.4), cloud: cloud(-1), drizzle: cloud(-3.6) + drops([[9.6, 17.8], [15, 17.8]]), rain: cloud(-4.6) + drops([[7.6, 16.4], [12.2, 16.4], [16.8, 16.4], [9.4, 20], [14, 20]]),
    snow: cloud(-4.2) + '<g class="d"><path d="M8 17.6v3.4M6.5 18.4l3 1.8M9.5 18.4l-3 1.8M15 17.6v3.4M13.500 18.4l3 1.8M16.500 18.4l-3 1.8"/></g>' };
})();
const wxIcon = (k, sz = 20) => `<svg class="wi" width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true">${WXI[k] || ''}</svg>`;
const CAM = '<svg class="wi cam" width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 6.500 10 4.500h4l1.500 2H19a1.800 1.800 0 0 1 1.800 1.800v9A1.800 1.800 0 0 1 19 19.100H5a1.800 1.800 0 0 1-1.800-1.800v-9A1.800 1.800 0 0 1 5 6.500z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="12.6" r="3.4" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>';
const windWord = x => x < 7 ? 'calm' : x < 13 ? 'light wind' : x < 20 ? 'breezy' : 'windy';
const wxWord = x => x.pop >= 30 && x.snow ? (x.pop >= 60 ? 'Rain or snow likely' : 'Chance of rain or snow') : x.pop >= 60 ? (x.rate != null && x.rate < .5 ? 'Light rain likely' : x.rate >= 2.5 ? 'Heavy rain likely' : 'Rain likely') : x.pop >= 30 ? 'Chance of rain' : x.pop >= 15 ? 'Mostly dry' : x.sky < 30 ? 'Dry and clear' : x.sky < 70 ? 'Dry, some clouds' : 'Dry and cloudy';
const wxPct = x => x.pop < 15 ? 'Dry' : `${x.pop}% rain`;
const wxMini = (w, sz = 18) => w?.wx ? `${wxIcon(w.wx.icon, sz)}<span class="${w.wx.pop >= 60 ? 'wet' : ''}">${wxPct(w.wx)}</span>` : '';
const wxDue = t => { const e = forecastEnd(); return e ? Math.max(Date.now(), t - (e - NWS.fetchedAt)) : 0; }; // when the forecast will reach this low
const PHOTO_TIP = { rain: w => `${w.wx.pop >= 60 ? 'Raindrops' : 'If it rains, drops'} ${w.light === 'night' ? 'catch your light and ' : ''}speckle the water. Bring a cloth for the lens.`, wind: () => 'Wind ripples the water, so pools look blurry.', murk: () => 'The water may still be a little cloudy from recent rain.', glare: () => 'Bright sun glares off the water. Shade the pool with your body.' };
const photoTip = w => { const f = photoAt(w); return PHOTO_TIP[f.why]?.(w) || (w.light === 'night' ? 'Hold your light off to the side so it doesn\'t bounce back.' : w.light === 'twilight' ? 'Soft light. Bring a flashlight for the pools.' : 'Clouds cut the glare on the water.'); };
function wxBox(w) { // the weather and what it does to photos, right beside the time
  const x = w.wx; if (!x) { const d = wxDue(w.low.t); return `<div class="wxb"><div class="wxr"><span class="wq" aria-hidden="true">?</span><div><b>No forecast yet</b><small>${d ? `Rain and wind show up here around ${date(d)}.` : 'The weather could not be loaded.'}</small></div></div></div>`; }
  const f = photoAt(w);
  return `<div class="wxb"><div class="wxr">${wxIcon(x.icon, 38)}<div><b>${wxWord(x)}</b><small>${x.pop}% chance${x.pop < 30 ? ' of rain' : ''} · ${x.temp}° · ${windWord(x.wind)}, ${x.wind} mph${x.gust > x.wind + 10 ? `, gusts ${Math.round(x.gust)}` : ''}</small></div></div>
    <div class="wxr ph ${f.k}">${CAM}<div><b>${f.word}</b><small>${photoTip(w)}</small></div></div></div>`;
}
const isWet = w => w?.wx?.pop >= 40, isDry = w => w?.wx && w.wx.pop <= 25;
const altBtn = (w, lead, attr) => `<button class="alt" ${attr}>${w.wx ? wxIcon(w.wx.icon, 24) : dayIcon(w.light)}<span><b>${lead}</b>${dayShort(w.low.t)}, ${time(w.low.t)}${w.wx ? ` · ${wxPct(w.wx)}` : ''}</span><span class="chev" aria-hidden="true">›</span></button>`;

// ---------- Pins ----------
const PI = (d, sz = 18) => `<span class="pi"><svg width="${sz}" height="${sz}" viewBox="0 0 20 20" aria-hidden="true">${d}</svg></span>`;
const WAVE_P = PI('<path d="M3 11c2.3 0 2.3-2.2 4.6-2.2S9.9 11 12.2 11s2.3-2.2 4.8-2.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>', 16);
const PIN = {
  great: PI('<path d="M10 2.2l2.3 5 5.4.6-4 3.7 1.1 5.4L10 14.2l-4.8 2.7 1.1-5.4-4-3.7 5.4-.6z" fill="currentColor"/>', 19),
  good: PI('<path d="M5 10.5l3.4 3.4L15.2 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>', 17),
  poor: WAVE_P, none: WAVE_P,
  closed: PI('<rect x="5" y="9" width="10" height="8" rx="1.5" fill="currentColor"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" stroke-width="2"/>', 14)
};
const PW = { great: 'Great', good: 'Good', poor: 'So-so', closed: 'Closed then', none: 'Not low enough' };
const PW_A = { great: 'Good odds', good: 'Fair odds', poor: 'Long shot', closed: 'Closed then', none: 'Not low enough' };
const pinWord = k => (S.targets?.length ? PW_A : PW)[k];
const chanceWord = c => c >= .45 ? 'Good odds' : c >= .25 ? 'Fair odds' : 'Long shot';
const chanceCls = c => c >= .45 ? 'g' : c >= .25 ? 'm' : 'l';
function kindOf(w) {
  if (!w) return 'none'; if (w.openFrac <= 0) return 'closed';
  if (S.targets?.length) { const c = chanceFor(w, S.targets).c; return c >= .45 ? 'great' : c >= .25 ? 'good' : 'poor'; }
  return w.pscore >= CONFIG.thresholds.great ? 'great' : w.pscore >= CONFIG.thresholds.ok ? 'good' : 'poor';
}
const pinState = id => ({ k: kindOf(windowAt(id, S.lowT)) });
const rateK = k => ({ great: 'g', good: 'm', poor: 'l', none: 'l', closed: 'closed' })[k];

// ---------- Lows: one low is "picked" at a time, and every screen talks about it ----------
const PARTS = [['am', 'Morning', 'before noon', 4, 12], ['pm', 'Afternoon', 'noon to 5', 12, 17], ['eve', 'Evening', '5 to 9', 17, 21], ['late', 'Late', 'after 9', 21, 28]];
const PT = Object.fromEntries(PARTS.map(p => [p[0], p])), dayOf = t => dayKey(nightT(t));
const dayT = (k, h = 12) => laDate(Math.floor(k / 1e4), Math.floor(k / 100) % 100, k % 100, h); // a day key back to a time on that day
const horizonT = () => Date.now() + CONFIG.horizonDays * DAY;
const isFree = () => S.free.days.length > 0 || S.free.parts.length > 0;
const farDays = () => [...new Set([...S.free.days, ...S.xd])].filter(k => dayT(k, 27) > horizonT());
const partSpans = k => (S.free.parts.length ? S.free.parts : ['all']).map(q => q === 'all' ? [dayT(k, 4), dayT(k, 28)] : [dayT(k, PT[q][3]), dayT(k, PT[q][4])]);
const overlap = (a, b, sp) => sp.reduce((n, [x, y]) => n + Math.max(0, Math.min(b, y) - Math.max(a, x)), 0);
const partFits = (a, b, k) => !S.free.parts.length || overlap(a, b, partSpans(k)) >= Math.min(45 * MIN, (b - a) * .8); // at least 45 minutes of the visit falls in the time they have
function fits(g) { const w = g.best, k = dayOf(w.low.t), v = visit(w.spot, w); return (!S.free.days.length || S.free.days.includes(k)) && partFits(v.a, v.b, k); }
function groupsOf(ws) { // beaches that share one tide (within 3 h) form a group; best first inside each
  const gs = []; for (const w of ws.slice().sort((a, b) => a.low.t - b.low.t)) { const g = gs.find(g => Math.abs(g.t0 - w.low.t) < 3 * HOUR); if (g) g.ws.push(w); else gs.push({ t0: w.low.t, ws: [w] }); }
  for (const g of gs) { g.ws.sort((a, b) => b.pscore - a.pscore); g.best = g.ws.find(w => w.openFrac > 0) || g.ws[0]; g.t = g.best.low.t; g.open = g.ws.filter(w => w.openFrac > 0); }
  return gs;
}
const allLows = () => groupsOf(S.wins.filter(w => w.b >= Date.now()));
const lows = () => allLows().filter(g => isFree() ? fits(g) : g.t <= horizonT()); // the lows that fit the time someone has
function bestLow(gs = lows(), week = !S.free.days.length) { // the best of the next 7 days (the earlier one wins a tie), else of all of them
  const open = gs.filter(g => g.open.length), use = open.length ? open : gs, wk = week ? use.filter(g => g.t <= Date.now() + 7 * DAY) : [];
  const rank = g => g.best.pscore - (g.best.wx || g.t > horizonT() ? 0 : 4); // a known forecast wins a near tie
  return (wk.length ? wk : use).slice().sort((a, b) => rank(b) - rank(a) || a.t - b.t)[0] || null;
}
const curLow = () => allLows().sort((a, b) => Math.abs(a.t - S.lowT) - Math.abs(b.t - S.lowT))[0] || null;
function setT(t) { S.t = t; render('t'); }              // the time slider on a beach page
function setLow(t) { S.lowT = S.t = t; render('t', 'map', 'panel'); } // the low every screen shows
function lowLabel() { const g = curLow(); return g ? `${relDay(g.t)} ${time(g.t)} low` : 'next low'; }
const spotW = id => windowAt(id, S.lowT) || topFor(id);
function visit(s, w) { // when to arrive and leave: the low window, trimmed to park hours
  const o = hoursOn(s, w.low.t); let a = w.a, b = w.b; if (w.openFrac > 0) { a = Math.max(a, o.open); b = Math.min(b, o.close); } return { a, b, o };
}
function openTxt(s, w) {
  const o = hoursOn(s, w.low.t);
  if (w.openFrac <= 0) return `closed, open ${time(o.open)} to ${time(o.close)}`;
  if (o.open > w.a + 5 * MIN && o.open <= w.b) return `opens ${time(o.open)}`; if (o.close < w.low.t) return `closes ${time(o.close)}, before the lowest point`;
  return `open until ${time(o.close)}`;
}

// ---------- Navigation: four places, real pages, and a Back button that works ----------
// Each screen is one entry in the browser's history, so the phone's back swipe, the browser's Back button and the arrow on the page agree.
let V = { v: 'home', tab: 'home' }, depth = 0;
const TABS = ['home', 'when', 'map', 'animals'], PAGES = { basics: 'Tide pooling basics', code: 'Beach manners', tide: 'Tide chart', settings: 'Saved and settings', sources: 'Data and sources' };
const PARENT = { spot: 'map', herelist: 'map', animal: 'animals', page: 'home' };
function hashOf(v) {
  if (v.v === 'home') return location.pathname + location.search;
  if (v.v === 'spot') return '#' + v.id + '@' + S.lowT; if (v.v === 'herelist') return '#' + v.id + '/animals';
  return '#' + (v.v === 'animal' ? 'animal/' + v.id : v.v === 'page' ? v.p : v.v);
}
function route(hash) { // what a link opens
  let h = ''; try { h = decodeURIComponent(hash.replace(/^#/, '')); } catch { }
  const [a, b] = h.split('/'), [id, t] = a.split('@');
  if (a === 'animal' && CBY[b]) return { v: 'animal', id: b, tab: 'animals' };
  if (SPOT[id]) return b === 'animals' ? { v: 'herelist', id, tab: 'map' } : { v: 'spot', id, tab: 'map', full: 1, t: +t || 0 };
  if (PAGES[a]) return { v: 'page', p: a, tab: 'home' };
  return { v: TABS.includes(a) ? a : 'home', tab: TABS.includes(a) ? a : 'home' };
}
const hist = (how, st, url) => { try { history[how](st, '', url); } catch { } };
function nav(view, { replace = false, detent } = {}) {
  view.tab ||= V.tab; hist('replaceState', { ...(history.state || {}), V, t: S.lowT, d: depth, y: scroller().scrollTop }, undefined);
  V = view; if (!replace) depth++;
  hist(replace ? 'replaceState' : 'pushState', { V, t: S.lowT, d: depth }, hashOf(V)); show(replace ? '' : 'fwd', 0, detent);
}
function goBack() { if (depth > 0) { history.back(); return; } nav({ v: PARENT[V.v] || 'home', tab: PARENT[V.v] || 'home' }, { replace: true }); }
function goTab(tab) { if (V.v === tab) { scroller().scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); if (tab === 'map' && !wide()) setDetent(SHEET.d === 'peek' ? 'half' : 'peek'); return; } nav({ v: tab, tab }); }
const scroller = () => V.v === 'home' ? $('home') : $('pv');
function show(dir = '', y = 0, detent) {
  const sheet = !wide() && V.tab === 'map' && (V.v === 'map' || V.v === 'spot' && !V.full), b = document.body;
  b.dataset.view = V.v; b.dataset.shape = wide() ? 'side' : sheet ? 'sheet' : 'page';
  $('home').hidden = V.v !== 'home'; $('pv').hidden = V.v === 'home';
  for (const a of $('tabs').querySelectorAll('[data-tab]')) { if (a.dataset.tab === V.tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  S.sel = V.v === 'spot' || V.v === 'herelist' ? V.id : null; S.targets = V.v === 'animal' ? [V.id] : V.v === 'map' && V.animal ? [V.animal] : [];
  S.viewKey = null; if (V.v === 'home') renderHome(); renderPanel(new Set(['panel']), false);
  const sc = scroller(); sc.scrollTop = y; if (dir) { sc.classList.remove('fwd', 'bwd'); void sc.offsetWidth; sc.classList.add(dir); }
  setDetent(sheet ? (V.v === 'spot' ? 'peek' : detent || V.d || 'peek') : 'peek', { animate: dir !== '' && !(V.v === 'map' && S.framed !== S.lowT) });
  if (sheet && V.v === 'map' && map && S.framed !== S.lowT) { S.framed = S.lowT; frame(); } // first look at this low: show every open beach
  render('map', 't'); document.title = titleOf();
  const h = sc.querySelector('h2'); if (h && dir) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
function titleOf() {
  const site = 'Find a Tide Pool';
  if (V.v === 'spot') { const w = spotW(V.id); return `${SPOT[V.id].name}${w ? `: low tide ${dayShort(w.low.t)}, ${time(w.low.t)}` : ''} · ${site}`; }
  if (V.v === 'herelist') return `Sea life at ${SPOT[V.id].name} · ${site}`; if (V.v === 'animal') return `${CBY[V.id].name} · ${site}`;
  return V.v === 'page' ? `${PAGES[V.p]} · ${site}` : ({ when: `When are you free? · ${site}`, map: `Beach map · ${site}`, animals: `What you can see · ${site}` })[V.v] || `${site} · Seattle low tides, Mukilteo to Tacoma`;
}
function wantAnimals(id) { if (!S.cr[id]) creaturesAdapter.fetch(id).then(env => { S.cr[id] = env; S.viewKey = null; render('panel', 'map'); }); }
function openSpot(id, t, opts = {}) { // the full page for one beach
  if (!SPOT[id]) return; if (t) S.lowT = S.t = t; else { const w = spotW(id); if (w) S.lowT = S.t = w.low.t; }
  LEARN.track('spot', id); wantAnimals(id); nav({ v: 'spot', id, full: 1, ...opts }); if (wide()) flyTo(SPOT[id]);
}
function tapPin(id) { // on the map a beach first shows a small card, like other map apps
  if (wide()) return openSpot(id, 0, { tab: 'map' });
  LEARN.track('spot', id); wantAnimals(id); nav({ v: 'spot', id, tab: 'map' }, { replace: V.v === 'spot' });
  map?.easeTo({ center: [SPOT[id].lon, SPOT[id].lat], zoom: Math.max(map.getZoom(), 10.6), duration: reduced ? 0 : 500 });
}

// ---------- Map sheet (phones): a list of beaches you can pull up over the map ----------
const SHEET = { d: 'peek' }, ORDER = ['peek', 'half', 'tall'];
const roomH = () => $('mapcol').offsetHeight;
function detentH(d) {
  const H = roomH(); if (d === 'tall') return H - 74; if (d === 'half') return Math.round(H * .54);
  const pv = $('pv'), els = pv.querySelectorAll('[data-peek]'), el = els[els.length - 1];
  const bottom = el ? el.getBoundingClientRect().bottom - pv.getBoundingClientRect().top + pv.scrollTop : 150;
  return Math.round(clamp(24 + bottom + 8, 110, H * .55));
}
function setDetent(d, { animate = true } = {}) {
  const sheet = document.body.dataset.shape === 'sheet', p = $('panel');
  if (!sheet) { p.style.removeProperty('--sheetH'); map?.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); return; }
  SHEET.d = d; if (V.v === 'map') V.d = d; const h = detentH(d);
  p.dataset.detent = d; p.style.setProperty('--sheetH', h + 'px'); $('mapcol').style.setProperty('--sheetH', h + 'px');
  $('grab').setAttribute('aria-label', d === 'tall' ? 'Show the map' : 'Show more beaches');
  if (map) map.easeTo({ padding: { top: 0, left: 0, right: 0, bottom: d === 'tall' ? Math.round(roomH() * .54) : h }, duration: animate && !reduced ? 300 : 0 });
}
const expand = () => { if (V.v === 'spot' && !V.full) nav({ ...V, full: 1 }); };
function bindSheet() {
  const p = $('panel'); let st = null; const isSheet = () => document.body.dataset.shape === 'sheet';
  p.addEventListener('pointerdown', e => {
    if (!isSheet()) return; const onGrab = e.target.closest('#grab'), onHead = e.target.closest('.mhead, .shead');
    if (!onGrab && !(onHead && !e.target.closest('button, a, input'))) return;
    st = { y: e.clientY, h: p.getBoundingClientRect().height, t: performance.now(), moved: false, id: e.pointerId, grab: !!onGrab };
  });
  p.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.id) return; const dy = e.clientY - st.y; if (!st.moved && Math.abs(dy) < 6) return;
    if (!st.moved) { st.moved = true; p.classList.add('dragging'); try { p.setPointerCapture(e.pointerId); } catch { } }
    p.style.setProperty('--sheetH', clamp(st.h - dy, 90, roomH() - 40) + 'px'); e.preventDefault();
  }, { passive: false });
  const up = e => {
    if (!st || e.pointerId !== st.id) return; const s = st; st = null; const spot = V.v === 'spot';
    if (!s.moved) { if (s.grab) spot ? expand() : setDetent(SHEET.d === 'tall' ? 'peek' : ORDER[ORDER.indexOf(SHEET.d) + 1]); return; }
    p.classList.remove('dragging'); S.dragEnd = performance.now();
    const h = p.getBoundingClientRect().height, v = (s.y - e.clientY) / Math.max(1, performance.now() - s.t), i = ORDER.indexOf(SHEET.d);
    if (spot) { if (h > s.h + 40 || v > .4) expand(); else if (h < s.h - 40 || v < -.4) goBack(); else setDetent('peek'); return; }
    setDetent(v > .5 ? ORDER[Math.min(2, i + 1)] : v < -.5 ? ORDER[Math.max(0, i - 1)] : ORDER.map(d => [d, Math.abs(detentH(d) - h)]).sort((a, b) => a[1] - b[1])[0][0]);
  };
  p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up);
  $('grab').addEventListener('click', e => { if (e.detail === 0) V.v === 'spot' ? expand() : setDetent(SHEET.d === 'tall' ? 'peek' : ORDER[ORDER.indexOf(SHEET.d) + 1]); }); // keyboard
  let was = wide(); addEventListener('resize', () => { if (wide() !== was) { was = wide(); show('', scroller().scrollTop); } else setDetent(SHEET.d, { animate: false }); });
}

// ---------- Render the panel ----------
const wxKey = () => Object.values(S.wx).map(e => e?.status).join();
function keyOf() {
  const low = () => { const g = curLow(); return g ? g.t + ':' + g.ws.map(w => w.spot.id + w.pscore + w.openFrac).join() : ''; };
  if (V.v === 'when') return ['when', JSON.stringify(S.free), S.more, dayOf(Date.now()), wxKey(), allLows().map(g => g.t + '' + g.best.spot.id + g.best.pscore + g.best.wx?.pop).join()];
  if (V.v === 'map') return ['map', low(), S.sort, !!S.loc, S.showClosed, V.animal, LEARN.P.fav.join()];
  if (V.v === 'spot') { const w = spotW(V.id); return ['spot', V.full, w && [w.low.t, w.pscore, w.openFrac].join(), S.cr[V.id]?.status, LEARN.isFav(V.id), wxKey(), LEARN.level()]; }
  if (V.v === 'herelist') return ['herelist', S.crFilter, S.crAll, S.cr[V.id]?.status, LEARN.P.watch.join()];
  if (V.v === 'animals') return ['animals', LEARN.P.watch.join()];
  if (V.v === 'animal') return ['animal', V.id, LEARN.P.watch.join(), S.photo, S.wins.length && S.wins[0].pscore, wxKey()];
  return ['page', V.p, S.surge?.resid, S.obs?.data.rows.length, S.tides?.status, wxKey(), S.tilesStatus, JSON.stringify([LEARN.P.fav, LEARN.P.watch, LEARN.P.on, LEARN.P.detail])];
}
function renderPanel(d, all) {
  if (V.v === 'home') { if (all) renderHome(); return; }
  const pv = $('pv'); if (!S.tides) { if (!pv.innerHTML) pv.innerHTML = '<div class="mhead" data-peek><h2>Working out the tides…</h2></div>'; return; }
  const key = keyOf().join('|');
  if (key !== S.viewKey) {
    const fe = document.activeElement, fk = pv.contains(fe) ? ['day', 'part', 'free'].map(k => fe.dataset[k] != null && `[data-${k}="${fe.dataset[k]}"]`).find(Boolean) : null, y = pv.scrollTop, openD = [...pv.querySelectorAll('details[open]')].map(x => x.id), same = S.viewKey != null; S.viewKey = key;
    pv.innerHTML = V.v === 'when' ? viewWhen() : V.v === 'map' ? viewMap() : V.v === 'spot' ? viewSpot(V.id) : V.v === 'herelist' ? viewHere(V.id) : V.v === 'animals' ? viewAnimals() : V.v === 'animal' ? viewAnimal(V.id) : viewPage(V.p);
    if (same) { for (const id of openD) if (id && $(id)) $(id).open = true; pv.classList.remove('fwd', 'bwd'); pv.scrollTop = y; if (fk) pv.querySelector(fk)?.focus({ preventScroll: true }); if (document.body.dataset.shape === 'sheet' && SHEET.d === 'peek') setDetent('peek', { animate: false }); }
    if (V.v === 'spot') updateTideBox(); if (V.p === 'tide') drawCurve($('ccurve'), '9447130', Date.now() - 8 * HOUR, Date.now() + 40 * HOUR, { obs: true, t: Date.now() });
    if (V.v === 'spot' && V.full) pv.querySelector('.lchip[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }), pv.scrollTop = same ? y : 0;
  } else if (V.v === 'spot' && d.has('t')) updateTideBox();
  tick();
}
const head = (title, { sub = '', btns = '', back = true, share = true } = {}) => `<div class="vhead">${back ? `<button class="ib" data-back="1" aria-label="Back"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ''}<div><h2>${title}</h2>${sub ? `<p class="kicker">${sub}</p>` : ''}</div><div class="hbtns">${btns}${share ? shareBtn() : ''}</div></div>`;
const shareBtn = () => `<button class="ib" data-share="1" aria-label="Share">${SVGI.share}</button>`;

// ---------- Home ----------
function renderHome() {
  if (!S.tides) return; const g = bestLow(allLows().filter(g => g.t <= horizonT()), true), w = g?.best;
  $('stBest').hidden = !g; if (g) { $('stBest').dataset.spot = w.spot.id; $('stBest').dataset.t = w.low.t; $('stBest').innerHTML = `${w.wx ? wxIcon(w.wx.icon, 30) : dayIcon(w.light)}<span><small>Best this week</small><b>${dayShort(g.t)}, ${time(g.t)}</b><small>${esc(shortName(w.spot))}${w.wx ? ` · ${wxWord(w.wx).toLowerCase()}, ${w.wx.temp}°` : ''}</small></span><span class="chev" aria-hidden="true">›</span>`; }
  $('stMap').textContent = `${Object.keys(SPOT).length} beaches, Mukilteo to Tacoma`;
}

// ---------- When ----------
// People arrive knowing when they're free, so this page asks that first and answers with the tide and the weather for those times.
function setFree(f) {
  const far = farDays().join(); if (S.free.auto && !f.parts) f = { ...f, parts: [] }; S.free = { ...S.free, auto: 0, ...f }; // "Tonight" sets the hours itself, so a new day drops them S.free.days.sort((a, b) => a - b); S.more = 0; S.xd = [];
  try { sessionStorage.setItem('free', JSON.stringify(S.free)); } catch { }
  if (farDays().join() !== far) buildWindows();
  const g = bestLow() || nearFits()[0]?.g || bestLow(allLows(), true); if (g) S.lowT = S.t = g.t; render('t', 'map', 'panel'); if (wide()) frame();
}
try { const f = JSON.parse(sessionStorage.getItem('free')); if (Array.isArray(f?.days) && Array.isArray(f?.parts)) S.free = { days: f.days.filter(k => k >= dayOf(Date.now())), parts: f.parts.filter(p => PT[p]) }; } catch { }
const today = () => dayOf(Date.now()), addDays = (k, n) => dayKey(dayT(k) + n * DAY);
function weekend() { const l = [...Array(7)].map((_, i) => addDays(today(), i)).filter(k => /Sat|Sun/.test(la(dayT(k)).wd)); return la(dayT(today())).wd === 'Sun' ? [today()] : l; }
const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
const lowBand = w => rateK(kindOf(w));
function planner() {
  const t0 = today(), days = [...Array(14)].map((_, i) => addDays(t0, i)), gs = allLows(), F = S.free, wk = weekend(), extra = F.days.filter(k => !days.includes(k));
  const cell = (k, i) => {
    const d = dayT(k), l = gs.filter(g => dayOf(g.t) === k), g = l.filter(g => partFits(visit(g.best.spot, g.best).a, visit(g.best.spot, g.best).b, k)).sort((a, b) => b.best.pscore - a.best.pscore)[0], w = g?.best, on = F.days.includes(k), kk = w && kindOf(w);
    return `<button class="dcell${w && kk !== 'closed' ? '' : ' no'}" data-day="${k}" aria-pressed="${on}" aria-label="${date(d)}. ${w ? `Low tide ${time(w.low.t)}, ${PW[kk].toLowerCase()}${w.wx ? ', ' + wxWord(w.wx).toLowerCase() : ''}` : 'No good low tide'}"><b>${la(d).d}</b><span>${w?.wx ? wxIcon(w.wx.icon, 22) : ''}</span><i class="${w ? rateK(kk) : ''}"></i></button>`;
  };
  return `<section class="plan"><div class="pills2" role="group" aria-label="Days"><button data-free="any" aria-pressed="${!F.days.length}">Any day</button><button data-free="weekend" aria-pressed="${same(F.days, wk)}">This weekend</button><button data-free="later" aria-pressed="${extra.length > 0}">Later dates</button></div>
    <div class="days" role="group" aria-label="Next 2 weeks">${days.slice(0, 7).map(k => `<small aria-hidden="true">${la(dayT(k)).wd}</small>`).join('')}${days.map(cell).join('')}</div>
    <p class="key"><span><i class="g"></i>Great</span><span><i class="m"></i>Good</span><span><i class="l"></i>So-so</span><span>Blank: too high or closed</span></p>
    ${extra.length ? `<div class="xdays">${extra.map(k => `<button data-day="${k}" aria-label="Remove ${date(dayT(k))}">${date(dayT(k))} <span aria-hidden="true">×</span></button>`).join('')}</div>` : ''}
    <div class="parts" role="group" aria-label="Time of day">${PARTS.map(([k, l, sub]) => `<button data-part="${k}" aria-pressed="${F.parts.includes(k)}"><b>${l}</b><small>${sub}</small></button>`).join('')}</div></section>`;
}
// When nothing fits: say how high the water is in the time they have, then offer the closest lows that do work.
function freeName() {
  const { days, parts } = S.free, p = parts.length && parts.length < 4 ? PARTS.filter(q => parts.includes(q[0])).map(q => q[0] === 'late' ? 'late evening' : q[1].toLowerCase()).join(' or ') : '';
  if (days.length !== 1) return days.length ? (days.length <= 3 ? days.map(k => (dayT(k) - dayT(today()) < 6.5 * DAY ? fWD : fMD).format(dayT(k))).join(days.length === 2 ? ' and ' : ', ') : p ? 'In the hours you picked' : 'On those days') + (p && days.length <= 3 ? ` ${p}` : '') : '';
  const n = Math.round((dayT(days[0]) - dayT(today())) / DAY); if (n === 0) return p ? (parts.every(q => q === 'eve' || q === 'late') ? 'Tonight' : `This ${p}`) : 'Today';
  return (n === 1 ? 'Tomorrow' : n < 7 ? fWD.format(dayT(days[0])) : date(dayT(days[0]))) + (p ? ` ${p}` : '');
}
function lowestFree() { // the lowest the water gets in Seattle during the chosen times
  let b = null; for (const k of S.free.days) for (const [x, y] of partSpans(k)) for (let t = Math.max(x, Date.now()); t <= y; t += 10 * MIN) { const h = levelAt('9447130', t) + surgeAt(t); if (!b || h < b.h) b = { h, t }; } return b;
}
function nearFits() { // lows that miss, closest first: the same day at another hour, then the days around it
  const { days, parts } = S.free, out = [];
  for (const g of allLows()) { if (!g.open.length || fits(g)) continue; const w = g.best, k = dayOf(g.t), v = visit(w.spot, w);
    const dd = days.length ? days.map(d => Math.round((dayT(k) - dayT(d)) / DAY)).sort((a, b) => Math.abs(a) - Math.abs(b))[0] : 0;
    const gap = parts.length ? Math.min(...partSpans(k).map(([x, y]) => Math.max(0, x - v.b, v.a - y))) / HOUR : 0, wrong = !partFits(v.a, v.b, k);
    out.push({ g, dd, wrong, cost: Math.abs(dd) + (wrong ? .6 + gap / 5 : 0) + (100 - w.pscore) / 40 }); }
  out.sort((a, b) => a.cost - b.cost); const top = out.slice(0, 3), best = bestLow(allLows(), true); // the week's best is always worth showing
  if (out.length > 3 && best && !top.some(x => x.g.t === best.t)) { const x = out.find(x => x.g.t === best.t); if (x && x.g.best.pscore >= CONFIG.thresholds.great && !top.some(y => y.g.best.pscore >= CONFIG.thresholds.great)) top[2] = x; }
  return top;
}
const nearTag = x => !S.free.days.length ? '' : x.dd === 0 ? 'Same day' : `${Math.abs(x.dd)} ${Math.abs(x.dd) === 1 ? 'day' : 'days'} ${x.dd > 0 ? 'later' : 'earlier'}`;
function farLows(n) { // beyond the two-week plan, from NOAA's official Seattle table
  const from = horizonT();
  return farEx('9447130').filter(e => e.type === 'L' && e.t > from && e.h <= (S.free.parts.length ? 0 : -2) && partFits(e.t - HOUR, e.t + HOUR, dayOf(e.t))).slice(0, n).map(e => ({ ...e, light: lightAt(e.t, 47.6026, -122.3393) }));
}
const lateTxt = t => la(t).h < 4 ? ` <small>(early ${fWD.format(t)})</small>` : '';
function lowRow(g, i, tag = '') {
  const w = g.best, n = g.open.length, k = kindOf(w), nt = nightT(w.low.t);
  return `<li class="enter" style="--d:${i}"><button class="row lrow" data-low="${w.low.t}"><span class="dt"><small>${fWD.format(nt).slice(0, 3)}</small><b>${la(nt).d}</b></span>
    <span><span class="t1">${dayIcon(w.light)}${time(w.low.t)}${lateTxt(w.low.t)} <span class="hv ${w.effH < 0 ? 'minus' : ''}">${lowTxt(w.low)}</span></span><span class="t2 wxl">${w.wx ? `${wxIcon(w.wx.icon, 22)}<span class="${w.wx.pop >= 60 ? 'wet' : ''}">${wxWord(w.wx)}, ${w.wx.temp}°</span>` : 'No forecast yet'}</span></span><span class="rcol"><span class="rate ${rateK(k)}">${k === 'closed' ? 'Closed' : PW[k]}</span><small>${tag || (n ? `${n} open` : '')}</small></span></button></li>`;
}
function viewWhen() {
  const gs = lows(), g = bestLow(gs), F = S.free, ok = g && g.open.length;
  let h = head('When are you free?', { back: false }) + planner();
  if (ok) {
    const w = g.best, s = w.spot, v = visit(s, w), others = gs.filter(x => x !== g && x.open.length), all = allLows().filter(x => x !== g && x.open.length);
    const dry = isWet(w) ? [others, all].map(l => l.filter(x => isDry(x.best) && x.best.pscore >= 50).sort((a, b) => b.best.pscore - a.best.pscore)[0]).find(Boolean) : null;
    const better = !dry && isFree() && w.pscore < 55 ? nearFits().filter(x => x.g.best.pscore >= w.pscore + 15)[0]?.g : null;
    h += `<section class="hero ${w.light}"><p class="tag">${isFree() ? 'Best while you\'re free' : `Best low ${g.t <= Date.now() + 7 * DAY ? 'this week' : 'coming up'}`}<span class="cdn" data-t="${w.low.t}"></span></p>
      <p class="ans">${dayName(w.low.t)}</p><p class="big">${time(v.a)} to ${time(v.b)}</p>
      ${wxBox(w)}
      <p class="ln">${dayIcon(w.light)}${dayWord(w.light)} · ${lowWord(w.effH).toLowerCase()} (${lowTxt(w.low)})</p>
      <button class="best" data-spot="${s.id}" data-t="${w.low.t}"><span class="mkpin ${kindOf(w)}">${PIN[kindOf(w)]}</span><span><b>${esc(s.name)}</b><small>${PW[kindOf(w)]} · ${openTxt(s, w)}</small></span><span class="chev" aria-hidden="true">›</span></button>
      ${g.open.length > 1 ? `<button class="btn ghost wide" data-low="${w.low.t}">See all ${g.open.length} beaches open then</button>` : ''}
      ${dry ? altBtn(dry.best, isFree() && !others.includes(dry) ? 'Drier, if you can move it' : 'Drier choice', `data-spot="${dry.best.spot.id}" data-t="${dry.best.low.t}"`) : better ? altBtn(better.best, 'Better, if you can move it', `data-spot="${better.best.spot.id}" data-t="${better.best.low.t}"`) : ''}</section>`;
    const rest = isFree() ? gs : gs.filter(x => x.best.pscore >= 40 || x === g);
    if (!isFree() || gs.length > 1) h += `<section class="sec"><h3>${isFree() ? `All ${gs.length} that fit` : 'Next 2 weeks'}</h3><ul class="list">${(rest.length ? rest : gs).map((x, i) => lowRow(x, i)).join('')}</ul></section>`;
  } else {
    const shut = g, lo = F.days.length ? lowestFree() : null, near = nearFits(), nm = freeName(), nxt = !F.days.length ? farLows(1)[0] : null, part = PARTS.filter(q => F.parts.includes(q[0])).map(q => q[0] === 'late' ? 'late-night' : q[1].toLowerCase()).join(' or ');
    h += `<section class="hero none"><p class="ans">${shut ? 'Low tide, but parks are closed' : F.days.length ? 'Too high for tide pools' : `No ${part || 'good'} lows right now`}</p>
      <p class="ln">${shut ? `The low is at ${time(shut.t)} on ${dayShort(shut.t)}, when none of these beaches are open.` : lo ? (lo.h > CONFIG.thresholds.usefulLowFt ? `${nm}, the water only drops to ${ft(lo.h)}. Tide pools start to show at about +2 ft.` : `${nm}, you'd only catch the edge of the low tide.`) : `There are none in the next 2 weeks.${nxt ? ` They're back around ${date(nxt.t)}.` : ''}`}</p></section>`;
    if (near.length) h += `<section class="sec"><h3>Closest that work</h3><ul class="list">${near.map((x, i) => lowRow(x.g, i, nearTag(x))).join('')}</ul></section>`;
  }
  const far = F.days.length ? [] : farLows(S.more ? 60 : 6), more = !S.more && far.length === 6 && farLows(7).length > 6;
  if (far.length) h += `<section class="sec"><h3>${F.parts.length ? 'More that fit, further out' : 'Biggest lows ahead'}</h3><ul class="list far">${far.map(e => `<li><span class="dt"><small>${fMD.format(nightT(e.t)).split(' ')[0]}</small><b>${la(nightT(e.t)).d}</b></span><span><span class="t1">${dayIcon(e.light)}${fWD.format(nightT(e.t)).slice(0, 3)} ${time(e.t)}${lateTxt(e.t)}</span><span class="t2"><span class="hv ${e.h < 0 ? 'minus' : ''}">${lowTxt(e)}</span> in Seattle</span></span><button class="ib" data-calfar="${e.t}|${e.h}" aria-label="Add ${date(e.t)} to calendar">${SVGI.cal}</button></li>`).join('')}</ul>${more ? '<button class="btn ghost wide" data-morefar="1">Show more</button>' : ''}</section>`;
  return h + `<p class="note foot">${freshTxt()}</p>`;
}
// Later dates: a month calendar of low tides, for trips and visitors.
function laterDlg(shift = 0, keep) {
  const C = keep ? S.cal : { sel: new Set(S.free.days), m: 0 }; S.cal = C; const ex = farEx('9447130'), end = ex.at(-1)?.t || horizonT(), n0 = la(dayT(today())), mo = i => new Date(Date.UTC(n0.y, n0.mo - 1 + i, 1));
  if (!keep) { const far = [...C.sel].filter(k => dayT(k) > horizonT())[0]; const ref = la(far ? dayT(far) : horizonT()); C.m = (ref.y - n0.y) * 12 + ref.mo - n0.mo; }
  C.m = clamp(C.m + shift, 0, 11); const M = mo(C.m), y = M.getUTCFullYear(), m = M.getUTCMonth() + 1, len = new Date(Date.UTC(y, m, 0)).getUTCDate(), pad = M.getUTCDay();
  const by = {}; for (const e of ex) { if (e.type !== 'L' || e.h > 1) continue; const k = dayOf(e.t); if (Math.floor(k / 100) === y * 100 + m && (!by[k] || e.h < by[k].h)) by[k] = e; }
  const cells = [...Array(len)].map((_, i) => { const k = y * 1e4 + m * 100 + i + 1, e = by[k], L = e && lightAt(e.t, 47.6026, -122.3393); return `<button data-cd="${k}" aria-pressed="${C.sel.has(k)}" ${k < today() || dayT(k) > end ? 'disabled' : ''} aria-label="${date(dayT(k))}${e ? `, low ${time(e.t)}, ${ft(e.h)}` : ', no low tide'}"><b>${i + 1}</b><i class="${e ? (L === 'night' ? 'n' : 'y') + (e.h <= -2 ? ' x3' : e.h < 0 ? ' x2' : ' x1') : ''}"></i></button>`; }).join('');
  const nSel = C.sel.size; openDlg(`<h2 id="dlgT">Pick your dates</h2><div class="cm"><button class="ib" data-cm="-1" aria-label="Earlier month" ${C.m <= 0 ? 'disabled' : ''}>‹</button><b aria-live="polite">${M.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' })}</b><button class="ib" data-cm="1" aria-label="Later month" ${C.m >= 11 ? 'disabled' : ''}>›</button></div>
    <div class="cgrid">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<small aria-hidden="true">${x}</small>`).join('')}${'<span></span>'.repeat(pad)}${cells}</div>
    <p class="key"><span><i class="y x2"></i>Low in daylight</span><span><i class="n x2"></i>Low after dark</span><span>Bigger dot, lower tide</span></p>
    <button class="btn wide" data-cdone="1" ${nSel ? '' : 'disabled'}>${nSel ? `Show ${plural(nSel, 'day')}` : 'Tap the days you have'}</button>`);
}
const freshTxt = () => `NOAA tides. Weather ${NWS ? `updated ${time(NWS.fetchedAt)}` : 'not loaded'}. <button class="linkbtn" data-page="sources">Sources</button>`;

// ---------- Map: the list of beaches for the picked low ----------
function beachRow(w, i, peek) {
  const s = w.spot, k = kindOf(w), mi = milesTxt(s), ch = S.targets?.length ? chanceFor(w, S.targets).c : null;
  return `<li class="enter" style="--d:${i}" ${peek ? 'data-peek' : ''}><button class="row brow" data-spot="${s.id}" data-t="${w.low.t}"><span class="mkpin ${k}">${PIN[k]}</span><span><span class="t1">${esc(s.name)}${LEARN.isFav(s.id) ? ' <span class="star">★</span>' : ''}</span><span class="t2">${mi ? mi + ' · ' : ''}${esc(areaOf(s))} · ${openTxt(s, w)}</span></span><span class="rate ${rateK(k)}">${ch != null && k !== 'closed' ? chanceWord(ch) : k === 'closed' ? 'Closed' : PW[k]}</span></button></li>`;
}
function viewMap() {
  const g = curLow(); if (!g) return '<div class="mhead" data-peek><h2>No low tides in the next 2 weeks</h2></div>';
  const by = S.sort === 'near' && S.loc ? (a, b) => miles(a.spot) - miles(b.spot) : S.targets.length ? (a, b) => chanceFor(b, S.targets).c - chanceFor(a, S.targets).c : (a, b) => b.pscore - a.pscore;
  const open = g.open.slice().sort(by), shut = g.ws.filter(w => w.openFrac <= 0).sort(by), an = V.animal && CBY[V.animal];
  return `<div class="mhead" data-peek><div><h2>${an ? `Best odds: ${esc(an.name)}` : open.length ? plural(open.length, 'beach', 'beaches') + ' open' : 'No beaches open then'}</h2><p class="kicker wxl">${open[0]?.wx ? `${wxIcon(open[0].wx.icon, 22)}<span><span class="${open[0].wx.pop >= 60 ? 'wet' : ''}">${wxWord(open[0].wx)}</span>, ${open[0].wx.temp}°, ${windWord(open[0].wx.wind)}</span>` : `${dayShort(g.t)}, ${time(g.t)} · no forecast yet`}</p></div>
      ${an ? `<button class="ib" data-back="1" aria-label="Stop showing ${esc(an.name)}">×</button>` : S.loc ? `<button class="tog" data-sort="1" aria-pressed="${S.sort === 'near'}">Nearest</button>` : ''}</div>
    <ul class="list beaches">${open.map((w, i) => beachRow(w, i, i === 0)).join('')}</ul>
    ${shut.length ? `<details class="shut" id="shut" ${open.length ? '' : 'open'}><summary>${plural(shut.length, 'beach', 'beaches')} closed at that time</summary><ul class="list beaches">${shut.map((w, i) => beachRow(w, i)).join('')}</ul></details>` : ''}`;
}
function renderChooser() { // the picked low, with arrows to step through the others
  if (!S.tides) return; const cur = curLow(), fit = lows(), gs = fit.length > 1 && fit.some(g => g.t === cur?.t) ? fit : allLows(), i = gs.map((g, j) => [Math.abs(g.t - S.lowT), j]).sort((a, b) => a[0] - b[0])[0]?.[1] ?? -1, g = gs[i]; if (!g) return;
  $('mapTime').innerHTML = `${dayIcon(g.best.light)}<span><b>${dayShort(g.t)}, ${time(g.t)}</b><small>${lowWord(g.best.effH)}${g.best.wx ? ` · ${wxMini(g.best, 16)}` : ''}</small><span class="sr">Pick another low tide</span></span>`;
  $('mapPrev').disabled = i <= 0; $('mapNext').disabled = i >= gs.length - 1; $('mapPrev').dataset.t = gs[i - 1]?.t || ''; $('mapNext').dataset.t = gs[i + 1]?.t || '';
}
function locate() {
  const b = $('locBtn'); if (!navigator.geolocation) return toast('This browser can\'t share a location.');
  b.classList.add('busy'); navigator.geolocation.getCurrentPosition(p => {
    b.classList.remove('busy'); b.setAttribute('aria-pressed', 'true'); S.loc = [p.coords.latitude, p.coords.longitude]; S.sort = 'near'; // stays in this page; never sent or saved
    const near = CONFIG.spots.map(s => miles(s)).sort((a, b) => a - b)[0];
    if (map) { if (!locate.m) { const el = document.createElement('div'); el.className = 'me'; el.setAttribute('aria-label', 'You are here'); locate.m = new maplibregl.Marker({ element: el }).setLngLat([0, 0]).addTo(map); } locate.m.setLngLat([S.loc[1], S.loc[0]]);
      if (near < 60) { const c = CONFIG.spots.slice().sort((a, b) => miles(a) - miles(b)).slice(0, 3); fitTo([...c, { lat: S.loc[0], lon: S.loc[1] }], { maxZoom: 12 }); } }
    if (near >= 60) toast(`You're about ${Math.round(near)} miles from these beaches.`); S.viewKey = null; render('panel', 'map');
  }, () => { b.classList.remove('busy'); toast('Location is off for this site. You can allow it in your browser settings.'); }, { timeout: 12000, maximumAge: 300000 });
}

// ---------- One beach ----------
const mapsUrl = s => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`;
const thumb = id => { const k = CBY[id]; return `<span class="thumb" aria-hidden="true">${ART.plate(id, '', k)}</span>`; };
function spotCard(s, w) { // the small card after tapping a pin
  const k = kindOf(w), v = w && visit(s, w);
  return `<div class="shead" data-peek><div class="sh1"><span class="mkpin ${k}">${PIN[k]}</span><div><h2>${esc(s.name)}</h2><p class="kicker">${milesTxt(s) ? milesTxt(s) + ' · ' : ''}${esc(areaOf(s))}</p></div><button class="ib" data-back="1" aria-label="Close">×</button></div>
    ${w ? `<p class="sline"><span class="rate ${rateK(k)}">${PW[k]}</span><span>${k === 'closed' ? `Open ${time(v.o.open)} to ${time(v.o.close)}` : `<b>${dayShort(w.low.t)}, ${time(v.a)} to ${time(v.b)}</b>`}</span></p>${w.wx && k !== 'closed' ? `<p class="sline wxl">${wxIcon(w.wx.icon, 24)}<span><span class="${w.wx.pop >= 60 ? 'wet' : ''}">${wxWord(w.wx)}</span>, ${w.wx.temp}° · ${photoAt(w).word.toLowerCase()}</span></p>` : ''}` : '<p class="sline">No useful low here in the next 2 weeks.</p>'}
    <div class="two"><button class="btn" data-expand="1">See the plan</button><a class="btn ghost" href="${mapsUrl(s)}" target="_blank" rel="noopener">${SVGI.pin}Directions</a></div></div>`;
}
function viewSpot(id) {
  const s = SPOT[id], w = spotW(id); if (!V.full && !wide()) return spotCard(s, w);
  let h = head(esc(s.name), { sub: esc(s.area), btns: `<button class="ib" data-fav="${id}" aria-pressed="${LEARN.isFav(id)}" aria-label="${LEARN.isFav(id) ? 'Remove from saved' : 'Save this beach'}">${LEARN.isFav(id) ? '★' : '☆'}</button>` });
  if (V.shared) h += `<div class="welcome"><p><b>${V.shared === 'past' ? 'That low tide has passed.' : 'Someone shared a low tide with you.'}</b> ${V.shared === 'past' ? 'Here is the next good one at this beach.' : 'When the water drops this far, you can walk out and see sea stars, crabs and more.'}</p><button class="linkbtn" data-goto="home">What is this site?</button></div>`;
  if (!w) return h + `<section class="sec"><p>No useful low here in the next 2 weeks.</p><button class="btn wide" data-goto="when">See other lows</button></section>` + goKnow(s, null);
  const k = kindOf(w), v = visit(s, w), here = S.wins.filter(x => x.spot.id === id && x.b >= Date.now());
  h += `<section class="hero ${w.light}"><p class="ptop"><button class="rate ${rateK(k)}" data-bd="${id}|${w.low.t}" aria-label="${PW[k]}. Why?">${PW[k]} <span class="why" aria-hidden="true">?</span></button><span class="cdn" data-t="${w.low.t}"></span></p>
    <p class="ans">${dayName(w.low.t)}</p>`;
  if (k === 'closed') { const nx = here.find(x => x.openFrac > 0);
    h += `<p class="ln">The park is open ${time(v.o.open)} to ${time(v.o.close)}, and the low is at ${time(w.low.t)}.${nx ? '' : ' None of its lows in the next 2 weeks fall in open hours.'}</p>${nx ? `<button class="btn wide" data-here="${nx.low.t}">Next low when it's open: ${dayShort(nx.low.t)}, ${time(nx.low.t)}</button>` : ''}<button class="btn ghost wide" data-low="${w.low.t}">See beaches open then</button></section>`;
  } else h += `<ol class="steps"><li><small>Arrive</small><b>${time(v.a)}</b></li>${w.low.t >= v.a && w.low.t <= v.b ? `<li><small>Lowest</small><b>${time(w.low.t)}</b></li>` : ''}<li><small>Leave by</small><b>${time(v.b)}</b></li></ol>${wxBox(w)}
    <p class="ln">${dayIcon(w.light)}${dayWord(w.light)} · ${lowWord(w.effH).toLowerCase()} (${lowTxt(w.low)}) · ${openTxt(s, w)}</p>
    <div class="two"><a class="btn" href="${mapsUrl(s)}" target="_blank" rel="noopener">${SVGI.pin}Directions</a><button class="btn ghost" data-cal="${id}|${w.low.t}" aria-label="Add to calendar">${SVGI.cal}Calendar</button></div>${(() => { const d = isWet(w) && here.filter(x => isDry(x) && x.openFrac > 0 && x.pscore >= 50).sort((a, b) => b.pscore - a.pscore)[0]; return d ? altBtn(d, 'Drier choice here', `data-here="${d.low.t}"`) : ''; })()}</section>`;
  if (k !== 'closed') h += condSec(s, w);
  if (here.length > 1) h += `<section class="sec"><h3>Other lows here</h3><div class="lchips">${here.map(x => { const kk = kindOf(x); return `<button class="lchip" aria-pressed="${x === w}" data-here="${x.low.t}" aria-label="${dayName(x.low.t)}, ${time(x.low.t)}, ${PW[kk]}${x.wx ? ', ' + wxWord(x.wx).toLowerCase() : ''}"><small>${dayShort(x.low.t)}</small><b>${dayIcon(x.light)}${time(x.low.t)}</b>${x.wx ? `<small class="wxl">${wxMini(x, 18)}</small>` : '<small>No forecast yet</small>'}<i class="${rateK(kk)}"></i></button>`; }).join('')}</div></section>`;
  const crs = crFor(id).filter(c => !ALGAE.has(CBY[c.id].g)), out = crs.filter(c => CBY[c.id].zk && w.effH <= ZONES[CBY[c.id].zk].ft), show = (out.length >= 4 ? out : crs).slice(0, 10);
  h += `<section class="sec"><h3>What you might see</h3><div class="strip">${show.map(c => `<button class="acard" data-animal="${c.id}">${thumb(c.id)}<b>${esc(CBY[c.id].name)}</b></button>`).join('')}<button class="acard more" data-herelist="${id}"><span>See all ${crFor(id).length}</span></button></div></section>`;
  h += tideSec(s, w) + goKnow(s, w);
  return h + `<p class="note foot">${freshTxt()}</p>`;
}
function condSec(s, w) { // hour by hour, plus what to know before heading out
  const c = w.clarity, sun = sunTimes(w.low.t, s.lat, s.lon), notes = []; let cells = '';
  if (w.wx) for (let q = Math.floor((w.a - HOUR) / HOUR) * HOUR; q <= w.b + HOUR; q += HOUR) { const y = wxAt(s, q); if (!y) continue; const dk = lightAt(q, s.lat, s.lon) !== 'day', x = { ...y, sky: skyOf(y), snow: y.temp <= 37 && /snow|sleet/i.test(y.short) };
    cells += `<div class="${q + HOUR > w.a && q < w.b ? 'inwin' : ''}"><small>${time(q).replace(/:\d\d/, '')}</small>${wxIcon(wxKind(x, dk), 26)}<b class="${y.pop >= 60 ? 'wet' : ''}">${Math.round(y.pop)}%</b><small>${y.temp}°</small><small>${y.wind} mph</small></div>`; }
  if (c && c.s < .7) notes.push(`${SVGI.drop}<span>Pools may be ${c.word === 'Fair' ? 'a little ' : ''}hard to see into. ${esc(c.why)}.</span>`);
  if (w.light === 'night') { const m = moon(w.low.t), up = m && SunCalc.getMoonPosition(new Date(w.low.t), s.lat, s.lon).altitude > .1; notes.push(`${SVGI.moon}<span>Bring a headlamp and a friend.${up && m.frac > .6 && w.wx && w.wx.sky < 70 ? ' The moon will be up and bright.' : ''} Crabs and other shy animals come out more after dark.</span>`); }
  if (w.wx?.pop >= 40) notes.push(`${SVGI.rain}<span>Wet rocks and seaweed are slick. Wear boots that grip.</span>`);
  if (w.light === 'day') notes.push(`${SVGI.sun}<span>Sunset is at ${time(sun.set)}.</span>`);
  if (c?.cso) notes.push(`${SVGI.drop}<span>Heavy rain can overflow Seattle's sewers. King County says to stay out of the water for 48 hours after an overflow. <a href="${CONFIG.cso.url}" target="_blank" rel="noopener">Check the map</a></span>`);
  for (const a of alertsAt(s, w.a, w.b)) notes.push(`${SVGI.wind}<span><b>${esc(a.event)}</b> is in effect.</span>`);
  return `<section class="sec"><h3>${cells ? 'Rain, hour by hour' : 'Good to know'}</h3>${cells ? `<div class="wx" tabindex="0" role="group" aria-label="Hourly weather around the low: chance of rain, temperature and wind">${cells}</div>` : ''}${notes.length ? `<ul class="notes">${notes.map(n => `<li>${n}</li>`).join('')}</ul>` : ''}</section>`;
}
function tideSec(s, w) {
  const sta = DATA.tide.stations[s.station], zrows = Object.values(ZONES).map(z => `<tr><td>${z.label}</td><td>${ft(z.ft)}</td><td>${uncovered(s, w, z.ft)} min</td></tr>`).join('');
  return `<section class="sec"><h3>Watch the tide</h3><div class="tidebox"><svg id="tcurve" role="img" aria-label="Tide around this low"></svg>
      <div class="tl"><button id="tPlay" data-play="1" aria-label="Play the tide">${SVGI.play}</button><label class="sr" for="tslide">Time around this low</label><input type="range" id="tslide" min="${w.low.t - 6 * HOUR}" max="${w.low.t + 6 * HOUR}" step="${5 * MIN}" value="${clamp(S.t, w.low.t - 6 * HOUR, w.low.t + 6 * HOUR)}"></div><p id="tsLab" aria-live="off"></p></div>
    ${Math.abs(w.adj) >= .1 ? `<p class="note">Water is running ${Math.abs(w.adj).toFixed(1)} ft ${w.adj > 0 ? 'higher' : 'lower'} than predicted, so expect about ${ft(w.effH)}.</p>` : ''}
    <details id="nums"><summary>Tide numbers</summary><table class="num"><thead><tr><th>Part of the shore</th><th>Uncovers at</th><th>Time out</th></tr></thead><tbody>${zrows}</tbody></table><p class="note">NOAA station ${esc(sta.name)}, ${s.stationKm} km away. Heights are in feet compared with the average lowest tide.</p></details></section>`;
}
function goKnow(s, w) {
  const o = hoursOn(s, w ? w.low.t : Date.now()), ia = inatAt(s.id);
  return `<section class="sec"><h3>Before you go</h3><dl class="know">
    <div><dt>Getting there</dt><dd>${esc(s.access)}</dd></div>
    <div><dt>Hours</dt><dd>${time(o.open)} to ${time(o.close)}${w ? ` on ${date(w.low.t)}` : ''}.${s.hours.verified ? '' : ' <span class="vf">Not confirmed: check the sign</span>'}</dd></div>
    <div><dt>Rules</dt><dd>${s.preserve ? `<b>${esc(s.preserve.name)}.</b> ${esc(s.preserve.text || PRESERVE_TXT)}` : ''}${(s.rules || []).map(r => ` ${esc(r.t)}${r.v ? ' <span class="vf">verify</span>' : ''}`).join('')}${s.preserve || s.rules?.length ? '' : 'Look, don\'t take.'}</dd></div>
    <div><dt>Shellfish</dt><dd>Many beaches here are closed to harvest. <a href="${CONFIG.links.doh}" target="_blank" rel="noopener">Check the state map</a> first.</dd></div></dl>
    <details id="lnks"><summary>Official pages</summary><div class="links">${[[s.link, 'Park page'], ...(s.preserve?.links || []), [CONFIG.links.noaa + s.station, 'NOAA tide station'], [CONFIG.links.inat + `lat=${s.q[0]}&lng=${s.q[1]}&radius=${CONFIG.inat.radiusKm}&quality_grade=research`, 'iNaturalist sightings nearby']].map(([u, l]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join('')}</div></details>
    ${ia ? `<p class="note">${ia.m.toLocaleString()} sea-life sightings logged within 1 km on iNaturalist.</p>` : ''}</section>`;
}
function viewHere(id) { // everything logged at one beach
  const s = SPOT[id], w = spotW(id), crs = crFor(id), out = w ? crs.filter(c => CBY[c.id].zk && w.effH <= ZONES[CBY[c.id].zk].ft) : [], f = S.crFilter || 'all', list = f === 'out' ? out : crs, shown = S.crAll ? list : list.slice(0, 24);
  return head('What you might see', { sub: esc(s.name) }) + `<div class="seg" role="group" aria-label="Show">${[['all', `Everything (${crs.length})`], ['out', `Out at this low (${out.length})`]].map(([k, l]) => `<button aria-pressed="${f === k}" data-crf="${k}">${l}</button>`).join('')}</div>
    <section class="sec"><div class="agrid">${shown.map(c => `<button class="acard" data-animal="${c.id}">${thumb(c.id)}<b>${esc(CBY[c.id].name)}</b><small>${likeWord(c.L)}</small></button>`).join('')}</div>${list.length > shown.length ? `<button class="btn ghost wide" data-crall="1">Show all ${list.length}</button>` : ''}
    <p class="note">From iNaturalist research-grade sightings within 1 km, including some by divers.</p></section>`;
}
// How long the water stays below a zone's height around this low (minutes), using the surge-adjusted curve.
function uncovered(spot, w, zft) { let n = 0; for (let x = w.low.t - 4 * HOUR; x <= w.low.t + 4 * HOUR; x += 10 * MIN) if (levelAt(spot.station, x) + surgeAt(x) <= zft) n += 10; return n; }
let playing = 0;
function playTide() { // three hours either side of the low, then rest at the low; the shore bands on the map move with it
  const b = $('tPlay'), stop = () => { cancelAnimationFrame(playing); playing = 0; const q = $('tPlay'); if (q) { q.innerHTML = SVGI.play; q.setAttribute('aria-label', 'Play the tide'); } }; if (playing) return stop();
  const w = V.v === 'spot' && spotW(V.id); if (!w || !b) return; const t0 = w.low.t - 4 * HOUR, span = 8 * HOUR, st = performance.now(); b.innerHTML = SVGI.pause; b.setAttribute('aria-label', 'Pause');
  const step = now => { const k = Math.min(1, (now - st) / (reduced ? 1 : 6000)); if (V.v !== 'spot') return stop(); setT(k < 1 ? t0 + span * k : w.low.t); if (k < 1) playing = requestAnimationFrame(step); else stop(); }; playing = requestAnimationFrame(step);
}

// Tide curve drawn into any SVG: shading for dark hours, lows labelled, marker at S.t.
function drawCurve(svg, id, t0, t1, opt = {}) {
  if (!svg || !S.tides) return; const W = svg.clientWidth || 340, H = svg.clientHeight || 150, lo = -5, hi = 14;
  const m = { l: 26, r: 6, t: 12, b: 20 }, X = x => m.l + (x - t0) / (t1 - t0) * (W - m.l - m.r), Y = h => m.t + (hi - h) / (hi - lo) * (H - m.t - m.b);
  const sp = SPOT[S.sel] || { lat: 47.6, lon: -122.34 };
  let g = '', run = null;
  for (let x = t0; x <= t1 + 1; x += 10 * MIN) { const L = lightAt(x, sp.lat, sp.lon); if (L !== 'day') run ||= x; if ((L === 'day' || x >= t1) && run) { g += `<rect x="${X(run).toFixed(1)}" y="${m.t}" width="${(X(x) - X(run)).toFixed(1)}" height="${H - m.t - m.b}" fill="#000" opacity=".3"/>`; run = null; } }
  for (const v of [0, 6, 12]) g += `<path d="M${m.l} ${Y(v).toFixed(1)}H${W - m.r}" stroke="#fff" stroke-opacity="${v ? .08 : .35}" ${v ? '' : 'stroke-dasharray="4 4"'}/><text x="${m.l - 4}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#a9c6d2">${v}</text>`;
  const pts = [], adj = []; for (let x = t0; x <= t1; x += 10 * MIN) { const h = levelAt(id, x); if (h == null) continue; pts.push([X(x), Y(h)]); const a = surgeAt(x); if (Math.abs(a) >= .1 && x > Date.now() - HOUR) adj.push([X(x), Y(h + a)]); }
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  if (pts.length) g += `<defs><linearGradient id="wg${svg.id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3ea0c8" stop-opacity=".75"/><stop offset="1" stop-color="#1d5d7e" stop-opacity=".2"/></linearGradient></defs><path d="${d}L${pts.at(-1)[0]} ${H - m.b}L${pts[0][0]} ${H - m.b}Z" fill="url(#wg${svg.id})"/><path d="${d}" fill="none" stroke="#bfe6f5" stroke-width="2" pathLength="1" class="${svg.dataset.drawn ? '' : 'draw'}"/>`;
  if (adj.length > 1) g += `<path d="${adj.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('')}" fill="none" stroke="#ffd37a" stroke-width="1.6" stroke-dasharray="4 3"/>`;
  svg.dataset.drawn = 1;
  const step = (t1 - t0 > 30 * HOUR ? 12 : 3) * HOUR;
  for (let x = Math.ceil(t0 / step) * step; x < t1; x += step) { const p = la(x); g += `<text x="${X(x).toFixed(1)}" y="${H - 5}" font-size="11" fill="#a9c6d2" text-anchor="middle">${p.h === 0 ? p.wd : time(x).replace(':00', '')}</text>`; }
  for (const e of S.tides.data.stations[id].ex.filter(e => e.type === 'L' && e.t > t0 && e.t < t1)) g += `<circle cx="${X(e.t).toFixed(1)}" cy="${Y(e.h).toFixed(1)}" r="4" fill="${e.h < 0 ? '#e2557f' : '#cfe3ea'}" stroke="#061a26"/><text x="${X(e.t).toFixed(1)}" y="${Math.min(H - m.b - 4, Y(e.h) + 15).toFixed(1)}" font-size="11.5" font-weight="700" fill="${e.h < 0 ? '#ff9fbd' : '#eef6f8'}" text-anchor="middle">${lowTxt(e)} ${time(e.t)}</text>`;
  if (opt.obs) for (const r of (S.obs?.data.rows || []).filter((r, i) => r[0] > t0 && r[0] < t1 && i % 2 === 0)) g += `<circle cx="${X(r[0]).toFixed(1)}" cy="${Y(r[1]).toFixed(1)}" r="2" fill="#fff"/>`;
  const t = clamp(opt.t ?? S.t, t0, t1), ht = levelAt(id, t);
  if (ht != null) g += `<path d="M${X(t).toFixed(1)} ${m.t}V${H - m.b}" stroke="#e8801f" stroke-width="2"/><circle cx="${X(t).toFixed(1)}" cy="${Y(ht).toFixed(1)}" r="5.5" fill="#e8801f" stroke="#fff" stroke-width="2"/>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = g;
  svg.setAttribute('aria-label', `Predicted tide at ${DATA.tide.stations[id].name} from ${date(t0)} ${time(t0)} to ${date(t1)} ${time(t1)}. At the selected time: ${ht != null ? ft(ht) : 'no data'}.`);
}
function updateTideBox() {
  if (V.v !== 'spot') return; const s = SPOT[V.id], w = spotW(V.id), svg = $('tcurve'); if (!w || !svg) return;
  drawCurve(svg, s.station, w.low.t - 6 * HOUR, w.low.t + 6 * HOUR);
  const sl = $('tslide'); if (sl && document.activeElement !== sl) sl.value = clamp(S.t, +sl.min, +sl.max);
  const h = levelAt(s.station, S.t) + surgeAt(S.t), z = Object.entries(ZONES).filter(([, z]) => h <= z.ft).map(([, z]) => z.label.toLowerCase());
  $('tsLab').innerHTML = `<b>${time(S.t)}</b> · ${ft(h)} · ${z.length ? z.at(-1) + ' uncovered' : 'shore covered'}`;
}


// ---------- Animals ----------
const ALLSP = (() => { const seen = new Set(), out = [];
  for (const k of Object.values(CBY)) { if (seen.has(k.sci) || CONFIG.regionalOnly.includes(k.sci) || ALGAE.has(k.g) && !k.ext) continue; seen.add(k.sci);
    const i = INAT_IDX[k.id], n = i != null && INAT_TOT ? INAT_TOT.n[i] || 0 : 0;
    out.push({ id: k.id, n, q: (k.name + ' ' + k.sci + ' ' + (k.lab || '')).toLowerCase(), name: k.name, lab: k.lab || '' }); }
  return out; })();
const seenN = id => { const i = INAT_IDX[id]; return i != null && INAT_TOT ? INAT_TOT.n[i] || 0 : 0; };
const seenWord = id => { const n = seenN(id); return n >= 1200 ? 'Often seen' : n >= 200 ? 'Sometimes seen' : 'Rare find'; };
const FEATURED = ['ochre', 'aggregating', 'redrock', 'hermissenda', 'moonsnail', 'mottled', 'painted', 'cucumber', 'kelpcrab', 'purplecrab', 'linedchiton', 'redoctopus', 'sealemon', 'hermit', 'leather', 'urchin', 'plumose', 'eelgrass', 'octopus', 'gumboot', 'blood', 'gunnel'].filter(id => CBY[id]);
const animalCard = (id, i = 0) => `<button class="acard enter" style="--d:${i}" data-animal="${id}">${thumb(id)}<b>${esc(CBY[id].name)}${LEARN.isWatch(id) ? ' <span class="star">★</span>' : ''}</b></button>`;
function viewAnimals() {
  const sec = (t, sub, ids) => ids.length ? `<section class="sec"><h3>${t}</h3><p class="note sub">${sub}</p><div class="agrid">${ids.map(animalCard).join('')}</div></section>` : '';
  const w = LEARN.P.watch.filter(id => CBY[id]), by = k => FEATURED.filter(id => seenWord(id) === k);
  return head('What you can see', { back: false }) + `<section class="sec finder"><div class="fbox">${SVGI.search}<label class="sr" for="fq">Find an animal</label><input id="fq" type="search" placeholder="Find an animal, like red octopus" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="fsug" aria-autocomplete="list"></div><ul id="fsug" class="fsug" role="listbox" hidden></ul></section>`
    + (w.length ? sec('Saved', 'Animals you starred.', w) : '') + sec('Often seen', 'The ones people log most.', by('Often seen')) + sec('Sometimes seen', 'Look under ledges and in the lowest pools.', by('Sometimes seen')) + sec('Rare finds', 'Worth telling your friends about.', by('Rare find'))
    + '<p class="note foot">Grouped by how often people log them on iNaturalist near these beaches.</p>';
}
function suggest(q) {
  const ul = $('fsug'), inp = $('fq'); if (!ul || !inp) return; q = q.trim().toLowerCase();
  if (q.length < 2) { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); return; }
  const words = q.split(/\s+/), hits = ALLSP.filter(x => words.every(w => x.q.includes(w))).sort((a, b) => (b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)) || b.n - a.n).slice(0, 7);
  ul.innerHTML = hits.length ? hits.map(x => `<li role="option"><button data-animal="${x.id}">${icon(CBY[x.id].g, CBY[x.id].color, 28)}<span><b>${esc(x.name)}</b><small>${esc([x.lab, seenWord(x.id).toLowerCase()].filter(Boolean).join(' · '))}</small></span></button></li>`).join('') : '<li class="note" style="padding:8px">No match. Try another name.</li>';
  ul.hidden = false; inp.setAttribute('aria-expanded', 'true');
}
function findPlans(ids) {
  const out = []; for (const w of upcoming().filter(w => w.openFrac > 0)) { const ch = chanceFor(w, ids); if (ch.per.length) out.push({ w, ...ch }); }
  out.sort((a, b) => b.c - a.c || a.w.low.t - b.w.low.t);
  const best = [], seen = new Set(); for (const x of out) { if (seen.has(x.w.spot.id)) continue; seen.add(x.w.spot.id); best.push(x); if (best.length >= 4) break; }
  // Explorer picks: shores that suit the animal but where few people have looked, so a sighting would be new information.
  const efforts = Object.values(INAT?.loc || {}).map(v => v.m).sort((a, b) => a - b), med = efforts[Math.floor(efforts.length / 2)] || 0, ex = [];
  for (const sp of CONFIG.spots) { if (best.find(b => b.w.spot.id === sp.id)) continue;
    const pr = ids.map(id => presence(sp.id, id)).filter(Boolean).sort((a, b) => b.hab - a.hab)[0];
    if (!pr || pr.hab < .6 || pr.n > 2 || (pr.state === 'unlikely' && pr.looked > med)) continue;
    const plan = out.filter(x => x.w.spot.id === sp.id && x.per.some(p => p.mins >= 30)).sort((a, b) => b.c - a.c)[0]; if (!plan) continue;
    ex.push({ ...plan, pr, gap: 1 - Math.min(1, pr.looked / Math.max(1, med * 2)) }); }
  ex.sort((a, b) => b.pr.hab * (.5 + b.gap) - a.pr.hab * (.5 + a.gap));
  return { best, ex: ex.slice(0, 2) };
}
function viewAnimal(id) {
  const k = CBY[id], reg = CONFIG.regionalOnly.includes(k.sci), ph = k.photo || Object.values(S.cr).map(e => e.data.find(c => c.id === id)?.photo).find(Boolean), usePh = ph && S.photo !== false;
  const row = (x, tag) => `<li><button class="row" data-spot="${x.w.spot.id}" data-t="${x.w.low.t}"><span><span class="t1">${esc(x.w.spot.name)}</span><span class="t2 nw">${dayIcon(x.w.light)}<span>${dayShort(x.w.low.t)}, ${time(x.w.low.t)}${x.w.wx ? ` · ${wxMini(x.w, 16)}` : ''}${x.pr0 != null ? ` · logged ${plural(x.pr0, 'time')}` : ''}</span></span></span>${tag}</button></li>`;
  let h = head(esc(k.name), { sub: seenN(id) ? seenWord(id) : '', btns: `<button class="ib" data-watch="${id}" aria-pressed="${LEARN.isWatch(id)}" aria-label="${LEARN.isWatch(id) ? 'Remove from saved' : 'Save this animal'}">${LEARN.isWatch(id) ? '★' : '☆'}</button>` })
    + `<div class="cdet"><div class="platebox">${usePh ? `<img src="${esc(ph.url)}" alt="${esc(k.name)}" loading="lazy">` : ART.plate(id, `Illustration of ${esc(k.name)}`, k)}</div>
    <div class="credit"><span>${usePh ? `Photo: ${esc(ph.by)}${/\(cc|public domain|no rights/i.test(ph.by || '') ? '' : ' · ' + esc((ph.lic || 'license unknown').toUpperCase())} · via iNaturalist` : 'Original illustration'}</span>${ph ? `<button class="linkbtn" data-photo="${usePh ? 0 : 1}">${usePh ? 'See drawing' : 'See photo'}</button>` : ''}</div>`;
  if (reg) h += '<p class="note">We don\'t show where this one lives, to protect a species in steep decline. If you see one, please report it.</p>';
  else { const { best, ex } = findPlans([id]);
    h += `<h3>Best places to look</h3>${best.length ? `<ul class="list">${best.map(x => { x.pr0 = x.per[0].pr.n; return row(x, `<span class="rate ${chanceCls(x.c)}">${chanceWord(x.c)}</span>`); }).join('')}</ul><button class="btn ghost wide" data-onmap="${id}">See on the map</button>` : '<p class="note">No low in the next 2 weeks reaches where it lives.</p>'}`;
    if (ex.length) h += `<div class="explorer"><h3>${SVGI.compass}Explorer picks</h3><p class="note sub">These shores suit it, but few people have looked. You could be the first to log one.</p><ul class="list">${ex.map(x => row(x, '<span class="xp">Untested</span>')).join('')}</ul></div>`; }
  h += `<h3>How to spot it</h3><p>${esc(k.tips)}</p>`; const z = k.zk && ZONES[k.zk]; if (z) h += `<p class="ln2">${SVGI.wave}<span>Lives in the ${esc(z.label.toLowerCase())}, uncovered when the tide is ${ft(z.ft)} or lower.</span></p>`;
  return h + `<p class="ln2 ok2">${SVGI.leaf}<span><b>Look, don't take.</b> ${esc(k.note === 'Look, don\'t take.' ? '' : k.note)}</span></p><p class="note"><i>${esc(k.sci)}</i> · <a href="https://www.inaturalist.org/taxa/${k.tid || 'search?q=' + encodeURIComponent(k.sci)}" target="_blank" rel="noopener">More on iNaturalist</a></p></div>`;
}

// ---------- Small pages ----------
function viewPage(p) { return head(PAGES[p]) + ({ basics: pageBasics, code: pageCode, tide: pageTide, settings: pageSettings, sources: pageSources })[p](); }
function pageBasics() {
  const tips = [['Go at low tide', 'The lower the water, the more you see. Tides below 0 feet are the best ones.'],
    ['Day or night both work', 'The lowest tides come in daylight from March to early September and after dark from October to February. At night, crabs and other shy animals come out. <a href="https://www.kuow.org/environment/2025-02-27/a-different-kind-of-winter-fun-tidepooling-at-night-on-puget-sound" target="_blank" rel="noopener">A local naturalist on night tide pooling (KUOW)</a>'],
    ['Arrive before the lowest point', 'Get there about an hour early. Head back when the water starts coming in.'],
    ['Pick a dry one if you can', 'Rain speckles the water, makes rocks slick and spoils photos, above all at night. The forecast here reaches about a week ahead.'],
    ['Look, don\'t take', 'Step on bare rock, put rocks back the way you found them, and leave animals where they are.'],
    ['Dress for it', 'Shoes that grip and warm layers. After dark, bring a headlamp and a friend. Watch for big waves from passing ships.']];
  return `<section class="sec"><ol class="tips">${tips.map(([b, t], i) => `<li class="enter" style="--d:${i}"><span><b>${b}</b>${t}</span></li>`).join('')}</ol><button class="btn wide" data-goto="when">Find a time that works</button><button class="btn ghost wide" data-page="code">Beach manners</button></section>`;
}
function pageCode() {
  return `<section class="sec"><ul class="code">
    <li><b>Watch the water</b>Face the water and leave the low rocks before the tide turns.</li>
    <li><b>Step on bare rock</b>Or sand. Never on animals, eelgrass or seaweed.</li>
    <li><b>Put rocks back</b>Turn them slowly and set them down the same way up.</li>
    <li><b>No buckets</b>Animals stay in their pool. Take photos instead.</li>
    <li><b>Marine preserves</b>Leave everything where it is. Signs at the beach have the rules.</li>
    <li><b>After dark</b>Headlamp, a friend, and always know where the water is.</li></ul></section>`;
}
function pageTide() {
  const last = S.obs?.data.rows.at(-1), sg = S.surge, e = S.tides.data.stations['9447130'].ex.find(e => e.type === 'L' && e.t > Date.now());
  return `<section class="sec"><p class="big2">${last ? `${last[1].toFixed(1)} ft` : ''}<small>Seattle water level${last ? ` at ${time(last[0])}` : ''}</small></p>${e ? `<p style="margin:6px 0 0">Next low: ${lowTxt(e)} at ${time(e.t)}, <span class="cdn" data-t="${e.t}"></span>.</p>` : ''}
    <div class="tidebox clock"><svg id="ccurve" role="img" aria-label="Predicted tide for 48 hours"></svg></div>
    <p class="note">${last && sg ? `The water is ${Math.abs(sg.resid).toFixed(1)} ft ${sg.resid >= 0 ? 'higher' : 'lower'} than NOAA predicted.${sg.active ? ' The dashed line shows the next day adjusted for that.' : ''} ` : ''}White dots are gauge readings. Shaded hours are dark.</p><p class="note">${badge(S.tides, 'NOAA tables')} ${badge(S.obs, 'NOAA gauge')}</p></section>`;
}
function pageSettings() {
  const P = LEARN.P, items = LEARN.learned(), fav = P.fav.filter(id => SPOT[id]), wat = P.watch.filter(id => CBY[id]);
  return `<section class="sec"><h3>Saved beaches</h3>${fav.length ? `<div class="pills">${fav.map(id => `<button class="pillx" data-spot="${id}">${esc(SPOT[id].name)}</button>`).join('')}</div>` : '<p class="note sub">Tap ☆ on a beach to save it.</p>'}</section>
    <section class="sec"><h3>Saved animals</h3>${wat.length ? `<div class="pills">${wat.map(id => `<button class="pillx" data-animal="${id}">${icon(CBY[id].g, CBY[id].color, 20)} ${esc(CBY[id].name)}</button>`).join('')}</div>` : '<p class="note sub">Tap ☆ on an animal to save it.</p>'}</section>
    <section class="sec"><h3>Personal picks</h3><label class="toggle"><input type="checkbox" id="lrOn" ${P.on ? 'checked' : ''}> Rank my favorites a little higher</label>
    ${items.length ? `<ul class="learned">${items.map(x => `<li><span>${esc(x.text)}</span><button class="btn ghost small" data-forget="${x.k}">Undo</button></li>`).join('')}</ul>` : ''}
    <p class="note">All of this stays in this browser. Nothing is sent anywhere.</p><button class="btn ghost wide" data-reset="1">Clear everything saved here</button></section>`;
}
function pageSources() {
  const wx = NWS && S.wx.central?.status !== 'live' ? { status: 'cached', source: 'National Weather Service', fetchedAt: NWS.fetchedAt, sourceUrl: 'https://www.weather.gov/sew/' } : S.wx.central;
  const rows = [
    ['Tides', S.tides, 'High and low times and heights for the station nearest each beach.'],
    ['Water level', S.obs, 'Measured at the Seattle gauge. If the water runs higher or lower than predicted, the next day\'s lows are adjusted.'],
    ['Weather', wx, `A forecast for each beach plus shore alerts. Past rain comes from the nearest airport.${DATA.hosted ? ' Refreshed every hour.' : ''}`],
    ['Water clarity', { status: 'computed', source: 'Our estimate from rain and wind', fetchedAt: Date.now() }, 'A rule of thumb, not a measurement.'],
    ['Day or night', S.src.light, 'Worked out from sunrise and sunset. Being dark never lowers a rating, though rain counts a little more at night.'],
    ['Animals', INAT ? { status: 'cached', source: 'iNaturalist, research-grade sightings', fetchedAt: INAT.fetchedAt, sourceUrl: 'https://www.inaturalist.org' } : { status: 'sample', source: 'Sample list', fetchedAt: Date.now() }, `Sightings within 1 km of each beach${INAT ? `, ${INAT.species.length} species` : ''}. Threatened species are left out and exact locations are never shown.`],
    ['Rules', S.src.rules, 'State marine preserves, Seattle Parks and State Parks pages, and the state shellfish map.'],
    ['Park hours', S.src.hours, 'From each park\'s official page. Hours we could not confirm say so.'],
    ['Map', { status: 'static', source: 'OpenStreetMap contributors (ODbL)', fetchedAt: DATA.checkedAt, sourceUrl: 'https://www.openstreetmap.org/copyright' }, (DATA.mapNote || '') + ' The colored shore bands are approximate.']
  ];
  return `<section class="sec"><h3>How beaches are rated</h3><p style="margin:0">Great, Good and So-so come from how low the tide is, the chance of rain while you're there, how clear and calm the water should be, whether the park is open, weather alerts, and how much rock there is. Tap a rating to see the numbers.</p></section>
    <section class="sec"><h3>Where it comes from</h3><ul class="srcs">${rows.map(([n, e, note]) => `<li><b>${n}</b><span>${badge(e)}${e?.sourceUrl ? ` <a href="${esc(e.sourceUrl)}" target="_blank" rel="noopener">source</a>` : ''}</span><span class="muted">${esc(note)}</span></li>`).join('')}</ul>
    <p class="note">Tides are predictions. Wind and pressure can move the real water a foot or more. Not for navigation.</p></section>`;
}
function renderFresh() { document.querySelectorAll('.js-fresh').forEach(e => { e.textContent = NWS ? `Updated ${time(NWS.fetchedAt)}` : ''; }); }
function tick() {
  const now = Date.now(), fmt = ms => { const d = Math.floor(ms / DAY), h = Math.floor(ms % DAY / HOUR), m = Math.floor(ms % HOUR / MIN); return d > 1 ? `in ${d} days` : d ? `in 1 day ${h} h` : h ? `in ${h} h ${m} min` : `in ${m} min`; };
  document.querySelectorAll('.cdn[data-t]').forEach(c => { const t = +c.dataset.t, x = t > now ? fmt(t - now) : 'happening now'; if (c.textContent !== x) c.textContent = x; });
}

// ---------- Dialogs: share, calendar, rating ----------
const SITE = 'https://findatidepool.com/';
function shareInfo() {
  if (V.v === 'spot') { const s = SPOT[V.id], w = spotW(V.id); return { url: SITE + V.id + '/' + (w ? '#' + w.low.t : ''), title: `Low tide at ${s.name}`, line: w ? `${dayName(w.low.t)} at ${time(w.low.t)}` : '', text: w ? `Tide pooling at ${s.name}? Low tide is ${dayName(w.low.t)} at ${time(w.low.t)}.` : `Tide pooling at ${s.name}` }; }
  if (V.v === 'animal') return { url: SITE + '#animal/' + V.id, title: CBY[V.id].name, line: 'Where to look for it', text: `Where to find a ${CBY[V.id].name.toLowerCase()} near Seattle` };
  return { url: SITE, title: 'Find a Tide Pool', line: 'When to go, where, and what you might see', text: 'When and where to see sea stars, crabs and octopus at low tide in Seattle' };
}
function qrSvg(text) {
  const q = QR.generate(text), n = q.size; let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.get(x, y)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="QR code that opens this page"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" rx="2" fill="#fff"/><path d="${d}" fill="#0c3a52"/></svg>`;
}
function shareDlg() {
  const i = shareInfo(); shareDlg.i = i;
  openDlg(`<h2 id="dlgT">Share</h2><p class="kicker" style="margin:4px 0 0"><b>${esc(i.title)}</b>${i.line ? `<br>${esc(i.line)}` : ''}</p>
    <div class="acts2">${navigator.share ? `<button class="btn" data-send="1">${SVGI.share}Send the link</button>` : ''}<button class="btn ${navigator.share ? 'ghost' : ''}" data-copy="1">Copy link</button></div>
    <div class="qr">${qrSvg(i.url)}<p>Friend next to you? They can point their camera here.</p></div>`);
}
async function sendShare() { const i = shareDlg.i; closeDlg(); try { await navigator.share({ title: i.title, text: i.text, url: i.url }); } catch { } }
async function copyShare() { const i = shareDlg.i; closeDlg(); try { await navigator.clipboard.writeText(i.text + ' ' + i.url); toast('Link copied.'); } catch { toast(i.url); } }
const icsTime = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
function calDlg({ id, title, place, details, a, b, url, geo, line }) {
  const e2 = x => x.replace(/([,;\\])/g, '\\$1');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Find a Tide Pool//EN', 'BEGIN:VEVENT', `UID:${id}@findatidepool.com`, `DTSTAMP:${icsTime(Date.now())}`, `DTSTART:${icsTime(a)}`, `DTEND:${icsTime(b)}`,
    `SUMMARY:${e2(title)}`, `LOCATION:${e2(place)}`, ...(geo ? [`GEO:${geo}`] : []), `DESCRIPTION:${e2(details + ' ' + url)}`, `URL:${url}`, 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', `DESCRIPTION:${e2(title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const g = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + icsTime(a) + '/' + icsTime(b) + '&location=' + encodeURIComponent(place) + '&details=' + encodeURIComponent(details + ' ' + url);
  openDlg(`<h2 id="dlgT">Add to calendar</h2><p>${line}</p><div class="acts2"><a class="btn" href="${URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))}" download="tide-pool-${id}.ics">Apple Calendar or Outlook</a><a class="btn ghost" href="${g}" target="_blank" rel="noopener">Google Calendar</a></div>`);
}
function calSpot(id, t) {
  const s = SPOT[id], w = S.wins.find(x => x.spot.id === id && x.low.t === t) || spotW(id); if (!w) return; const v = visit(s, w);
  calDlg({ id: `${id}-${w.low.t}`, title: `Tide pooling at ${s.name}`, place: `${s.name}, ${s.area}`, a: v.a, b: Math.max(v.b, w.low.t + 15 * MIN), url: SITE + id + '/#' + w.low.t, geo: `${s.lat};${s.lon}`,
    details: `Low tide ${lowTxt(w.low)} at ${time(w.low.t)}. Arrive by ${time(v.a)} and leave by ${time(v.b)}.${w.light === 'night' ? ' Bring a headlamp and a friend.' : ''} Wear shoes that grip. Check the rain forecast the day before.`, line: `${esc(s.name)}<br>${dayName(w.low.t)}, ${time(v.a)} to ${time(v.b)}` });
}
function calFar(t, h) { calDlg({ id: `seattle-${t}`, title: `Very low tide in Seattle (${ft(h)})`, place: 'Seattle beaches', a: t - HOUR, b: t + HOUR, url: SITE, details: `Low tide ${ft(h)} at ${time(t)}. Check the site a few days before for the best beach and the weather.`, line: `Seattle low tide, ${ft(h)}<br>${date(t)} at ${time(t)}` }); }
function openDlg(html) { $('dlgBody').innerHTML = html; const d = $('dlg'); if (d.open) return; try { d.showModal(); } catch { d.setAttribute('open', ''); } }
function closeDlg() { const d = $('dlg'); if (d.close) d.close(); else d.removeAttribute('open'); }
function openBreakdown(w) {
  LEARN.track('breakdown');
  openDlg(`<h2 id="dlgT">Why ${PW[kindOf(w)].toLowerCase()}?</h2><p class="kicker">${esc(w.spot.name)}, ${dayName(w.low.t)} · ${w.pscore} out of 100</p>
  <ul class="bd">${w.parts.map(p => `<li><span>${esc(p.label)}: <b>${esc(p.val)}</b></span><span class="pts">${p.pts.toFixed(0)} / ${p.max.toFixed(0)}</span><div class="bar"><i style="width:${(p.s * 100).toFixed(0)}%"></i></div>${p.note ? `<small>${esc(p.note)}</small>` : ''}</li>`).join('')}
  ${w.bonus ? `<li><span>Your favorites</span><span class="pts">+${w.bonus.v}</span><small>${esc(w.bonus.why.join('; '))}</small></li>` : ''}</ul>${w.caps.map(c => `<p class="no">${esc(c)}</p>`).join('')}<p class="note">Being dark never lowers the rating. Rain counts a little more after dark, because it spoils photos and footing.</p>`);
}

// ---------- Events ----------
function bindUI() {
  bindSheet();
  $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) closeDlg(); });
  addEventListener('popstate', e => { const st = e.state; if ($('dlg').open) closeDlg();
    if (st?.V) { V = st.V; depth = st.d || 0; if (st.t) S.lowT = S.t = st.t; show('bwd', st.y || 0); } else openLink(location.hash, false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('dlg').open && V.v !== 'home') goBack();
    if (e.target.id === 'fq' && e.key === 'Enter') $('fsug')?.querySelector('button')?.click();
    if (e.target.id === 'fq' && e.key === 'ArrowDown') { $('fsug')?.querySelector('button')?.focus(); e.preventDefault(); }
  });
  document.addEventListener('input', e => { if (e.target.id === 'tslide') setT(+e.target.value); if (e.target.id === 'fq') suggest(e.target.value); });
  let drag = null; // drag across the tide curve to move through time
  const move = e => { const r = drag.svg.getBoundingClientRect(), W = drag.svg.viewBox.baseVal.width || r.width, k = clamp((e.clientX - r.left - 26 * r.width / W) / (r.width * (1 - 32 / W))); setT(+drag.sl.min + k * (+drag.sl.max - +drag.sl.min)); };
  document.addEventListener('pointerdown', e => { const svg = e.target.closest('#tcurve'); if (!svg) return; drag = { svg, sl: $('tslide') }; svg.setPointerCapture?.(e.pointerId); move(e); });
  document.addEventListener('pointermove', e => { if (drag) move(e); });
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { drag = null; });
  document.addEventListener('click', e => {
    if (performance.now() - (S.dragEnd || 0) < 300) return; // the end of a sheet drag isn't a tap
    const b = e.target.closest('button, a[data-tab]'); if (!b || b.closest('.mk')) return; const d = b.dataset;
    if (d.tab) { e.preventDefault(); goTab(d.tab); }
    else if (d.goto) goTab(d.goto);
    else if (d.page) nav({ v: 'page', p: d.page });
    else if (d.back) goBack();
    else if (d.spot) openSpot(d.spot, +d.t || 0);
    else if (d.expand) expand();
    else if (d.low) { if (Math.abs(+d.low - S.lowT) > HOUR || V.v !== 'map') S.lowT = S.t = +d.low; if (wide() && V.v === 'when') frame(); nav({ v: 'map', tab: 'map' }, { detent: 'half' }); }
    else if (d.here) { S.lowT = S.t = +d.here; hist('replaceState', { ...(history.state || {}), t: S.lowT }, hashOf(V)); V.shared = 0; render('t', 'map', 'panel'); document.title = titleOf(); if (!b.classList.contains('lchip')) $('pv').scrollTop = 0; }
    else if (d.free) { const f = { any: { days: [], ...(V.v === 'home' ? { parts: [] } : {}) }, tonight: { days: [today()], parts: ['eve', 'late'], auto: 1 }, weekend: { days: weekend(), ...(V.v === 'home' ? { parts: [] } : {}) }, pick: { days: [], parts: [] } }[d.free]; if (f) setFree(f); if (V.v === 'home') goTab('when'); else if (d.free === 'later') laterDlg(); }
    else if (d.day) { const k = +d.day, l = S.free.days; setFree({ days: l.includes(k) ? l.filter(x => x !== k) : [...l, k] }); }
    else if (d.part) { const l = S.free.parts, n = l.includes(d.part) ? l.filter(x => x !== d.part) : [...l, d.part]; setFree({ parts: n.length === 4 ? [] : n }); }
    else if (d.cm) laterDlg(+d.cm, true);
    else if (d.cd) { const k = +d.cd, q = S.cal.sel; q.has(k) ? q.delete(k) : q.add(k); laterDlg(0, true); $('dlgBody').querySelector(`[data-cd="${k}"]`)?.focus({ preventScroll: true }); }
    else if (d.cdone) { const days = [...S.cal.sel]; closeDlg(); setFree({ days }); $('pv').scrollTop = 0; }
    else if (d.morefar) { S.more = 1; render('panel'); }
    else if (d.sort) { S.sort = S.sort === 'near' ? '' : 'near'; render('panel'); }
    else if (d.animal) { const note = LEARN.track('creature', d.animal); if (note) toast(note); nav({ v: 'animal', id: d.animal }); }
    else if (d.herelist) { S.crAll = false; S.crFilter = 'all'; nav({ v: 'herelist', id: d.herelist }); }
    else if (d.onmap) { const x = findPlans([d.onmap]).best[0]; if (x) S.lowT = S.t = x.w.low.t; nav({ v: 'map', tab: 'map', animal: d.onmap }, { detent: 'peek' }); }
    else if (d.crf) { S.crFilter = d.crf; S.crAll = false; render('panel'); }
    else if (d.crall) { S.crAll = true; render('panel'); }
    else if (d.photo != null) { S.photo = d.photo === '1'; render('panel'); }
    else if (d.play) playTide();
    else if (d.share) shareDlg(); else if (d.send) sendShare(); else if (d.copy) copyShare();
    else if (d.cal) { const [id, t] = d.cal.split('|'); calSpot(id, +t); }
    else if (d.calfar) { const [t, h] = d.calfar.split('|'); calFar(+t, +h); }
    else if (d.bd) { const [id, t] = d.bd.split('|'), w = S.wins.find(x => x.spot.id === id && x.low.t === +t); if (w) openBreakdown(w); }
    else if (d.fav) { LEARN.toggleFav(d.fav); toast(LEARN.isFav(d.fav) ? 'Beach saved.' : 'Removed.'); buildWindows(); render('all'); }
    else if (d.watch) { LEARN.toggleWatch(d.watch); toast(LEARN.isWatch(d.watch) ? 'Animal saved.' : 'Removed.'); buildWindows(); render('all'); }
    else if (d.forget) { LEARN.forget(d.forget); buildWindows(); render('all'); }
    else if (d.reset) { LEARN.reset(); buildWindows(); render('all'); toast('Cleared.'); }
    else if (b.id === 'mapPrev' || b.id === 'mapNext') { if (d.t) { setLow(+d.t); if (V.v === 'map') hist('replaceState', { ...(history.state || {}), t: S.lowT }, undefined); } }
    else if (b.id === 'mapTime') goTab('when');
    else if (b.id === 'locBtn') locate();
    else if (b.id === 'dlgClose') closeDlg();
  });
  document.addEventListener('change', e => { if (e.target.id === 'lrOn') { LEARN.setOn(e.target.checked); buildWindows(); render('all'); } });
}
function frame() { // show the beaches that are open for the picked low; the rest are a pinch away
  const g = curLow(), ss = g?.open.length ? g.open.map(w => w.spot) : CONFIG.spots; fitTo(ss.length > 1 ? ss : CONFIG.spots, { pad: 34, maxZoom: 12, dur: 0 });
}
function openLink(hash, first) { // a shared or typed address
  const v = route(hash); depth = 0;
  if (v.v === 'spot' && v.t > horizonT() && v.t < Date.now() + 330 * DAY) { S.xd = [dayOf(v.t)]; buildWindows(); }
  if (v.v === 'spot') { v.shared = v.t ? (v.t < Date.now() - 2 * HOUR ? 'past' : 1) : 0; const w = v.shared === 1 ? windowAt(v.id, v.t) : null, u = w || topFor(v.id); if (u) S.lowT = S.t = u.low.t; delete v.t; LEARN.track('spot', v.id); }
  if (v.id && SPOT[v.id]) wantAnimals(v.id);
  V = v; hist('replaceState', { V, t: S.lowT, d: 0 }, hashOf(V)); show(first ? '' : 'fwd'); if (v.v === 'spot' && wide()) flyTo(SPOT[v.id]);
}

// ---------- Boot: draw built-in data at once, then try live sources in the background ----------
// A saved copy of an older build reloads itself, on open and when someone comes back to the tab.
function checkVersion() {
  if (!DATA.hosted || !DATA.builtAt) return;
  fetch('/version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(v => {
    if (!v || !(v.build > DATA.builtAt)) return;
    let tried = null; try { tried = sessionStorage.getItem('reloadFor'); } catch { }
    if (tried === String(v.build)) return; // already reloaded once for this build; don't loop
    try { sessionStorage.setItem('reloadFor', String(v.build)); } catch { }
    location.reload();
  }).catch(() => { });
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt > 10 * 60 * 1000) checkVersion(); });
async function init() {
  checkVersion(); LEARN.session();
  bindUI(); initMap();
  S.src.light = { status: 'computed', source: window.SunCalc ? 'SunCalc' : 'Solar approximation', fetchedAt: Date.now() };
  S.src.hours = { status: 'static', source: 'Official park pages', fetchedAt: DATA.checkedAt };
  S.src.rules = rulesAdapter.fetch();
  for (const k of Object.keys(CONFIG.anchors)) S.wx[k] = wxSample(k);
  S.obs = obsSnapshot(); S.tides = await tidesFallback(); buildWindows();
  const g = bestLow() || bestLow(allLows(), true); if (g) S.lowT = S.t = g.t; // every screen starts on the best low coming up
  if (history.state?.V && history.state.V.v !== 'home' && !/@\d/.test(location.hash)) { V = history.state.V; depth = history.state.d || 0; if (history.state.t > Date.now() - 2 * HOUR) S.lowT = S.t = history.state.t; show(''); } else openLink(location.hash, true);
  render('all'); if (map) { const f = () => { if (V.v !== 'spot') frame(); recluster(); }; map.loaded() ? f() : map.once('load', f); }
  obsAdapter.fetch().then(env => { S.obs = env; buildWindows(); render('all'); });
  tidesAdapter.fetch().then(env => { if (env.status === 'live') { S.tides = env; buildWindows(); render('all'); } else { S.tides.error = env.error; render('src'); } });
  const wx = () => { for (const k of Object.keys(CONFIG.anchors)) weatherAdapter.fetch(k).then(env => { S.wx[k] = env; buildWindows(); render('all'); }); }; wx();
  setInterval(() => obsAdapter.fetch().then(env => { S.obs = env; buildWindows(); render('all'); }), CONFIG.refresh.observedMin * MIN);
  setInterval(wx, CONFIG.refresh.weatherMin * MIN);
  setInterval(tick, 5000);
  setInterval(() => { buildWindows(); render('all'); }, 10 * MIN);
}
init();
}
