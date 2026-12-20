# Pack the National Weather Service data and the iNaturalist sighting counts into compact page data.
# Usage: python3 tools/live_build.py <workDir> <out.json>   (reads nws.json, inat.json, inat_anc.json from workDir)
import json, re, math, collections, sys, os
from datetime import datetime, timedelta, timezone

def iso(s): return datetime.fromisoformat(s.replace('Z', '+00:00'))
def dur(s):
    m = re.match(r'P(?:(\d+)D)?T?(?:(\d+)H)?', s); return int(m.group(1) or 0) * 24 + int(m.group(2) or 0)
ms = lambda d: int(d.timestamp() * 1000)

SRC, OUT = sys.argv[1], sys.argv[2]
W = json.load(open(os.path.join(SRC, 'nws.json')))
fetched = iso(W['fetchedAt'])
t0 = fetched.replace(minute=0, second=0, microsecond=0) - timedelta(hours=1)
N = 24 * 8
def series(vals, f=lambda v: v, spread=False):
    out = [None] * N
    for vt, v in vals:
        a, d = vt.split('/'); st = iso(a); h = dur(d) or 1
        for k in range(h):
            i = int((st + timedelta(hours=k) - t0).total_seconds() // 3600)
            if 0 <= i < N and v is not None: out[i] = f(v / h if spread else v)
    return out
WX = []
def wxtext(s):
    if not s or s == '::': return ''
    parts = []
    for p in s.split('|'):
        cov, wx, inten = (p.split(':') + ['', '', ''])[:3]
        if not wx: continue
        w = {'rain': 'rain', 'rain_showers': 'showers', 'snow': 'snow', 'snow_showers': 'snow showers', 'thunderstorms': 'thunderstorms', 'drizzle': 'drizzle', 'fog': 'fog', 'freezing_rain': 'freezing rain', 'sleet': 'sleet'}.get(wx, wx.replace('_', ' '))
        lead = {'slight_chance': 'slight chance of ', 'chance': 'chance of ', 'likely': '', 'definite': '', 'occasional': 'occasional ', 'areas': 'patchy ', 'patchy': 'patchy ', 'isolated': 'isolated ', 'scattered': 'scattered '}.get(cov, '')
        adj = 'heavy ' if inten == 'heavy' else 'light ' if inten in ('light', 'very_light') else ''
        parts.append(lead + adj + w)
    t = ' and '.join(dict.fromkeys(parts)); return t[:1].upper() + t[1:]
grids = {}
for g, d in W['grids'].items():
    kmh = lambda v: round(v * 0.621371)
    wtxt = series(d['weather'] and [[vt, v] for vt, v in d['weather']], lambda v: v)
    codes = []
    for v in wtxt:
        t = wxtext(v) if v is not None else ''
        if t not in WX: WX.append(t)
        codes.append(WX.index(t))
    grids[g] = {
        'temp': series(d['temperature']['values'], lambda v: round(v * 9 / 5 + 32)),
        'wind': series(d['windSpeed']['values'], kmh), 'gust': series(d['windGust']['values'], kmh),
        'dir': series(d['windDirection']['values'], lambda v: round(v)),
        'pop': series(d['probabilityOfPrecipitation']['values'], lambda v: round(v)),
        'qpf': series(d['quantitativePrecipitation']['values'], lambda v: round(v * 10), spread=True),  # tenths of mm per hour
        'sky': series(d['skyCover']['values'], lambda v: round(v)), 'wx': codes }
spotGrid = {k.replace('_', '-'): v['grid'] for k, v in W['points'].items()}
spotZones = {k.replace('_', '-'): list(dict.fromkeys(z for z in (v['zone'], v.get('marine')) if z)) for k, v in W['points'].items()}
alerts = []
for z, lst in W['alerts'].items():
    if not (z.startswith('WAZ') or z.startswith('PZZ')): continue  # county-wide alerts here are for the mountains, not the shore
    for a in lst: alerts.append({'z': z, 'event': a['event'], 'headline': a['headline'], 'severity': a['severity'], 'onset': ms(iso(a['onset'])) if a['onset'] else None, 'ends': ms(iso(a['ends'])) if a['ends'] else None})
# Observed rain: routine hourly reports only (specials repeat the running total)
rain = {}
r0 = fetched.replace(minute=0, second=0, microsecond=0) - timedelta(hours=72)
for st, rows in W['obs'].items():
    if st == 'KBVS': continue
    mins = collections.Counter(iso(r[0]).minute for r in rows if r[1] is not None)
    routine = mins.most_common(1)[0][0] if mins else 53
    hourly = [None] * 72  # None: no routine report that hour (unknown, not zero)
    for r in rows:
        tt = iso(r[0])
        if tt.minute != routine: continue
        i = int((tt - r0).total_seconds() // 3600)
        if 0 <= i < 72: hourly[i] = round(r[1] * 10) if r[1] is not None else 0  # a routine report with no rain amount means none fell
    rain[st] = hourly
spotStation = {'constellation': 'KBFI', 'richey': 'KBFI', 'emma': 'KBFI', 'lincoln': 'KBFI', 'discovery': 'KBFI', 'golden': 'KBFI', 'carkeek': 'KBFI', 'sculpture': 'KBFI',
               'seahurst': 'KSEA', 'desmoines': 'KSEA', 'saltwater': 'KSEA', 'redondo': 'KSEA', 'edmonds-olympic': 'KPAE', 'edmonds-marina': 'KPAE', 'richmond': 'KPAE', 'mukilteo': 'KPAE', 'dash': 'KTIW', 'titlow': 'KTIW'}
nws = {'fetchedAt': ms(fetched), 'updateTime': ms(iso(list(W['grids'].values())[0]['updateTime'])), 't0': ms(t0), 'r0': ms(r0), 'wxText': WX, 'grids': grids, 'spotGrid': spotGrid, 'spotZones': spotZones, 'alerts': alerts, 'rain': rain, 'spotStation': spotStation}
print('rain 24h/72h mm:', {k: (sum(x or 0 for x in v[-24:]) / 10, sum(x or 0 for x in v) / 10, sum(x is None for x in v)) for k, v in rain.items()})
print('alerts', [(a['z'], a['event']) for a in alerts]); print('wx texts', WX[:12])

# ---- iNaturalist
I = json.load(open(os.path.join(SRC, 'inat.json'))); ANC = json.load(open(os.path.join(SRC, 'inat_anc.json')))
GID = {"Asteroidea": 47668, "Holothuroidea": 47720, "Echinoidea": 47548, "Ophiuroidea": 48836, "Anthozoa": 47533, "Hydrozoa": 48921, "Scyphozoa": 48332, "Actiniaria": 47797, "Gastropoda": 47114, "Actinopterygii": 47178, "Brachyura": 121639, "Anomura": 123825, "Caridea": 342912, "Cirripedia": 210289, "Mytilida": 775839, "Ostreida": 47583, "Venerida": 50586, "Laminariales": 68789, "Fucales": 48219, "Corallinales": 117827, "Polychaeta": 47490, "Ascidiacea": 47811, "Porifera": 48824, "Nudibranchia": 47113, "Cephalopoda": 47459, "Polyplacophora": 47429, "Bivalvia": 47584, "Rhodophyta": 57774, "Phaeophyceae": 48220, "Ulvophyceae": 51429, "Zosteraceae": 52615, "Bryozoa": 68104, "Nemertea": 51280, "Ctenophora": 51508, "Decapoda": 47186, "Patellogastropoda": 47679, "Thecostraca": 144117}
# group -> (icon, zone, color, label). Order matters: first match wins.
GROUPS = [('Cephalopoda', 'octopus', 'lowest', '#b5523b', 'octopus'), ('Nudibranchia', 'nudi', 'low', '#7fc7e0', 'nudibranch'), ('Asteroidea', 'star', 'low', '#e8801f', 'sea star'),
  ('Holothuroidea', 'cucumber', 'lowest', '#e87b2a', 'sea cucumber'), ('Echinoidea', 'urchin', 'lowest', '#7aa05a', 'urchin'), ('Ophiuroidea', 'star', 'lowest', '#a07a5a', 'brittle star'),
  ('Actiniaria', 'anemone', 'low', '#c23b4b', 'anemone'), ('Anthozoa', 'plume', 'extreme', '#f0b04a', 'sea pen or soft coral'), ('Hydrozoa', 'plume', 'low', '#d9c7a7', 'hydroid'), ('Scyphozoa', 'plume', 'low', '#d6a0c8', 'jelly'), ('Ctenophora', 'plume', 'low', '#bfe6f5', 'comb jelly'),
  ('Polyplacophora', 'chiton', 'low', '#9b3b2b', 'chiton'), ('Patellogastropoda', 'limpet', 'mid', '#8a7d6b', 'limpet'), ('Gastropoda', 'snail', 'mid', '#c9b28f', 'snail'), ('Mytilida', 'mussel', 'mid', '#2c3e5a', 'mussel'), ('Bivalvia', 'mussel', 'low', '#9a8f7a', 'clam'),
  ('Brachyura', 'crab', 'low', '#b8452f', 'crab'), ('Anomura', 'hermit', 'low', '#a0522d', 'hermit or porcelain crab'), ('Caridea', 'crab', 'low', '#d98b8b', 'shrimp'), ('Thecostraca', 'barnacle', 'high', '#d9d2c3', 'barnacle'), ('Decapoda', 'crab', 'low', '#b8452f', 'crustacean'),
  ('Actinopterygii', 'fish', 'low', '#7d8a5c', 'fish'), ('Ascidiacea', 'plume', 'lowest', '#e0a84a', 'sea squirt'), ('Porifera', 'plume', 'lowest', '#e3c04f', 'sponge'), ('Polychaeta', 'eel', 'low', '#c0705a', 'worm'), ('Nemertea', 'eel', 'low', '#d0a060', 'ribbon worm'), ('Bryozoa', 'plume', 'low', '#c9b9a0', 'bryozoan'),
  ('Fucales', 'kelp', 'high', '#8d7a2e', 'rockweed'), ('Laminariales', 'kelp', 'lowest', '#8a6a2a', 'kelp'), ('Phaeophyceae', 'kelp', 'low', '#8a6a2a', 'brown seaweed'), ('Corallinales', 'lettuce', 'low', '#d08aa0', 'coralline algae'), ('Rhodophyta', 'lettuce', 'low', '#b0485a', 'red seaweed'), ('Ulvophyceae', 'lettuce', 'mid', '#5fb34a', 'green seaweed'), ('Zosteraceae', 'grass', 'lowest', '#4f8a3a', 'eelgrass')]
def group_of(tid, name):
    anc = set(ANC.get(str(tid), []))
    if name.startswith('Enteroctopus'): return ('octopus', 'extreme', '#c0583f', 'octopus')
    for g, icon, zone, col, lab in GROUPS:
        if GID[g] in anc: return (icon, zone, col, lab)
    return ('crab', 'low', '#8fb9c9', 'sea life')
species, SI = [], {}
PH = I.get('photos') or {}  # openly licensed photo per species: [url, credit, license]
SENS = {'Pycnopodia helianthoides'}
for loc, v in I['loc'].items():
    for r in v['all'] or []:
        tid, name, common, rank, iconic, thr, n = r
        if thr or name in SENS or rank not in ('species', 'subspecies', 'variety', 'genus', 'complex'): continue
        if tid not in SI:
            icon, zone, col, lab = group_of(tid, name)
            SI[tid] = len(species); species.append([tid, name, common, icon, zone, col, lab] + ([PH[str(tid)]] if str(tid) in PH else []))
locs = {}
for loc, v in I['loc'].items():
    win = {r[0]: r[6] for r in (v['win'] or [])}
    rows = [[SI[r[0]], r[6], win.get(r[0], 0)] for r in (v['all'] or []) if r[0] in SI]
    locs[loc.replace('_', '-')] = {'e': v['effort'], 'm': sum(r[1] for r in rows), 's': rows}
inat = {'fetchedAt': ms(iso(I['fetchedAt'])), 'radiusKm': 1, 'species': species, 'loc': locs}
out = {'nws': nws, 'inat': inat}
json.dump(out, open(OUT, 'w'), separators=(',', ':'))
print('species', len(species), 'bytes nws', len(json.dumps(nws, separators=(',', ':'))), 'inat', len(json.dumps(inat, separators=(',', ':'))))
print('red octopus', [s for s in species if s[1] == 'Octopus rubescens'])
