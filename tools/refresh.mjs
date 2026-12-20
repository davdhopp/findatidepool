// Refresh the live data behind findatidepool.com.
//   Every run: National Weather Service forecast grids, shore alerts and recent rain at five airport gauges;
//              NOAA observed water level at Seattle.
//   Once a day: iNaturalist sighting counts around each beach, and NOAA high/low tide tables a year ahead.
// Each source keeps its last good copy in the work folder (restored from the previous run, else data/seed),
// so one service being down never blanks the page. Usage: node tools/refresh.mjs [workDir]
// Needs Node 20 or later (built-in fetch). Set REFRESH_FORCE=inat,tides to refetch the daily sources now.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.resolve(process.argv[2] || path.join(ROOT, 'work'));
const SEED = path.join(ROOT, 'data', 'seed');
const UA = 'findatidepool.com (https://github.com/davdhopp/findatidepool)';
const HOUR = 3600e3, DAY = 24 * HOUR;
const FORCE = new Set((process.env.REFRESH_FORCE || '').split(',').map(s => s.trim()).filter(Boolean));
const STATIC = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'static.json'), 'utf8'));
const SPOTS = Object.entries(STATIC.spots).map(([id, s]) => [id, s.q]);
const PLACES = [...SPOTS, ...Object.entries(STATIC.gems)]; // beaches plus hidden-gem candidates, for sighting counts
const STATIONS = ['KSEA', 'KBFI', 'KPAE', 'KTIW', 'KRNT']; // airport rain gauges nearest the beaches
const MARINE_ZONE = 'PZZ135'; // Puget Sound and Hood Canal
const TIDE_REFS = ['9447130', '9446484']; // Seattle and Tacoma; the page applies NOAA offsets for the rest
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = k => k.replace(/_/g, '-');

function read(name) {
  for (const dir of [WORK, SEED]) {
    try { return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')); } catch { /* try the next place */ }
  }
  return null;
}
function write(name, value) {
  fs.mkdirSync(WORK, { recursive: true });
  fs.writeFileSync(path.join(WORK, name), JSON.stringify(value));
}
const ageOf = iso => iso ? Date.now() - (typeof iso === 'number' ? iso : Date.parse(iso)) : Infinity;

// GET JSON with a timeout and retries. 429 and 5xx back off and retry; other 4xx fail at once.
// After three requests in a row to the same service fail outright, the rest are skipped so a dead service can't stall the run.
const downCount = {};
async function get(url, { tries = 3 } = {}) {
  const host = new URL(url).host;
  if ((downCount[host] || 0) >= 3) throw new Error(`skipped, ${host} is not answering`);
  try { const j = await getOnce(url, tries); downCount[host] = 0; return j; } catch (e) { if (!e.final) downCount[host] = (downCount[host] || 0) + 1; throw e; }
}
async function getOnce(url, tries) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/geo+json, application/json' }, signal: AbortSignal.timeout(30000) });
      if (r.status === 429 || r.status >= 500) {
        last = new Error(`HTTP ${r.status}`);
        await sleep(Math.max(+(r.headers.get('retry-after') || 0) * 1000, 3000 * 2 ** i));
        continue;
      }
      if (!r.ok) { const e = new Error(`HTTP ${r.status}`); e.final = true; throw e; }
      return await r.json();
    } catch (e) {
      last = e;
      if (e.final) break;
      if (i < tries - 1) await sleep(2000 * 2 ** i);
    }
  }
  const err = new Error(`${last?.message || 'failed'} for ${url}`); err.final = !!last?.final; throw err;
}

// ---------------- National Weather Service ----------------
const GRID_FIELDS = ['temperature', 'windSpeed', 'windGust', 'windDirection', 'probabilityOfPrecipitation', 'quantitativePrecipitation', 'skyCover'];
const lastPart = u => (u || '').split('/').pop() || null;

async function refreshNws() {
  const prev = read('nws.json') || {};
  const prevPoints = Object.fromEntries(Object.entries(prev.points || {}).map(([k, v]) => [norm(k), v]));
  const out = { points: {}, pointsAt: prev.pointsAt || null, grids: {}, alerts: {}, obs: {}, errs: [], fetchedAt: new Date().toISOString() };

  // Grid and zone per beach. These rarely change, so they are looked up again only once a week.
  const pointsStale = ageOf(prev.pointsAt) > 7 * DAY;
  for (const [id, [lat, lon]] of SPOTS) {
    if (prevPoints[id] && !pointsStale) { out.points[id] = prevPoints[id]; continue; }
    try {
      // The forecast grid comes from the beach itself. A point on the water sits in the marine zone, so for the
      // land zone (where wind and storm alerts are issued) step a little inland: every beach here faces west.
      const p = (await get(`https://api.weather.gov/points/${lat},${lon}`)).properties;
      let land = p;
      for (const step of [0.006, 0.012, 0.02]) {
        if (!/^PZZ/.test(lastPart(land.forecastZone) || '')) break;
        land = (await get(`https://api.weather.gov/points/${lat},${(lon + step).toFixed(4)}`)).properties;
      }
      const zone = lastPart(land.forecastZone);
      out.points[id] = { grid: `${p.gridId}/${p.gridX},${p.gridY}`, zone: /^PZZ/.test(zone) ? (prevPoints[id]?.zone || null) : zone, county: lastPart(land.county), fire: lastPart(land.fireWeatherZone), marine: MARINE_ZONE };
    } catch (e) {
      out.errs.push(e.message);
      if (prevPoints[id]) out.points[id] = prevPoints[id];
    }
  }
  if (pointsStale && !out.errs.length) out.pointsAt = out.fetchedAt;

  // Forecast grids: hourly temperature, wind, gusts, rain chance, rain amounts, sky cover and weather words.
  const gridIds = [...new Set(Object.values(out.points).map(p => p.grid))];
  let fresh = 0;
  for (const grid of gridIds) {
    try {
      const p = (await get(`https://api.weather.gov/gridpoints/${grid}`)).properties;
      const g = { updateTime: p.updateTime };
      for (const f of GRID_FIELDS) g[f] = { uom: p[f]?.uom, values: (p[f]?.values || []).map(v => [v.validTime, v.value]) };
      g.weather = (p.weather?.values || []).map(v => [v.validTime, (v.value || []).map(w => [w.coverage || '', w.weather || '', w.intensity || ''].join(':')).join('|') || '::']);
      if (!g.temperature.values.length) throw new Error(`empty forecast grid ${grid}`);
      out.grids[grid] = g; fresh++;
    } catch (e) {
      out.errs.push(e.message);
      if (prev.grids?.[grid]) out.grids[grid] = prev.grids[grid];
    }
  }

  // Active alerts for the beaches' forecast zones and the marine zone.
  const zones = [...new Set([...Object.values(out.points).map(p => p.zone).filter(Boolean), MARINE_ZONE])];
  try {
    const j = await get(`https://api.weather.gov/alerts/active?zone=${zones.join(',')}`);
    for (const z of zones) out.alerts[z] = [];
    for (const f of j.features || []) {
      const a = f.properties, ugc = a.geocode?.UGC || [];
      for (const z of zones) if (ugc.includes(z)) out.alerts[z].push({ id: a.id, event: a.event, headline: a.headline, severity: a.severity, onset: a.onset || a.effective || null, ends: a.ends || a.expires || null, area: a.areaDesc });
    }
  } catch (e) {
    out.errs.push(e.message);
    out.alerts = prev.alerts || {};
  }

  // Observed rain over the last three days at the nearest airport gauges.
  const start = new Date(Date.now() - 74 * HOUR).toISOString();
  for (const st of STATIONS) {
    try {
      let url = `https://api.weather.gov/stations/${st}/observations?start=${encodeURIComponent(start)}`, rows = [];
      for (let page = 0; url && page < 4; page++) {
        const j = await get(url);
        const feats = j.features || [];
        for (const f of feats) {
          const p = f.properties;
          if (p.timestamp < start) continue;
          rows.push([p.timestamp, p.precipitationLastHour?.value ?? null, p.precipitationLast3Hours?.value ?? null, p.precipitationLast6Hours?.value ?? null, p.windSpeed?.value ?? null, p.temperature?.value ?? null, p.textDescription || '']);
        }
        const oldest = feats.at(-1)?.properties?.timestamp;
        url = feats.length && oldest && oldest > start ? j.pagination?.next : null;
      }
      if (!rows.length) throw new Error(`no observations at ${st}`);
      out.obs[st] = rows;
    } catch (e) {
      out.errs.push(e.message);
      if (prev.obs?.[st]) out.obs[st] = prev.obs[st];
    }
  }

  // If most forecasts failed, keep the previous file whole, so the page never shows old forecasts as new.
  if (fresh < gridIds.length / 2 && prev.grids) {
    log(`NWS: only ${fresh} of ${gridIds.length} forecasts came back; keeping the copy from ${prev.fetchedAt}`);
    for (const e of out.errs.slice(0, 5)) log('  NWS problem:', e);
    return out.errs.length || 1;
  }
  write('nws.json', out);
  log(`NWS: ${Object.keys(out.grids).length} grids, ${Object.values(out.alerts).flat().length} alert entries, ${Object.keys(out.obs).length} rain gauges, ${out.errs.length} problems`);
  for (const e of out.errs) log('  NWS problem:', e);
  return out.errs.length;
}

// ---------------- NOAA tides ----------------
const noaa = q => `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?application=findatidepool&format=json&units=english&${q}`;
const ymd = d => d.toISOString().slice(0, 10).replace(/-/g, '');

async function refreshObserved() {
  try {
    const j = await get(noaa('product=water_level&datum=MLLW&station=9447130&range=8&time_zone=lst_ldt'));
    if (!j.data?.length) throw new Error(j.error?.message || 'no water level data');
    write('obs.json', { fetchedAt: Date.now(), rows: j.data.filter(d => d.v !== '').map(d => [d.t, +d.v]) });
    log(`NOAA water level: ${j.data.length} readings, latest ${j.data.at(-1).t} local`);
    return 0;
  } catch (e) {
    log('  NOAA water level problem:', e.message);
    return 1;
  }
}

async function refreshTables() {
  const prev = read('official.json');
  if (!FORCE.has('tides') && prev && ageOf(prev.fetchedAt) < 20 * HOUR) { log('NOAA tide tables: fresh, skipped'); return 0; }
  const begin = new Date(Date.now() - 2 * DAY); begin.setUTCHours(0, 0, 0, 0);
  const rows = {};
  try {
    for (const id of TIDE_REFS) {
      let j = null;
      for (const days of [365, 120]) {
        j = await get(noaa(`product=predictions&datum=MLLW&interval=hilo&time_zone=gmt&station=${id}&begin_date=${ymd(begin)}&end_date=${ymd(new Date(begin.getTime() + days * DAY))}`));
        if (j.predictions?.length) break;
      }
      if (!j?.predictions?.length) throw new Error(`no predictions for ${id}: ${j?.error?.message || ''}`);
      rows[id] = j.predictions.map(p => [Math.round((Date.parse(p.t.replace(' ', 'T') + ':00Z') - begin.getTime()) / 60000), Math.round(+p.v * 1000), p.type === 'H' ? 1 : 0]);
    }
    write('official.json', { t0: begin.toISOString(), tz: 'UTC', fetchedAt: Date.now(), rows });
    log(`NOAA tide tables: ${Object.entries(rows).map(([k, v]) => `${k} ${v.length} highs and lows`).join(', ')}`);
    return 0;
  } catch (e) {
    log('  NOAA tide table problem:', e.message);
    return 1;
  }
}

// ---------------- iNaturalist ----------------
const INAT_GAP_MS = 1100; // iNaturalist asks for about one request a second
let lastInat = 0;
async function inat(url) {
  const wait = lastInat + INAT_GAP_MS - Date.now(); if (wait > 0) await sleep(wait);
  try { return await get(url, { tries: 4 }); } finally { lastInat = Date.now(); }
}
const countRow = r => [r.taxon.id, r.taxon.name, r.taxon.preferred_common_name || null, r.taxon.rank, r.taxon.iconic_taxon_name || null, r.taxon.threatened ? 1 : 0, r.count];
// One openly licensed (Creative Commons) photo per species, with its credit. All-rights-reserved photos are skipped.
function keepPhotos(results, photos) {
  for (const r of results) {
    const ph = r.taxon.default_photo;
    if (ph?.license_code && (ph.medium_url || ph.square_url)) photos[r.taxon.id] = [ph.medium_url || ph.square_url, ph.attribution || '', ph.license_code];
  }
}

async function refreshInat() {
  const prev = read('inat.json');
  if (!FORCE.has('inat') && prev.photos && ageOf(prev.fetchedAt) < 20 * HOUR) { log('iNaturalist: fresh, skipped'); return 0; }
  const clades = prev.clades;
  const ids = Object.values(clades).join(',');
  const out = { clades, cladeIds: ids, loc: {}, photos: { ...(prev?.photos || {}) }, errs: [], fetchedAt: new Date().toISOString() };
  const prevLoc = Object.fromEntries(Object.entries(prev?.loc || {}).map(([k, v]) => [norm(k), v]));
  for (const [id, [lat, lng]] of PLACES) {
    // Research-grade sightings within 1 km: marine groups for all years and for November to February,
    // plus all research-grade sightings of anything, as a measure of how hard people have looked.
    const q = `lat=${lat}&lng=${lng}&radius=1&quality_grade=research`;
    try {
      const all = await inat(`https://api.inaturalist.org/v1/observations/species_counts?${q}&taxon_id=${ids}&per_page=500`);
      const win = await inat(`https://api.inaturalist.org/v1/observations/species_counts?${q}&taxon_id=${ids}&month=11,12,1,2&per_page=500`);
      const eff = await inat(`https://api.inaturalist.org/v1/observations?${q}&per_page=0`);
      out.loc[id] = { all: all.results.map(countRow), win: win.results.map(countRow), effort: eff.total_results };
      keepPhotos(all.results, out.photos);
    } catch (e) {
      out.errs.push(`${id}: ${e.message}`);
      if (prevLoc[id]) out.loc[id] = prevLoc[id];
    }
  }

  // Ancestry for any species not seen before, so each one lands in the right animal group.
  const anc = read('inat_anc.json') || {};
  const need = [...new Set(Object.values(out.loc).flatMap(v => [...(v.all || []), ...(v.win || [])].map(r => r[0])))].filter(t => !anc[t]);
  for (let i = 0; i < need.length; i += 30) {
    try {
      const j = await inat(`https://api.inaturalist.org/v1/taxa/${need.slice(i, i + 30).join(',')}`);
      for (const t of j.results || []) anc[t.id] = (t.ancestor_ids || []).filter(a => a !== t.id);
    } catch (e) { out.errs.push(`ancestry: ${e.message}`); }
  }

  write('inat.json', out);
  write('inat_anc.json', anc);
  log(`iNaturalist: ${Object.keys(out.loc).length} places, ${need.length} new species looked up, ${out.errs.length} problems`);
  for (const e of out.errs) log('  iNaturalist problem:', e);
  return out.errs.length ? 1 : 0;
}

// ---------------- Run ----------------
const problems = { nws: await refreshNws(), water: await refreshObserved(), tables: await refreshTables(), inat: await refreshInat() };
const status = { at: new Date().toISOString(), problems };
for (const [name, file] of [['weather', 'nws.json'], ['water level', 'obs.json'], ['tide tables', 'official.json'], ['sightings', 'inat.json']]) {
  const v = read(file); status[name] = v?.fetchedAt ? new Date(v.fetchedAt).toISOString() : null;
}
write('status.json', status);
// Make sure every file the build needs is in the work folder, even ones that were fresh enough to skip.
for (const f of ['nws.json', 'obs.json', 'official.json', 'inat.json', 'inat_anc.json']) if (!fs.existsSync(path.join(WORK, f)) && read(f)) write(f, read(f));
log('Data ages:', JSON.stringify(status));
