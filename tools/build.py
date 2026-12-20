# Assemble the site: one self-contained index.html with the map, tide tables and the latest refreshed data embedded.
# Usage: python3 tools/build.py <workDir> <outDir>
#   workDir holds live.json (from tools/live_build.py) and, when refreshed, official.json and obs.json.
#   Anything missing in workDir falls back to data/seed.
import json, os, sys, time, html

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
desc = 'When is the next good low tide near Seattle, which beach should you go to, and what might you find there? A live map of tide pools from Mukilteo to Tacoma with tides, weather, water clarity, park hours and rules.'
icon = ("data:image/svg+xml," + "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='30' fill='%231d5d7e'/%3E"
        "%3Cpath d='M8 38c6-6 10-6 16 0s10 6 16 0 10-6 16 0v18H8z' fill='%23e8dcc6'/%3E%3Ccircle cx='24' cy='24' r='6' fill='%23e8801f'/%3E%3C/svg%3E")
meta = (f'<meta name="description" content="{html.escape(desc)}">\n'
        f'<link rel="canonical" href="{SITE}">\n'
        f'<meta property="og:type" content="website">\n<meta property="og:url" content="{SITE}">\n'
        f'<meta property="og:title" content="Seattle Low Tide Live">\n<meta property="og:description" content="{html.escape(desc)}">\n'
        f'<meta name="theme-color" content="#1d5d7e">\n<link rel="icon" href="{icon}">')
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
with open(os.path.join(OUT, 'robots.txt'), 'w') as f:
    f.write('User-agent: *\nAllow: /\n')
status = os.path.join(WORK, 'status.json')
if os.path.exists(status):  # data ages, handy for checking the refresh from a browser
    with open(status) as a, open(os.path.join(OUT, 'status.json'), 'w') as b:
        b.write(a.read())
print(f"index.html {len(page) / 1e6:.2f} MB; weather fetched {DATA['live']['nws']['fetchedAt']}, sightings {DATA['live']['inat']['fetchedAt']}")
