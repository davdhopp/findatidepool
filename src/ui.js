
// ============================ 7. UI ============================
// One panel, two shapes: a draggable bottom sheet on phones, a side panel on wide screens.
// The panel shows one view at a time (home, spot, creature, or a page), with Back to the previous one.
const WORD = { live: 'Live', cached: 'Cached', computed: 'Computed', static: 'Static', sample: 'SAMPLE' };
function badge(env, label) {
  if (!env) return '<span class="badge">Loading</span>';
  const when = env.status === 'sample' ? '' : env.status === 'static' ? ' · checked ' + date(env.fetchedAt) : env.status === 'cached' && env.source === 'NOAA tide tables' ? ' · fetched ' + date(env.fetchedAt) : ' · ' + ago(env.fetchedAt);
  return `<span class="badge ${env.status}" title="${esc(env.source)}${env.error ? ' · live failed: ' + esc(env.error) : ''}">${WORD[env.status]} · ${esc(label || env.source)}${when}</span>`;
}
const crFor = id => S.cr[id]?.data || sampleCreatures(id);
const wxSample = key => ({ data: sampleWeather(key), source: 'Sample weather', sourceUrl: '', fetchedAt: Date.now(), status: 'sample' });
const lowTxt = e => (e.calc ? '≈' : '') + ft(e.h);
const ALGAE = new Set(['kelp', 'lettuce', 'grass', 'barnacle']);
const rateWord = s => s >= CONFIG.thresholds.great ? 'Great' : s >= CONFIG.thresholds.ok ? 'Good' : 'Poor';
const rate = (s, bd) => bd ? `<button class="rate ${cls(s)}" data-bd="${bd}" aria-label="${rateWord(s)}. Why?">${rateWord(s)} <span class="why" aria-hidden="true">?</span></button>` : `<span class="rate ${cls(s)}">${rateWord(s)}</span>`;
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const SHORT = { constellation: 'Constellation', richey: 'Richey Viewpoint', emma: 'Emma Schmitz', lincoln: 'Lincoln Park', discovery: 'Discovery Park', golden: 'Golden Gardens', carkeek: 'Carkeek', sculpture: 'Sculpture Park', seahurst: 'Seahurst', desmoines: 'Des Moines', saltwater: 'Saltwater', redondo: 'Redondo', richmond: 'Richmond Beach', mukilteo: 'Mukilteo', dash: 'Dash Point', titlow: 'Titlow', 'edmonds-olympic': 'Olympic Beach', 'edmonds-marina': 'Marina Beach' };
const shortName = s => SHORT[s.id] || s.name.split(',')[0];
const dKey = t => ymd(t - 4 * HOUR).join('-'); // a 12:30 AM low belongs to the night before
const isNow = t => Math.abs(t - Date.now()) < 10 * MIN;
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

// ---------- Pins: what each beach is like for the low on screen ----------
const PI = (d, sz = 18) => `<span class="pi"><svg width="${sz}" height="${sz}" viewBox="0 0 20 20" aria-hidden="true">${d}</svg></span>`;
const PIN = {
  great: PI('<path d="M10 2.2l2.3 5 5.4.6-4 3.7 1.1 5.4L10 14.2l-4.8 2.7 1.1-5.4-4-3.7 5.4-.6z" fill="currentColor"/>', 19),
  good: PI('<circle cx="10" cy="10" r="4.6" fill="currentColor"/>'),
  poor: PI('<path d="M3 11c2.3 0 2.3-2.2 4.6-2.2S9.9 11 12.2 11s2.3-2.2 4.8-2.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'),
  closed: PI('<rect x="5" y="9" width="10" height="8" rx="1.5" fill="currentColor"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" stroke-width="2"/>', 16),
  none: PI('<path d="M3 11c2.3 0 2.3-2.2 4.6-2.2S9.9 11 12.2 11s2.3-2.2 4.8-2.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>')
};
const PINWORD_C = { great: 'Great', good: 'Good', poor: 'Not low enough', closed: 'Closed then', none: 'Not low enough' };
const PINWORD_H = { great: 'High chance', good: 'Some chance', poor: 'Low chance', closed: 'Closed then', none: 'Not low enough' };
let PINWORD = PINWORD_C;
const chanceWord = c => c >= .45 ? 'High' : c >= .25 ? 'Medium' : c >= .1 ? 'Low' : 'Slim';
const chanceCls = c => c >= .45 ? 'g' : c >= .25 ? 'm' : 'l';
function pinState(id) {
  const w = windowAt(id, S.t);
  if (!w) return { k: S.targets?.length ? 'none' : 'poor', w: null };
  if (w.openFrac <= 0) return { k: 'closed', w };
  if (S.targets?.length) { const c = chanceFor(w, S.targets).c; return { k: c >= .45 ? 'great' : c >= .25 ? 'good' : 'poor', w, c }; }
  return { k: w.pscore >= CONFIG.thresholds.great ? 'great' : w.pscore >= CONFIG.thresholds.ok ? 'good' : 'poor', w, live: w.openFrac > 0 && Math.abs(S.t - Date.now()) < 30 * MIN };
}
function lowLabel() { const e = (S.tides?.data.stations[S.sel ? SPOT[S.sel].station : '9447130'].ex || []).filter(e => e.type === 'L').sort((a, b) => Math.abs(a.t - S.t) - Math.abs(b.t - S.t))[0]; return e && Math.abs(e.t - S.t) < 3 * HOUR ? `${relDay(e.t)} ${time(e.t)} low` : `${date(S.t)} ${time(S.t)}`; }

// ---------- Choosing what to show ----------
function filtered(ws) { return ws.filter(w => (!S.fDay || w.light !== 'night') && (!S.fOpen || w.openFrac >= .99)); }
function pick() { // the answer: best window in the next 7 days under the active filters (earliest wins ties)
  const now = Date.now();
  const open = filtered(upcoming()).filter(w => w.openFrac > 0), use = open.length ? open : filtered(upcoming());
  const wk = use.filter(w => w.low.t <= now + 7 * DAY), from = wk.length ? wk : use;
  return from.slice().sort((a, b) => b.pscore - a.pscore || a.low.t - b.low.t)[0] || null;
}
function groupsOf(ws) { // windows that share one tide (within 3 h) form a group; best first inside each
  const gs = []; for (const w of ws.slice().sort((a, b) => a.low.t - b.low.t)) { const g = gs.find(g => Math.abs(g.t - w.low.t) < 3 * HOUR); if (g) g.ws.push(w); else gs.push({ t: w.low.t, ws: [w] }); }
  for (const g of gs) { g.ws.sort((a, b) => b.pscore - a.pscore); g.best = g.ws[0]; g.key = dKey(g.t); }
  return gs;
}
function dayList() { // 14 days, each with Seattle's lowest low and the best score that day
  const out = [], ex = S.tides?.data.stations['9447130'].ex || [], gs = groupsOf(filtered(upcoming()));
  for (let i = 0; i < CONFIG.horizonDays; i++) {
    const t = base + i * DAY + 12 * HOUR, key = dKey(t), [y, mo, d] = key.split('-').map(Number);
    const lows = ex.filter(e => e.type === 'L' && dKey(e.t) === key && e.t > Date.now() - 2 * HOUR), lo = lows.sort((a, b) => a.h - b.h)[0];
    const g = gs.filter(g => g.key === key && g.best.openFrac > 0).sort((a, b) => b.best.pscore - a.best.pscore)[0];
    if (!lows.length && !g && i > 0) continue;
    out.push({ key, t: laDate(y, mo, d, 12), lo, g, wd: fWD.format(laDate(y, mo, d, 12)).slice(0, 3), d });
  }
  return out;
}

// ---------- Panel navigation ----------
const NAV = [{ v: 'home' }];
const top = () => NAV[NAV.length - 1];
function go(view, { replace } = {}) {
  if (replace) NAV[NAV.length - 1] = view; else NAV.push(view);
  if (view.v === 'spot') { S.sel = view.id; try { history.replaceState(null, '', '#' + view.id); } catch { } }
  afterNav(true);
}
function back() {
  if (NAV.length === 2 && S.fromStart) { showStart(); return; }
  if (NAV.length > 1) NAV.pop(); const v = top();
  S.sel = v.v === 'spot' ? v.id : v.v === 'creature' && v.spot ? v.spot : null;
  if (v.v === 'home' || v.v === 'page') { S.species = v.v === 'page' && v.p === 'guide' ? S.species : null; if (v.v === 'home') try { history.replaceState(null, '', location.pathname + location.search); } catch { } }
  afterNav(false);
}
function goHome() { NAV.length = 1; S.sel = null; S.species = null; try { history.replaceState(null, '', location.pathname + location.search); } catch { } afterNav(false); }
function afterNav(forward) {
  S.viewKey = null; $('pv').scrollTop = 0;
  const v = top();
  if (!wide()) { if (v.v === 'home') { if (SHEET.d === 'full') setDetent('half'); } else if (v.v === 'spot' && S.peekOpen) { S.peekOpen = false; requestAnimationFrame(() => setDetent('peek')); } else if (SHEET.d === 'peek') setDetent('half'); }
  render('panel', 'map', 't');
  requestAnimationFrame(() => { const h = $('pv').querySelector('h2'); if (h && v.v !== 'home') { h.tabIndex = -1; h.focus({ preventScroll: true }); } });
}
function selectSpot(id, opts = {}) {
  if (!SPOT[id]) return; const cur = top();
  if (cur.v === 'spot' && cur.id === id) { flyTo(SPOT[id]); if (!wide() && !opts.peek && SHEET.d === 'peek') setDetent('half'); return; }
  LEARN.track('spot', id); S.tab = 'plan'; S.crFilter = 'all'; S.crAll = false; S.peekOpen = !!opts.peek;
  go({ v: 'spot', id }, { replace: cur.v === 'spot' || cur.v === 'creature' });
  flyTo(SPOT[id]);
  if (!S.cr[id]) creaturesAdapter.fetch(id).then(env => { S.cr[id] = env; S.viewKey = null; render('panel', 'map'); });
}
function closeSheet() { goHome(); }

// ---------- Start screen: three choices, nothing else ----------
const BEHIND = ['top', 'mapcol', 'panel'];
function startHints() {
  const w = pick(); if (w) $('stNext').textContent = `Next big low: ${date(w.low.t).split(', ')[0]} ${time(w.low.t)}, ${lowTxt(w.low)}`;
  $('stMap').textContent = `${Object.keys(SPOT).length} beaches from Mukilteo to Tacoma`;
}
function showStart() {
  startHints(); endTour(true); S.fromStart = false; S.day = null; S.showDays = false;
  NAV.length = 1; S.sel = null; S.species = null; try { history.replaceState(null, '', location.pathname + location.search); } catch { }
  afterNav(false); if (!wide()) setDetent('peek', { animate: false });
  const st = $('start'); st.hidden = false; requestAnimationFrame(() => st.classList.remove('out'));
  for (const id of BEHIND) $(id).inert = true;
  setTimeout(() => $('stT').focus({ preventScroll: true }), 60);
}
function leaveStart(choice) {
  const st = $('start'); st.classList.add('out'); setTimeout(() => { if (st.classList.contains('out')) st.hidden = true; }, reduced ? 0 : 300);
  for (const id of BEHIND) $(id).inert = false;
  if (choice === 'map') showMap();
  else { S.fromStart = true; go(choice === 'first' ? { v: 'page', p: 'first' } : { v: choice }); if (!wide()) setDetent('full'); }
}
function showMap() { // the map with a light sheet; the short tour runs the first time
  S.fromStart = false; goHome(); if (!wide()) setDetent('peek');
  if (!LEARN.P.dismissed.tour) setTimeout(() => startTour(false), reduced ? 100 : 500);
}
function mapTap() { if (!wide() && SHEET.d !== 'peek') setDetent('peek'); }

// ---------- Bottom sheet (phones) ----------
const SHEET = { d: 'peek' };
function detentH(d) {
  const H = innerHeight, topH = $('top').offsetHeight;
  if (d === 'full') return H - topH - 4;
  if (d === 'half') return Math.round(H * .55);
  const pv = $('pv'), el = pv.querySelector('[data-peek]'), grabH = 26;
  const bottom = el ? el.getBoundingClientRect().bottom - pv.getBoundingClientRect().top + pv.scrollTop : 150;
  return Math.round(clamp(grabH + bottom + 10, 120, H * .5));
}
function setDetent(d, { animate = true } = {}) {
  if (wide()) { $('panel').style.removeProperty('--sheetH'); if (map) map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); return; }
  SHEET.d = d; const p = $('panel'), h = detentH(d);
  p.dataset.detent = d; p.style.setProperty('--sheetH', h + 'px');
  $('grab').setAttribute('aria-label', d === 'full' ? 'Show less' : 'Show more');
  if (map) map.easeTo({ padding: { top: 0, left: 0, right: 0, bottom: d === 'full' ? 0 : h }, duration: animate && !reduced ? 300 : 0 });
}
function bindSheet() {
  const p = $('panel'); let st = null;
  const order = ['peek', 'half', 'full'];
  const down = e => {
    if (wide()) return; const onGrab = e.target.closest('#grab'), onHead = e.target.closest('.vhead, [data-peek]');
    if (!onGrab && !(onHead && !e.target.closest('button, a, input, select'))) return;
    if (onHead && !onGrab && $('pv').scrollTop > 0 && SHEET.d === 'full') return;
    st = { y: e.clientY, h: p.getBoundingClientRect().height, t: performance.now(), moved: false, id: e.pointerId };
  };
  const move = e => {
    if (!st || e.pointerId !== st.id) return; const dy = e.clientY - st.y;
    if (!st.moved && Math.abs(dy) < 6) return;
    if (!st.moved) { st.moved = true; p.classList.add('dragging'); try { p.setPointerCapture(e.pointerId); } catch { } }
    p.style.setProperty('--sheetH', clamp(st.h - dy, 90, innerHeight - $('top').offsetHeight - 4) + 'px'); e.preventDefault();
  };
  const up = e => {
    if (!st || e.pointerId !== st.id) return; const s = st; st = null;
    if (!s.moved) { if (e.target.closest('#grab')) setDetent(order[(order.indexOf(SHEET.d) + 1) % 3]); return; }
    p.classList.remove('dragging');
    const h = p.getBoundingClientRect().height, v = (s.y - e.clientY) / Math.max(1, performance.now() - s.t); // px/ms, up is positive
    let target;
    if (v > .5) target = order[Math.min(2, order.indexOf(SHEET.d) + 1)];
    else if (v < -.5) target = order[Math.max(0, order.indexOf(SHEET.d) - 1)];
    else target = order.map(d => [d, Math.abs(detentH(d) - h)]).sort((a, b) => a[1] - b[1])[0][0];
    setDetent(target);
  };
  p.addEventListener('pointerdown', down); p.addEventListener('pointermove', move, { passive: false });
  p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up);
  $('grab').addEventListener('keydown', e => { if (e.key === 'ArrowUp') { setDetent(order[Math.min(2, order.indexOf(SHEET.d) + 1)]); e.preventDefault(); } if (e.key === 'ArrowDown') { setDetent(order[Math.max(0, order.indexOf(SHEET.d) - 1)]); e.preventDefault(); } });
  $('grab').addEventListener('click', e => { if (e.detail === 0) setDetent(order[(order.indexOf(SHEET.d) + 1) % 3]); }); // keyboard Enter/Space
  let lastW = innerWidth; addEventListener('resize', () => { if (wide() !== (lastW >= 760)) { S.viewKey = null; render('panel'); } lastW = innerWidth; setDetent(SHEET.d, { animate: false }); });
}

// ---------- Render the panel ----------
function renderPanel(d, all) {
  const v = top(), pv = $('pv');
  if (!S.tides) { if (!pv.innerHTML) pv.innerHTML = '<div class="answer" data-peek><p class="kicker">Next good low</p><p class="ans">Working out the tides…</p></div>'; return; }
  let html, key;
  if (v.v === 'home') { key = homeKey(); if (key !== S.viewKey) html = viewHome(); }
  else if (v.v === 'spot') { key = spotKey(v.id); if (key !== S.viewKey) html = viewSpot(v.id); else if (d.has('t')) updateTideBox(); }
  else if (v.v === 'when') { key = whenKey(); if (key !== S.viewKey) html = viewWhen(); }
  else if (v.v === 'see') { key = ['see', LEARN.P.watch.join(), (S.targets || []).join()].join('|'); if (key !== S.viewKey) html = viewSee(); }
  else if (v.v === 'find') { key = ['find', (S.targets || []).join(), S.wins.length && S.wins[0].pscore, wxKey()].join('|'); if (key !== S.viewKey) html = viewFind(); }
  else if (v.v === 'creature') { key = ['cr', v.id, v.spot, LEARN.P.watch.join(), S.photo, S.cr[v.spot]?.status, v.spot && (windowAt(v.spot, S.t) || topFor(v.spot, S.t))?.low.t].join('|'); if (key !== S.viewKey) html = viewCreature(v); }
  else { key = pageKey(v.p, d, all); if (key !== S.viewKey) html = viewPage(v.p); else if (v.p === 'tide' && d.has('t')) { const svg = $('ccurve'); if (svg) drawCurve(svg, '9447130', S.t - 12 * HOUR, S.t + 36 * HOUR, { obs: true }); } }
  if (html == null) return;
  const same = S.viewKey && S.viewKey.split('|')[0] === key.split('|')[0] && S.viewKeyId === viewId(v), y = pv.scrollTop;
  pv.innerHTML = html; S.viewKey = key; S.viewKeyId = viewId(v);
  if (same) pv.scrollTop = y; else pv.querySelectorAll('.enter').forEach(e => e.style.animationPlayState = 'running');
  if (v.v === 'spot' && S.tab === 'plan') updateTideBox();
  if (v.v === 'page' && v.p === 'tide') { drawCurve($('ccurve'), '9447130', S.t - 12 * HOUR, S.t + 36 * HOUR, { obs: true }); }
  updateCountdown();
  if (!wide() && SHEET.d === 'peek') setDetent('peek', { animate: false }); // peek height follows its content
}
const viewId = v => v.v + ':' + (v.id || v.p || '');

// ---------- Home (map mode): a light sheet over the map ----------
function homeKey() { return ['home', LEARN.P.on, LEARN.P.lastSpot, LEARN.level(), S.alerts.length].join('|'); }
const wxKey = () => Object.values(S.wx).map(e => e?.status).join();
function viewHome() {
  let h = `<div class="mhome" data-peek><p>Tap a beach to see its tides, hours and animals.</p>
    <div class="acts"><button class="btn small" data-go="when">When should I go?</button><button class="btn ghost small" data-go="see">What can I see?</button></div></div>`;
  const back = LEARN.P.on && LEARN.P.lastSpot && SPOT[LEARN.P.lastSpot] ? topFor(LEARN.P.lastSpot) : null;
  if (back) h += `<div class="sec"><button class="row" data-spot="${back.spot.id}" data-t="${back.low.t}" style="border-top:0;min-height:52px"><span><span class="t1">Back to ${esc(back.spot.name)}</span><br><span class="t2">${date(back.low.t)}, ${time(back.low.t)} · ${lowTxt(back.low)}</span></span><span class="r">${rate(back.pscore)}</span></button></div>`;
  return h + explore();
}

// ---------- When should I go? Best daylight low and best low overall ----------
const SEA = [47.6026, -122.3393]; // Seattle tide station, for daylight checks on the tide table
function bestDaylight() { // best low between dawn and dusk at a beach that's open, next 14 days
  return upcoming().filter(w => w.light !== 'night' && w.openFrac > 0).sort((a, b) => b.pscore - a.pscore || a.low.t - b.low.t)[0] || null;
}
function nextDaylightMinus(after) { // first minus tide in daylight in Seattle's official table after a given time
  const rows = (typeof OFF !== 'undefined' && OFF['9447130']) || S.tides?.data.stations['9447130'].ex || [];
  return rows.find(e => e.type === 'L' && e.h < 0 && e.t > after && lightAt(e.t, SEA[0], SEA[1]) === 'day') || null;
}
const whenTxt = t => t - Date.now() < 6 * DAY ? cap(relDay(t)) : date(t);
function whenKey() {
  const w = pick(), d = bestDaylight(), gs = groupsOf(upcoming()).slice(0, 12).map(g => g.best.spot.id + g.t + g.best.pscore).join();
  return ['when', w && w.spot.id + w.low.t + w.pscore + w.openFrac, d && d.spot.id + d.low.t + d.pscore, S.day, S.showDays, gs, S.alerts.length, wxKey()].join('|');
}
function lowCard(w, kind) {
  const s = w.spot, night = w.light === 'night';
  const tag = kind === 'night' ? SVGI.moon + 'Lowest this week, after dark' : kind === 'both' ? SVGI.sun + 'Best this week, in daylight' : SVGI.sun + 'Best in daylight';
  return `<div class="lcard enter ${night ? 'night' : ''}">
    <p class="kicker"><span class="tag">${tag}</span><span class="cdn" data-t="${w.low.t}"></span></p>
    <p class="ans">${whenTxt(w.low.t)}, <em>${time(w.low.t)}</em></p>
    <div class="ansub"><span class="ht ${w.effH < 0 ? 'minus' : ''}">${lowTxt(w.low)}</span><b>${esc(s.name)}</b>${rate(w.pscore, s.id + '|' + w.low.t)}</div>
    ${night ? '<p class="note">Bring a headlamp. Animals are harder to spot in the dark.</p>' : ''}
    <div class="acts"><button class="btn small" data-open="${s.id}|${w.low.t}">Open beach</button><button class="btn ghost small" data-showmap="${s.id}|${w.low.t}">See on map</button></div>
  </div>`;
}
function viewWhen() {
  const all = pick(), day = bestDaylight();
  let h = vhead('When should I go?') + '<div data-peek></div>';
  if (!all && !day) h += `<div class="lcard"><p class="ans sm">No useful lows in the next 2 weeks.</p></div>`;
  else if (all && all.light !== 'night') { S.vw = all; h += lowCard(all, 'both'); }
  else {
    S.vw = day || all;
    if (day) h += lowCard(day, 'day');
    else h += `<div class="lcard enter"><p class="kicker"><span class="tag">${SVGI.sun}Best in daylight</span></p><p class="ans sm">No good daylight lows for 2 weeks</p></div>`;
    const ret = (!day || day.low.h >= 0) ? nextDaylightMinus(day ? day.low.t : Date.now()) : null;
    if (ret) h += `<p class="note retn">${SVGI.sun} Winter's lowest tides fall at night. Daylight minus tides return ${date(ret.t)}${ret.calc ? ' (about)' : ''}.</p>`;
    if (all) h += lowCard(all, 'night');
  }
  if (!S.showDays && !S.day) h += `<section class="sec"><button class="btn ghost wide" data-showdays="1">Plan another day</button></section>`;
  else {
    const days = dayList();
    h += `<section class="sec" aria-labelledby="dT"><h3 id="dT">Pick a day</h3><div class="days" role="group" aria-label="Days">${days.map((x, i) => `<button class="day enter" style="--d:${i}" aria-pressed="${S.day === x.key}" data-day="${x.key}" aria-label="${date(x.t)}${x.lo ? `, lowest ${ft(x.lo.h)}` : ''}${x.g ? `, best ${rateWord(x.g.best.pscore)}` : ''}">${i === 0 ? 'Today' : x.wd}<b>${x.d}</b><span class="lo ${x.lo && x.lo.h < 0 ? 'minus' : ''}">${x.lo ? (x.lo.h < 0 ? '−' : '+') + Math.abs(x.lo.h).toFixed(1) : '·'}</span><i class="${x.g ? cls(x.g.best.pscore) : ''}"></i></button>`).join('')}</div></section>`;
    h += `<section class="sec" id="dayList">${S.day ? dayDetail(S.day) : bestLows()}</section>`;
  }
  return h;
}

// ---------- What can I see? ----------
function viewSee() {
  return vhead('What can I see?') + '<div data-peek></div>' + finderBox() + `<section class="sec"><h3>Common at low tide</h3>${guideGrid()}</section>`;
}

// ---------- Find an animal ----------
const ALLSP = (() => { const seen = new Set(), out = [];
  for (const k of Object.values(CBY)) { if (seen.has(k.sci) || CONFIG.regionalOnly.includes(k.sci) || ALGAE.has(k.g) && !k.ext) continue; seen.add(k.sci);
    const i = typeof INAT_IDX !== 'undefined' ? INAT_IDX[k.id] : null, n = i != null && INAT_TOT ? INAT_TOT.n[i] || 0 : 0;
    const where = INAT ? Object.values(INAT.loc).filter(v => v.s.some(r => r[0] === i)).length : 0;
    out.push({ id: k.id, name: k.name, sci: k.sci, lab: k.lab || '', n, where, q: (k.name + ' ' + k.sci + ' ' + (k.lab || '')).toLowerCase() }); }
  return out; })();
const FIND_CHIPS = ['redoctopus', 'sealemon', 'gumboot', 'i47455'].filter((x, i, a) => CBY[x] && a.indexOf(x) === i);
function finderBox(inFind) {
  const quick = ['redoctopus', 'sealemon', 'gumboot', ...['Rhamphocottus richardsonii', 'Ptilosarcus gurneyi', 'Eumicrotremus orbis'].map(sci => Object.values(CBY).find(k => k.sci === sci)?.id)].filter(id => id && CBY[id] && !(S.targets || []).includes(id)).slice(0, 4);
  return `<section class="sec finder"><div class="fbox">${SVGI.search}<label class="sr" for="fq">Find an animal</label><input id="fq" type="search" placeholder="${inFind ? 'Add another animal' : 'Find an animal, like red octopus'}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="fsug" aria-autocomplete="list"></div>
    <ul id="fsug" class="fsug" role="listbox" hidden></ul>
    ${quick.length ? `<div class="chipsrow" aria-label="Popular finds">${quick.map(id => `<button class="tog small" data-hunt="${id}">${icon(CBY[id].g, CBY[id].color, 18)} ${esc(CBY[id].name)}</button>`).join('')}</div>` : ''}</section>`;
}
function suggest(q) {
  const ul = $('fsug'), inp = $('fq'); if (!ul || !inp) return; q = q.trim().toLowerCase();
  if (q.length < 2) { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); return; }
  const words = q.split(/\s+/), hits = ALLSP.filter(x => words.every(w => x.q.includes(w))).sort((a, b) => (b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)) || b.n - a.n).slice(0, 7);
  ul.innerHTML = hits.length ? hits.map((x, i) => `<li role="option" id="fs${i}"><button data-hunt="${x.id}">${icon(CBY[x.id].g, CBY[x.id].color, 26)}<span><b>${esc(x.name)}</b><small>${esc(x.lab || 'sea life')}${x.where ? ` · seen near ${x.where} place${x.where > 1 ? 's' : ''}` : ' · no nearby records yet'}</small></span></button></li>`).join('') : '<li class="note" style="padding:8px">No match. Try a common or Latin name.</li>';
  ul.hidden = false; inp.setAttribute('aria-expanded', 'true');
}
function hunt(id, add) {
  const k = CBY[id]; if (!k) return; LEARN.track('creature', id);
  if (CONFIG.regionalOnly.includes(k.sci)) { toast(`${k.name} is shown regionally only, to protect it. Report any sighting.`); return; }
  S.targets = add ? [...new Set([...(S.targets || []), id])] : [id];
  PINWORD = PINWORD_H; const v = top(); if (v.v === 'find') { S.viewKey = null; render('panel', 'map'); } else go({ v: 'find' });
  render('map');
}
function clearHunt() { S.targets = []; PINWORD = PINWORD_C; if (top().v === 'find') back(); render('map', 'panel'); }
function findPlans(ids) {
  const ws = upcoming().filter(w => w.openFrac > 0), out = [];
  for (const w of ws) { const ch = chanceFor(w, ids); if (ch.per.length) out.push({ w, ...ch }); }
  out.sort((a, b) => b.c - a.c || a.w.low.t - b.w.low.t);
  const best = [], seen = new Set(); for (const x of out) { if (seen.has(x.w.spot.id)) continue; seen.add(x.w.spot.id); best.push(x); if (best.length >= 6) break; }
  // Explorer picks: shores that suit the animal but where few people have looked, so a sighting would be new information.
  const efforts = Object.values(INAT?.loc || {}).map(v => v.m).sort((a, b) => a - b), med = efforts[Math.floor(efforts.length / 2)] || 0;
  const ex = [];
  for (const sp of CONFIG.spots) { if (seen.has(sp.id) && best.find(b => b.w.spot.id === sp.id && b.c >= .25)) continue;
    const prs = ids.map(id => presence(sp.id, id)).filter(Boolean); if (!prs.length) continue;
    const pr = prs.sort((a, b) => b.hab - a.hab)[0];
    if (pr.hab < .6 || pr.n > 2 || (pr.state === 'unlikely' && pr.looked > med)) continue;
    const plan = out.filter(x => x.w.spot.id === sp.id && x.per.some(p => p.mins >= 30)).sort((a, b) => b.c - a.c)[0]; if (!plan) continue;
    ex.push({ ...plan, pr, gap: 1 - Math.min(1, pr.looked / Math.max(1, med * 2)) });
  }
  ex.sort((a, b) => b.pr.hab * (.5 + b.gap) - a.pr.hab * (.5 + a.gap));
  return { best, ex: ex.slice(0, 3) };
}
function viewFind() {
  const ids = (S.targets || []).filter(id => CBY[id]); if (!ids.length) return vhead('Find an animal') + `<div data-peek></div>` + finderBox();
  const names = ids.map(id => CBY[id].name), { best, ex } = findPlans(ids);
  let h = vhead(esc(names.length > 1 ? names.length + ' animals' : names[0]), 'Find', '') + `<div class="ssum" data-peek>${ids.map(id => `<span class="tchip">${icon(CBY[id].g, CBY[id].color, 20)} ${esc(CBY[id].name)} <button class="x" data-unhunt="${id}" aria-label="Remove ${esc(CBY[id].name)}">×</button></span>`).join('')}<button class="linkbtn" data-cleanhunt="1">Start over</button></div>`;
  h += `<section class="sec"><h3>Best chances, next 14 days</h3>${best.length ? `<ul class="list">${best.map((x, i) => { const w = x.w, top1 = x.per.sort((a, b) => b.c - a.c)[0], pr = top1.pr, cl = w.clarity;
    const why = [pr.n ? `seen here ${pr.n} time${pr.n > 1 ? 's' : ''}` : pr.state === 'untested' ? 'untested shore' : 'no records here', cl ? cl.word.toLowerCase() + ' water' : null, w.light === 'night' ? 'after dark' : null].filter(Boolean).join(' · ');
    return `<li class="enter" style="--d:${i}"><button class="row" data-plan="${w.spot.id}|${w.low.t}"><span><span class="t1">${esc(w.spot.name)}</span><br><span class="t2">${date(w.low.t).split(', ')[0]} ${time(w.low.t)} · ${lowTxt(w.low)} · ${why}</span></span><span class="r"><span class="rate ${chanceCls(x.c)}">${chanceWord(x.c)}</span></span></button></li>`; }).join('')}</ul>` : '<p class="note">No upcoming low reaches where it lives at an open beach. Check back as the tide tables roll forward.</p>'}</section>`;
  if (ex.length) h += `<section class="sec"><h3>${SVGI.compass} Explorer picks</h3><p class="note" style="margin-top:0">Shores that suit it but few people have logged anything at. A sighting here would be new.</p><ul class="list">${ex.map(x => `<li><button class="row" data-plan="${x.w.spot.id}|${x.w.low.t}"><span><span class="t1">${esc(x.w.spot.name)} <span class="xp">Untested</span></span><br><span class="t2">${date(x.w.low.t).split(', ')[0]} ${time(x.w.low.t)} · ${lowTxt(x.w.low)} · ${x.pr.n ? x.pr.n + ' record' + (x.pr.n > 1 ? 's' : '') : 'no records'} · ${x.pr.looked.toLocaleString()} sightings of anything logged here</span></span><span class="chev">›</span></button></li>`).join('')}</ul></section>`;
  h += finderBox(true);
  h += `<section class="sec"><p class="note">${SVGI.info} Chances combine iNaturalist research-grade sightings within 1 km (divers' records included, so dive parks are discounted), whether the low uncovers the animal's zone, and the conditions score. A guide, not a promise. Look, don't take.</p></section>`;
  return h;
}

function bestLows() {
  const gs = groupsOf(filtered(upcoming())).filter(g => g.best.openFrac > 0), closed = groupsOf(filtered(upcoming())).filter(g => g.best.openFrac <= 0);
  const top6 = gs.slice().sort((a, b) => b.best.pscore - a.best.pscore || a.t - b.t).slice(0, 6);
  let h = `<h3>Best lows</h3><ul class="list">${top6.map((g, i) => { const w = g.best; return `<li class="enter" style="--d:${i}"><button class="row" data-day="${g.key}"><span><span class="t1">${date(w.low.t)} · ${time(w.low.t)}</span><br><span class="t2">${esc(shortName(w.spot))}${g.ws.length > 1 ? ` +${g.ws.length - 1}` : ''} · ${w.light === 'night' ? 'dark' : w.light === 'twilight' ? 'dusk' : 'day'}</span></span><span class="r"><span class="hv ${w.effH < 0 ? 'minus' : ''}">${lowTxt(w.low)}</span>${rate(w.pscore)}</span></button></li>`; }).join('') || '<li class="note">Nothing matches these filters.</li>'}</ul>`;
  const nights = upcoming().filter(w => w.light === 'night').length, all = upcoming().length;
  if (all && nights / all > .6) h += `<p class="note">${SVGI.moon} Winter lows come at night. Daylight minus tides return in spring.</p>`;
  return h;
}
function dayDetail(key) {
  const gs = groupsOf(filtered(upcoming())).filter(g => g.key === key), [y, mo, d] = key.split('-').map(Number), t = laDate(y, mo, d, 12);
  let h = `<div class="lowhead" style="margin-top:2px"><h3 style="margin:0">${date(t)}</h3><button class="tog" data-day="">All days</button></div>`;
  if (!gs.length) return h + '<p class="note">No low at or below +2 ft this day.</p>';
  for (const g of gs) {
    const w = g.best, show = S.dayAll ? g.ws : g.ws.slice(0, 6);
    h += `<div class="lowhead"><span><b class="${w.low.h < 0 ? 'minus' : ''}">${lowTxt(w.low)}</b> low at <b>${time(w.low.t)}</b></span><span class="muted">${w.light === 'night' ? 'after dark' : w.light}</span></div>
    <ul class="list">${show.map((x, i) => { const st = x.openFrac >= .99 ? '<span class="ok">Open</span>' : x.openFrac > 0 ? 'Partly open' : '<span class="no">Closed then</span>'; return `<li class="enter" style="--d:${i}"><button class="row" data-spot="${x.spot.id}" data-t="${x.low.t}"><span><span class="t1">${esc(x.spot.name)}${LEARN.isFav(x.spot.id) ? ' <span class="star">★</span>' : ''}</span><br><span class="t2">${st}${x.bonus ? ' · <span class="foryou">for you</span>' : ''}</span></span><span class="r">${rate(x.pscore)}</span></button></li>`; }).join('')}</ul>
    ${g.ws.length > 6 && !S.dayAll ? `<button class="btn ghost small" data-dayall="1" style="margin-top:8px">Show all ${g.ws.length} beaches</button>` : ''}`;
  }
  return h;
}
function explore() {
  const items = [['guide', SVGI.book, 'Field guide'], ['tide', SVGI.wave, 'Tide chart'], ['alerts', SVGI.bell, S.alerts.length ? `Alerts (${S.alerts.length})` : 'Alerts'], ['gems', SVGI.gem, 'Hidden gems'], ['intel', SVGI.chat, 'Beach reports'], ['code', SVGI.leaf, 'Beach code'], ['learn', SVGI.user, 'Your experience'], ['sources', SVGI.info, 'Data and sources'], ['tour', SVGI.hand, 'How the map works'], ['first', SVGI.leaf, 'Tide pooling basics']];
  return `<section class="sec explore" style="margin-top:8px"><h3>Explore</h3><ul class="list grid2">${items.map(([p, ic, t]) => `<li><button class="row" data-page="${p}"><span class="ico">${ic}</span><span class="t1">${t}</span></button></li>`).join('')}</ul></section>`;
}

// ---------- Spot ----------
function vhead(title, kicker, extra = '') {
  const b = NAV.length > 1 ? `<button class="ib" data-back="1" aria-label="Back">‹</button>` : `<button class="ib" data-home="1" aria-label="Close">×</button>`;
  return `<div class="vhead">${b}<div>${kicker ? `<p class="kicker">${kicker}</p>` : ''}<h2>${title}</h2></div><div class="hbtns">${extra}</div></div>`;
}
function spotW(id) { return windowAt(id, S.t) || topFor(id, S.t); }
function spotKey(id) { const w = spotW(id); return ['spot', id, S.tab, S.crFilter, S.crAll, w && w.low.t, w && w.pscore, w && w.openFrac, !!S.cr[id], S.cr[id]?.status, LEARN.isFav(id), LEARN.P.watch.join(), LEARN.level(), LEARN.suggestRule(id), wxKey(), S.alerts.length].join('|'); }
function viewSpot(id) {
  const s = SPOT[id], w = spotW(id), crs = crFor(id), out = w ? crs.filter(c => CBY[c.id].zk && w.effH <= ZONES[CBY[c.id].zk].ft) : [];
  let h = vhead(esc(s.name), esc(s.area), `<button class="ib" data-fav="${id}" aria-pressed="${LEARN.isFav(id)}" aria-label="Favorite this beach">${LEARN.isFav(id) ? '★' : '☆'}</button>`);
  if (w) {
    const o = hoursOn(s, w.low.t), st = w.openFrac >= .99 ? `<span class="ok">Open</span> until ${time(o.close)}` : w.openFrac > 0 ? `<span class="no">Closes ${time(o.close)}</span>` : `<span class="muted">Opens ${time(hoursOn(s, w.low.t + 6 * HOUR).open)}</span>`;
    h += `<div class="ssum" data-peek>${w.openFrac <= 0 ? `<button class="rate closed" data-bd="${id}|${w.low.t}" aria-label="Park closed at this low. Why?">Closed then <span class="why" aria-hidden="true">?</span></button>` : rate(w.pscore, id + '|' + w.low.t)}<span><b>${date(w.low.t).split(', ')[0]} ${time(w.low.t)}</b> · <b class="${w.effH < 0 ? 'minus' : ''}">${lowTxt(w.low)}</b></span><span>${st}</span>${wide() ? '' : '<button class="btn small more" data-more="1">Details</button>'}</div>`;
  } else h += `<div class="ssum" data-peek><span class="muted">No low at or below +2 ft here in the next 14 days.</span></div>`;
  const tabs = [['plan', 'Plan'], ['cr', `Animals <span class="ct">${crs.length}</span>`], ['info', 'Info']];
  h += `<div class="stabs" role="tablist" aria-label="Beach sections">${tabs.map(([k, l]) => `<button role="tab" id="tab-${k}" aria-selected="${S.tab === k}" aria-controls="tp" data-tab="${k}">${l}</button>`).join('')}</div><div role="tabpanel" id="tp" aria-labelledby="tab-${S.tab}" class="fade">`;
  h += S.tab === 'plan' ? planTab(s, w, out) : S.tab === 'cr' ? creatureGrid(s, w, crs, out) : infoTab(s);
  return h + '</div>';
}
function planTab(s, w, out) {
  if (!w) return `<section class="sec"><p>Nothing useful in range. Try another beach or check back as the tide tables roll forward.</p></section>`;
  const lvl = LEARN.level(), inWin = S.t >= w.a && S.t <= w.b, nx = bestFor(s.id, S.t);
  let h = `<section class="sec"><div class="wincard"><div><div class="h ${w.effH < 0 ? 'minus' : ''}">${lowTxt(w.low)}</div><div style="margin-top:4px">Low at <b>${time(w.low.t)}</b>, ${date(w.low.t)}<br>Go ${time(w.a)} to ${time(w.b)}</div></div></div>
    <div class="planacts"><a class="btn ghost small" href="https://www.google.com/maps/dir/?api=1&amp;destination=${s.lat},${s.lon}" target="_blank" rel="noopener">${SVGI.pin}Directions</a><button class="btn ghost small" data-cal="${s.id}|${w.low.t}">${SVGI.cal}Add to calendar</button><button class="btn ghost small" data-share="${s.id}|${w.low.t}">${SVGI.share}Share</button></div>
    ${nx && nx !== w && nx.low.t < w.low.t ? `<p class="note">Sooner: <button class="linkbtn" data-t="${nx.low.t}">${relDay(nx.low.t)} ${time(nx.low.t)}, ${lowTxt(nx.low)}</button> (${rateWord(nx.pscore).toLowerCase()})</p>` : ''}
    ${Math.abs(w.adj) >= .1 ? `<p class="surge">Water running ${Math.abs(w.adj).toFixed(1)} ft ${w.adj > 0 ? 'high' : 'low'}: expect ${ft(w.effH)}</p>` : ''}
    <div class="tidebox"><svg id="tcurve" role="img" aria-label="Tide around this low"></svg>
      <label class="sr" for="tslide">Time around this low</label><input type="range" id="tslide" min="${w.low.t - 6 * HOUR}" max="${w.low.t + 6 * HOUR}" step="${5 * MIN}" value="${clamp(S.t, w.low.t - 6 * HOUR, w.low.t + 6 * HOUR)}">
      <div class="tl"><span id="tsLab">·</span><span aria-hidden="true">⟷ drag</span></div></div>
    ${out.length ? `<button class="peekcr" data-tab="cr" data-crf="out">${out.slice(0, 5).map(c => icon(CBY[c.id].g, CBY[c.id].color, 30)).join('')}<span><b>${out.length} kinds of sea life</b> seen here are uncovered at this low ›</span></button>` : ''}
    ${w.bonus ? `<p class="note"><span class="foryou">+${w.bonus.v} for you</span> ${esc(w.bonus.why.join('; '))}</p>` : ''}
    ${w.caps.map(c => `<p class="note no">${esc(c)}</p>`).join('')}</section>`;
  if (LEARN.suggestRule(s.id)) h += `<section class="sec"><div class="suggest"><p style="margin:0 0 8px">You check ${esc(s.name)} often. Want a heads-up when it gets a minus tide?</p><button class="btn small" data-mkrule="${s.id}">Make that rule</button> <button class="btn ghost small" data-norule="${s.id}">No thanks</button></div></section>`;
  const env = S.wx[s.anchor]; let cells = '';
  for (let x = w.low.t - 3 * HOUR; x <= w.low.t + 3 * HOUR; x += HOUR) { const wx = wxAt(s, x); cells += `<div class="${x >= w.a && x <= w.b ? 'inwin' : ''}">${time(x).replace(':00', '')}<b>${wx ? wx.temp + '°' : '·'}</b>${wx ? wx.wind + ' mph<br>' + (wx.qpf ? wx.qpf.toFixed(1) + ' mm' : wx.pop + '%') : 'no data'}</div>`; }
  const sun = sunTimes(w.low.t, s.lat, s.lon), mo = moon(w.low.t);
  const cl = w.clarity;
  h += `<section class="sec"><h3>Weather ${env?.status === 'live' ? badge(env, 'NWS') : NWS ? `<span class="badge cached">NWS · fetched ${time(NWS.fetchedAt)}</span>` : '<span class="badge sample">sample</span>'}</h3>
    ${cl ? `<div class="clar ${cl.word.toLowerCase()}">${SVGI.drop}<span><b>${cl.word} water</b><br><small>${esc(cl.why)}${cl.r24 != null ? ` · ${Math.round(cl.r24)} mm in the last 24 h` : ''}</small></span></div>` : ''}
    ${cl?.cso ? `<p class="surge">Heavy rain before this low. Seattle's sewers can overflow after storms; King County says to stay out of the water for 48 hours after an overflow. <a href="${CONFIG.cso.url}" target="_blank" rel="noopener">Check the overflow map</a>.</p>` : ''}
    <div class="wx" tabindex="0" role="group" aria-label="Hourly weather around the low">${cells}</div>
    <ul class="facts"><li>${SVGI.sun}Sets ${time(sun.set)}</li>${mo ? `<li>${SVGI.moon}${Math.round(mo.frac * 100)}% moon</li>` : ''}${w.light === 'night' ? `<li>${SVGI.hand}Headlamp + buddy</li>` : ''}</ul></section>`;
  if (lvl === 'expert') {
    const sta = DATA.tide.stations[s.station], rate1 = (levelAt(s.station, w.low.t + HOUR) - w.low.h).toFixed(2), zrows = Object.entries(ZONES).map(([k, z]) => `<tr><td>${z.label}</td><td>${ft(z.ft)}</td><td>${uncovered(s, w, z.ft)} min</td></tr>`).join('');
    h += `<section class="sec"><h3>Numbers</h3><table class="num"><thead><tr><th>Zone</th><th>Uncovers at</th><th>Time out</th></tr></thead><tbody>${zrows}</tbody></table>
      <p class="note">Rise in the first hour: ${rate1} ft. Station ${esc(sta.name)} (${sta.id}), ${s.stationKm} km away.${S.surge ? ` Gauge offset ${S.surge.resid >= 0 ? '+' : ''}${S.surge.resid.toFixed(2)} ft.` : ''}</p></section>`;
  }
  return h;
}
function infoTab(s) {
  const now = Date.now(), oNow = hoursOn(s, now), openNow = now >= oNow.open && now <= oNow.close, oT = hoursOn(s, S.t), sta = DATA.tide.stations[s.station];
  let h = `<section class="sec"><h3>Hours</h3><p style="margin:0">${openNow ? `<span class="ok">Open now</span> until ${time(oNow.close)}` : `<span class="no">Closed now</span>, opens ${now < oNow.open ? time(oNow.open) : 'tomorrow'}`}. On ${date(S.t)}: ${time(oT.open)} to ${time(oT.close)}.</p>
    <p class="note">${esc(s.hours.src)}${s.hours.verified ? ' <span class="okmark">confirmed</span>' : '<span class="vf">verify</span>'}</p></section>`;
  h += `<section class="sec"><h3>Rules</h3>${s.preserve ? `<div class="rulebox"><b>${esc(s.preserve.name)}</b><br>${esc(s.preserve.text || PRESERVE_TXT)}${s.preserve.links ? `<div class="rl">${s.preserve.links.map(([u, l]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join('')}</div>` : ''}</div>` : ''}
    ${(s.rules || []).map(r => `<div class="rulebox">${esc(r.t)}${r.v ? '<span class="vf">verify</span>' : ''}</div>`).join('')}
    <div class="rulebox">Shellfish: check the WA DOH map before harvesting anything; many central Sound beaches are closed. <a href="${CONFIG.links.doh}" target="_blank" rel="noopener">DOH map</a></div></section>`;
  const ia = typeof inatAt === 'function' ? inatAt(s.id) : null;
  if (ia) { const rank = Object.values(INAT.loc).filter(v => v.m < ia.m).length, nB = Object.keys(INAT.loc).length; h += `<section class="sec"><h3>How explored</h3><p style="margin:0">${ia.m.toLocaleString()} sea-life sightings logged within 1 km on iNaturalist, ${ia.s.length} species. ${rank < nB / 3 ? '<span class="xp">Less explored</span> than most beaches here: a good place to add records.' : rank > nB * 2 / 3 ? 'One of the most visited beaches for sea-life records.' : ''}</p></section>`; }
  h += `<section class="sec"><h3>Getting there</h3><p style="margin:0">${esc(s.access)}</p><p class="note">Shore: ${s.sub.join(', ')}. Tide station: ${esc(sta.name)}, ${s.stationKm} km away.</p></section>`;
  const ln = [[s.link, 'Official park page'], ['https://www.google.com/maps/dir/?api=1&destination=' + s.lat + ',' + s.lon, 'Directions'], [CONFIG.links.wdfwPreserves, 'WDFW marine preserves'], [CONFIG.links.noaa + s.station, `NOAA station ${s.station}`], [CONFIG.links.inat + `lat=${s.q[0]}&lng=${s.q[1]}&radius=${CONFIG.inat.radiusKm}&quality_grade=research`, 'iNaturalist sightings near here']];
  h += `<section class="sec"><h3>Links</h3><div class="links">${ln.map(([u, l]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join('')}</div></section>`;
  const posts = (S.intel?.data || []).filter(p => p.spot === s.id).sort((a, b) => b.t - a.t);
  h += `<section class="sec"><h3>Beach reports</h3>${posts.length ? posts.map(postHtml).join('') : '<p class="note">No reports for this beach yet.</p>'}</section>`;
  return h;
}
function creatureGrid(s, w, crs, out) {
  const cenv = S.cr[s.id], filt = S.crFilter || 'all';
  let list = filt === 'out' ? out : filt === 'watch' ? crs.filter(c => LEARN.isWatch(c.id)) : crs;
  const T = S.targets || [], rank = c => T.includes(c.id) ? 2 : LEARN.isWatch(c.id) ? 1 : 0;
  list = list.slice().sort((x, y) => rank(y) - rank(x));
  for (const id of T) if (CBY[id] && !list.some(c => c.id === id) && filt === 'all') list.unshift({ id, name: CBY[id].name, sci: CBY[id].sci, L: 0, n: 0 });
  const shown = S.crAll ? list : list.slice(0, 12);
  return `<section class="sec">
    <div class="seg" role="group" aria-label="Filter animals">${[['all', `All ${crs.length}`], ['out', `Out at this low ${out.length}`], ['watch', '★ Watchlist']].map(([k, l]) => `<button class="tog" aria-pressed="${filt === k}" data-crf="${k}">${l}</button>`).join('')}</div>
    <div class="cgrid">${shown.map((c, i) => { const k = CBY[c.id], z = k.zk && ZONES[k.zk], isOut = w && z && w.effH <= z.ft;
      return `<button class="ccard enter" style="--d:${i}" data-cd="${c.id}">${icon(k.g, k.color, 40)}<span class="cn">${esc(k.name)}${LEARN.isWatch(c.id) ? ' <span class="star">★</span>' : ''}${T.includes(c.id) ? ' <span class="xp">Searching</span>' : ''}</span><span class="bar"><i style="width:${Math.round(c.L * 100)}%"></i></span><span class="cm">${likeWord(c.L)}${isOut ? ' · <b class="ok">out</b>' : z ? ' · ' + z.label.toLowerCase() : ''}</span></button>`; }).join('') || '<p class="note">Nothing here yet. Try another filter.</p>'}</div>
    ${list.length > 12 && !S.crAll ? `<button class="btn ghost small" data-crall="1" style="margin-top:10px">Show all ${list.length}</button>` : ''}
    <p class="note">Bars show how often each turns up here this month. ${cenv?.status === 'live' ? badge(cenv, 'iNaturalist') : '<span class="badge sample">sample list</span>'}</p></section>`;
}
// How long the water stays below a zone's height around this low (minutes), using the surge-adjusted curve.
function uncovered(spot, w, zft) { let n = 0; for (let x = w.low.t - 4 * HOUR; x <= w.low.t + 4 * HOUR; x += 10 * MIN) if (levelAt(spot.station, x) + surgeAt(x) <= zft) n += 10; return n; }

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
  const t = clamp(S.t, t0, t1), ht = levelAt(id, t);
  if (ht != null) g += `<path d="M${X(t).toFixed(1)} ${m.t}V${H - m.b}" stroke="#e8801f" stroke-width="2"/><circle cx="${X(t).toFixed(1)}" cy="${Y(ht).toFixed(1)}" r="5.5" fill="#e8801f" stroke="#fff" stroke-width="2"/>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = g;
  svg.setAttribute('aria-label', `Predicted tide at ${DATA.tide.stations[id].name} from ${date(t0)} ${time(t0)} to ${date(t1)} ${time(t1)}. At the selected time: ${ht != null ? ft(ht) : 'no data'}.`);
}
function updateTideBox() {
  const v = top(); if (v.v !== 'spot' || S.tab !== 'plan') return; const s = SPOT[v.id], w = spotW(v.id), svg = $('tcurve'); if (!w || !svg) return;
  drawCurve(svg, s.station, w.low.t - 6 * HOUR, w.low.t + 6 * HOUR);
  const sl = $('tslide'); if (sl && document.activeElement !== sl) sl.value = clamp(S.t, +sl.min, +sl.max);
  const h = levelAt(s.station, S.t) + surgeAt(S.t), z = Object.entries(ZONES).filter(([, z]) => h <= z.ft).map(([, z]) => z.label.toLowerCase());
  $('tsLab').innerHTML = `<b>${time(S.t)}</b> · ${ft(h)} · ${z.length ? z.at(-1) + ' uncovered' : 'shore covered'}`;
}

// ---------- Creature ----------
function viewCreature(v) {
  const k = CBY[v.id]; if (!k) return vhead('Not found');
  return vhead(esc(k.name), v.spot ? esc(SPOT[v.spot].name) : 'Field guide', `<button class="ib" data-watch="${v.id}" aria-pressed="${LEARN.isWatch(v.id)}" aria-label="${LEARN.isWatch(v.id) ? 'Remove from watchlist' : 'Add to watchlist'}">${LEARN.isWatch(v.id) ? '★' : '☆'}</button>`) + `<div data-peek></div>` + creatureDetail(v.id, v.spot || bestSpotFor(v.id), !v.spot);
}
function creatureDetail(id, spotId, global) {
  const k = CBY[id]; if (!k) return '';
  const s = SPOT[spotId], w = s && spotW(s.id), here = s && crFor(s.id).find(c => c.id === id);
  const photo = Object.values(S.cr).map(e => e.data.find(c => c.id === id)?.photo).find(Boolean), usePhoto = photo && S.photo;
  const pic = usePhoto ? `<img src="${esc(photo.url)}" alt="${esc(k.name)}" loading="lazy">` : ART.plate(k.ext ? 'generic' : id, `Illustration of ${esc(k.name)}`);
  const z = k.zk && ZONES[k.zk], mins = z && w ? uncovered(s, w, z.ft) : 0;
  let zone = '';
  if (z) {
    const X = h => ((12 - h) / 16 * 100).toFixed(1) + '%', bands = [['high', 12, 8, '#cfc3a6'], ['mid', 8, 4, '#d9913c'], ['low', 4, 1, '#6f8a3a'], ['lowest', 1, -1, '#3f7f6a'], ['extreme', -1, -4, '#e2557f']];
    zone = `<div class="zbar" aria-hidden="true">${bands.map(([b, a, c, col]) => `<i style="left:${X(a)};width:${((a - c) / 16 * 100).toFixed(1)}%;background:${col};${b === k.zk ? 'outline:3px solid var(--ink);outline-offset:-3px' : 'opacity:.45'}"></i>`).join('')}${w ? `<span class="zlow" style="left:${X(Math.max(-4, w.effH))}"></span>` : ''}</div><div class="zlab"><span>high tide</span><span>${esc(z.label)}: out at ${ft(z.ft)} or lower</span><span>lowest</span></div>
      ${w && !global ? `<p style="font-size:15px">${w.effH <= z.ft ? `<b class="ok">Out at this low.</b> The ${lowTxt(w.low)} low on ${date(w.low.t)} uncovers its zone for about ${mins} minutes.` : `<b class="no">Probably underwater at this low.</b> The ${lowTxt(w.low)} low on ${date(w.low.t)} doesn't reach ${ft(z.ft)}.`}</p>` : ''}`;
  }
  const where = CONFIG.regionalOnly.includes(k.sci) ? '<p class="note">Shown regionally only, to protect a species in steep decline. Any sighting is worth reporting.</p>' : `<h3 class="h3" style="margin-top:14px">Most often at</h3><ul class="list">${CONFIG.spots.map(sp => [sp, crFor(sp.id).find(c => c.id === id)?.L || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([sp, L]) => `<li><button class="row" data-spot="${sp.id}"><span><span class="t1">${esc(sp.name)}</span><br><span class="t2">${likeWord(L)}</span></span><span class="chev">›</span></button></li>`).join('')}</ul>`;
  return `<div class="cdet"><div class="platebox">${pic}</div>
    ${photo ? `<div class="chipsrow" role="group" aria-label="Picture"><button class="tog" aria-pressed="${!usePhoto}" data-photo="0">Illustration</button><button class="tog" aria-pressed="${!!usePhoto}" data-photo="1">Photo</button></div>${usePhoto ? `<p class="credit">Photo: ${esc(photo.by)}${/\(cc|public domain|no rights/i.test(photo.by || '') ? '' : ' · ' + esc((photo.lic || 'license unknown').toUpperCase())} · via iNaturalist</p>` : ''}` : `<p class="credit">Original illustration.${DATA.hosted ? '' : ' Real photos appear when the page runs live.'}</p>`}
    <p class="kicker" style="margin-top:8px"><i>${esc(k.sci)}</i>${here ? ` · ${likeWord(here.L).toLowerCase()} at ${esc(s.name)}` : ''}</p>
    ${!CONFIG.regionalOnly.includes(k.sci) ? `<button class="btn small" data-hunt="${id}" style="margin:6px 0 4px">${SVGI.compass} Find the best beach for it</button>` : ''}
    ${zone}<p><b>How to spot it.</b> ${esc(k.tips)}</p><p class="ok" style="font-weight:400"><b>Look, don't take.</b> ${esc(k.note)}</p>
    ${where}<p><a href="https://www.inaturalist.org/taxa/search?q=${encodeURIComponent(k.sci)}" target="_blank" rel="noopener">See it on iNaturalist</a></p></div>`;
}
const bestSpotFor = id => CONFIG.spots.map(s => [s.id, crFor(s.id).find(c => c.id === id)?.L || 0]).sort((a, b) => b[1] - a[1])[0][0];
function postHtml(p) {
  return `<div class="post"><div class="who"><span class="badge sample">SAMPLE</span> ${ago(p.t)} · ${esc(SPOT[p.spot].name)} · ${esc(p.cond)} · <span class="sent ${p.sent > 0 ? 'pos' : p.sent < 0 ? 'neg' : ''}">${p.sent > 0 ? 'positive' : p.sent < 0 ? 'negative' : 'neutral'}</span></div>${esc(p.text)}<div class="who">Mentions: ${p.cr.map(c => esc(CBY[c].name)).join(', ')}</div></div>`;
}

// ---------- Pages ----------
const PAGES = { first: 'Tide pooling basics', guide: 'Field guide', tide: 'Tide chart', alerts: 'Alerts', gems: 'Hidden gems', intel: 'Beach reports', code: 'Beach code', learn: 'Your experience', sources: 'Data and sources' };
function pageKey(p, d, all) {
  const k = { guide: [S.species, LEARN.P.watch.join(), Object.values(S.cr).filter(e => e.status === 'live').length], tide: [S.surge?.resid, S.tides?.status, S.obs?.data.rows.length], alerts: [S.alerts.length, S.wins.length && S.wins[0].pscore, wxKey()], gems: [S.showGems], intel: [S.moreIntel, S.intel?.data.length], code: [], learn: [JSON.stringify(LEARN.P.fav), LEARN.P.watch.join(), LEARN.P.on, LEARN.P.detail, LEARN.level(), Object.keys(LEARN.P.spots).length, Object.keys(LEARN.P.cr).length], sources: [S.tides?.status, S.obs?.status, wxKey(), S.tilesStatus, Object.values(S.cr).filter(e => e.status === 'live').length, (all || d.has('src')) ? Math.floor(Date.now() / 60000) : 0] }[p] || [];
  return ['page', p, ...k].join('|');
}
function viewPage(p) {
  let b = '';
  if (p === 'first') b = pageFirst();
  else if (p === 'guide') b = pageGuide();
  else if (p === 'tide') b = pageTide();
  else if (p === 'alerts') b = pageAlerts();
  else if (p === 'gems') b = pageGems();
  else if (p === 'intel') { const ps = (S.intel?.data || []).slice().sort((a, b) => b.t - a.t); b = `<section class="sec"><p class="note" style="margin-top:0">Phase 1 posts are generated samples, not real people.</p>${ps.slice(0, S.moreIntel ? 99 : 8).map(postHtml).join('')}${ps.length > 8 && !S.moreIntel ? `<button class="btn ghost small" data-moreintel="1" style="margin-top:8px">Show all ${ps.length}</button>` : ''}</section>`; }
  else if (p === 'code') b = pageCode();
  else if (p === 'learn') b = pageLearn();
  else if (p === 'sources') b = pageSources();
  return vhead(PAGES[p]) + `<div data-peek></div>` + b;
}
const FEATURED = ['ochre', 'plumose', 'aggregating', 'purplecrab', 'redrock', 'moonsnail', 'hermissenda', 'sealemon', 'gumboot', 'linedchiton', 'cucumber', 'urchin', 'mottled', 'leather', 'blood', 'painted', 'kelpcrab', 'hermit', 'sculpin', 'gunnel', 'eelgrass', 'octopus', 'sunflower'];
function guideGrid() {
  const P = LEARN.P, rank = id => (LEARN.isWatch(id) ? 1000 : 0) + (P.on ? (P.cr[id]?.n || 0) : 0);
  const order = FEATURED.slice().sort((a, b) => rank(b) - rank(a) || FEATURED.indexOf(a) - FEATURED.indexOf(b));
  return `<div class="cgrid">${order.map((id, i) => { const k = CBY[id]; return `<button class="ccard enter" style="--d:${i}" data-guide="${id}">${icon(k.g, k.color, 40)}<span class="cn">${esc(k.name)}${LEARN.isWatch(id) ? ' <span class="star">★</span>' : ''}</span><span class="cm">${esc(k.zone || '')}</span></button>`; }).join('')}</div>`;
}
function pageGuide() {
  return `<section class="sec"><p class="note" style="margin-top:0">Tap an animal to see its field-guide card and the beaches where it turns up most; the map highlights them.</p>${guideGrid()}</section>`;
}
function pageFirst() {
  const tips = [['Go at low tide', 'The lower the tide, the more you see. Minus tides, below 0 ft, are best.'],
    ['Know the season', 'From March to early September the low tides come in daylight, and June and July mornings are the best of the year. From October to February they come at night.'],
    ['Arrive early', 'Get there about an hour before the low. Head back when the water starts coming in.'],
    ['Look, don\'t take', 'Step on bare rock, put rocks back the way you found them, and leave animals where they are.'],
    ['Dress for it', 'Shoes that grip and warm layers. At night, bring a headlamp and a friend. Watch for big wakes from passing ferries and ships.']];
  return `<section class="sec"><ol class="tips">${tips.map(([b, t], i) => `<li class="enter" style="--d:${i}"><span><b>${b}</b>${t}</span></li>`).join('')}</ol>
    <div class="acts" style="margin-top:16px"><button class="btn" data-go="when">When should I go?</button><button class="btn ghost" data-go="map">Show me the map</button></div>
    <p class="note"><button class="linkbtn" data-page="code">Read the beach code</button></p></section>`;
}
function pageTide() {
  const last = S.obs?.data.rows.at(-1), sg = S.surge;
  return `<section class="sec"><div class="count" id="cd2">·</div>
    <div class="tidebox clock" style="margin-top:12px"><svg id="ccurve" role="img" aria-label="Predicted tide for 48 hours"></svg></div>
    <p class="note">${last && sg ? `Seattle gauge read ${last[1].toFixed(1)} ft at ${time(last[0])}, <b>${sg.resid >= 0 ? '+' : '−'}${Math.abs(sg.resid).toFixed(1)} ft</b> against the NOAA table.${sg.active ? ' The dashed gold line shows predictions adjusted for that over the next day.' : ''}` : ''} White dots are gauge readings. Shaded hours are dark.</p>
    <p class="note">${badge(S.tides, S.tides.status === 'cached' ? 'NOAA tables' : 'NOAA')} ${badge(S.obs, 'gauge')}</p></section>`;
}
function matchRule(r) {
  const now = Date.now();
  return upcoming().filter(w => (r.spot === 'any' || w.spot.id === r.spot) && w.effH <= r.ht && w.low.t <= now + r.days * DAY && (!r.day || w.light === 'day') && w.openFrac > 0 && (() => { const x = wxAt(w.spot, w.low.t); return !x || x.wind < r.wind; })());
}
function pageAlerts() {
  return `<section class="sec"><form class="form" id="alForm">
    <label>Beach<select id="alSpot"><option value="any">Any beach</option>${CONFIG.spots.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
    <label>Low at or below (ft)<input id="alHt" type="number" step="0.1" value="-1.0"></label>
    <label>Wind under (mph)<input id="alWind" type="number" step="1" value="10"></label>
    <label>Look ahead<select id="alDays"><option value="7">7 days</option><option value="14" selected>14 days</option></select></label>
    <label class="chk"><input id="alDay" type="checkbox" checked> Daylight only</label>
    <button class="btn" type="submit" style="grid-column:1/-1">Save rule</button></form>
    <div style="margin-top:12px">${S.alerts.map((r, i) => { const m = matchRule(r); return `<div class="rule"><div><b>${r.spot === 'any' ? 'Any beach' : esc(SPOT[r.spot]?.name)}</b>, low ≤ ${ft(r.ht)}, wind under ${r.wind} mph${r.day ? ', daylight' : ''}, ${r.days} days<br><span class="muted">${m.length ? `Next match: ${date(m[0].low.t)} ${time(m[0].low.t)} at ${esc(m[0].spot.name)} (${lowTxt(m[0].low)})` : 'No match yet. Checked whenever the data refreshes.'}</span></div><button class="btn ghost small" data-del="${i}" aria-label="Delete rule">Delete</button></div>`; }).join('')}</div>
    <p class="note">Rules live in this browser for now. Phase 2 moves them to a server that checks each new forecast and sends a notification.</p></section>`;
}
function pageGems() {
  const g = S.gems.data;
  return `<section class="sec"><p class="note" style="margin-top:0">Public shoreline that looks productive but gets little attention. Screened ${GEM_SCREEN.screened} sample candidates, kept ${g.length}; excluded ${GEM_SCREEN.excluded.map(([r, n]) => `${n} for ${r.toLowerCase()}`).join(', ')}.</p>
    <label class="toggle"><input type="checkbox" id="gemTog" ${S.showGems ? 'checked' : ''}> Show them on the map</label>
    ${g.map(x => `<div class="gem"><h3>${esc(x.name)} ${rate(x.score)}</h3><span class="warn">Unverified: confirm access before you go</span><ul>${x.why.slice(0, 3).map(w => `<li>${esc(w)}</li>`).join('')}</ul><button class="btn ghost small" data-gem="${x.id}">Show on map</button></div>`).join('')}</section>`;
}
function pageCode() {
  return `<section class="sec"><ul class="code">
    <li><b>Watch the turn</b>Face the water and leave the low rocks before the tide turns.</li>
    <li><b>Bare rock only</b>Step on bare rock or sand, never on animals, eelgrass or seaweed.</li>
    <li><b>Rocks go back</b>Turn rocks slowly and set them back the same way up.</li>
    <li><b>No buckets</b>Animals stay in their pool. Photos travel better than crabs.</li>
    <li><b>Preserves are no-take</b>Nothing leaves a marine preserve except finfish caught legally on hook and line.</li>
    <li><b>Night lows</b>Headlamp plus a red light for looking, a buddy, and the water always in sight.</li></ul></section>`;
}
function pageLearn() {
  const P = LEARN.P, items = LEARN.learned(), opened = Object.values(P.spots).reduce((a, s) => a + s.n, 0), viewed = Object.values(P.cr).reduce((a, s) => a + s.n, 0);
  return `<section class="sec"><p class="note" style="margin-top:0">The page adapts to how you use it: favorite beaches and watched animals get a small labelled boost, lists reorder, and detail grows as you come back.</p>
    <label class="toggle"><input type="checkbox" id="lrOn" ${P.on ? 'checked' : ''}> Learn from how I use this page</label>
    <div class="lstats"><span><b>${P.sessions}</b> visits</span><span><b>${opened}</b> beaches opened</span><span><b>${viewed}</b> animals viewed</span></div>
    <label class="lrow">Detail level <select id="lrDetail">${[['auto', `Automatic (now ${({ new: 'simple', standard: 'standard', expert: 'expert' })[LEARN.autoLevel()]})`], ['new', 'Simple'], ['standard', 'Standard'], ['expert', 'Expert: extra numbers']].map(([v, l]) => `<option value="${v}" ${P.detail === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${items.length ? `<h3 class="h3" style="margin-top:14px">What it has picked up</h3><ul class="learned">${items.map(x => `<li><span>${esc(x.text)}</span><button class="btn ghost small" data-forget="${x.k}">Undo</button></li>`).join('')}</ul>` : ''}
    ${P.fav.length ? `<h3 class="h3" style="margin-top:14px">Favorite beaches</h3><div class="pills">${P.fav.filter(id => SPOT[id]).map(id => `<button class="pillx" data-unfav="${id}">${esc(SPOT[id].name)} ×</button>`).join('')}</div>` : ''}
    ${P.watch.length ? `<h3 class="h3" style="margin-top:14px">Watchlist</h3><div class="pills">${P.watch.filter(id => CBY[id]).map(id => `<button class="pillx" data-watch="${id}">${icon(CBY[id].g, CBY[id].color, 20)} ${esc(CBY[id].name)} ×</button>`).join('')}</div>` : ''}
    ${!items.length && !P.fav.length && !P.watch.length ? '<p class="note">Nothing learned yet. Open a few beaches and animals, or star a favorite.</p>' : ''}
    <p class="note">Stays in this browser only. Boosts are capped at +${CONFIG.personal.maxBonus} and always labelled; safety, hours and rules never change.</p>
    <button class="btn ghost small" data-reset="1">Reset what it learned</button></section>`;
}
function pageSources() {
  const tiles = { live: 'OpenFreeMap vector tiles (live)', embedded: 'Embedded OpenStreetMap layers (no outside tiles needed)', svg: 'SVG coastline fallback', checking: 'Checking tiles' }[S.tilesStatus] || 'Starting';
  const rows = [
    ['Tides', S.tides, S.tides?.note || 'Hilo predictions per station, MLLW, local time.'],
    ['Observed water level', S.obs, 'Seattle 9447130, every 6 minutes when live. The gap between gauge and table adjusts lows over the next day.'],
    ['Weather', NWS && S.wx.central?.status !== 'live' ? { status: 'cached', source: 'National Weather Service forecast grids, one per beach', fetchedAt: NWS.fetchedAt, sourceUrl: 'https://www.weather.gov/sew/' } : S.wx.central, 'Hourly temperature, wind, gusts, rain chance and rain amounts from each beach\'s NWS forecast grid, plus alerts for the shore. Past rain comes from the nearest airport gauge (Boeing Field, Sea-Tac, Paine Field or Tacoma Narrows). ' + (DATA.hosted ? 'Refreshed every hour.' : 'Inside the Claude viewer this is a snapshot; hosted on its own site the page fetches live.')],
    ['Water clarity', { status: 'computed', source: 'Rule of thumb from rain and wind', fetchedAt: Date.now() }, 'Rain in the 48 hours before a low (runoff clouds the shallows), rain during it, and wind ripples. Not a measurement.'],
    ['Light', S.src.light, 'Sunrise, sunset, twilight and moon phase, computed in the browser.'],
    ['Animals', Object.values(S.cr).find(e => e.status === 'live') || (INAT ? { status: 'cached', source: 'iNaturalist research-grade sightings within 1 km', fetchedAt: INAT.fetchedAt, sourceUrl: 'https://www.inaturalist.org' } : { status: 'sample', source: 'Sample creature list', fetchedAt: Date.now() }), `Species counts for all years and for November to February, ${INAT ? INAT.species.length + ' species across ' + Object.keys(INAT.loc).length + ' places' : ''}. Threatened species are left out and coordinates are never read. Records include divers'.`],
    ['Rules and closures', S.src.rules, 'WAC 220-305-080 preserves, Seattle Parks marine reserve rule, city and State Parks pages, DOH shellfish map.'],
    ['Park hours', S.src.hours, 'Per beach, linked to each official page. Unconfirmed hours carry a verify flag.'],
    ['Beach reports', S.intel, 'Sample posts in this prototype. They are shown for context only and do not feed any score.'],
    ['Hidden gems', S.gems, 'Sample candidates. Later: ShoreZone, Coastal Atlas access, park boundaries.'],
    ['Map', { status: S.tilesStatus === 'live' ? 'live' : 'static', source: tiles, fetchedAt: DATA.checkedAt }, (DATA.mapNote || 'Coastline: GSHHG (Wessel and Smith, NOAA).') + ' Shore bands are approximate.']
  ];
  return `<section class="sec"><ul class="srcs">${rows.map(([n, e, note]) => `<li><b>${n}</b><span>${badge(e)}${e?.sourceUrl ? ` <a href="${esc(e.sourceUrl)}" target="_blank" rel="noopener">source</a>` : ''}</span><span class="muted">${esc(note)}${e?.error ? ` Live attempt: ${esc(e.error)}.` : ''}</span></li>`).join('')}</ul>
    <p class="note">Not for navigation. Tides are predictions; wind and pressure can push real water a foot or more off the table.</p></section>`;
}

// ---------- Small live bits ----------
function updateCountdown() {
  const el = $('cd'), el2 = $('cd2'); if (!S.tides) return; const now = Date.now();
  const fmt = ms => { const d = Math.floor(ms / DAY), h = Math.floor(ms % DAY / HOUR), m = Math.floor(ms % HOUR / MIN); return ms <= 0 ? 'now' : d ? `in ${d}d ${h}h` : h ? `in ${h}h ${m}m` : `in ${m} min`; };
  if (el && S.vw) el.textContent = S.vw.low.t > now ? fmt(S.vw.low.t - now) : 'happening now';
  document.querySelectorAll('.cdn[data-t]').forEach(c => { const t = +c.dataset.t; c.textContent = t > now ? fmt(t - now) : 'happening now'; });
  if (el2) { const lowE = S.tides.data.stations['9447130'].ex.find(e => e.type === 'L' && e.t > now); el2.innerHTML = lowE ? `Next low ${lowTxt(lowE)}, ${fmt(lowE.t - now)}<small>${relDay(lowE.t)} at ${time(lowE.t)}, Seattle</small>` : '·'; }
}
function renderHuntChip() {
  const k = $('mapKey'), on = !!S.targets?.length; if (!k) return;
  k.innerHTML = on ? `<span><b>${esc(S.targets.map(id => CBY[id]?.name).join(', '))}</b></span><span><i class="kd great"></i>High</span><span><i class="kd good"></i>Some</span><span><i class="kd poor"></i>Low</span><span><i class="kd closed"></i>Closed</span><button class="kx" data-cleanhunt="1" aria-label="Stop the animal search">×</button>` : '<span><i class="kd great"></i>Great</span><span><i class="kd good"></i>Good</span><span><i class="kd poor"></i>Not low enough</span><span><i class="kd closed"></i>Closed</span>';
}
function mapTimeText(h) { renderHuntChip();
  const near = (S.tides?.data.stations[S.sel ? SPOT[S.sel].station : '9447130'].ex || []).some(e => e.type === 'L' && Math.abs(e.t - S.t) < 25 * MIN);
  $('mapTime').innerHTML = `<b>${isNow(S.t) ? 'Now' : `${date(S.t).split(', ')[0]} ${time(S.t)}${near ? ' low' : ''}`}</b> <span class="${h < 0 ? 'mneg' : ''}">${ft(h)}</span>`;
}
// Play the tide: three hours either side of the low on screen, then back to the low.
let playing = 0;
function playTide() {
  const b = $('mapPlay'); if (playing) { cancelAnimationFrame(playing); playing = 0; b.setAttribute('aria-pressed', 'false'); return; }
  const ex = (S.tides.data.stations[S.sel ? SPOT[S.sel].station : '9447130'].ex || []).filter(e => e.type === 'L').sort((a, b) => Math.abs(a.t - S.t) - Math.abs(b.t - S.t))[0]; if (!ex) return;
  const t0 = ex.t - 3 * HOUR, span = 6 * HOUR, dur = reduced ? 1 : 5000, st = performance.now(); b.setAttribute('aria-pressed', 'true');
  const step = now => { const k = Math.min(1, (now - st) / dur); setT(k < 1 ? t0 + span * k : ex.t); if (k < 1) playing = requestAnimationFrame(step); else { playing = 0; b.setAttribute('aria-pressed', 'false'); } };
  playing = requestAnimationFrame(step);
}
function renderPill() {
  const liveN = [S.tides, S.obs, ...Object.values(S.wx)].filter(e => e?.status === 'live').length, sample = Object.values(S.wx).some(e => e.status === 'sample');
  const hostedFresh = DATA.hosted && NWS && Date.now() - NWS.fetchedAt < 3 * HOUR; // the hosted site refreshes every hour
  $('srcDot').className = 'dot ' + (liveN || hostedFresh ? '' : S.tides?.status === 'sample' ? 'sample' : 'cached');
  $('srcSum').textContent = !S.tides ? 'Loading' : DATA.hosted && NWS ? `Updated ${time(NWS.fetchedAt)}` : liveN ? `${liveN} live` : NWS ? `Forecast ${time(NWS.fetchedAt)}` : sample ? 'Partly sample' : 'Tide tables';
}
function renderNight() {
  const v = top(), w = v.v === 'spot' ? spotW(v.id) : v.v === 'home' ? S.vw : null;
  const night = v.v === 'spot' && !!w && w.light === 'night', root = document.documentElement; // night styling only while planning a night visit
  if ((root.dataset.mode === 'night') !== night) { if (night) root.dataset.mode = 'night'; else delete root.dataset.mode; if (map?.isStyleLoaded()) { const css = getComputedStyle(root); map.setPaintProperty('sea', 'background-color', css.getPropertyValue('--sea').trim());  if (typeof applyMapTheme === 'function') applyMapTheme(night); } }
}

// ---------- Timeline (desktop) ----------
const maxMin = CONFIG.horizonDays * 1440;
function setT(t, { fly } = {}) { S.t = clamp(t, base, base + maxMin * MIN); $('scrubR').value = Math.round((S.t - base) / MIN); render('t'); if (fly && S.sel) flyTo(SPOT[S.sel]); }
function renderScrubLabel() {
  const h = levelAt(S.sel ? SPOT[S.sel].station : '9447130', S.t);
  $('scrubT').textContent = `${isNow(S.t) ? 'Now · ' : ''}${date(S.t)}, ${time(S.t)}${h != null ? ' · ' + ft(h) : ''}`;
  $('scrubR').setAttribute('aria-valuetext', $('scrubT').textContent);
}
function buildTicks() {
  let html = ''; const pos = t => ((t - base) / MIN / maxMin * 100).toFixed(2) + '%';
  for (let d = 1; d <= CONFIG.horizonDays; d++) { const [y, mo, dd] = ymd(base + d * DAY); const t = laDate(y, mo, dd); if (t > base && t < base + maxMin * MIN && d % 2 === 1) html += `<span style="left:${pos(t)}">${date(t).split(',')[0]} ${dd}</span>`; }
  for (const e of S.tides.data.stations['9447130'].ex) if (e.type === 'L' && e.h < 0 && e.t > base && e.t < base + maxMin * MIN) html += `<i style="left:${pos(e.t)}" title="${ft(e.h)}"></i>`;
  $('ticks').innerHTML = html;
}
function jumpNextGreat() {
  const from = S.t + 30 * MIN, c = filtered(S.wins).filter(w => w.low.t > from && w.openFrac > 0);
  const w = c.find(w => w.pscore >= CONFIG.thresholds.great) || c.sort((a, b) => b.pscore - a.pscore)[0]; if (!w) return;
  const best = S.wins.filter(x => Math.abs(x.low.t - w.low.t) < 3 * HOUR).sort((a, b) => b.pscore - a.pscore)[0];
  LEARN.track('pick', best.light === 'day' ? 'day' : 'night'); setT(best.low.t); selectSpot(best.spot.id);
}

// ---------- Dialogs ----------
const SITE_URL = () => /^https?:$/.test(location.protocol) && !/test\.local|claudeusercontent/.test(location.host) ? location.origin + location.pathname : 'https://findatidepool.com/';
function lowPlan(id, t) { const s = SPOT[id], w = (S.wins || []).find(x => x.spot.id === id && x.low.t === t) || spotW(id); return { s, w }; }
function icsTime(t) { return new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
function calendarDlg(id, t) {
  const { s, w } = lowPlan(id, t); if (!w) return;
  const url = SITE_URL() + '#' + id + '@' + w.low.t, a = w.a, b = Math.max(w.b, w.low.t + 30 * MIN);
  const title = `Tide pooling at ${s.name}`, place = `${s.name}, ${s.area}`;
  const details = `Low tide ${lowTxt(w.low)} at ${time(w.low.t)}. Arrive by ${time(w.a)} and head back as the water comes in.${w.light === 'night' ? ' Bring a headlamp.' : ''} Wear shoes that grip. ${url}`;
  const esc2 = x => x.replace(/([,;\\])/g, '\\$1');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Find a Tide Pool//EN', 'BEGIN:VEVENT', `UID:${id}-${w.low.t}@findatidepool.com`, `DTSTAMP:${icsTime(Date.now())}`, `DTSTART:${icsTime(a)}`, `DTEND:${icsTime(b)}`,
    `SUMMARY:${esc2(title)}`, `LOCATION:${esc2(place)}`, `GEO:${s.lat};${s.lon}`, `DESCRIPTION:${esc2(details)}`, `URL:${url}`, 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', `DESCRIPTION:${esc2(title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const g = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + icsTime(a) + '/' + icsTime(b) + '&location=' + encodeURIComponent(place) + '&details=' + encodeURIComponent(details);
  openDlg(`<h2 id="dlgT">Add to your calendar</h2><p>${esc(s.name)}, ${date(w.low.t)}. Arrive by ${time(w.a)}; the low is at ${time(w.low.t)}.</p>
    <div class="acts" style="flex-direction:column;align-items:stretch"><a class="btn" href="${href}" download="tide-pool-${id}.ics">Apple Calendar or Outlook</a><a class="btn ghost" href="${g}" target="_blank" rel="noopener">Google Calendar</a></div>`);
}
async function shareLow(id, t) {
  const { s, w } = lowPlan(id, t); if (!w) return;
  const url = SITE_URL() + '#' + id + '@' + w.low.t;
  const text = `Tide pooling? Low tide at ${s.name}, ${date(w.low.t)} at ${time(w.low.t)} (${lowTxt(w.low)}).`;
  if (navigator.share) { try { await navigator.share({ title: 'Find a Tide Pool', text, url }); } catch { } return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('Link copied. Paste it to a friend.'); } catch { toast(url); }
}
function openDlg(html) { $('dlgBody').innerHTML = html; const d = $('dlg'); try { d.showModal(); } catch { d.setAttribute('open', ''); } }
function closeDlg() { const d = $('dlg'); if (d.close) d.close(); else d.removeAttribute('open'); }
function openBreakdown(w) {
  LEARN.track('breakdown');
  openDlg(`<p class="kicker">${esc(w.spot.name)} · ${date(w.low.t)} ${time(w.low.t)}</p><h2 id="dlgT">${rateWord(w.pscore)}: ${w.score}${w.bonus ? ` <span class="foryou">${w.pscore} for you</span>` : ''}</h2>
  <p class="note">How the score adds up. Higher is better, out of 100.</p>
  <ul class="bd">${w.parts.map(p => `<li><span>${esc(p.label)}: <b>${esc(p.val)}</b></span><span class="pts">${p.pts.toFixed(0)} / ${p.max.toFixed(0)}</span><div class="bar"><i style="width:${(p.s * 100).toFixed(0)}%"></i></div>${p.note ? `<small>${esc(p.note)}</small>` : ''}</li>`).join('')}
  ${w.bonus ? `<li><span>For you: <b>+${w.bonus.v}</b></span><span class="pts">+${w.bonus.v}</span><small>${esc(w.bonus.why.join('; '))}. Learned in this browser only; manage it under Your experience.</small></li>` : ''}</ul>
  ${w.caps.map(c => `<p class="no">${esc(c)}</p>`).join('')}`);
}
function openGem(g) {
  openDlg(`<p class="kicker">Hidden gem candidate</p><h2 id="dlgT">${esc(g.name)}</h2><p><span class="warn">Unverified: confirm access before you go</span> <span class="badge sample">SAMPLE</span></p>
  <p style="font-family:Sora,sans-serif;font-weight:700;font-size:24px;margin:8px 0">Underreported ${g.score}</p><ul>${g.why.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  <p class="note">Rules applied: public access confirmed, no private tidelands or crossing private land, no sensitive-species locations. Check posted preserve rules; look, don't take.</p>`);
}

// ---------- First-visit guide: four short steps with a spotlight ----------
const TOUR = [
  { t: () => { const id = pick()?.spot.id, el = id && markers[id]?.el; const ok = el && el.style.visibility !== 'hidden' && (() => { const r = el.getBoundingClientRect(), p = $('panel').getBoundingClientRect(); return r.top > 60 && r.bottom < (wide() ? innerHeight : p.top) && r.left > (wide() ? p.right : 0); })(); return ok ? el : document.querySelector('.mk.clu') || $('mapKey'); }, h: 'Pins rate each beach', p: 'For the low shown at the top. Tap a pin to open a beach.', key: true, prep: () => { if (!wide()) setDetent('peek'); } },
  { t: () => $('mapTime'), h: 'Pick another low', p: 'Tap here to plan a different day.' },
  { t: () => $('mapPlay'), h: 'Watch the tide go out', p: 'Play shows the shore uncovering around the low.' }
];
function startTour(manual) {
  if (top().v !== 'home') { S.fromStart = false; goHome(); } if (!wide()) setDetent('peek'); endTour(true);
  const o = document.createElement('div'); o.id = 'tour'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'tourH');
  o.innerHTML = '<div class="spot"></div><div class="tip"></div>'; document.body.appendChild(o);
  o.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tn) { S.tourI++; S.tourI < TOUR.length ? tourStep() : endTour(); } else if (b.dataset.tx) endTour(); });
  o.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); endTour(); } if (e.key === 'Tab') { const f = [...o.querySelectorAll('button')]; if (!f.length) return; const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } });
  S.tourI = 0; tourStep();
}
function tourStep() {
  const st = TOUR[S.tourI]; st.prep?.(); const o = $('tour'); if (!o) return;
  o.querySelector('.tip').innerHTML = `<h2 id="tourH">${st.h}</h2>${st.key ? `<div class="tk">${['great', 'good', 'poor', 'closed'].map(k => `<span><i class="kd ${k}"></i>${PINWORD[k]}</span>`).join('')}</div>` : ''}<p>${st.p}</p><div class="row2"><span class="dots">${TOUR.map((_, i) => `<i class="${i === S.tourI ? 'on' : ''}"></i>`).join('')}</span><button class="btn ghost small" data-tx="1">Skip</button><button class="btn small" data-tn="1">${S.tourI === TOUR.length - 1 ? 'Done' : 'Next'}</button></div>`;
  setTimeout(tourPlace, reduced ? 30 : 420);
}
function tourPlace() {
  const o = $('tour'); if (!o) return; const st = TOUR[S.tourI], el = st.t(), pad = 8;
  const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2 - 60, top: innerHeight / 2 - 30, width: 120, height: 60, right: innerWidth / 2 + 60, bottom: innerHeight / 2 + 30 };
  const sp = o.querySelector('.spot'); Object.assign(sp.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
  const tip = o.querySelector('.tip'), th = tip.offsetHeight || 170, tw = tip.offsetWidth || 300;
  const below = r.bottom + pad + 12 + th < innerHeight, top = below ? r.bottom + pad + 12 : Math.max(10, r.top - pad - 12 - th);
  Object.assign(tip.style, { top: top + 'px', left: clamp(r.left + r.width / 2 - tw / 2, 12, innerWidth - tw - 12) + 'px' });
  tip.querySelector('[data-tn]')?.focus({ preventScroll: true });
}
function endTour(silent) { const o = $('tour'); if (o) o.remove(); if (!silent) { LEARN.dismiss('tour'); $('pv').scrollTo({ top: 0 }); if (!wide()) setDetent('peek'); } }
addEventListener('resize', () => { if ($('tour')) tourPlace(); });

// ---------- Events ----------
function bindUI() {
  bindSheet();
  $('scrubR').addEventListener('input', e => setT(base + +e.target.value * MIN));
  $('scNow').addEventListener('click', () => setT(Date.now()));
  $('mapPlay').addEventListener('click', playTide);
  $('mapTime').addEventListener('click', () => { S.showDays = true; if (top().v !== 'when') { S.fromStart = false; go({ v: 'when' }); } else { S.viewKey = null; render('panel'); } if (!wide()) setDetent('full'); setTimeout(() => { const d = $('dT'); if (d) $('pv').scrollTo({ top: d.offsetTop - 8, behavior: reduced ? 'auto' : 'smooth' }); d && $('pv').querySelector('.day[aria-pressed=true], .day')?.focus({ preventScroll: true }); }, 80); });
  $('scJump').addEventListener('click', jumpNextGreat);
  let play = 0; $('scPlay').addEventListener('click', e => {
    if (play) { clearInterval(play); play = 0; e.target.textContent = 'Play'; e.target.setAttribute('aria-pressed', 'false'); return; }
    e.target.textContent = 'Pause'; e.target.setAttribute('aria-pressed', 'true');
    play = setInterval(() => { if (S.t >= base + maxMin * MIN) { $('scPlay').click(); return; } setT(S.t + (reduced ? 60 : 20) * MIN); }, reduced ? 600 : 140);
  });
  $('dlgClose').addEventListener('click', closeDlg);
  $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) closeDlg(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dlg').open && $('start').hidden && top().v !== 'home') back(); });
  $('srcBtn').addEventListener('click', () => go({ v: 'page', p: 'sources' }));
  $('homeBtn').addEventListener('click', showStart);
  $('start').addEventListener('click', e => { const b = e.target.closest('[data-start]'); if (b) leaveStart(b.dataset.start); });
  $('lyFit').addEventListener('click', () => fitAll());
  $('legendBtn').addEventListener('click', e => { const l = $('mapLegend'); l.hidden = !l.hidden; e.currentTarget.setAttribute('aria-expanded', !l.hidden); });
  document.addEventListener('input', e => { if (e.target.id === 'tslide') setT(+e.target.value); if (e.target.id === 'fq') suggest(e.target.value); });
  document.addEventListener('keydown', e => { if (e.target.id === 'fq' && e.key === 'Enter') { const b = $('fsug')?.querySelector('button[data-hunt]'); if (b) b.click(); } if (e.target.id === 'fq' && e.key === 'ArrowDown') { $('fsug')?.querySelector('button')?.focus(); e.preventDefault(); } });
  let drag = null; // drag across the tide curve to move through time
  document.addEventListener('pointerdown', e => { const svg = e.target.closest('#tcurve'); if (!svg) return; const sl = $('tslide'); drag = { svg, sl }; svg.setPointerCapture?.(e.pointerId); moveCurve(e); });
  document.addEventListener('pointermove', e => { if (drag) moveCurve(e); });
  document.addEventListener('pointerup', () => { drag = null; });
  function moveCurve(e) { const r = drag.svg.getBoundingClientRect(), k = clamp((e.clientX - r.left - 26 * r.width / (drag.svg.viewBox.baseVal.width || r.width)) / (r.width * (1 - 32 / (drag.svg.viewBox.baseVal.width || r.width)))); setT(+drag.sl.min + k * (+drag.sl.max - +drag.sl.min)); }
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.closest('.mk') || b.closest('#start')) return; const d = b.dataset;
    if (d.open) { const [id, t] = d.open.split('|'); setT(+t); selectSpot(id); }
    else if (d.showmap) { const [id, t] = d.showmap.split('|'); LEARN.track('pick', (S.vw && S.vw.light === 'day') ? 'day' : 'night'); setT(+t); S.sel = id; render('map'); if (!wide()) setDetent('peek'); flyTo(SPOT[id]); }
    else if (d.bd) { const [id, t] = d.bd.split('|'); const w = S.wins.find(x => x.spot.id === id && x.low.t === +t); if (w) openBreakdown(w); }
    else if (d.day != null && b.classList.contains('day') || d.day != null && b.classList.contains('row') || d.day === '') {
      S.day = d.day && S.day !== d.day ? d.day : (b.classList.contains('row') ? d.day : null); S.dayAll = false;
      if (S.day) { const g = groupsOf(filtered(upcoming())).filter(g => g.key === S.day).sort((a, b) => b.best.pscore - a.best.pscore)[0]; if (g) { setT(g.best.low.t); S.sel = null; } }
      render('panel'); if (!wide() && SHEET.d === 'peek') setDetent('half');
      if (S.day) setTimeout(() => { const el = $('dayList'); if (el) $('pv').scrollTo({ top: el.offsetTop - 70, behavior: reduced ? 'auto' : 'smooth' }); }, 60);
    }
    else if (d.dayall) { S.dayAll = true; S.viewKey = null; render('panel'); }
    else if (b.hasAttribute('data-fday')) { S.fDay = !S.fDay; if (S.fDay) LEARN.track('filter', 'day'); render('panel', 'map'); }
    else if (b.hasAttribute('data-fopen')) { S.fOpen = !S.fOpen; if (S.fOpen) LEARN.track('filter', 'open'); render('panel', 'map'); }
    else if (d.spot) { if ($('dlg').open) closeDlg(); if (d.t) setT(+d.t); selectSpot(d.spot); }
    else if (d.hunt) { const add = top().v === 'find'; const ul = $('fsug'); if (ul) ul.hidden = true; hunt(d.hunt, add); }
    else if (d.unhunt) { S.targets = (S.targets || []).filter(x => x !== d.unhunt); if (!S.targets.length) clearHunt(); else { S.viewKey = null; render('panel', 'map'); } }
    else if (d.cleanhunt) clearHunt();
    else if (d.plan) { const [id, t] = d.plan.split('|'); setT(+t); selectSpot(id); S.tab = 'cr'; S.crFilter = 'all'; S.viewKey = null; render('panel'); }
    else if (d.page === 'tour') { startTour(true); }
    else if (d.cal) { const [id, t] = d.cal.split('|'); calendarDlg(id, +t); }
    else if (d.share) { const [id, t] = d.share.split('|'); shareLow(id, +t); }
    else if (d.go === 'map') showMap();
    else if (d.go) { S.fromStart = false; go({ v: d.go }); if (!wide()) setDetent('full'); }
    else if (d.showdays) { S.showDays = true; render('panel'); setTimeout(() => { const el = $('dT'); if (el) $('pv').scrollTo({ top: el.offsetTop - 70, behavior: reduced ? 'auto' : 'smooth' }); }, 60); }
    else if (d.page) { go({ v: 'page', p: d.page }); }
    else if (d.more) setDetent('half');
    else if (d.back) back();
    else if (d.home) goHome();
    else if (d.tab) { S.tab = d.tab; if (d.crf) S.crFilter = d.crf; render('panel'); setTimeout(() => $('tab-' + d.tab)?.focus({ preventScroll: true }), 30); }
    else if (d.crf) { S.crFilter = d.crf; render('panel'); }
    else if (d.crall) { S.crAll = true; render('panel'); }
    else if (d.cd) { const v = top(); const note = LEARN.track('creature', d.cd); if (note) toast(note); go({ v: 'creature', id: d.cd, spot: v.v === 'spot' ? v.id : v.v === 'creature' ? v.spot : null }); }
    else if (d.guide) { const note = LEARN.track('creature', d.guide); if (note) toast(note); S.species = d.guide; go({ v: 'creature', id: d.guide, spot: null }); render('map'); }
    else if (d.photo != null) { S.photo = d.photo === '1'; render('panel'); }
    else if (d.watch) { LEARN.toggleWatch(d.watch); toast(LEARN.isWatch(d.watch) ? `${CBY[d.watch].name} is on your watchlist. Beaches where it turns up get a small boost.` : `${CBY[d.watch].name} removed from your watchlist.`); buildWindows(); render('all'); }
    else if (d.fav) { LEARN.toggleFav(d.fav); toast(LEARN.isFav(d.fav) ? `${SPOT[d.fav].name} saved as a favorite. It now gets a small boost.` : 'Removed from favorites.'); buildWindows(); render('all'); }
    else if (d.t) setT(+d.t);
    else if (d.gem) { S.showGems = true; const g = S.gems.data.find(x => x.id === d.gem); render('map', 'panel'); if (!wide()) setDetent('peek'); if (map) map.flyTo({ center: [g.lon, g.lat], zoom: 13.5, duration: reduced ? 0 : 1200 }); openGem(g); }
    else if (d.del != null) { S.alerts.splice(+d.del, 1); store.set('alerts', S.alerts); render('panel'); }
    else if (d.mkrule) { S.alerts.push({ spot: d.mkrule, ht: -1, wind: 15, day: false, days: 14 }); store.set('alerts', S.alerts); LEARN.markSuggested(d.mkrule); toast('Rule saved: minus tides at or below −1.0 ft here.'); render('panel'); }
    else if (d.norule) { LEARN.markSuggested(d.norule); render('panel'); }
    else if (d.dismiss) { LEARN.dismiss(d.dismiss); render('panel'); if (!wide() && SHEET.d === 'peek') setTimeout(() => setDetent('peek'), 0); }
    else if (d.forget) { LEARN.forget(d.forget); buildWindows(); render('all'); }
    else if (d.unfav) { LEARN.toggleFav(d.unfav); buildWindows(); render('all'); }
    else if (d.reset) { LEARN.reset(); buildWindows(); render('all'); toast('Cleared. The page is back to its defaults.'); }
    else if (d.moreintel) { S.moreIntel = true; render('panel'); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'lrOn') { LEARN.setOn(e.target.checked); buildWindows(); render('all'); }
    if (e.target.id === 'lrDetail') { LEARN.setDetail(e.target.value); render('all'); }
    if (e.target.id === 'gemTog') { S.showGems = e.target.checked; render('map', 'panel'); }
  });
  document.addEventListener('submit', e => { if (e.target.id !== 'alForm') return; e.preventDefault(); S.alerts.push({ spot: $('alSpot').value, ht: +$('alHt').value, wind: +$('alWind').value, day: $('alDay').checked, days: +$('alDays').value }); store.set('alerts', S.alerts); toast('Rule saved.'); render('panel'); });
  addEventListener('hashchange', () => { const [id, t] = location.hash.slice(1).split('@'); if (SPOT[id] && (id !== S.sel || t)) { if (+t) setT(+t); selectSpot(id); } });
}

// ---------- Boot: render embedded and computed data at once, then try live sources in the background ----------
// A saved copy of an older build reloads itself, on open and when someone comes back to the tab.
function checkVersion() {
  if (!DATA.hosted || !DATA.builtAt) return;
  fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(v => {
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
  checkVersion();
  LEARN.session(); S.tab = 'plan'; S.fDay = false; S.fOpen = false;
  bindUI(); initMap(); setDetent('peek', { animate: false });
  S.src.light = { status: 'computed', source: window.SunCalc ? 'SunCalc, computed here' : 'Solar approximation, computed here', fetchedAt: Date.now() };
  S.src.hours = { status: 'static', source: 'Official park pages, linked per beach', fetchedAt: DATA.checkedAt };
  S.src.rules = rulesAdapter.fetch(); S.intel = intelAdapter.fetch(); S.gems = gemsAdapter.fetch();
  for (const k of Object.keys(CONFIG.anchors)) S.wx[k] = wxSample(k);
  S.obs = obsSnapshot();
  if (map) map.once('load', addGemMarkers); else addGemMarkers();
  S.tides = await tidesFallback(); buildWindows(); buildTicks();
  const first = pick(); if (first) setT(first.low.t); // the map opens on the best low, not on this minute
  render('all');
  requestAnimationFrame(() => { setDetent(SHEET.d, { animate: false }); if (map && !SPOT[location.hash.slice(1).split('@')[0]]) { const f = () => map.fitBounds([[-122.56, 47.24], [-122.28, 47.96]], { padding: { top: wide() ? 110 : 125, bottom: wide() ? 120 : 16, left: 20, right: 60 }, duration: 0 }); map.loaded() ? f() : map.once('load', f); } });
  const [hashId, hashT] = location.hash.slice(1).split('@'); if (SPOT[hashId]) { $('start').hidden = true; if (+hashT > Date.now() - 6 * HOUR) setT(+hashT); selectSpot(hashId); } else showStart();
  obsAdapter.fetch().then(env => { S.obs = env; buildWindows(); render('all'); });
  tidesAdapter.fetch().then(env => { if (env.status === 'live') { S.tides = env; buildWindows(); buildTicks(); render('all'); } else { S.tides.error = env.error; render('src'); } });
  for (const k of Object.keys(CONFIG.anchors)) weatherAdapter.fetch(k).then(env => { S.wx[k] = env; buildWindows(); render('all'); });
  setInterval(() => obsAdapter.fetch().then(env => { S.obs = env; buildWindows(); render('all'); }), CONFIG.refresh.observedMin * MIN);
  setInterval(() => { for (const k of Object.keys(CONFIG.anchors)) weatherAdapter.fetch(k).then(env => { S.wx[k] = env; buildWindows(); render('all'); }); }, CONFIG.refresh.weatherMin * MIN);
  setInterval(updateCountdown, 1000);
  setInterval(() => render('src'), 60000);
  setInterval(() => { buildWindows(); render('all'); }, 10 * MIN);
}
init();
}
