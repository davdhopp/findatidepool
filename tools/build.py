# Assemble the site: one self-contained index.html with the map, tide tables and the latest refreshed data embedded.
# Usage: python3 tools/build.py <workDir> <outDir>
#   workDir holds live.json (from tools/live_build.py) and, when refreshed, official.json and obs.json.
#   Anything missing in workDir falls back to data/seed.
import json, os, re, shutil, sys, time, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK, OUT = sys.argv[1], sys.argv[2]
SITE = 'https://findatidepool.com/'


def load(name):
    for d in (WORK, os.path.join(ROOT, 'data', 'seed')):
        p = os.path.join(d, name)
        if os.path.exists(p):
            with open(p) as f:
                return json.load(f)
    raise FileNotFoundError(name)


def src(name):
    with open(os.path.join(ROOT, 'src', name)) as f:
        return f.read()


with open(os.path.join(ROOT, 'data', 'static.json')) as f:
    DATA = json.load(f)
DATA['official'] = load('official.json')
DATA['obs'] = load('obs.json')
DATA['live'] = load('live.json')
DATA['hosted'] = True
DATA['builtAt'] = int(time.time() * 1000)

head = src('head.html')
start = head.index('<meta name="claude:search"')
end = head.index('>', start) + 1
desc = 'Several days a month, low tide uncovers sea stars, anemones, crabs and octopus on Seattle beaches. Find a Tide Pool shows when to go, which beach, and what you might find, from Mukilteo to Tacoma. Free, with live NOAA tides and weather.'
icon = ("data:image/svg+xml," + "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='30' fill='%231d5d7e'/%3E"
        "%3Cpath d='M8 38c6-6 10-6 16 0s10 6 16 0 10-6 16 0v18H8z' fill='%23e8dcc6'/%3E%3Ccircle cx='24' cy='24' r='6' fill='%23e8801f'/%3E%3C/svg%3E")
LD = {'@context': 'https://schema.org', '@type': 'WebApplication', 'name': 'Find a Tide Pool', 'url': SITE, 'description': desc,
      'applicationCategory': 'TravelApplication', 'operatingSystem': 'Any', 'isAccessibleForFree': True,
      'areaServed': {'@type': 'Place', 'name': 'Puget Sound beaches from Mukilteo to Tacoma, Washington'}}
meta = (f'<meta name="description" content="{html.escape(desc)}">\n'
        f'<link rel="canonical" href="{SITE}">\n'
        f'<meta property="og:type" content="website">\n<meta property="og:url" content="{SITE}">\n'
        f'<meta property="og:title" content="Find a Tide Pool">\n<meta property="og:description" content="{html.escape(desc)}">\n'
        f'<meta property="og:image" content="{SITE}og.png">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
        f'<meta property="og:image:alt" content="Illustrated tide pool with sea stars, anemones, a crab and an octopus">\n<meta property="og:site_name" content="Find a Tide Pool">\n'
        f'<meta name="twitter:card" content="summary_large_image">\n<link rel="apple-touch-icon" href="{SITE}apple-touch-icon.png">\n<meta name="apple-mobile-web-app-title" content="Tide Pools">\n'
        f'<script type="application/ld+json">{json.dumps(LD, ensure_ascii=False)}</script>\n'
        f'<meta name="theme-color" content="#0c3a52">\n<link rel="icon" href="{icon}">')
head = head[:start] + meta + head[end:]

page = head + """
<script src="https://cdn.jsdelivr.net/npm/suncalc@1.9.0/suncalc.js"></script>
<script src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/maplibre-gl.js"></script>
<script>
// Built """ + time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime()) + """. Embedded: OpenStreetMap shoreline and streets, NOAA tide constants and tables,
// and the latest hourly refresh of National Weather Service, NOAA and iNaturalist data. Source: https://github.com/davdhopp/findatidepool
const DATA = """ + json.dumps(DATA, separators=(',', ':'), ensure_ascii=False) + ";\n" + src('app.js') + src('art.js') + src('learn.js') + src('ui.js') + "</script>\n</body>\n</html>\n"

os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, 'index.html'), 'w') as f:
    f.write(page)
with open(os.path.join(OUT, '404.html'), 'w') as f:
    f.write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
            '<title>Page not found</title><meta http-equiv="refresh" content="0; url=/"></head>'
            '<body><p>That page does not exist. <a href="/">Go to the tide map</a>.</p></body></html>\n')
beaches = re.findall(r"\{ id: '([\w-]+)', name: '([^']+)', area: '([^']+)'", src('app.js'))
assert len(beaches) == len(DATA['spots']), 'every beach needs a page'
for bid, name, area in beaches:  # findatidepool.com/lincoln/ : link previews name the beach, then the page opens it in the site
    t, u = f'Tide pools at {name}', f'{SITE}{bid}/'
    d = f'When to go tide pooling at {name} ({area}): the next good low tides, day and night, what you might see, and how to get there.'
    os.makedirs(os.path.join(OUT, bid), exist_ok=True)
    with open(os.path.join(OUT, bid, 'index.html'), 'w') as f:
        f.write(f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{html.escape(t)} · Find a Tide Pool</title>'
                f'<meta name="description" content="{html.escape(d)}"><link rel="canonical" href="{u}"><meta property="og:type" content="website"><meta property="og:url" content="{u}">'
                f'<meta property="og:site_name" content="Find a Tide Pool"><meta property="og:title" content="{html.escape(t)}"><meta property="og:description" content="{html.escape(d)}">'
                f'<meta property="og:image" content="{SITE}og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">'
                f'<link rel="apple-touch-icon" href="{SITE}apple-touch-icon.png"><style>body{{margin:0;min-height:100vh;display:grid;place-items:center;background:#0c3a52;color:#eef6f8;font:18px/1.5 system-ui,sans-serif;text-align:center;padding:24px}}a{{color:#f2a65a}}</style>'
                f"<script>var t=location.hash.slice(1);location.replace('/#{bid}'+(/^\\d+$/.test(t)?'@'+t:''))</script></head>"
                f'<body><main><h1>{html.escape(t)}</h1><p>{html.escape(d)}</p><p><a href="/#{bid}">See the next low tides</a></p></main></body></html>\n')
for name in os.listdir(os.path.join(ROOT, 'site')):  # static files: link preview image, home screen icon
    shutil.copy(os.path.join(ROOT, 'site', name), os.path.join(OUT, name))
with open(os.path.join(OUT, 'robots.txt'), 'w') as f:
    f.write('User-agent: *\nAllow: /\n')
with open(os.path.join(OUT, 'version.json'), 'w') as f:  # lets open pages notice a newer build and reload
    json.dump({'build': DATA['builtAt']}, f)
status = os.path.join(WORK, 'status.json')
if os.path.exists(status):  # data ages, handy for checking the refresh from a browser
    with open(status) as a, open(os.path.join(OUT, 'status.json'), 'w') as b:
        b.write(a.read())
print(f"index.html {len(page) / 1e6:.2f} MB; weather fetched {DATA['live']['nws']['fetchedAt']}, sightings {DATA['live']['inat']['fetchedAt']}")
