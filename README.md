# findatidepool.com

A live guide to tide pooling on the Puget Sound shore from Mukilteo to Tacoma: when to go (day or night), which beach, what you might see, and whether it's open, legal and safe.

Four places in one fixed menu: **Home**, **When**, **Map** and **Animals**. Every screen has its own address, so Back works and any beach or low can be shared. `/lincoln/` style addresses give each beach its own link preview.

**When** starts with a question: which days and hours are you free? It answers with the best low tide that fits, the rain forecast for the hours you'd be there, and how photos are likely to turn out. If nothing fits, it says how high the water will be and lists the closest lows that do work. Later dates, up to about a year out, use NOAA's own table.

## How beaches are rated

Tide height counts most (36 of 104 points), then rain during the visit (18), clear water (12), park hours (12), wind (8), kind of shore (8), alerts (7) and air temperature (3). With rain likely, a low can be Good but not Great. Being dark never lowers a rating, but rain counts a little more at night. The numbers are at the top of `src/app.js`.

## How it works

The site is one self-contained page (`index.html`). GitHub rebuilds it every hour with fresh data and publishes it on GitHub Pages.

| Data | Source | How often |
| --- | --- | --- |
| Forecast per beach (temperature, wind, gusts, rain chance, rain amounts) and shore alerts | National Weather Service | Every hour |
| Rain over the last three days | NWS observations at Sea-Tac, Boeing Field, Paine Field, Tacoma Narrows, Renton | Every hour |
| Observed water level at Seattle | NOAA CO-OPS station 9447130 | Every hour, and every 6 minutes in the browser |
| Official high and low tide tables, a year ahead | NOAA CO-OPS, Seattle and Tacoma | Once a day |
| Animal sightings within 1 km of each beach, and one openly licensed photo per species | iNaturalist, research grade only | Once a day |
| Shoreline, streets, parks and landmarks near the beaches | OpenStreetMap contributors (ODbL) | Fixed, built in |
| Shoreline and highways in the wider region | GSHHG (Wessel and Smith, NOAA) and Natural Earth | Fixed, built in |

If a service is down, the page keeps the last good copy and shows its real age. No API keys are used anywhere.

## Files

- `src/`: the page's HTML, styles and code.
- `data/static.json`: the map layers, tide constants and beach list.
- `data/seed/`: a starting copy of the live data, used until the first refresh succeeds.
- `tools/refresh.mjs`: fetches the live data (Node 20 or later).
- `tools/live_build.py`: packs the live data for the page.
- `tools/build.py`: assembles `public/index.html`.
- `.github/workflows/site.yml`: runs all of the above every hour at 23 minutes past, and on every push.

## Run it by hand

On GitHub: **Actions**, then **Refresh data and publish the site**, then **Run workflow**. Type `inat,tides` in the box to refetch the once-a-day sources too.

On a computer with Node and Python:

```
node tools/refresh.mjs work
python3 tools/live_build.py work work/live.json
python3 tools/build.py work public
```

Then open `public/index.html`.
