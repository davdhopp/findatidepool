# findatidepool.com

A live, map-first guide to tide pooling on the Puget Sound shore from Mukilteo to Tacoma: the next good low tide, which beach to go to, what you might see, and whether it's open, legal and safe.

## How it works

The site is one self-contained page (`index.html`). GitHub rebuilds it every hour with fresh data and publishes it on GitHub Pages.

| Data | Source | How often |
| --- | --- | --- |
| Forecast per beach (temperature, wind, gusts, rain chance, rain amounts) and shore alerts | National Weather Service | Every hour |
| Rain over the last three days | NWS observations at Sea-Tac, Boeing Field, Paine Field, Tacoma Narrows, Renton | Every hour |
| Observed water level at Seattle | NOAA CO-OPS station 9447130 | Every hour, and every 6 minutes in the browser |
| Official high and low tide tables, a year ahead | NOAA CO-OPS, Seattle and Tacoma | Once a day |
| Animal sightings within 1 km of each beach, and one openly licensed photo per species | iNaturalist, research grade only | Once a day |
| Shoreline, streets, parks and landmarks | OpenStreetMap contributors (ODbL) | Fixed, built in |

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
