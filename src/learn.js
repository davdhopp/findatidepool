
// ============================ 9. LEARN (adaptive experience) ============================
// The interface adapts to how this person uses it. Everything stays in this browser (localStorage); nothing is sent anywhere.
// Signals: spots opened, creatures viewed, filters used, which windows they jump to, breakdowns opened, visits.
// Adaptations: a small, labelled "for you" bonus on Go Scores, gently tilted weights, a watchlist, reordered creatures,
// detail level, and suggestions. Every learned item is listed in the "Your experience" card, where it can be undone.
const LEARN = (() => {
  const blank = () => ({ v: 1, on: true, sessions: 0, first: Date.now(), last: 0, spots: {}, cr: {}, watch: [], auto: [], fav: [], filters: { day: 0, open: 0 }, picks: { day: 0, night: 0 },
    breakdowns: 0, detail: 'auto', locks: {}, dismissed: {}, lastSpot: null, suggested: {} });
  let P = Object.assign(blank(), store.get('profile') || {});
  const save = () => store.set('profile', P);
  const decay = t => t ? .5 ** ((Date.now() - t) / (CONFIG.personal.halfLifeDays * DAY)) : 0;
  function session() { if (Date.now() - P.last > 30 * MIN) P.sessions++; P.last = Date.now(); save(); }
  function track(kind, id) {
    if (!P.on) return; const now = Date.now(); let note = null;
    if (kind === 'spot') { const s = P.spots[id] ||= { n: 0, t: 0 }; s.n++; s.t = now; P.lastSpot = id; }
    else if (kind === 'creature') { const c = P.cr[id] ||= { n: 0, t: 0 }; c.n++; c.t = now;
      if (c.n >= 3 && !P.watch.includes(id) && !P.dismissed['w:' + id]) { P.watch.push(id); P.auto.push(id); note = `Added ${CBY[id]?.name || 'it'} to your watchlist because you keep looking it up.`; } }
    else if (kind === 'filter') P.filters[id] = (P.filters[id] || 0) + 1;
    else if (kind === 'pick') P.picks[id] = (P.picks[id] || 0) + 1;
    else if (kind === 'breakdown') P.breakdowns++;
    save(); return note;
  }
  // new: first visit; standard; expert: many visits or keeps opening score breakdowns. The person can pin a level.
  const autoLevel = () => (P.sessions >= 6 || P.breakdowns >= 3) ? 'expert' : P.sessions <= 1 ? 'new' : 'standard';
  const level = () => P.detail !== 'auto' ? P.detail : autoLevel();
  function mults() { // bounded nudges to two weights, from behaviour
    if (!P.on) return { light: 1, hours: 1 };
    const lean = clamp((P.filters.day + P.picks.day - P.picks.night) / 4, -1, 1);
    return { light: P.locks.light ? 1 : 1 + .5 * lean, hours: P.locks.hours ? 1 : 1 + .3 * clamp(P.filters.open / 3) };
  }
  const affinity = id => { const s = P.spots[id]; return s ? clamp(Math.log1p(s.n) / Math.log(8)) * decay(s.t) : 0; };
  function bonus(spot) {
    if (!P.on) return null;
    const fav = P.fav.includes(spot.id), aff = affinity(spot.id), here = P.watch.filter(id => (crFor(spot.id).find(c => c.id === id)?.L || 0) >= .35);
    const v = Math.round(CONFIG.personal.maxBonus * clamp(.5 * Math.max(aff, fav ? 1 : 0) + .5 * clamp(here.length / 2)));
    if (!v) return null; const why = [];
    if (fav) why.push('a favorite of yours'); else if (aff > .2) why.push(`you've opened it ${P.spots[spot.id].n} times`);
    if (here.length) why.push(`${here.map(id => CBY[id]?.name).join(' and ')} on your watchlist`);
    return { v, why, here };
  }
  function learned() {
    const out = [], m = mults();
    if (Math.abs(m.light - 1) > .05) out.push({ k: 'light', text: m.light > 1 ? `Daylight matters more to you, so light counts ×${m.light.toFixed(1)} in scores.` : `You don't mind night lows, so darkness costs less (×${m.light.toFixed(1)}).` });
    if (m.hours > 1.05) out.push({ k: 'hours', text: `You stick to park hours, so open hours count ×${m.hours.toFixed(1)}.` });
    const top = Object.entries(P.spots).filter(([id, s]) => SPOT[id] && s.n >= 2).sort((a, b) => b[1].n * decay(b[1].t) - a[1].n * decay(a[1].t)).slice(0, 3);
    if (top.length) out.push({ k: 'spots', text: 'Beaches you come back to: ' + top.map(([id]) => SPOT[id].name).join(', ') + '. They get a small boost.' });
    if (P.auto.length) out.push({ k: 'auto', text: 'Watchlist picks from your browsing: ' + P.auto.filter(id => P.watch.includes(id)).map(id => CBY[id]?.name).filter(Boolean).join(', ') + '.' });
    return out;
  }
  const suggestRule = id => P.on && (P.spots[id]?.n || 0) >= 3 && !P.suggested[id] && !S.alerts.some(r => r.spot === id);
  function forget(k) {
    if (k === 'light' || k === 'hours') P.locks[k] = 1;
    if (k === 'spots') P.spots = {};
    if (k === 'auto') { P.watch = P.watch.filter(id => !P.auto.includes(id)); P.auto.forEach(id => P.dismissed['w:' + id] = 1); P.auto = []; }
    save();
  }
  return { get P() { return P; }, save, session, track, level, autoLevel, mults, bonus, learned, suggestRule, forget, affinity,
    isWatch: id => P.watch.includes(id), isFav: id => P.fav.includes(id),
    toggleFav(id) { P.fav = P.fav.includes(id) ? P.fav.filter(x => x !== id) : P.fav.concat(id); save(); },
    toggleWatch(id) { if (P.watch.includes(id)) { P.watch = P.watch.filter(x => x !== id); P.auto = P.auto.filter(x => x !== id); P.dismissed['w:' + id] = 1; } else P.watch = P.watch.concat(id); save(); },
    setOn(v) { P.on = v; save(); }, setDetail(v) { P.detail = v; save(); }, dismiss(k) { P.dismissed[k] = 1; save(); }, markSuggested(id) { P.suggested[id] = 1; save(); },
    reset() { const s = P.sessions; P = blank(); P.sessions = s; P.last = Date.now(); save(); } };
})();
