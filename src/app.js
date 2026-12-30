{
'use strict';
/* =====================================================================
   Find a Tide Pool (findatidepool.com)
   Modules in this file, in order:
     1. CONFIG      spots, weights, thresholds, refresh intervals, catalog
     2. UTIL        time zone math, formatting, storage, fetch with retry
     3. ADAPTERS    tides, observed level, weather, light, creatures,
                    rules, hours, community, gems. All share one contract:
                    fetch() -> { data, source, sourceUrl, fetchedAt, status }
                    status: live | cached | computed | static | sample
     4. STORE       one state object plus a tiny render scheduler
     5. SCORING     low-tide windows and the Go Score
     6. MAP         MapLibre with an embedded coastline, SVG fallback
     7. UI          verdict, tide clock, scrubber, lists, spot card, dialogs
   ===================================================================== */

// ============================ 1. CONFIG ============================
const TZ = 'America/Los_Angeles';
const FT = 3.28084;
const CONFIG = {
  horizonDays: 14,
  refresh: { observedMin: 6, weatherMin: 60, creaturesHrs: 24 },
  // A low-tide window is the stretch around the low when water is within this many feet of the low, capped each side.
  window: { bandFt: 1.0, maxHalfHours: 2 },
  thresholds: { great: 70, ok: 50, usefulLowFt: 2.0 },
  // Go Score weights. They are normalised, so any positive numbers work. Tune freely.
  // Conditions score: can you tide pool well at this low? Being dark never lowers it, but rain counts a little more after dark.
  weights: { tide: 36, rain: 18, clarity: 12, wind: 8, temp: 3, hours: 12, advisories: 7, habitat: 8 },
  habitat: { rock: 1, cobble: .75, sand: .35, mud: .25 }, // added beyond the brief so rocky beaches outrank sand flats at the same tide
  // Scoring curves (see scoreWindow for how each is used)
  curves: { tideBestFt: -2.5, tideZeroFt: 2.0, windCalm: 6, windBad: 20, tempCold: 30, tempWarm: 52, rainMurkyMm: 20, rainNowMmH: 2.5, rippleMph: 8, rippleBadMph: 22 },
  // Seattle beaches near combined sewer outfalls: King County says stay out of the water for 48 hours after an overflow.
  cso: { spots: ['constellation', 'richey', 'emma', 'lincoln', 'discovery', 'golden', 'carkeek', 'sculpture'], mm24: 12.7, url: 'https://kingcounty.gov/en/dept/dnrp/waste-services/wastewater-treatment/sewer-system-services/cso-status.aspx' },
  // Popular dive sites: iNaturalist records there include many from divers, so intertidal chances are damped.
  diveSites: ['redondo', 'edmonds-olympic', 'titlow', 'mukilteo'],
  // Weather is pulled for three anchor points; each spot uses the nearest one.
  anchors: { north: [47.81, -122.38], central: [47.60, -122.34], south: [47.33, -122.37] },
  inat: { radiusKm: 0.6, perPage: 40, minGapMs: 1300, iconic: 'Mollusca,Animalia,Chromista,Plantae,Actinopterygii' },
  // Never show these at spot level (poaching risk or heavy conservation concern).
  sensitiveTaxa: ['Haliotis kamtschatkana'],
  regionalOnly: ['Pycnopodia helianthoides'],
  // Seasons used by hour rules. Dates are month-day, inclusive. Verify against posted signs.
  // Seasons by year (month-day, inclusive). Seattle sets summer dates each spring (2025: Memorial Day weekend to Labor Day); 2027 not announced, so default repeats 2026.
  seasons: { seattleSummer: { 2025: ['05-23', '09-01'], 2026: ['05-01', '09-30'], default: ['05-01', '09-30'] }, mukilteoSummer: { default: ['05-01', '09-30'] } },
  // Surge: apply the latest observed-minus-predicted water level to nearby lows, fading out over fadeHrs. Ignored when the reading is older than maxAgeHrs.
  surge: { maxAgeHrs: 12, fadeHrs: 18, minFt: 0.2 },
  // Adaptive experience: the most a learned preference can add to a Go Score, and how fast old signals fade.
  personal: { maxBonus: 6, halfLifeDays: 30 },
  map: {
    center: [-122.375, 47.62], zoom: 10.4,
    // Intertidal band drawing: typical zone widths in metres, exaggerated so they read at city zoom.
    zones: { highM: 25, midM: 45, lowM: 55, exaggerate: 2.6 },
    tiles: 'https://tiles.openfreemap.org/planet'
  },
  libs: { neaps: 'https://cdn.jsdelivr.net/npm/@neaps/tide-predictor@0.11.0/dist/index.js' },
  links: {
    wdfwPreserves: 'https://wdfw.wa.gov/fishing/management/mpa/marine-preserves',
    wdfw2005: 'https://wdfw.wa.gov/newsroom/news-release/portions-six-seattle-parks-designated-marine-preserves',
    seattleRule: 'https://seattle.gov/Documents/Departments/ParksAndRecreation/PoliciesPlanning/MarineReserveRule.pdf',
    doh: 'https://fortress.wa.gov/doh/biotoxin/biotoxin.html',
    noaa: 'https://tidesandcurrents.noaa.gov/stationhome.html?id=',
    nws: 'https://forecast.weather.gov/MapClick.php?',
    inat: 'https://www.inaturalist.org/observations?'
  }
};

// hours: open/close are clock times ('08:00') or sun events ('rise', 'set', 'dawn', 'dusk', with optional +/- minutes, e.g. 'set+30').
// summer: an override for a named season in CONFIG.seasons. verified: confirmed on the official page linked in src.
const PRESERVE_TXT = 'Seattle marine preserve (WAC 220-305-080): no removing organisms from the intertidal. Anything picked up must go back unharmed where it was found; finfish on hook and line are the only exception.';
const SEA_PRES = { wac: '220-305-080', links: [['https://app.leg.wa.gov/wac/default.aspx?cite=220-305-080', 'WAC 220-305-080'], ['https://seattle.gov/Documents/Departments/ParksAndRecreation/PoliciesPlanning/MarineReserveRule.pdf', 'Seattle Parks marine reserve rule']] };
CONFIG.spots = [
  { id: 'constellation', name: 'Constellation Park', area: 'Alki Point, West Seattle', sub: ['rock', 'cobble', 'sand'],
    hours: { open: '04:00', close: '23:30', src: 'Seattle Parks, Charles Richey Sr. Viewpoint page', verified: true },
    preserve: { name: 'Richey Viewpoint Marine Preserve', ...SEA_PRES },
    access: 'Part of Charles Richey Sr. Viewpoint. Street parking on Beach Dr SW near 63rd Ave SW; steps down to a broad rocky bench. Seattle Aquarium beach naturalists often set up here in summer.',
    link: 'https://www.seattle.gov/parks/allparks/charles-richey-sr-viewpoint' },
  { id: 'richey', name: 'Richey Viewpoint, Alki Point end', area: 'Alki Point, West Seattle', sub: ['rock', 'cobble'],
    hours: { open: '04:00', close: '23:30', src: 'Seattle Parks, Charles Richey Sr. Viewpoint page', verified: true },
    preserve: { name: 'Richey Viewpoint Marine Preserve', ...SEA_PRES },
    access: 'Same park as Constellation, west end. A hand-carry boat ramp sits near the foot of the western stairway; at low tide you can walk around toward Alki Point. The lighthouse grounds above are not public.',
    link: 'https://www.seattle.gov/parks/allparks/charles-richey-sr-viewpoint' },
  { id: 'emma', name: 'Emma Schmitz Memorial Overlook', area: 'Beach Dr SW, West Seattle', sub: ['rock', 'cobble'],
    hours: { open: '06:00', close: '22:00', src: 'Seattle Parks, Emma Schmitz page: 6 a.m. to 10 p.m.', verified: true },
    preserve: { name: 'Emma Schmitz Marine Preserve', ...SEA_PRES },
    access: 'Seawall walk along Beach Dr SW across from Me-Kwa-Mooks Park. The rocky beach below is reachable at low tide. Street parking only.',
    link: 'https://www.seattle.gov/parks/allparks/emma-schmitz-memorial-overlook' },
  { id: 'lincoln', name: 'Lincoln Park', area: 'Fauntleroy, West Seattle', sub: ['cobble', 'rock', 'sand'],
    hours: { open: '04:00', close: '23:30', src: 'Seattle Parks, Lincoln Park page: 4 a.m. to 11:30 p.m.', verified: true },
    preserve: { name: 'Lincoln Park Marine Preserve', ...SEA_PRES },
    access: 'Main lots off Fauntleroy Way SW, then trails down to the shoreline promenade. Best rock and cobble near Point Williams.',
    link: 'https://www.seattle.gov/parks/allparks/lincoln-park' },
  { id: 'discovery', name: 'Discovery Park, West Point beaches', area: 'Magnolia', sub: ['cobble', 'sand', 'rock'],
    hours: { open: '04:30', close: '23:00', src: 'Seattle Parks, Discovery Park page: 4:30 a.m. to 11 p.m.', verified: true },
    preserve: { name: 'Discovery Park Marine Preserve', ...SEA_PRES },
    access: 'Plan on walking: the beach lot is for ADA placard holders only, and the city is not issuing beach parking permits while the visitor center is closed. From the South Lot it is a steep trail down; South Beach wraps around West Point to North Beach.',
    link: 'https://www.seattle.gov/parks/allparks/discovery-park' },
  { id: 'golden', name: 'Golden Gardens Park', area: 'Ballard', sub: ['sand', 'cobble', 'rock'],
    hours: { open: '04:00', close: '23:30', summer: { season: 'seattleSummer', close: '22:30' }, src: 'Seattle Parks: 4 a.m. to 11:30 p.m.; summer hours 4 a.m. to 10:30 p.m. (May 1 to Sep 30 in 2026; 2027 dates not announced yet)', verified: true },
    preserve: { name: 'Golden Gardens Marine Preserve', ...SEA_PRES },
    access: 'Large lots off Seaview Pl NW. The richest rocks are at the north end, a short flat walk from the parking.',
    link: 'https://www.seattle.gov/parks/allparks/golden-gardens-park' },
  { id: 'carkeek', name: 'Carkeek Park', area: 'North Seattle', sub: ['sand', 'cobble', 'mud'],
    hours: { open: '04:00', close: '23:30', src: 'Seattle Parks default for parks without posted hours; the Carkeek page lists none', verified: false },
    preserve: { name: 'Carkeek Park Marine Preserve', ...SEA_PRES },
    access: 'Footbridge over the railroad tracks from the lower lot to the beach. Never cross the tracks anywhere else.',
    link: 'https://www.seattle.gov/parks/allparks/carkeek-park' },
  { id: 'sculpture', name: 'Olympic Sculpture Park pocket beach', area: 'Belltown waterfront', sub: ['cobble', 'sand'],
    hours: { open: 'rise-30', close: 'set+30', src: 'Seattle Art Museum: 30 minutes before sunrise to 30 minutes after sunset', verified: true },
    access: 'Restored pocket beach of relocated rock plus a tidal garden on the Elliott Bay side. Small and gentle, easy for kids; trains run along the park edge.',
    link: 'https://www.seattleartmuseum.org/visit/olympic-sculpture-park' },
  { id: 'seahurst', name: 'Seahurst Park', area: 'Burien', sub: ['cobble', 'sand', 'rock'],
    hours: { open: '08:00', close: 'set', src: 'City of Burien: 8 a.m. to sunset', verified: true },
    rules: [{ t: 'Burien is reported to designate Seahurst a Marine Reserve Area. Treat it as look, don\'t take.', v: 1 }],
    access: 'A few spots at the beach lot; the upper lot is about a ten-minute walk downhill. Rocks and cobble toward the north end.',
    link: 'https://www.burienwa.gov/SeahurstPark' },
  { id: 'desmoines', name: 'Des Moines Beach Park', area: 'Des Moines', sub: ['cobble', 'sand'],
    hours: { open: 'dawn', close: 'dusk', src: 'No posted hours found; assumed dawn to dusk', verified: false },
    access: 'Creek-mouth beach with cobble flats north and south of the creek.',
    link: 'https://www.desmoineswa.gov/' },
  { id: 'saltwater', name: 'Saltwater State Park', area: 'Des Moines', sub: ['sand', 'cobble'],
    hours: { open: '08:00', close: 'dusk', src: 'WA State Parks: 8 a.m. to dusk year round', verified: true },
    preserve: { name: 'Saltwater State Park Marine Preserve', wac: 'WDFW list', text: 'Saltwater State Park Marine Preserve is on WDFW\'s preserve list. Treat it as look, don\'t take, and check WDFW for current rules.' },
    rules: [{ t: 'WA State Parks: fishing and harvesting are prohibited in the artificial reef area.' }],
    access: 'State Parks lists Discover Pass fees for parking. Wide sand and cobble beach; the gate closes at dusk, which rules out most winter night lows.',
    link: 'https://parks.wa.gov/find-parks/state-parks/saltwater-state-park' },
  { id: 'redondo', name: 'Redondo Beach', area: 'Des Moines', sub: ['cobble', 'rock', 'sand'],
    hours: { open: 'dawn', close: 'dusk', src: 'No posted hours found; assumed dawn to dusk', verified: false },
    access: 'Boardwalk along Redondo Beach Dr S with a paid city lot. A local report says the lot now closes at dusk, so night visits may mean street parking. Popular with divers; rocky toe at the north end.',
    link: 'https://www.desmoineswa.gov/' },
  { id: 'edmonds-olympic', name: 'Olympic Beach, Edmonds', area: 'Edmonds waterfront', sub: ['sand', 'cobble'],
    hours: { open: 'rise', close: 'set', src: 'City of Edmonds: parks are open sunrise to sunset', verified: true },
    rules: [{ t: 'Edmonds beaches are beach sanctuaries: no devices for taking fish or other marine life on city beaches, and dogs are not allowed on the beach.' }],
    access: 'Beside the fishing pier, south of the ferry dock. The city lists rocky intertidal and sandy beach habitat here.',
    link: 'https://edmondswa.gov/services/parks___recreation/visit_a_park' },
  { id: 'edmonds-marina', name: 'Marina Beach Park, Edmonds', area: 'Edmonds', sub: ['sand', 'cobble'],
    hours: { open: 'rise', close: 'set', src: 'City of Edmonds: parks are open sunrise to sunset', verified: true },
    rules: [{ t: 'Edmonds beaches are beach sanctuaries: no devices for taking fish or other marine life on city beaches. Dogs only in the off-leash area to the south.' }],
    access: 'Sandy beach with some rocky intertidal south of the marina; good for moon snails and sand dwellers.',
    link: 'https://edmondswa.gov/services/parks___recreation/visit_a_park' },
  { id: 'richmond', name: 'Richmond Beach Saltwater Park', area: 'Shoreline', sub: ['cobble', 'sand'],
    hours: { open: 'dawn', close: 'dusk', src: 'Listings conflict (one says 10 a.m. to 9 p.m.); assumed dawn to dusk', verified: false },
    access: 'Pedestrian bridge over the railroad from the lower lot; steep walk from the upper lots.',
    link: 'https://www.shorelinewa.gov/' },
  { id: 'mukilteo', name: 'Mukilteo Lighthouse Park', area: 'Mukilteo', sub: ['sand', 'cobble'],
    hours: { open: '06:00', close: '22:00', summer: { season: 'mukilteoSummer', open: '04:00' }, src: 'Mukilteo park code: closed 10 p.m. to 6 a.m. Oct to Apr and 10 p.m. to 4 a.m. May to Sep', verified: true },
    access: 'Next to the ferry terminal. Paid parking, about $3 an hour. Mostly sand with cobble patches; ferry wakes surge up the beach.',
    link: 'https://www.mukilteowa.gov/Facilities/Facility/Details/Lighthouse-Park-4' },
  { id: 'dash', name: 'Dash Point State Park', area: 'Federal Way', sub: ['sand', 'mud'],
    hours: { open: '08:00', close: 'dusk', src: 'WA State Parks: 8 a.m. to dusk year round', verified: true },
    rules: [{ t: 'WA State Parks: clamming is not recommended here.' }],
    access: 'State Parks lists Discover Pass fees for parking. Underpass from the day-use lot to a very wide sand flat at low tide.',
    link: 'https://parks.wa.gov/find-parks/state-parks/dash-point-state-park' },
  { id: 'titlow', name: 'Titlow Park', area: 'Tacoma, by the Narrows', sub: ['cobble', 'rock', 'sand'],
    hours: { open: 'rise-30', close: 'set+30', src: 'Parks Tacoma: half an hour before sunrise to half an hour after sunset', verified: true },
    preserve: { name: 'Titlow Beach Marine Preserve', wac: '220-305-080', text: 'Titlow Beach Marine Preserve is closed to taking shellfish and wildlife and to commercial harvest of all fish, with a narrow recreational fishing exception (WAC 220-305-080).' },
    rules: [{ t: 'Parks Tacoma: stay at least 100 yards from seals and keep dogs leashed and away.' }],
    access: 'Lot at the foot of 6th Ave. Cross the railroad only at the marked crossing. Old ferry pilings host plumose anemones.',
    link: 'https://www.parkstacoma.gov/place/titlow-park-lodge/' }
];

// Field guide catalog. Original illustrated icons are drawn by icon(g, color).
// base: regional sample likelihood for December (0..1); pref: substrate affinity.
const ROCKY = { rock: 1, cobble: .7, sand: .15, mud: .1 };
const SANDY = { rock: .2, cobble: .4, sand: 1, mud: .7 };
const MIXED = { rock: .8, cobble: 1, sand: .5, mud: .4 };
const CREATURES = [
  ['ochre', 'Ochre sea star', 'Pisaster ochraceus', 'star', '#e8801f', 'Mid to low, on rock and mussel beds', 'Stiff, rough five-armed star in purple, orange or brown, with a net of small white spines on top.', 'Never pry a star off a rock: its tube feet tear.', .78, ROCKY],
  ['mottled', 'Mottled star', 'Evasterias troschelii', 'star', '#9a7aa8', 'Low zone, rock and pilings', 'Like an ochre star with longer, slimmer arms and a smoother, blotchy look in grey, brown or orange.', 'Leave it where it is; stars dry out fast in air.', .45, ROCKY],
  ['leather', 'Leather star', 'Dermasterias imbricata', 'star', '#c4683e', 'Low zone, rock', 'Smooth, slippery skin like wet leather, grey-blue with red-orange blotches.', 'Admire with eyes and a fingertip at most.', .32, ROCKY],
  ['blood', 'Blood star', 'Henricia leviuscula', 'star', '#c8102e', 'Low zone, under ledges', 'Small star with slender, smooth arms in vivid red-orange.', 'Look under ledges with a light rather than turning rocks.', .3, ROCKY],
  ['sunflower', 'Sunflower sea star', 'Pycnopodia helianthoides', 'star', '#c85a9e', 'Lowest tides and below', 'Huge, soft star with up to 24 arms. Rare since the 2013 wasting outbreak.', 'Report any sighting to researchers; never touch.', .05, ROCKY],
  ['aggregating', 'Aggregating anemone', 'Anthopleura elegantissima', 'anemone', '#6aa36f', 'Mid zone, packed mats on rock', 'Small green anemones with pink-tipped tentacles; closed ones wear a coat of shell bits.', 'Closed anemones are resting out of water. Don\'t poke them open.', .55, ROCKY],
  ['plumose', 'Plumose anemone', 'Metridium farcimen', 'plume', '#f1ece0', 'Lowest zone, pilings and boulders', 'Tall white or orange column topped with a soft, feathery crown.', 'Pilings are slick and sharp with barnacles. Look from the side.', .5, ROCKY],
  ['painted', 'Painted anemone', 'Urticina grebelnyi', 'anemone', '#c23b4b', 'Low zone, half buried in gravel', 'Thick column blotched red and green, with banded tentacles.', 'Step around gravel patches where they hide.', .3, MIXED],
  ['purplecrab', 'Purple shore crab', 'Hemigrapsus nudus', 'crab', '#6b3d7a', 'Mid zone, under rocks', 'Purple to red-brown crab with purple-spotted claws and hairless legs.', 'Lift rocks slowly, then set them back the same way up so crabs are not crushed.', .82, MIXED],
  ['hairycrab', 'Hairy shore crab', 'Hemigrapsus oregonensis', 'crab', '#7f8a5a', 'Mid zone, gravel and mud', 'Grey-green crab with hairy legs; more common on muddy cobble.', 'Same rule: rocks go back gently.', .55, { rock: .5, cobble: .9, sand: .4, mud: 1 }],
  ['redrock', 'Red rock crab', 'Cancer productus', 'crab', '#b8452f', 'Low zone and shallows', 'Big brick-red crab with black-tipped claws.', 'It pinches hard. Watch, don\'t handle.', .45, MIXED],
  ['kelpcrab', 'Kelp crab', 'Pugettia producta', 'crab', '#6b7a2c', 'Low zone, kelp and pilings', 'Smooth olive shield-shaped crab clinging to kelp.', 'Leave it on its kelp.', .35, ROCKY],
  ['hermit', 'Hairy hermit crab', 'Pagurus hirsutiusculus', 'hermit', '#a0522d', 'Mid zone pools', 'Hermit in a borrowed snail shell, with white-banded legs.', 'Empty shells are future homes. Leave them on the beach.', .6, MIXED],
  ['moonsnail', 'Lewis\'s moon snail', 'Neverita lewisii', 'snail', '#c9b28f', 'Low zone, sand', 'Huge round shell; the soft foot spreads wider than the shell. Lays rubbery sand-collar egg cases.', 'Sand collars are eggs. Leave them whole.', .4, SANDY],
  ['dogwinkle', 'Frilled dogwinkle', 'Nucella lamellosa', 'snail', '#d8c8a8', 'Mid zone, rock', 'Thick spindle shell, sometimes frilly; yellow egg capsules look like grains of rice.', 'Egg clusters are fragile. Look only.', .5, ROCKY],
  ['linedchiton', 'Lined chiton', 'Tonicella lineata', 'chiton', '#d65a5a', 'Low zone, on pink coralline algae', 'Small oval with eight plates and zigzag pink and white lines.', 'Chitons clamp down when touched; never pry one off.', .35, ROCKY],
  ['mossychiton', 'Mossy chiton', 'Mopalia muscosa', 'chiton', '#5b6b3a', 'Mid zone, rock', 'Eight dull plates ringed by a bristly, mossy-looking girdle.', 'Leave it attached.', .4, ROCKY],
  ['gumboot', 'Gumboot chiton', 'Cryptochiton stelleri', 'chiton', '#9b3b2b', 'Lowest zone', 'Brick-red rubbery oval up to a foot long; plates hidden under the skin.', 'Out of water it is stranded. Leave it in its pool.', .2, ROCKY],
  ['limpet', 'Shield limpet', 'Lottia pelta', 'limpet', '#8a7d6b', 'High to mid zone', 'Low ribbed cone, often checkered, on rock and mussel shells.', 'Limpets return to a home scar. Don\'t move them.', .6, ROCKY],
  ['mussel', 'Pacific blue mussel', 'Mytilus trossulus', 'mussel', '#2c3e5a', 'Mid zone beds', 'Smooth blue-black shells anchored by threads; beds shelter dozens of species.', 'Walk around mussel beds, not across them.', .7, ROCKY],
  ['barnacle', 'Acorn barnacle', 'Balanus glandula', 'barnacle', '#d9d2c3', 'High zone', 'White volcano-shaped shells; little doors on top open to feed underwater.', 'Each one is alive. Step on bare rock instead.', .9, { rock: 1, cobble: .9, sand: .2, mud: .1 }],
  ['hermissenda', 'Thick-horned nudibranch', 'Hermissenda crassicornis', 'nudi', '#7fc7e0', 'Low zone pools', 'Translucent body with an electric blue line and orange-tipped cerata.', 'Nudibranchs are soft and tiny. Photograph them in place.', .4, MIXED],
  ['shaggy', 'Shaggy mouse nudibranch', 'Aeolidia loui', 'nudi', '#b7a58a', 'Low zone, near anemones', 'Grey-brown nudibranch covered in shaggy cerata; it eats anemones.', 'Leave it where you find it.', .25, ROCKY],
  ['sealemon', 'Sea lemon', 'Peltodoris nobilis', 'nudi', '#f0c419', 'Low zone', 'Plump yellow nudibranch with a feathery gill plume on its back.', 'Look, photograph, leave.', .3, MIXED],
  ['cucumber', 'Orange sea cucumber', 'Cucumaria miniata', 'cucumber', '#e87b2a', 'Low zone crevices', 'Only the bright orange feeding tentacles usually show from a crack.', 'Touching makes it retract. Watch instead.', .25, ROCKY],
  ['urchin', 'Green sea urchin', 'Strongylocentrotus droebachiensis', 'urchin', '#7aa05a', 'Lowest zone', 'Short green spines; Puget Sound\'s common intertidal urchin.', 'Keep it underwater; don\'t lift it out.', .3, ROCKY],
  ['sculpin', 'Tidepool sculpin', 'Oligocottus maculosus', 'fish', '#7d8a5c', 'Mid zone pools', 'Small mottled fish that darts between pools and can find its way home.', 'No nets or buckets.', .55, MIXED],
  ['gunnel', 'Crescent gunnel', 'Pholis laeta', 'eel', '#b88a4a', 'Low zone, under wet rocks', 'Eel-like fish with a row of light crescents along its back.', 'Put its rock back so it stays wet.', .4, MIXED],
  ['sugarkelp', 'Sugar kelp', 'Saccharina latissima', 'kelp', '#8a6a2a', 'Lowest zone', 'Single long ruffled golden-brown blade.', 'Slippery. Step on bare rock.', .45, ROCKY],
  ['ulva', 'Sea lettuce', 'Ulva', 'lettuce', '#5fb34a', 'Mid zone', 'Bright green sheets thin as tissue.', 'Very slippery footing.', .75, MIXED],
  ['eelgrass', 'Eelgrass', 'Zostera marina', 'grass', '#4f8a3a', 'Lowest zone, sand and mud', 'A flowering plant with long green ribbons; a nursery for young fish and crabs.', 'Walk around eelgrass beds.', .5, SANDY],
  ['rockweed', 'Rockweed', 'Fucus distichus', 'kelp', '#8d7a2e', 'High to mid zone', 'Olive-brown branching seaweed with swollen tips.', 'Slippery. Shelters animals underneath when the tide is out.', .8, ROCKY],
  ['redoctopus', 'East Pacific red octopus', 'Octopus rubescens', 'octopus', '#c0392b', 'Low zone, under rocks and among kelp', 'Small octopus whose arms reach about 30 to 40 cm; it can shift from brick red to brown or mottled white. Look under rocks and around kelp holdfasts at the lowest tides.', 'Lift rocks slowly and set them back; never pull an octopus out of its den.', .12, MIXED],
  ['octopus', 'Giant Pacific octopus', 'Enteroctopus dofleini', 'octopus', '#b5523b', 'Extreme lows, under big boulders', 'Rare in the intertidal; reddish skin that changes texture and color.', 'Never touch. Give it space and a quiet exit.', .06, ROCKY]
].map(([id, name, sci, g, color, zone, tips, note, base, pref]) => ({ id, name, sci, g, color, zone, tips, note, base, pref }));
const CBY = Object.fromEntries(CREATURES.map(c => [c.id, c]));
// Where each animal lives, as the tide height (ft, MLLW) that uncovers that zone. Approximate, for Puget Sound.
const ZONES = { high: { ft: 8, label: 'High zone' }, mid: { ft: 4, label: 'Mid zone' }, low: { ft: 1, label: 'Low zone' }, lowest: { ft: -1, label: 'Lowest zone' }, extreme: { ft: -2.5, label: 'Extreme lows only' } };
const ZK = { ochre: 'mid', mottled: 'low', leather: 'low', blood: 'low', sunflower: 'extreme', aggregating: 'mid', plumose: 'lowest', painted: 'low', purplecrab: 'mid', hairycrab: 'mid', redrock: 'low', kelpcrab: 'low', hermit: 'mid', moonsnail: 'low', dogwinkle: 'mid', linedchiton: 'low', mossychiton: 'mid', gumboot: 'lowest', limpet: 'high', mussel: 'mid', barnacle: 'high', hermissenda: 'low', shaggy: 'low', sealemon: 'low', cucumber: 'lowest', urchin: 'lowest', sculpin: 'mid', gunnel: 'low', sugarkelp: 'lowest', ulva: 'mid', eelgrass: 'lowest', rockweed: 'high', octopus: 'extreme', redoctopus: 'lowest' };
for (const c of CREATURES) c.zk = ZK[c.id];
const ICONIC_G = { Mollusca: 'snail', Chromista: 'kelp', Plantae: 'lettuce', Actinopterygii: 'fish', Animalia: 'crab' };

// ============================ 2. UTIL ============================
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HOUR = 3600e3, DAY = 864e5, MIN = 6e4;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmtParts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', weekday: 'short' });
function la(t) { // wall-clock parts in Pacific time
  const o = {}; for (const p of fmtParts.formatToParts(new Date(t))) o[p.type] = p.value;
  return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, wd: o.weekday };
}
function laDate(y, mo, d, h = 0, mi = 0) { // Pacific wall clock -> epoch ms (handles DST)
  const want = Date.UTC(y, mo - 1, d, h, mi); let t = want + 8 * HOUR;
  for (let i = 0; i < 3; i++) { const p = la(t); const got = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi); if (got === want) break; t += want - got; }
  return t;
}
const dayKey = t => { const p = la(t); return p.y * 10000 + p.mo * 100 + p.d; };
const fT = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
const fD = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', month: 'short', day: 'numeric' });
const fWD = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'long' });
const time = t => fT.format(t);
const date = t => fD.format(t);
const ft = h => (Math.abs(h) < .05 ? '' : h < 0 ? '−' : '+') + Math.abs(h).toFixed(1) + ' ft';
function relDay(t, now = Date.now()) { // "tonight", "tomorrow morning", "Friday evening". Hours before 4 AM belong to the night before.
  const hr = la(t).h, late = hr < 4, d0 = late ? t - 4 * HOUR : t, n0 = late || la(now).h < 4 ? now - 4 * HOUR : now;
  const dd = Math.round((laDate(...ymd(d0)) - laDate(...ymd(n0))) / DAY), part = late || hr >= 21 ? 'night' : hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening';
  if (dd === 0) return hr >= 17 || late ? 'tonight' : `this ${part}`;
  return dd === 1 ? `tomorrow ${part}` : `${fWD.format(d0)} ${part}`;
}
function ymd(t) { const p = la(t); return [p.y, p.mo, p.d]; }
function ago(ts) {
  if (!ts) return 'never'; const m = Math.round((Date.now() - ts) / MIN);
  if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; if (m < 36 * 60) return Math.round(m / 60) + ' h ago';
  return 'on ' + date(ts);
}
function dur(ms) { const m = Math.max(0, Math.round(ms / MIN)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60; return d ? `${d} d ${h} h` : h ? `${h} h ${mi} m` : `${mi} min`; }
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
const km = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.hypot(x, y) * 6371; };

// localStorage, wrapped so the page works when storage is missing or throws
const store = {
  get(k) { try { const v = localStorage.getItem('sltl:' + k); return v ? JSON.parse(v) : null; } catch { return null; } },
  set(k, v) { try { localStorage.setItem('sltl:' + k, JSON.stringify(v)); } catch { /* quota or blocked */ } }
};

// fetch JSON with timeout, retry and exponential backoff; honours Retry-After on 429/503.
// A network or CORS error retries once; an HTTP 4xx (other than 429) fails at once.
const hostFails = {};
async function fetchJSON(url, { timeout = 9000, retries = 2 } = {}) {
  const host = new URL(url).host; let last;
  if (hostFails[host] && Date.now() - hostFails[host] < 5 * MIN) retries = 0; // host just failed: don't hammer it
  for (let i = 0; i <= retries; i++) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), timeout);
    try {
      const r = await fetch(url, { signal: ac.signal, headers: { Accept: 'application/geo+json, application/json' } });
      clearTimeout(tm);
      if (r.status === 429 || r.status === 503) { last = new Error('HTTP ' + r.status + ' (rate limited)'); await sleep(Math.max((+r.headers.get('Retry-After') || 0) * 1000, 1500 * 2 ** i)); continue; }
      if (!r.ok) { last = new Error('HTTP ' + r.status); if (r.status < 500) break; await sleep(1000 * 2 ** i); continue; }
      let data; try { data = await r.json(); } catch { last = new Error('unreadable response (bad JSON)'); break; }
      delete hostFails[host]; return data;
    } catch (e) {
      clearTimeout(tm); last = e.name === 'AbortError' ? new Error('timed out') : new Error('network or CORS blocked');
      if (i < Math.min(retries, 1)) await sleep(700 * 2 ** i); else break;
    }
  }
  hostFails[host] = Date.now();
  throw last;
}
// Polite request queue for iNaturalist (stays well under 60 requests a minute).
let inatChain = Promise.resolve();
function inatFetch(url) { const p = inatChain.then(() => fetchJSON(url, { retries: 1 })); inatChain = p.catch(() => {}).then(() => sleep(CONFIG.inat.minGapMs)); return p; }

// ============================ 3. ADAPTERS ============================
// Contract: fetch(arg) -> { data, source, sourceUrl, fetchedAt, status, note?, error? }
// Order: live -> last good cached copy (localStorage) -> fallback (computed, static or sample).
function adapter({ key, source, sourceUrl, maxAgeMs, live, fallback, skip }) {
  return {
    async fetch(arg) {
      const ck = 'env:' + key + (arg ? ':' + arg : '');
      const url = typeof sourceUrl === 'function' ? sourceUrl(arg) : sourceUrl;
      if (live && !(skip && skip(arg))) {
        try {
          const data = await live(arg);
          const env = { data, source, sourceUrl: url, fetchedAt: Date.now(), status: 'live' };
          store.set(ck, env); return env;
        } catch (err) {
          const c = store.get(ck);
          if (c && Date.now() - c.fetchedAt < maxAgeMs) return { ...c, status: 'cached', error: err.message };
          const fb = await fallback(arg); return { ...fb, error: err.message };
        }
      }
      return fallback(arg);
    }
  };
}
const noaaDay = t => { const p = la(t); return `${p.y}${String(p.mo).padStart(2, '0')}${String(p.d).padStart(2, '0')}`; };
const noaaUrl = q => 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?application=seattle_low_tide_live&format=json&units=english&time_zone=lst_ldt&' + q;
const parseNoaaT = s => { const [d, tm] = s.split(' '); const [y, mo, dd] = d.split('-'); const [h, mi] = tm.split(':'); return laDate(+y, +mo, +dd, +h, +mi); };

// --- Tides. Live: NOAA CO-OPS hilo per station (official, includes subordinate offsets) and cosine interpolation between extremes.
//     Fallback: the same NOAA harmonic constants computed in the browser (neaps), or a synthetic SAMPLE curve.
let NEAPS = null;
const neapsReady = import(CONFIG.libs.neaps).then(m => { NEAPS = m; }).catch(() => { NEAPS = null; });
const tideWindow = () => { const t0 = Date.now() - 1.5 * DAY; return [t0, t0 + (CONFIG.horizonDays + 2.5) * DAY]; };
const usedStations = () => [...new Set(['9447130', ...Object.values(DATA.tide.assign).map(a => a.station)])]; // Seattle always: clock default and surge reference
const tidesAdapter = adapter({
  key: 'tides', source: 'NOAA CO-OPS', maxAgeMs: 2 * DAY,
  sourceUrl: () => CONFIG.links.noaa + '9447130',
  live: async () => {
    const [t0, t1] = tideWindow(); const out = {};
    for (const id of usedStations()) {
      const j = await fetchJSON(noaaUrl(`product=predictions&datum=MLLW&interval=hilo&station=${id}&begin_date=${noaaDay(t0)}&end_date=${noaaDay(t1)}`), { retries: 1 });
      if (!j.predictions) throw new Error(j.error?.message || 'no predictions');
      out[id] = { ex: j.predictions.map(p => ({ t: parseNoaaT(p.t), h: +p.v, type: p.type })) };
    }
    return { mode: 'noaa', stations: out };
  },
  fallback: () => tidesFallback()
});
// Official NOAA hilo tables embedded at build (minutes since t0, height in thousandths of a foot, 1 = high).
const OFF = (() => { const o = DATA.official, t0 = Date.parse(o.t0), m = {}; for (const [id, rows] of Object.entries(o.rows)) m[id] = rows.map(([mi, h, ty]) => ({ t: t0 + mi * MIN, h: h / 1000, type: ty ? 'H' : 'L' })); return m; })();
function officialFor(id) { // NOAA subordinate predictions are the reference station's predictions plus published offsets
  const st = DATA.tide.stations[id], ref = OFF[st.ref]; if (!ref) return null; const o = st.offsets; if (!o) return ref.map(e => ({ ...e }));
  return ref.map(e => { const H = e.type === 'H', k = H ? o.height.high : o.height.low; return { t: e.t + (H ? o.time.high : o.time.low) * MIN, h: o.height.type === 'fixed' ? e.h + k * FT : e.h * k, type: e.type }; });
}
function interpTl(a, t) { let lo = 0, hi = a.length - 1; if (t <= a[0][0]) return a[0][1]; if (t >= a[hi][0]) return a[hi][1]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m][0] <= t) lo = m; else hi = m; } return a[lo][1] + (a[hi][1] - a[lo][1]) * (t - a[lo][0]) / (a[hi][0] - a[lo][0]); }
function warp(tl, cex, oex) { // map each official segment onto the matching computed segment, keeping the computed shape
  const near = e => { let best = null, bd = 2 * HOUR; for (const c of cex) { if (c.type !== e.type) continue; const d = Math.abs(c.t - e.t); if (d < bd) { bd = d; best = c; } } return best; };
  const pairs = oex.map(e => [e, near(e)]), out = []; let j = 0;
  for (const [t, h] of tl) {
    if (t < oex[0].t || t > oex.at(-1).t) { out.push([t, h]); continue; }
    while (j < pairs.length - 2 && pairs[j + 1][0].t <= t) j++;
    const [E0, C0] = pairs[j], [E1, C1] = pairs[j + 1], f = (t - E0.t) / (E1.t - E0.t);
    if (C0 && C1 && C1.t > C0.t && C1.h !== C0.h) { const s = (interpTl(tl, C0.t + f * (C1.t - C0.t)) - C0.h) / (C1.h - C0.h); out.push([t, E0.h + s * (E1.h - E0.h)]); }
    else out.push([t, E0.h + (E1.h - E0.h) * (1 - Math.cos(Math.PI * f)) / 2]);
  }
  return out;
}
async function tidesFallback() {
    await neapsReady;
    const [t0, t1] = tideWindow(); const out = {};
    if (NEAPS) {
      const preds = {};
      for (const id of usedStations()) {
        const st = DATA.tide.stations[id], ref = DATA.tide.refs[st.ref];
        const p = preds[ref.id] ||= NEAPS.createTidePredictor(ref.c.map(([name, amplitude, phase]) => ({ name, amplitude, phase })), { offset: ref.msl_mllw });
        const o = st.offsets || undefined, a = new Date(t0), b = new Date(t1);
        out[id] = {
          ex: p.getExtremesPrediction({ start: a, end: b, offsets: o }).map(e => ({ t: +e.time, h: e.level * FT, type: e.high ? 'H' : 'L' })),
          tl: p.getTimelinePrediction({ start: a, end: b, timeFidelity: 600, offsets: o }).map(e => [+e.time, e.level * FT])
        };
      }
      // Swap in NOAA's official predictions where we have them (embedded tables for Seattle and Tacoma plus NOAA's subordinate offsets),
      // and warp the computed curve so it passes exactly through the official highs and lows.
      let offEnd = 0;
      for (const id of Object.keys(out)) {
        const off = officialFor(id); if (!off) continue;
        const a = off[0].t, b = off.at(-1).t, inWin = off.filter(e => e.t >= t0 && e.t <= t1), cex = out[id].ex;
        if (inWin.length < 2) continue;
        out[id] = { ex: [...cex.filter(e => e.t < a - HOUR).map(e => ({ ...e, calc: 1 })), ...inWin, ...cex.filter(e => e.t > b + HOUR).map(e => ({ ...e, calc: 1 }))], tl: warp(out[id].tl, cex, inWin) };
        offEnd = Math.max(offEnd, b);
      }
      const official = offEnd > Date.now();
      return { data: { mode: official ? 'official' : 'harmonic', stations: out, offEnd }, source: official ? 'NOAA tide tables' : 'NOAA harmonic constants, computed here',
        sourceUrl: official ? CONFIG.links.noaa + '9447130' : 'https://github.com/openwatersio/tide-database', fetchedAt: official ? (DATA.official.fetchedAt || DATA.checkedAt) : Date.now(), status: official ? 'cached' : 'computed',
        note: official ? `Official NOAA predictions for Seattle and Tacoma, fetched ${date(DATA.official.fetchedAt || DATA.checkedAt)}, with NOAA's offsets for the other stations, through ${date(offEnd)}${la(offEnd).y !== la(Date.now()).y ? ', ' + la(offEnd).y : ''}. Later dates are computed from NOAA's harmonic constants (about ±0.2 ft) and marked ≈.` : DATA.check.note };
    }
    // Last resort: a synthetic mixed semidiurnal curve so the UI still works. Clearly SAMPLE.
    for (const id of usedStations()) {
      const ex = [], tl = [];
      for (let t = t0; t <= t1; t += 600e3) { const x = (t - Date.UTC(2026, 0, 1)) / HOUR; tl.push([t, 6.6 + 3.5 * Math.cos(2 * Math.PI * x / 12.42) + 2.6 * Math.cos(2 * Math.PI * x / 23.93 + 1) + 1.2 * Math.cos(2 * Math.PI * x / 354)]); }
      for (let i = 1; i < tl.length - 1; i++) { const [a, b, c] = [tl[i - 1][1], tl[i][1], tl[i + 1][1]]; if (b < a && b <= c) ex.push({ t: tl[i][0], h: b, type: 'L' }); if (b > a && b >= c) ex.push({ t: tl[i][0], h: b, type: 'H' }); }
      out[id] = { ex, tl };
    }
    return { data: { mode: 'synthetic', stations: out }, source: 'Synthetic tide', sourceUrl: '', fetchedAt: Date.now(), status: 'sample' };
}

// --- Observed water level at Seattle (9447130), refreshed every 6 minutes. Falls back to the embedded snapshot.
const obsAdapter = adapter({
  key: 'obs', source: 'NOAA CO-OPS water level, 9447130', maxAgeMs: 12 * HOUR, sourceUrl: CONFIG.links.noaa + '9447130',
  live: async () => {
    const j = await fetchJSON(noaaUrl('product=water_level&datum=MLLW&station=9447130&range=26'), { retries: 1 });
    if (!j.data) throw new Error(j.error?.message || 'no data');
    let temp = null;
    try { const w = await fetchJSON(noaaUrl('product=water_temperature&station=9447130&range=3'), { retries: 0 }); if (w.data?.length) temp = +w.data.at(-1).v; } catch { /* not reported here */ }
    return { rows: j.data.filter(d => d.v !== '').map(d => [parseNoaaT(d.t), +d.v]), temp };
  },
  fallback: () => obsSnapshot()
});
// Embedded snapshot of real readings taken when this page was built, shown as cached with its true age.
function obsSnapshot() { return { data: { rows: DATA.obs.rows.map(([t, v]) => [parseNoaaT(t), v]), temp: null }, source: 'NOAA CO-OPS water level, 9447130' + (DATA.hosted ? ' (updated hourly)' : ' (snapshot)'), sourceUrl: CONFIG.links.noaa + '9447130', fetchedAt: DATA.obs.fetchedAt, status: 'cached' }; }

// --- Weather: NWS forecastHourly per anchor point, plus active alerts. Points lookups cached for 7 days.
const nwsPoint = async key => {
  const c = store.get('pt:' + key); if (c && Date.now() - c.at < 7 * DAY) return c;
  const [lat, lon] = CONFIG.anchors[key]; const j = await fetchJSON(`https://api.weather.gov/points/${lat},${lon}`, { retries: 1, timeout: 6000 });
  const v = { hourly: j.properties.forecastHourly, at: Date.now() }; store.set('pt:' + key, v); return v;
};
const weatherAdapter = adapter({
  key: 'wx', source: 'National Weather Service', maxAgeMs: 3 * HOUR,
  skip: () => !!(DATA.hosted && NWS && Date.now() - NWS.fetchedAt < 3 * HOUR), // on the hosted site the hourly refresh is used while fresh
  sourceUrl: k => CONFIG.links.nws + `lat=${CONFIG.anchors[k][0]}&lon=${CONFIG.anchors[k][1]}`,
  live: async key => {
    const pt = await nwsPoint(key); const [lat, lon] = CONFIG.anchors[key];
    const f = await fetchJSON(pt.hourly, { retries: 1, timeout: 6000 });
    let alerts = [];
    try { const a = await fetchJSON(`https://api.weather.gov/alerts/active?point=${lat},${lon}`, { retries: 0 }); alerts = a.features.map(x => ({ event: x.properties.event, headline: x.properties.headline, onset: Date.parse(x.properties.onset || x.properties.effective), ends: Date.parse(x.properties.ends || x.properties.expires) })); } catch { /* alerts optional */ }
    return { hours: f.properties.periods.map(p => ({ t: Date.parse(p.startTime), temp: p.temperature, wind: Math.max(...(p.windSpeed.match(/\d+/g) || [0]).map(Number)), dir: p.windDirection, pop: p.probabilityOfPrecipitation?.value ?? 0, short: p.shortForecast })), alerts };
  },
  fallback: key => NWS ? { data: { hours: [], alerts: [] }, source: 'National Weather Service forecast grids' + (DATA.hosted ? ' (updated hourly)' : ' (snapshot)'), sourceUrl: CONFIG.links.nws + `lat=${CONFIG.anchors[key][0]}&lon=${CONFIG.anchors[key][1]}`, fetchedAt: NWS.fetchedAt, status: 'cached' } : { data: sampleWeather(key), source: 'Sample weather', sourceUrl: '', fetchedAt: Date.now(), status: 'sample' }
});
function sampleWeather(key) { // December-like pattern: fronts every few days, breezy afternoons, 35 to 48 F
  const hours = []; const t0 = Math.floor(Date.now() / HOUR) * HOUR - 12 * HOUR; const off = { north: .3, central: 0, south: -.4 }[key];
  for (let i = 0; i < 168; i++) {
    const t = t0 + i * HOUR, h = la(t).h, day = Math.floor((t - Date.UTC(2026, 0, 1)) / DAY);
    const front = .5 + .5 * Math.sin(day * 1.9 + 1.3), r = hash(key + day + ':' + h);
    hours.push({ t, temp: Math.round(40 + 4 * Math.sin((h - 9) / 24 * 2 * Math.PI) + 3 * front + off), wind: Math.round(4 + 11 * front * (.6 + .4 * Math.sin((h - 6) / 24 * 2 * Math.PI)) + 3 * r),
      dir: ['S', 'SSW', 'SW', 'N'][Math.floor(front * 3.9)], pop: Math.round(clamp(front * 90 - 15 + 20 * r, 5, 95)), short: front > .65 ? 'Rain' : front > .4 ? 'Chance Showers' : 'Mostly Cloudy' });
  }
  return { hours, alerts: [] };
}

// --- Light: SunCalc in the browser, with a compact solar fallback if the library is missing.
const sunCache = {};
function sunTimes(t, lat, lon) {
  const k = dayKey(t) + ':' + lat.toFixed(2); if (sunCache[k]) return sunCache[k];
  const noon = laDate(...ymd(t), 12, 0); let r;
  if (window.SunCalc) { const s = SunCalc.getTimes(new Date(noon), lat, lon); r = { dawn: +s.dawn, rise: +s.sunrise, set: +s.sunset, dusk: +s.dusk }; }
  else { // NOAA-style approximation, good to a few minutes
    const n = (noon - Date.UTC(2000, 0, 1, 12)) / DAY, L = (280.46 + .9856474 * n) % 360, g = (357.528 + .9856003 * n) * Math.PI / 180;
    const lam = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * Math.PI / 180, dec = Math.asin(Math.sin(23.44 * Math.PI / 180) * Math.sin(lam));
    const eot = 4 * (L - Math.atan2(Math.cos(23.44 * Math.PI / 180) * Math.sin(lam), Math.cos(lam)) * 180 / Math.PI); const eq = ((eot + 720) % 1440 + 1440) % 1440 - 720;
    const solarNoon = Date.UTC(...ymd(t).map((v, i) => i === 1 ? v - 1 : v)) + (720 - 4 * lon - eq) * MIN;
    const ha = a => Math.acos((Math.sin(a * Math.PI / 180) - Math.sin(lat * Math.PI / 180) * Math.sin(dec)) / (Math.cos(lat * Math.PI / 180) * Math.cos(dec))) * 180 / Math.PI * 4 * MIN;
    r = { dawn: solarNoon - ha(-6), rise: solarNoon - ha(-.833), set: solarNoon + ha(-.833), dusk: solarNoon + ha(-6) };
  }
  return sunCache[k] = r;
}
function lightAt(t, lat, lon) { const s = sunTimes(t, lat, lon); return t >= s.rise && t <= s.set ? 'day' : (t >= s.dawn && t < s.rise) || (t > s.set && t <= s.dusk) ? 'twilight' : 'night'; }
function moon(t) {
  if (!window.SunCalc) return null; const m = SunCalc.getMoonIllumination(new Date(t)); const p = m.phase;
  const name = p < .03 || p > .97 ? 'New moon' : p < .22 ? 'Waxing crescent' : p < .28 ? 'First quarter' : p < .47 ? 'Waxing gibbous' : p < .53 ? 'Full moon' : p < .72 ? 'Waning gibbous' : p < .78 ? 'Last quarter' : 'Waning crescent';
  return { name, frac: m.fraction };
}

// --- Hours (static per spot, linked to the official page)
function inSeason(t, key) { const p = la(t), sea = CONFIG.seasons[key], [a, b] = sea[p.y] || sea.default, md = p.mo * 100 + p.d, n = x => +x.replace('-', ''); return md >= n(a) && md <= n(b); }
function hourTok(t, tok, sun) { // clock time or sun event on the Pacific calendar day containing t
  const m = /^(rise|set|dawn|dusk)([+-]\d+)?$/.exec(tok);
  if (m) return sun[m[1]] + (+(m[2] || 0)) * MIN;
  const [h, mi] = tok.split(':').map(Number); return laDate(...ymd(t), h, mi);
}
function hoursOn(spot, t) { const h = spot.hours, sun = sunTimes(t, spot.lat, spot.lon), sea = h.summer && inSeason(t, h.summer.season) ? h.summer : {};
  return { open: hourTok(t, sea.open || h.open, sun), close: hourTok(t, sea.close || h.close, sun) }; }
const isOpen = (spot, t) => { const o = hoursOn(spot, t); return t >= o.open && t <= o.close; };
function openFrac(spot, a, b) { let n = 0, k = 0; for (let t = a; t <= b; t += 10 * MIN) { k++; if (isOpen(spot, t)) n++; } return k ? n / k : 0; }

// --- Rules and closures (static in Phase 1, every item linked and flagged)
const rulesAdapter = { fetch: () => ({ data: null, source: 'WDFW WAC 220-302, Seattle Parks Marine Reserve rule, WA DOH', sourceUrl: CONFIG.links.wdfwPreserves, fetchedAt: DATA.checkedAt, status: 'static' }) };

// --- Creatures: iNaturalist species counts near each spot for the current month (all years), cached a day.
//     Only aggregate counts are used; no coordinates are read, so obscured locations are never touched.
const creaturesAdapter = adapter({
  key: 'inat', source: 'iNaturalist (research grade)', maxAgeMs: 3 * DAY,
  skip: () => !!(DATA.hosted && INAT && Date.now() - INAT.fetchedAt < 3 * DAY), // same list the animal finder uses
  sourceUrl: id => { const s = SPOT[id]; return CONFIG.links.inat + `lat=${s.q[0]}&lng=${s.q[1]}&radius=${CONFIG.inat.radiusKm}&quality_grade=research&month=${la(Date.now()).mo}`; },
  live: async id => {
    const s = SPOT[id], c = store.get('env:inat:' + id);
    if (c && Date.now() - c.fetchedAt < CONFIG.refresh.creaturesHrs * HOUR) return c.data; // cache at least a day
    const j = await inatFetch(`https://api.inaturalist.org/v1/observations/species_counts?lat=${s.q[0]}&lng=${s.q[1]}&radius=${CONFIG.inat.radiusKm}&quality_grade=research&month=${la(Date.now()).mo}&iconic_taxa=${CONFIG.inat.iconic}&per_page=${CONFIG.inat.perPage}`);
    const rows = j.results.filter(r => !r.taxon.threatened && !CONFIG.sensitiveTaxa.includes(r.taxon.name) && !CONFIG.regionalOnly.includes(r.taxon.name));
    return rows.map(r => {
      const cat = CREATURES.find(c => c.sci === r.taxon.name || r.taxon.name.startsWith(c.sci + ' '));
      const ph = r.taxon.default_photo;
      return { id: cat ? cat.id : 'x' + r.taxon.id, name: r.taxon.preferred_common_name || r.taxon.name, sci: r.taxon.name, n: r.count, L: r.count / (r.count + 3),
        photo: ph ? { url: ph.medium_url || ph.square_url, by: ph.attribution, lic: ph.license_code } : null, iconic: r.taxon.iconic_taxon_name };
    }).map(r => { if (!CBY[r.id]) CBY[r.id] = { id: r.id, name: r.name, sci: r.sci, g: ICONIC_G[r.iconic] || 'crab', color: '#8fb9c9', zone: 'Recorded near this beach on iNaturalist', tips: 'Not in our field guide yet. Check the iNaturalist page for ID help.', note: 'Look, don\'t take.', base: 0, pref: {}, ext: true }; return r; }).sort((a, b) => b.L - a.L);
  },
  fallback: id => { const l = inatList(id); return l ? { data: l, source: 'iNaturalist research-grade sightings within 1 km' + (DATA.hosted ? ' (updated daily)' : ' (snapshot)'), sourceUrl: CONFIG.links.inat + `lat=${SPOT[id].q[0]}&lng=${SPOT[id].q[1]}&radius=1&quality_grade=research`, fetchedAt: INAT.fetchedAt, status: 'cached' } : { data: sampleCreatures(id), source: 'Sample creature list', sourceUrl: '', fetchedAt: Date.now(), status: 'sample' }; }
});
// --- iNaturalist snapshot (research-grade counts within 1 km, all years and Nov to Feb). Coordinates are never read.
const INAT = DATA.live?.inat || null;
const INAT_ID = {}; // CBY id per iNaturalist species index
function cap1(x) { return x ? x[0].toUpperCase() + x.slice(1) : x; }
if (INAT) {
  const bySci = Object.fromEntries(CREATURES.map(c => [c.sci, c.id]));
  INAT.species.forEach(([tid, sci, common, g, zone, color, lab, ph], i) => {
    const id = bySci[sci] || 'i' + tid; INAT_ID[i] = id;
    if (!CBY[id]) CBY[id] = { id, name: common || sci, sci, g, color, zone: `${cap1(ZONES[zone].label)} (typical for a ${lab})`, zk: zone, tips: `A ${lab} recorded near these beaches on iNaturalist. Not in our field guide yet; the iNaturalist page has ID photos.`, note: 'Look, don\'t take.', base: 0, pref: {}, ext: true, lab };
    CBY[id].tid = tid; CBY[id].lab = CBY[id].lab || lab; if (ph) CBY[id].photo = { url: ph[0], by: ph[1], lic: ph[2] };
  });
}
const INAT_IDX = Object.fromEntries(Object.entries(INAT_ID).map(([i, id]) => [id, +i]));
function inatAt(spotId) { return INAT?.loc[spotId] || null; }
const INAT_TOT = (() => { if (!INAT) return null; const n = {}, mx = {}; let m = 0;
  for (const v of Object.values(INAT.loc)) { m += v.m; for (const [i, a] of v.s) { n[i] = (n[i] || 0) + a; mx[i] = Math.max(mx[i] || 0, a); } }
  return { n, mx, m }; })();
function inatList(spotId) {
  const L = inatAt(spotId); if (!L) return null; const best = Math.max(1, ...L.s.map(([, a, w]) => w * 2 + a * .5));
  return L.s.map(([i, a, w]) => ({ id: INAT_ID[i], name: CBY[INAT_ID[i]].name, sci: CBY[INAT_ID[i]].sci, n: a, nw: w, L: clamp((w * 2 + a * .5) / best * .95), photo: CBY[INAT_ID[i]].photo || null }))
    .filter(c => !CONFIG.regionalOnly.includes(c.sci)).sort((x, y) => y.L - x.L);
}
const GROUP_HAB = { octopus: { rock: 1, cobble: .9, sand: .4, mud: .3 }, nudi: { rock: 1, cobble: .8, sand: .4, mud: .3 }, star: { rock: 1, cobble: .8, sand: .3, mud: .2 }, anemone: { rock: 1, cobble: .8, sand: .5, mud: .3 }, chiton: { rock: 1, cobble: .7, sand: .1, mud: .1 }, crab: { rock: .9, cobble: 1, sand: .5, mud: .5 }, hermit: { rock: .9, cobble: 1, sand: .5, mud: .4 }, fish: { rock: 1, cobble: .9, sand: .5, mud: .4 }, eel: { rock: .9, cobble: 1, sand: .6, mud: .5 }, snail: { rock: .9, cobble: .9, sand: .6, mud: .5 }, mussel: { rock: 1, cobble: .8, sand: .5, mud: .6 }, cucumber: { rock: 1, cobble: .8, sand: .4, mud: .3 }, urchin: { rock: 1, cobble: .7, sand: .2, mud: .1 }, plume: { rock: .9, cobble: .7, sand: .7, mud: .6 }, kelp: { rock: 1, cobble: .8, sand: .2, mud: .1 }, lettuce: { rock: .9, cobble: .9, sand: .6, mud: .6 }, grass: { rock: .1, cobble: .3, sand: 1, mud: .9 }, limpet: { rock: 1, cobble: .7, sand: .1, mud: .1 }, barnacle: { rock: 1, cobble: .8, sand: .1, mud: .1 } };
// How likely a species is to live at a beach: sightings there, how hard people have looked, and whether the shore suits it.
function presence(spotId, cid) {
  const k = CBY[cid], s = SPOT[spotId], L = inatAt(spotId); if (!k || !L || !s) return null;
  const i = INAT_IDX[cid], row = i != null ? L.s.find(r => r[0] === i) : null;
  const n = row ? row[1] : 0, nw = row ? row[2] : 0, tot = i != null ? INAT_TOT.n[i] || 0 : 0, mx = i != null ? INAT_TOT.mx[i] || 1 : 1;
  const hab = Math.max(...s.sub.map(x => (k.pref && k.pref[x] != null) ? k.pref[x] : GROUP_HAB[k.g]?.[x] ?? .6));
  const expect = tot / Math.max(1, INAT_TOT.m) * L.m; // sightings we'd expect here if it were as common as elsewhere
  const dive = CONFIG.diveSites.includes(spotId);
  let p, state;
  if (n > 0) { p = (.35 + .65 * Math.log(1 + n) / Math.log(1 + mx)) * (nw > 0 ? 1 : .8) * (dive ? .6 : 1); state = 'recorded'; }
  else if (tot > 0 && expect < 1.5) { p = .2 * hab; state = 'untested'; }
  else { p = .04 * hab; state = tot > 0 ? 'unlikely' : 'none'; }
  return { p: clamp(p * (.55 + .45 * hab)), n, nw, expect, hab, state, effort: L.e, looked: L.m, dive };
}
// Chance of finding any of the target animals at one low: presence x whether the low uncovers their zone x conditions.
function chanceFor(w, ids) {
  let miss = 1; const per = [];
  for (const cid of ids) {
    const pr = presence(w.spot.id, cid); if (!pr) continue; const k = CBY[cid], z = ZONES[k.zk || ZK[cid] || 'low'];
    let mins = 0; for (let x = w.low.t - 3 * HOUR; x <= w.low.t + 3 * HOUR; x += 10 * MIN) if (levelAt(w.spot.station, x) + surgeAt(x) <= z.ft) mins += 10;
    const zf = mins >= 30 ? 1 : mins > 0 ? .6 : .15, cf = .35 + .65 * w.pscore / 100, c = clamp(pr.p * zf * cf);
    per.push({ cid, c, pr, mins }); miss *= 1 - c;
  }
  return { c: 1 - miss, per };
}
function sampleCreatures(id) {
  const s = SPOT[id];
  return CREATURES.filter(c => !CONFIG.regionalOnly.includes(c.sci)).map(c => {
    const fit = Math.max(...s.sub.map(x => c.pref[x] ?? .2));
    return { id: c.id, name: c.name, sci: c.sci, L: clamp(c.base * fit * (.7 + .55 * hash(id + c.id)), 0, .95), photo: null };
  }).sort((a, b) => b.L - a.L);
}
const likeWord = L => L >= .7 ? 'Logged the most' : L >= .3 ? 'Logged often' : L >= .08 ? 'Logged sometimes' : 'Logged rarely'; // how often people record it here, not a promise

// --- Community intel (stub). Later: Reddit Data API and review platforms server-side, under their terms. Never scraped.
const SAMPLE_POSTS = [
  ['constellation', 2, ['ochre', 'plumose', 'redrock'], 'Night low, calm', 1, 'Headlamps out for the night low. Purple and orange ochre stars all over the lower bench, and plumose anemones open on the far rocks.'],
  ['lincoln', 4, ['purplecrab', 'dogwinkle'], 'Drizzle, breezy', 0, 'Breezy and wet. Plenty of shore crabs under rocks near the point, not much else showing in the dark.'],
  ['golden', 6, ['moonsnail', 'sealemon'], 'Calm, clear', 1, 'North end had a moon snail plowing through the sand and one sea lemon. Folks were careful about putting rocks back.'],
  ['discovery', 9, ['gumboot', 'leather'], 'Gusty', -1, 'Long walk down and the wind was brutal. One gumboot chiton and a leather star before we turned back.'],
  ['richey', 11, ['aggregating', 'mossychiton', 'sculpin'], 'Calm', 1, 'Anemone mats were huge. Sculpins in every pool near the stairs.'],
  ['seahurst', 3, ['kelpcrab', 'sugarkelp'], 'Steady rain', 0, 'Rain the whole time. Kelp crabs on the sugar kelp at the very bottom of the tide.'],
  ['titlow', 13, ['plumose', 'redrock'], 'Calm', 1, 'Old pilings covered in plumose anemones. In winter the park closes soon after sunset, so evening lows are out.'],
  ['carkeek', 15, ['eelgrass', 'hairycrab'], 'Cold', 0, 'Mostly sand and eelgrass at the low. Hairy shore crabs under the cobble by the creek.'],
  ['emma', 1, ['ochre', 'mussel'], 'Calm, cold', 1, 'Stars stacked on the mussel beds below the seawall. Easy access from Beach Drive.'],
  ['redondo', 8, ['cucumber', 'urchin'], 'Clear', 1, 'Orange cucumber tentacles in the cracks and a few green urchins at the waterline.'],
  ['edmonds-olympic', 10, ['eelgrass', 'moonsnail'], 'Fog', 0, 'Foggy, quiet. Sand collars everywhere near the eelgrass.'],
  ['saltwater', 18, ['hermit'], 'Gate closed', -1, 'Showed up for the evening low and the lot was already closed. State park hours, check before you drive.'],
  ['richmond', 20, ['barnacle', 'rockweed', 'purplecrab'], 'Breezy', 0, 'Cobble beach, lots of rockweed. Crabs under nearly every rock.'],
  ['mukilteo', 22, ['kelpcrab'], 'Ferry wakes', 0, 'Ferry wakes kept surging up the beach. Watch your footing near the terminal.'],
  ['sculpture', 5, ['linedchiton', 'limpet'], 'Calm', 1, 'Tiny beach but a lined chiton on the pink algae made it worth it.'],
  ['dash', 25, ['moonsnail'], 'Cold, clear', 0, 'Huge sand flats. Moon snails and not much else.'],
  ['constellation', 7, ['hermissenda', 'painted'], 'Calm', 1, 'Found a thick-horned nudibranch in a pool by the stairs. Painted anemones in the gravel.'],
  ['desmoines', 12, ['hairycrab', 'ulva'], 'Rain', 0, 'Cobble by the creek mouth, sea lettuce everywhere, slippery.'],
  ['lincoln', 16, ['octopus'], 'Calm', 1, 'An octopus tucked under a big boulder at the very bottom of the minus tide. We kept our distance and it watched us back.'],
  ['golden', 28, ['ochre'], 'Crowded', -1, 'Too many people flipping rocks without putting them back. Please do.']
];
const intelAdapter = { fetch: () => ({ data: SAMPLE_POSTS.map(([spot, d, cr, cond, sent, text], i) => ({ id: i, spot, t: Date.now() - d * DAY - hash('p' + i) * 8 * HOUR, cr, cond, sent, text })), source: 'Community intel stub', sourceUrl: '', fetchedAt: Date.now(), status: 'sample' }) };

// --- Hidden gems (sample). Real version: DNR ShoreZone substrate x Ecology Coastal Atlas access x park boundaries x iNat richness x low mention volume.
const GEM_CANDIDATES = [
  { id: 'g1', name: 'Me-Kwa-Mooks beach, north stretch', q: [47.5683, -122.4112], sub: 'rock', access: 'Seattle Parks shoreline', rich: .72, mentions: .18 },
  { id: 'g2', name: 'Lowman Beach Park', q: [47.5409, -122.3968], sub: 'cobble', access: 'Seattle Parks shoreline', rich: .48, mentions: .22 },
  { id: 'g3', name: 'Seacrest Park shoreline', q: [47.5876, -122.3797], sub: 'rock', access: 'Seattle Parks shoreline', rich: .64, mentions: .35 },
  { id: 'g4', name: 'Picnic Point Park', q: [47.8805, -122.3305], sub: 'cobble', access: 'Snohomish County park', rich: .41, mentions: .2 },
  { id: 'g5', name: 'Meadowdale Beach Park', q: [47.8575, -122.3335], sub: 'cobble', access: 'Snohomish County park', rich: .45, mentions: .15 },
  { id: 'g6', name: 'Kayu Kayu Ac Park', q: [47.9502, -122.2995], sub: 'sand', access: 'City of Mukilteo park', rich: .28, mentions: .12 },
  { id: 'g7', name: 'Dumas Bay Park', q: [47.3318, -122.3872], sub: 'sand', access: 'City of Federal Way park', rich: .33, mentions: .1 },
  { id: 'g8', name: 'Owen Beach, Point Defiance', q: [47.3135, -122.5245], sub: 'cobble', access: 'Parks Tacoma', rich: .55, mentions: .8 }
];
const GEM_SCREEN = { screened: 14, excluded: [['No verified public access', 3], ['Private tidelands', 2], ['Sensitive species nearby', 1]] };
const gemsAdapter = { fetch: () => ({ data: scoreGems(), source: 'Hidden gems model (sample inputs)', sourceUrl: '', fetchedAt: Date.now(), status: 'sample' }) };
function scoreGems() {
  const subS = { rock: 1, cobble: .75, sand: .4, mud: .2 };
  return GEM_CANDIDATES.map(g => {
    const near = CONFIG.spots.map(s => [s, km(g.q, s.q)]).sort((a, b) => a[1] - b[1])[0];
    const prox = clamp(1 - (near[1] - 1) / 6);
    const parts = [[subS[g.sub] ?? .3, .3], [g.rich, .25], [prox, .15], [1 - g.mentions, .3]];
    const score = Math.round(100 * parts.reduce((a, [v, w]) => a + v * w, 0));
    const why = [`${g.sub[0].toUpperCase() + g.sub.slice(1)} shore (substrate signal ${Math.round(parts[0][0] * 100)}/100)`,
      `Public access: ${g.access} (sample check, not verified)`,
      `${near[1].toFixed(1)} km from ${near[0].name}, a known productive spot`,
      `iNaturalist species richness ${Math.round(g.rich * 100)}/100 (sample)`,
      g.mentions < .3 ? 'Rarely mentioned in reviews or forums (sample)' : 'Already well known; mentions are high (sample)'];
    return { ...g, score, why, lat: DATA.gems[g.id][0], lon: DATA.gems[g.id][1] };
  }).sort((a, b) => b.score - a.score);
}

// ============================ 4. STORE ============================
const SPOT = {};
for (const s of CONFIG.spots) { s.q = DATA.spots[s.id].q; [s.lat, s.lon] = DATA.spots[s.id].snap; s.station = DATA.tide.assign[s.id].station; s.stationKm = DATA.tide.assign[s.id].km; s.anchor = Object.entries(CONFIG.anchors).sort((a, b) => km(s.q, a[1]) - km(s.q, b[1]))[0][0]; SPOT[s.id] = s; }
const base = Math.floor(Date.now() / (10 * MIN)) * 10 * MIN;
const S = { t: base, lowT: base, free: { days: [], parts: [] }, xd: [], loc: null, sel: null, species: null, filter: 'all', showGems: false, src: {}, wx: {}, cr: {}, wins: [], alerts: store.get('alerts') || [] };
let raf = 0; const dirty = new Set();
function render(...parts) { parts.forEach(p => dirty.add(p)); if (!raf) raf = requestAnimationFrame(flush); }
function flush() {
  raf = 0; const d = new Set(dirty); dirty.clear();
  const all = d.has('all');
  try {
    if (all || d.has('t') || d.has('map')) renderMapState();
    renderPanel(d, all);
    if (all || d.has('src')) renderFresh();
  } catch (e) { console.error(e); }
}

// ============================ 5. SCORING ============================
const farCache = {}, farEx = id => farCache[id] ||= officialFor(id) || []; // NOAA's table a year ahead
// Water level at time t for a station: harmonic timeline (linear between 10-min points) or cosine between NOAA extremes.
function levelAt(id, t) {
  const st = S.tides?.data.stations[id]; if (!st) return null; const far = t > st.ex.at(-1).t && farEx(id).length;
  if (st.tl && !far) return interpTl(st.tl, t);
  const e = far ? farEx(id) : st.ex; const i = e.findIndex(x => x.t > t); if (i <= 0) return (e[0] || e.at(-1))?.h ?? null;
  const p = e[i - 1], n = e[i], f = (t - p.t) / (n.t - p.t); return p.h + (n.h - p.h) * (1 - Math.cos(Math.PI * f)) / 2;
}
// --- Weather snapshot from the National Weather Service (forecast grid per beach, recent rain at the nearest airport gauge).
const NWS = DATA.live?.nws || null;
const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
function nwsHour(spot, t) {
  if (!NWS) return null; const g = NWS.grids[NWS.spotGrid[spot.id]]; if (!g) return null; const i = Math.floor((t - NWS.t0) / HOUR);
  if (i < 0 || i >= g.temp.length || g.temp[i] == null || g.pop[i] == null) return null; const wd = g.wind.slice(Math.max(0, i - 6), i + 1).findLast(v => v != null); if (wd == null) return null;
  return { t: NWS.t0 + i * HOUR, temp: g.temp[i], wind: wd, gust: g.gust[i], dir: g.dir[i] == null ? '' : COMPASS[Math.round(g.dir[i] / 22.5) % 16], pop: g.pop[i], qpf: (g.qpf[i] ?? 0) / 10, sky: g.sky[i], short: NWS.wxText[g.wx[i]] || (g.sky[i] > 85 ? 'Cloudy' : g.sky[i] > 45 ? 'Partly cloudy' : 'Mostly clear') };
}
// Rain (mm) between a and b: gauge readings before the snapshot, forecast amounts after it. null if too little is known.
function rainMm(spot, a, b) {
  if (!NWS) return null; const st = NWS.rain[NWS.spotStation[spot.id]], g = NWS.grids[NWS.spotGrid[spot.id]]; let sum = 0, known = 0, n = 0;
  for (let t = Math.floor(a / HOUR) * HOUR; t < b; t += HOUR) { n++;
    if (t < NWS.fetchedAt - HOUR) { const i = Math.floor((t - NWS.r0) / HOUR); if (st && i >= 0 && i < st.length && st[i] != null) { sum += st[i] / 10; known++; } }
    else { const i = Math.floor((t - NWS.t0) / HOUR); if (g && i >= 0 && i < g.qpf.length && g.qpf[i] != null) { sum += g.qpf[i] / 10; known++; } } }
  return n && known >= n * .7 ? sum * n / known : null;
}
// Water clarity, a rule of thumb: recent rain clouds the shallows with runoff, rain falling now stipples the pools, wind ripples hide the bottom.
const inch = mm => mm < 1.3 ? 'under 0.1 inch' : `${(mm / 25.4).toFixed(1)} ${(mm / 25.4).toFixed(1) === '1.0' ? 'inch' : 'inches'}`;
function clarityAt(spot, w) {
  const C = CONFIG.curves, r24 = rainMm(spot, w.a - 24 * HOUR, w.a), r48 = rainMm(spot, w.a - 48 * HOUR, w.a), wx = wxAt(spot, w.low.t);
  if (r48 == null && !wx) return null;
  const rp = r48 == null ? .25 : clamp(((r24 ?? r48 / 2) + .5 * Math.max(0, r48 - (r24 ?? r48 / 2))) / C.rainMurkyMm);
  const now = wx ? clamp((wx.qpf != null ? wx.qpf : (wx.pop || 0) / 100 * .6) / C.rainNowMmH) : 0, wd = wx ? clamp((wx.wind - C.rippleMph) / (C.rippleBadMph - C.rippleMph)) : 0;
  const s = clamp(1 - (.6 * rp + .25 * now + .25 * wd)), word = s >= .7 ? 'Clear' : s >= .4 ? 'Fair' : 'Murky';
  const why = rp >= .35 && r48 != null ? `${inch(r48)} of rain in the 48 hours before` : now >= .35 ? 'Rain falling during the low' : wd >= .35 ? `Wind ${wx.wind} mph ripples the pools` : r48 != null ? `Little rain before (${inch(r48)} in 48 hours)` : 'Rain before this low is beyond the forecast';
  const cso = CONFIG.cso.spots.includes(spot.id) && r24 != null && r24 >= CONFIG.cso.mm24;
  return { s, word, why, r24, r48, cso };
}
function wxAt(spot, t) {
  if (S.wx[spot.anchor]?.status !== 'live') { const n = nwsHour(spot, t); if (n) return n; if (NWS) return null; }
  const w = S.wx[spot.anchor]; if (!w) return null; const hrs = w.data.hours;
  if (!hrs.length || t < hrs[0].t - HOUR || t > hrs.at(-1).t + HOUR) return null;
  return hrs.reduce((b, h) => Math.abs(h.t - t) < Math.abs(b.t - t) ? h : b);
}
// Weather over the whole visit (arrive to leave), not just at the lowest moment. null when the forecast doesn't reach that far.
const skyOf = h => h.sky ?? (/partly|mostly (sunny|clear)/i.test(h.short) ? 40 : /sunny|clear/i.test(h.short) ? 10 : /mostly cloudy/i.test(h.short) ? 75 : 92);
function wxVisit(spot, a, b, light) {
  const hs = new Map(); let want = 0; for (let t = Math.floor(a / HOUR) * HOUR; t < b; t += HOUR) { want++; const h = wxAt(spot, Math.max(t, a)); if (h) hs.set(h.t, h); }
  const l = [...hs.values()]; if (!l.length || l.length < want / 2) return null;
  const avg = f => l.reduce((n, h) => n + f(h), 0) / l.length, mid = l[Math.floor(l.length / 2)], mm = l.some(h => h.qpf == null) ? null : l.reduce((n, h) => n + h.qpf, 0);
  const x = { pop: Math.round(Math.max(...l.map(h => h.pop)) / 5) * 5, rate: mm == null ? null : mm / l.length, temp: Math.round(avg(h => h.temp)), wind: Math.round(avg(h => h.wind)), gust: Math.max(...l.map(h => h.gust || 0)), dir: mid.dir, sky: avg(skyOf), short: mid.short };
  x.snow = x.temp <= 37 && l.some(h => /snow|sleet|freezing/i.test(h.short)); x.icon = wxKind(x, light !== 'day'); return x;
}
const wxKind = (x, dark) => x.pop >= 30 && x.snow ? 'snow' : x.pop >= 60 ? 'rain' : x.pop >= 30 ? 'drizzle' : x.sky < 30 ? (dark ? 'moon' : 'sun') : x.sky < 70 ? (dark ? 'pmoon' : 'psun') : 'cloud';
const forecastEnd = () => { if (!NWS) return 0; const g = Object.values(NWS.grids)[0]; let i = g.pop.length; while (i > 0 && g.pop[i - 1] == null) i--; return i ? NWS.t0 + i * HOUR : 0; };
// How photos are likely to turn out: falling rain, wind ripples, cloudy water and sun glare each take something away.
function photoAt(w) {
  const x = w.wx; if (!x) return null; const dark = w.light === 'night';
  const p = { rain: x.pop / 100 * (x.rate == null ? .8 : clamp(.6 + .4 * x.rate)) * (dark ? .8 : .6), wind: .35 * clamp((Math.max(x.wind, x.gust * .6) - 7) / 13), murk: .25 * (w.clarity ? 1 - w.clarity.s : .3), glare: w.light === 'day' && x.sky < 35 ? .12 : 0 };
  const s = clamp(1 - Object.values(p).reduce((a, b) => a + b, 0)), top = Object.entries(p).sort((a, b) => b[1] - a[1])[0];
  return { s, k: s >= .68 ? 'g' : s >= .42 ? 'm' : 'l', word: s >= .68 ? 'Good for photos' : s >= .42 ? 'OK for photos' : 'Hard to photograph', why: top[1] >= .1 ? top[0] : '' };
}
function alertsAt(spot, a, b) {
  const live = S.wx[spot.anchor]?.status === 'live', list = live ? S.wx[spot.anchor].data.alerts : NWS ? NWS.alerts.filter(x => (NWS.spotZones[spot.id] || []).includes(x.z)) : [];
  return (list || []).filter(x => (x.onset || 0) <= b && (x.ends || Infinity) >= a && /wind|storm|flood|surge|gale|high surf|coastal/i.test(x.event) && !/small craft/i.test(x.event));
}
function buzz(spotId) {
  const posts = (S.intel?.data || []).filter(p => p.spot === spotId && Date.now() - p.t < 21 * DAY);
  return { n: posts.length, s: clamp(.5 + .18 * posts.reduce((a, p) => a + p.sent, 0)) };
}
// Surge: how far the latest Seattle reading sits above or below the prediction. Applied to nearby lows, fading with time.
function surgeNow() {
  const row = S.obs?.data.rows.at(-1); if (!row || !S.tides) return null;
  const pred = levelAt('9447130', row[0]); if (pred == null) return null;
  const resid = row[1] - pred, age = Date.now() - row[0], C = CONFIG.surge;
  return { resid, t: row[0], age, active: age < C.maxAgeHrs * HOUR && Math.abs(resid) >= C.minFt };
}
function surgeAt(t) { const s = S.surge; if (!s || !s.active || t < Date.now() - 2 * HOUR) return 0; return s.resid * Math.exp(-Math.max(0, t - s.t) / (CONFIG.surge.fadeHrs * HOUR)); }
function buildWindows() {
  if (!S.tides) return;
  S.surge = surgeNow();
  const now = Date.now(), end = now + CONFIG.horizonDays * DAY, out = [], xd = farDays();
  for (const spot of CONFIG.spots) {
    const st = S.tides.data.stations[spot.station]; if (!st) continue;
    for (const e of xd.length ? [...st.ex.filter(e => e.t <= end), ...farEx(spot.station).filter(e => e.t > end && xd.includes(dayOf(e.t)))] : st.ex) {
      if (e.type !== 'L' || e.t < now - 2 * HOUR || e.t > end && !xd.length || e.h > CONFIG.thresholds.usefulLowFt) continue;
      const lim = e.h + CONFIG.window.bandFt, cap = CONFIG.window.maxHalfHours * HOUR; let a = e.t, b = e.t;
      while (a - e.t > -cap && levelAt(spot.station, a - 10 * MIN) <= lim) a -= 10 * MIN;
      while (b - e.t < cap && levelAt(spot.station, b + 10 * MIN) <= lim) b += 10 * MIN;
      const w = { spot, a, b, low: e, adj: surgeAt(e.t) }; Object.assign(w, scoreWindow(spot, w));
      w.bonus = LEARN.bonus(spot); w.pscore = Math.min(w.cap, w.score + (w.bonus ? w.bonus.v : 0)); /* a favorite never lifts a beach past a limit */ out.push(w);
    }
  }
  S.wins = out.sort((x, y) => x.low.t - y.low.t);
}
// Go Score: weighted sum of component scores (each 0..1), times 100, with two hard caps.
// A learned multiplier (adaptive experience) can tilt the hours weight; the breakdown says so.
function scoreWindow(spot, w) {
  const M = LEARN.mults(), W = { ...CONFIG.weights, hours: CONFIG.weights.hours * M.hours }, C = CONFIG.curves, tot = Object.values(W).reduce((a, b) => a + b, 0), parts = [];
  const adj = Math.abs(w.adj || 0) >= .1 ? w.adj : 0, h = w.low.h + adj, t = w.low.t;
  const push = (k, label, val, s, note) => parts.push({ k, label, val, s, note, pts: 100 * W[k] / tot * s, max: 100 * W[k] / tot });
  push('tide', 'Tide height', ft(h) + (adj ? ` (table ${ft(w.low.h)})` : ''), clamp((C.tideZeroFt - h) / (C.tideZeroFt - C.tideBestFt)),
    (h <= -2 ? 'Big minus tide: the lowest zone is out' : h < 0 ? 'Minus tide: low zone exposed' : h < 1 ? 'Low zone partly exposed' : 'Mostly mid zone') + (adj ? `. Adjusted ${adj > 0 ? '+' : '−'}${Math.abs(adj).toFixed(1)} ft for water running ${adj > 0 ? 'high' : 'low'} today` : ''));
  const L0 = lightAt(t, spot.lat, spot.lon); // day, twilight or night: shown to people, not scored
  const wx = wxVisit(spot, w.a, w.b, L0), wxSrc = S.wx[spot.anchor]?.status;
  const cl = clarityAt(spot, w), srcNote = wxSrc === 'live' ? 'NWS, live' : NWS ? 'NWS forecast' : 'Sample weather';
  push('clarity', 'Water clarity', cl ? cl.word : 'Unknown', cl ? cl.s : .6, cl ? cl.why : 'Beyond the forecast range: neutral score');
  if (wx) {
    push('rain', 'Rain while you\'re there', wx.pop < 15 ? 'Dry' : `${wx.pop}% chance`, 1 - clamp(wx.pop / 100 * (wx.rate == null ? .85 : clamp(.6 + .4 * wx.rate)) * (L0 === 'night' ? 1.15 : .9)), wx.pop >= 30 ? (L0 === 'night' ? 'Drops catch your light and speckle the water; rocks get slick' : 'Drops speckle the water; rocks get slick') : srcNote);
    push('wind', 'Wind', wx.wind + ' mph' + (wx.dir ? ' ' + wx.dir : '') + (wx.gust && wx.gust > wx.wind + 5 ? `, gusts ${wx.gust}` : ''), clamp(1 - (Math.max(wx.wind, (wx.gust || 0) * .7) - C.windCalm) / (C.windBad - C.windCalm)), srcNote);
    push('temp', 'Air temperature', wx.temp + '°F', clamp((wx.temp - C.tempCold) / (C.tempWarm - C.tempCold), .15, 1), wx.short || '');
  } else { for (const [k, l] of [['rain', 'Rain while you\'re there'], ['wind', 'Wind'], ['temp', 'Air temperature']]) push(k, l, 'No forecast yet', .6, 'Beyond the forecast range: neutral score'); }
  const hrs = hoursOn(spot, t), usable = Math.min(w.b, hrs.close) - Math.max(w.a, hrs.open), of = usable < 45 * MIN ? 0 : openFrac(spot, w.a, w.b); // under 45 open minutes isn't a visit
  push('hours', 'Park open', of >= .99 ? 'Whole window' : of <= 0 ? 'Closed' : Math.round(of * 100) + '% of window', of, (spot.hours.verified ? '' : 'Hours not yet verified') + (M.hours > 1.05 ? ` · weight ×${M.hours.toFixed(1)} for you` : ''));
  const al = alertsAt(spot, w.a, w.b);
  push('advisories', 'Advisories', al.length ? al[0].event : cl?.cso ? 'Possible sewer overflow' : 'None active', al.length ? .2 : cl?.cso ? .5 : 1, al.length ? al[0].headline : cl?.cso ? 'Heavy rain the day before; check King County\'s overflow map before touching the water' : 'NWS alerts for this shore');
  const HB = CONFIG.habitat, hab = .6 * HB[spot.sub[0]] + .4 * (HB[spot.sub[1]] ?? HB[spot.sub[0]]);
  push('habitat', 'Habitat', spot.sub.slice(0, 2).join(' and '), hab, 'Rock and cobble hold the most tide pool life; sand and mud hold less');
  let score = Math.round(parts.reduce((a, p) => a + p.pts, 0)), cap = 100; const caps = [];
  if (of <= 0) { cap = 30; caps.push('Capped at 30: the park is closed then'); }
  if (h > 1.5) { cap = Math.min(cap, 40); caps.push('Capped at 40: the low is too high for the lower zones'); }
  if (wx && wx.pop >= 60 && cap > 69) { cap = 69; if (score > 63) caps.push('Capped at 69: with rain likely, it can be Good but not Great'); }
  score = Math.min(score, cap);
  return { score, cap, parts, caps, light: L0, openFrac: of, effH: h, clarity: cl, wx };
}
const cls = s => s >= CONFIG.thresholds.great ? 'g' : s >= CONFIG.thresholds.ok ? 'm' : 'l';
const upcoming = () => S.wins.filter(w => w.b >= Date.now() && w.low.t <= Date.now() + CONFIG.horizonDays * DAY);
function bestFor(spotId, from = Date.now()) { return S.wins.filter(w => w.spot.id === spotId && w.b >= from).sort((a, b) => a.low.t - b.low.t)[0]; }
// The strongest window at a spot over the next week (park-hours windows first), for the spot card.
function topFor(spotId, from = Date.now()) {
  const c = S.wins.filter(w => w.spot.id === spotId && w.b >= from && w.low.t <= from + 7 * DAY);
  const open = c.filter(w => w.openFrac > 0); return (open.length ? open : c).sort((a, b) => b.pscore - a.pscore || a.low.t - b.low.t)[0] || bestFor(spotId, from);
}
function windowAt(spotId, t) { return S.wins.filter(w => w.spot.id === spotId && Math.abs(w.low.t - t) < 3 * HOUR).sort((a, b) => Math.abs(a.low.t - t) - Math.abs(b.low.t - t))[0]; } // this beach's window for a given low
function headline() { // the window the verdict talks about: best score in the next 7 days (earliest wins ties), else best overall
  const up = upcoming(); if (!up.length) return null;
  const week = up.filter(w => w.low.t < Date.now() + 7 * DAY), pool = week.length ? week : up;
  return pool.slice().sort((a, b) => b.pscore - a.pscore || a.low.t - b.low.t)[0];
}

// ============================ 6. MAP ============================
function decode(str) { // Google polyline decoding (1e5 precision)
  const pts = []; let i = 0, lat = 0, lon = 0;
  while (i < str.length) { for (const k of [0, 1]) { let r = 0, sh = 0, b; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); const v = r & 1 ? ~(r >> 1) : r >> 1; if (k) lon += v; else lat += v; } pts.push([lon / 1e5, lat / 1e5]); }
  return pts;
}
const LAND = DATA.coast.map(p => p.map(decode));
const landFC = { type: 'FeatureCollection', features: LAND.map(rings => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: rings } })) };
const coastFC = { type: 'FeatureCollection', features: LAND.flatMap(rings => rings.map(r => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: r } }))) };
let map = null, svgMap = null; const markers = {};
// Width in pixels for a band of W metres at each zoom (exponential base 2 matches Web Mercator).
// Band width in pixels: exaggerated so the shore reads at regional zoom, easing toward true width close in so streets and paths stay visible.
const bandWidth = W => { const E = CONFIG.map.zones.exaggerate, k = 2 * W / (156543.03 * Math.cos(47.6 * Math.PI / 180)), px = z => k * 2 ** z;
  return ['interpolate', ['exponential', 2], ['zoom'], 8, px(8) * E, 11.5, px(11.5) * E, 14, px(14) * Math.max(1.2, E / 4), 18, px(18) * 1.2]; };
function zoneWidths(h) { // cumulative exposed widths in metres for a water level h (ft, MLLW); approximate
  const z = CONFIG.map.zones, eH = clamp((11.5 - h) / 4.5), eM = clamp((7 - h) / 6), eL = clamp((1 - h) / 5);
  const high = z.highM * eH, mid = high + z.midM * eM, low = mid + z.lowM * eL; return { high, mid, low };
}
function markerEl(spot) {
  const b = document.createElement('button'); b.className = 'mk' + (spot.preserve ? ' pre' : ''); b.type = 'button';
  b.setAttribute('aria-label', spot.name); b.addEventListener('click', e => { e.stopPropagation(); tapPin(spot.id); });
  return b;
}
// ---- Map detail: embedded label layers (and OpenStreetMap layers when DATA.osm is present) ----
const MAPC = { day: { sea: '#2f7396', land: '#eadfca', shore: '#9c8664', major: '#fbe6b2', motor: '#f3c07a', lab: '#4a3f30', labHalo: 'rgba(238,228,208,.92)', water: '#e2f2f8', waterHalo: 'rgba(24,82,110,.55)', road: '#fffaf0', roadCase: '#c9b99c', minor: '#f6efe2', park: '#c6d4a5', path: '#8a6f4a', rail: '#8d8478' },
  night: { sea: '#0f3247', land: '#29383f', shore: '#5d6d70', major: '#6b6b5a', motor: '#8a7350', lab: '#c9d6dc', labHalo: 'rgba(20,32,38,.9)', water: '#8fb8cc', waterHalo: 'rgba(4,16,24,.7)', road: '#56656c', roadCase: '#1b282e', minor: '#3d4c53', park: '#2f4434', path: '#9a8a6c', rail: '#6c6a66' } };
const darkMode = matchMedia('(prefers-color-scheme: dark)');
function labelLayers() {
  const c = MAPC.day, F = (k) => ['==', ['get', 'k'], k];
  return [
    { id: 'lab-water', type: 'symbol', source: 'places', filter: ['all', F('water'), ['<=', ['get', 'r'], ['step', ['zoom'], 1, 9.5, 2, 11.5, 3]]], layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Italic'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 11, 13, 15], 'text-letter-spacing': .08, 'text-max-width': 7 }, paint: { 'text-color': c.water, 'text-halo-color': c.waterHalo, 'text-halo-width': 1 } },
    { id: 'lab-island', type: 'symbol', source: 'places', filter: ['all', F('island'), ['<=', ['get', 'r'], ['step', ['zoom'], 1, 10, 2]]], layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Medium'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 11, 13, 14], 'text-transform': 'uppercase', 'text-letter-spacing': .12, 'text-max-width': 8 }, paint: { 'text-color': c.lab, 'text-halo-color': c.labHalo, 'text-halo-width': 1.2 } },
    { id: 'lab-city', type: 'symbol', source: 'places', filter: ['all', F('city'), ['<=', ['get', 'r'], ['step', ['zoom'], 1, 9.6, 2]]], maxzoom: 14, layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Medium'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, ['match', ['get', 'r'], 1, 13, 11], 13, ['match', ['get', 'r'], 1, 18, 15]] }, paint: { 'text-color': c.lab, 'text-halo-color': c.labHalo, 'text-halo-width': 1.4 } },
    { id: 'lab-hood', type: 'symbol', source: 'places', filter: ['all', F('hood'), ['<=', ['get', 'r'], ['step', ['zoom'], 0, 10.8, 2, 11.8, 3]]], layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 11.5, 15, 14] }, paint: { 'text-color': c.lab, 'text-halo-color': c.labHalo, 'text-halo-width': 1.2, 'text-opacity': .85 } },
    ...osmLabels()
  ];
}
// OpenStreetMap layers (roads, paths, rail, ferries, parks, buildings, parking, landmarks), embedded as polylines.
function decPoly(s) { const out = []; let i = 0, lat = 0, lon = 0; while (i < s.length) { for (let k = 0; k < 2; k++) { let r = 0, sh = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); const d = r & 1 ? ~(r >> 1) : r >> 1; if (k) lon += d; else lat += d; } out.push([lon / 1e5, lat / 1e5]); } return out; }
const FC = features => ({ type: 'FeatureCollection', features });
const OSMD = (() => { const o = DATA.osm; if (!o) return null; const N = o._n, fc = {};
  for (const [k, v] of Object.entries(o)) { if (k === '_n') continue;
    fc[k] = FC(v.p.map((row, i) => { const props = {}; v.k.forEach((kk, j) => { const x = row[j]; if (kk === 'n') { if (x >= 0) props.n = N[x]; } else if (x !== 0) props[kk] = x; }); const g = v.g[i];
      return { type: 'Feature', properties: props, geometry: v.t === 'P' ? { type: 'Point', coordinates: decPoly(g)[0] } : v.t === 'L' ? { type: 'LineString', coordinates: decPoly(g) } : { type: 'Polygon', coordinates: g.map(decPoly) } }; })); }
  return fc; })();
const OC = DATA.osmCoast ? (() => { const c = DATA.osmCoast, P = a => FC(a.map(rings => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: rings.map(decPoly) } }))), Lf = a => FC(a.map(e => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: decPoly(e) } })));
  return { land: P(c.lo), landOut: P(c.loOut), landHi: P(c.hi), coast: Lf(c.cLo), coastOut: Lf(c.cLoOut), coastHi: Lf(c.cHi) }; })() : null;
// The wider region (coarse land, highways, place names) sits under the detailed core so the map has no cut edge.
const dec4 = s => decPoly(s).map(([x, y]) => [x * 10, y * 10]); // stored at 1e-4 degrees
const OUT = DATA.outer ? { land: FC(DATA.outer.land.map(r => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: r.map(dec4) } }))), edge: FC(DATA.outer.edge.map(e => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: dec4(e) } }))), hw: FC(DATA.outer.hw.map(([c, r, e]) => ({ type: 'Feature', properties: r ? { c, r } : { c }, geometry: { type: 'LineString', coordinates: dec4(e) } }))) } : null;
if (OUT) DATA.places.features.push(...DATA.outer.places);
const outerSources = () => OUT ? { xland: { type: 'geojson', data: OUT.land }, xedge: { type: 'geojson', data: OUT.edge }, xhw: { type: 'geojson', data: OUT.hw } } : {};
function outerLayers(c) {
  if (!OUT) return []; const W = (a, b) => ['interpolate', ['exponential', 1.5], ['zoom'], 7, a, 10, b, 13, b * 2.2];
  return [{ id: 'x-land', type: 'fill', source: 'xland', paint: { 'fill-color': c.land } },
    { id: 'x-edge', type: 'line', source: 'xedge', paint: { 'line-color': c.shore, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, .4, 9, .5, 15, 1.4] } },
    { id: 'x-ferry', type: 'line', source: 'xhw', filter: ['==', ['get', 'c'], 'fe'], paint: { 'line-color': '#cfe6f0', 'line-width': 1.2, 'line-dasharray': [3, 3], 'line-opacity': .6 } },
    { id: 'x-minor', type: 'line', source: 'xhw', minzoom: 8.6, filter: ['==', ['get', 'c'], 'pr'], paint: { 'line-color': c.major, 'line-width': W(.4, .8) } },
    { id: 'x-major', type: 'line', source: 'xhw', filter: ['==', ['get', 'c'], 'tr'], paint: { 'line-color': c.motor, 'line-width': W(.6, 1.3) } },
    { id: 'x-motor', type: 'line', source: 'xhw', filter: ['==', ['get', 'c'], 'mw'], paint: { 'line-color': c.motor, 'line-width': W(.9, 1.7) } }];
}
const outerLabels = () => OUT ? [{ id: 'x-ref', type: 'symbol', source: 'xhw', minzoom: 8.5, filter: ['all', ['has', 'r'], ['in', ['get', 'c'], ['literal', ['mw', 'tr']]]], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'r'], 'text-font': ['Noto Sans Medium'], 'text-size': 11, 'symbol-spacing': 420, 'text-rotation-alignment': 'viewport', 'text-padding': 6 }, paint: { 'text-color': '#fff', 'text-halo-color': '#b8661c', 'text-halo-width': 3 } }] : [];
const SPLIT = 12.5; // below this zoom the light shoreline is used everywhere; above it, the precise one near beaches
const shoreVariants = (id, base) => OC ? [{ ...base, id, source: 'coast', maxzoom: SPLIT }, { ...base, id: id + '-out', source: 'coastOut', minzoom: SPLIT }, { ...base, id: id + '-hi', source: 'coastHi', minzoom: SPLIT }] : [{ ...base, id, source: 'coast' }];
const landVariants = base => OC ? [{ ...base, id: 'land', source: 'land', maxzoom: SPLIT }, { ...base, id: 'land-out', source: 'landOut', minzoom: SPLIT }, { ...base, id: 'land-hi', source: 'landHi', minzoom: SPLIT }] : [{ ...base, id: 'land', source: 'land' }];
const LAND_IDS = OC ? ['land', 'land-out', 'land-hi'] : ['land'];
const zoneIds = k => OC ? ['zone-' + k, 'zone-' + k + '-out', 'zone-' + k + '-hi'] : ['zone-' + k];
function osmSources() { const out = {}; if (OC) for (const k of ['landOut', 'landHi', 'coastOut', 'coastHi']) out[k] = { type: 'geojson', data: OC[k] }; if (OSMD) for (const k of Object.keys(OSMD)) out['o-' + k] = { type: 'geojson', data: OSMD[k], tolerance: 0.3 }; return out; }
const RC = { mw: 0, tr: 1, pr: 2, se: 3, te: 4, mi: 5, sv: 6, pa: 7, st: 8 };
const isC = (...cs) => ['in', ['get', 'c'], ['literal', cs]];
const RW = { // road width by class at zoom 10 / 13 / 16 / 18
  mw: [1.6, 3.2, 9, 16], tr: [1.3, 2.8, 8, 14], pr: [.8, 2.2, 7, 12], se: [.5, 1.8, 6, 10], te: [0, 1.2, 5, 9], mi: [0, .6, 4, 8], sv: [0, 0, 2.2, 5], pa: [0, 0, 1.3, 2], st: [0, 0, 1.6, 2.4] };
const rw = (k, add = 0) => ['interpolate', ['exponential', 1.5], ['zoom'], 10, RW[k][0] + (RW[k][0] ? add : 0), 13, RW[k][1] + (RW[k][1] ? add : 0), 16, RW[k][2] + add, 18, RW[k][3] + add];
const byClass = (fn) => ['match', ['get', 'c'], ...Object.keys(RW).flatMap(k => [k, fn(k)]), 0];
function osmUnder() {
  if (!OSMD) return []; const c = MAPC.day, L = [];
  if (OSMD.green) L.push({ id: 'o-green', type: 'fill', source: 'o-green', minzoom: 8, paint: { 'fill-color': ['match', ['get', 'k'], 'beach', '#efe1bd', 'wood', '#bccb98', 'wet', '#c9d6b4', 'pitch', '#d1dcae', c.park], 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, .5, 13, .9] } });
  if (OSMD.parkingA) L.push({ id: 'o-parkA', type: 'fill', source: 'o-parkingA', minzoom: 14, paint: { 'fill-color': '#e2d8c6' } });
  if (OSMD.pierA) L.push({ id: 'o-pierA', type: 'fill', source: 'o-pierA', minzoom: 13, paint: { 'fill-color': '#d9cdb4', 'fill-outline-color': '#a8977a' } });
  if (OSMD.bldg) L.push({ id: 'o-bldg', type: 'fill', source: 'o-bldg', minzoom: 14.5, paint: { 'fill-color': '#d8cbb3', 'fill-outline-color': '#bfae90', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.2, .9] } });
  return L;
}
function osmOver() {
  if (!OSMD) return []; const c = MAPC.day, L = [], cap = { 'line-cap': 'round', 'line-join': 'round' };
  if (OSMD.ferry) L.push({ id: 'o-ferry', type: 'line', source: 'o-ferry', minzoom: 8, paint: { 'line-color': '#cfe6f0', 'line-width': 1.2, 'line-dasharray': [3, 3], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 9, .75, 13, .45] } });
  if (OSMD.pier) L.push({ id: 'o-pier', type: 'line', source: 'o-pier', minzoom: 14, paint: { 'line-color': '#a8977a', 'line-width': 2.5 } });
  if (OSMD.rail) L.push({ id: 'o-rail', type: 'line', source: 'o-rail', minzoom: 10, paint: { 'line-color': c.rail, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, .8, 16, 2.2], 'line-dasharray': [4, 2.5] } });
  if (OSMD.roads) {
    L.push({ id: 'o-path', type: 'line', source: 'o-roads', minzoom: 14, filter: isC('pa', 'st'), layout: cap, paint: { 'line-color': c.path, 'line-width': byClass(k => RW[k][2] * .8), 'line-dasharray': [1.5, 1.2], 'line-opacity': .9 } });
    const lvl = [['minor', ['mi', 'sv', 'te'], 12], ['major', ['se', 'pr'], 9], ['motor', ['tr', 'mw'], 7]];
    for (const [nm, cs, mz] of lvl) {
      L.push({ id: 'o-case-' + nm, type: 'line', source: 'o-roads', minzoom: Math.max(mz, 12), filter: isC(...cs), layout: cap, paint: { 'line-color': nm === 'motor' ? '#c98f3d' : nm === 'major' ? '#cdb07a' : c.roadCase, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 12, ['match', ['get', 'c'], 'mw', 4, 'tr', 3.6, 'pr', 3, 'se', 2.6, 'te', 2, 'mi', 1.2, 0], 16, ['match', ['get', 'c'], 'mw', 11, 'tr', 10, 'pr', 9, 'se', 8, 'te', 7, 'mi', 6, 'sv', 4, 0], 18, ['match', ['get', 'c'], 'mw', 18, 'tr', 16, 'pr', 14, 'se', 12, 'te', 11, 'mi', 10, 'sv', 7, 0]] } });
      L.push({ id: 'o-road-' + nm, type: 'line', source: 'o-roads', minzoom: mz, filter: isC(...cs), layout: cap, paint: { 'line-color': nm === 'motor' ? '#f3c07a' : nm === 'major' ? '#fbe6b2' : c.road, 'line-opacity': ['case', ['==', ['get', 'u'], 1], .5, 1], 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 7, ['match', ['get', 'c'], 'mw', .9, 'tr', .7, 0], 10, ['match', ['get', 'c'], 'mw', 1.6, 'tr', 1.3, 'pr', .8, 'se', .5, 0], 13, ['match', ['get', 'c'], 'mw', 3, 'tr', 2.6, 'pr', 2.1, 'se', 1.7, 'te', 1.2, 'mi', .6, 0], 16, ['match', ['get', 'c'], 'mw', 9, 'tr', 8, 'pr', 7, 'se', 6, 'te', 5, 'mi', 4, 'sv', 2.2, 0], 18, ['match', ['get', 'c'], 'mw', 16, 'tr', 14, 'pr', 12, 'se', 10, 'te', 9, 'mi', 8, 'sv', 5, 0]] } });
    }
  }
  return L;
}
function osmLabels() {
  if (!OSMD) return []; const c = MAPC.day, L = [];
  if (OSMD.green) L.push({ id: 'o-green-lab', type: 'symbol', source: 'o-green', minzoom: 13.2, filter: ['has', 'n'], layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Italic'], 'text-size': 12, 'text-max-width': 8, 'symbol-placement': 'point' }, paint: { 'text-color': '#3f5a26', 'text-halo-color': 'rgba(240,244,228,.9)', 'text-halo-width': 1.2 } });
  if (OSMD.roads) {
    L.push({ id: 'o-road-lab', type: 'symbol', source: 'o-roads', filter: ['all', ['has', 'n'], ['step', ['zoom'], isC('__'), 12, isC('pr', 'se'), 13.5, isC('pr', 'se', 'te', 'mi'), 15, isC('pr', 'se', 'te', 'mi', 'sv', 'pa')]], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 12, 10.5, 16, 13], 'symbol-spacing': 280, 'text-max-angle': 30 }, paint: { 'text-color': c.roadText || '#5a4a35', 'text-halo-color': 'rgba(255,250,240,.95)', 'text-halo-width': 1.4 } });
    L.push({ id: 'o-road-ref', type: 'symbol', source: 'o-roads', minzoom: 8.5, filter: ['all', ['has', 'r'], isC('mw', 'tr'), ['!', ['in', 'Express', ['get', 'r']]]], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'r'], 'text-font': ['Noto Sans Medium'], 'text-size': 11, 'symbol-spacing': 420, 'text-rotation-alignment': 'viewport', 'text-padding': 6 }, paint: { 'text-color': '#fff', 'text-halo-color': '#b8661c', 'text-halo-width': 3 } });
  }
  if (OSMD.parking) L.push({ id: 'o-park-p', type: 'circle', source: 'o-parking', minzoom: 14.2, paint: { 'circle-radius': 8, 'circle-color': '#2f6ea8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } },
    { id: 'o-park-t', type: 'symbol', source: 'o-parking', minzoom: 14.2, layout: { 'text-field': 'P', 'text-font': ['Noto Sans Medium'], 'text-size': 11, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } });
  if (OSMD.amen) L.push({ id: 'o-amen', type: 'symbol', source: 'o-amen', minzoom: 15.3, filter: ['==', ['get', 'k'], 'wc'], layout: { 'text-field': 'WC', 'text-font': ['Noto Sans Medium'], 'text-size': 10 }, paint: { 'text-color': '#fff', 'text-halo-color': '#5b6d75', 'text-halo-width': 3 } });
  if (OSMD.poi) {
    const show = ['step', ['zoom'], ['in', ['get', 'k'], ['literal', ['__']]], 10, ['in', ['get', 'k'], ['literal', ['ferry', 'lighthouse']]], 12.5, ['in', ['get', 'k'], ['literal', ['ferry', 'lighthouse', 'sight']]], 14.5, ['in', ['get', 'k'], ['literal', ['ferry', 'lighthouse', 'sight', 'view', 'peak']]]];
    L.push({ id: 'o-poi-dot', type: 'circle', source: 'o-poi', filter: show, paint: { 'circle-radius': ['match', ['get', 'k'], 'ferry', 5.5, 'lighthouse', 5.5, 4], 'circle-color': ['match', ['get', 'k'], 'ferry', '#1d5d7e', 'lighthouse', '#e2557f', 'view', '#46662a', '#8a6f4a'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } },
      { id: 'o-poi-lab', type: 'symbol', source: 'o-poi', filter: ['all', show, ['has', 'n']], layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Medium'], 'text-size': 11.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true }, paint: { 'text-color': ['match', ['get', 'k'], 'ferry', '#13465f', 'lighthouse', '#9b2a50', '#4a3f30'], 'text-halo-color': 'rgba(247,243,236,.95)', 'text-halo-width': 1.4 } });
  }
  return L;
}
function applyMapTheme(night) {
  if (!map?.isStyleLoaded()) return; const c = night ? MAPC.night : MAPC.day;
  for (const id of ['lab-island', 'lab-city', 'lab-hood']) if (map.getLayer(id)) { map.setPaintProperty(id, 'text-color', c.lab); map.setPaintProperty(id, 'text-halo-color', c.labHalo); }
  if (map.getLayer('lab-water')) { map.setPaintProperty('lab-water', 'text-color', c.water); map.setPaintProperty('lab-water', 'text-halo-color', c.waterHalo); }
  const set = (id, p, v) => { if (map.getLayer(id)) map.setPaintProperty(id, p, v); };
  for (const id of [...LAND_IDS, 'x-land']) set(id, 'fill-color', c.land);
  set('sea', 'background-color', c.sea); for (const id of ['shore', 'shore-out', 'shore-hi', 'x-edge']) set(id, 'line-color', c.shore);
  set('x-minor', 'line-color', c.major); set('x-major', 'line-color', c.motor); set('x-motor', 'line-color', c.motor);
  set('o-road-minor', 'line-color', c.road); set('o-case-minor', 'line-color', c.roadCase); set('o-path', 'line-color', c.path); set('o-rail', 'line-color', c.rail);
  set('o-road-major', 'line-color', c.major); set('o-road-motor', 'line-color', c.motor);
  set('o-green', 'fill-color', ['match', ['get', 'k'], 'beach', night ? '#3a3a30' : '#efe1bd', 'wood', night ? '#25392b' : '#bccb98', c.park]);
  set('o-bldg', 'fill-color', night ? '#33424a' : '#d8cbb3'); set('o-road-lab', 'text-color', night ? '#c9d6dc' : '#5a4a35'); set('o-road-lab', 'text-halo-color', night ? 'rgba(20,32,38,.9)' : 'rgba(255,250,240,.95)');
}
function initMap() {
  const ok = window.maplibregl && (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
  if (!ok) return initSvgMap('MapLibre or WebGL unavailable');
  const C0 = MAPC.day;
  // Label fonts are embedded (trimmed to the characters in use) and served to MapLibre through a local protocol,
  // because the artifact viewer blocks outside font and tile requests.
  const GLY = {}; for (const [k, b64] of Object.entries(DATA.glyphs || {})) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); GLY[k] = u.buffer; }
  const hasGlyphs = !!Object.keys(GLY).length && maplibregl.addProtocol;
  if (hasGlyphs && !initMap.proto) { initMap.proto = 1; maplibregl.addProtocol('emb', async params => {
    const m = params.url.match(/^emb:\/\/glyphs\/([^/]+)\/(\d+)-\d+\.pbf/); if (!m) throw new Error('not embedded');
    const fs = decodeURIComponent(m[1]).split(',')[0]; return { data: m[2] === '0' ? (GLY[fs] || GLY['Noto Sans Regular']).slice(0) : new ArrayBuffer(0) }; }); }
  try {
    map = new maplibregl.Map({
      container: 'map', center: CONFIG.map.center, zoom: innerWidth < 600 ? 9 : CONFIG.map.zoom, minZoom: 7.2, maxZoom: 17, attributionControl: false,
      dragRotate: false, pitchWithRotate: false, // one finger moves the map, two fingers zoom, like every other phone map
      maxBounds: OUT ? [[-125.9, 45.8], [-118.9, 49.6]] : [[-122.8, 47.18], [-122.1, 48.0]],
      style: { version: 8, ...(hasGlyphs ? { glyphs: 'emb://glyphs/{fontstack}/{range}.pbf' } : {}), transition: { duration: reduced ? 0 : 900, delay: 0 }, sources: { land: { type: 'geojson', data: OC ? OC.land : landFC }, coast: { type: 'geojson', data: OC ? OC.coast : coastFC }, places: { type: 'geojson', data: DATA.places || { type: 'FeatureCollection', features: [] } }, ...osmSources(), ...outerSources() },
        layers: [
          { id: 'sea', type: 'background', paint: { 'background-color': C0.sea } },
          ...outerLayers(C0),
          ...[['low', '#6f8a3a'], ['mid', '#d9913c'], ['high', '#cfc3a6']].flatMap(([z, c]) => shoreVariants('zone-' + z, { type: 'line', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': c, 'line-width': 0, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 13.2, 1] } })),
          ...landVariants({ type: 'fill', paint: { 'fill-color': C0.land } }),
          ...osmUnder(),
          ...shoreVariants('shore', { type: 'line', paint: { 'line-color': '#9c8664', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, .5, 15, 1.4] } }),
          ...osmOver(),
          ...(hasGlyphs ? [...outerLabels(), ...labelLayers()] : [])
        ] }
    });
  } catch (e) { return initSvgMap('Map failed to start'); }
  if (innerWidth >= 760) map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: DATA.mapAttrib || 'Coastline: GSHHG (Wessel and Smith, NOAA), stylized' }), 'top-right');
  map.touchZoomRotate.disableRotation();
  map.on('error', e => { if (e?.sourceId === 'omt') S.tilesStatus = 'failed'; });
  for (const s of CONFIG.spots) { const el = markerEl(s); markers[s.id] = { el, m: new maplibregl.Marker({ element: el }).setLngLat([s.lon, s.lat]).addTo(map) }; }
  map.on('load', () => { applyMapTheme(darkMode.matches); render('map'); probeTiles(); document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'); });
  map.on('move', () => { if (!recluster.q) recluster.q = requestAnimationFrame(() => { recluster.q = 0; recluster(); }); });
  darkMode.addEventListener?.('change', e => applyMapTheme(e.matches));
  map.on('click', e => { if (!e.originalEvent?.target?.closest?.('.mk')) mapTap(); });
}
// Optional detail layer from OpenFreeMap vector tiles. Only added if the TileJSON is reachable (blocked inside sandboxes).
async function probeTiles() {
  if (DATA.osm) { S.tilesStatus = 'embedded'; render('src'); return; } // embedded streets already drawn; outside tiles would double them
  S.tilesStatus = 'checking';
  try {
    await fetchJSON(CONFIG.map.tiles, { retries: 0, timeout: 5000 });
    map.addSource('omt', { type: 'vector', url: CONFIG.map.tiles });
    const L = (id, type, layer, paint, filter) => map.addLayer({ id, type, source: 'omt', 'source-layer': layer, paint, ...(filter ? { filter } : {}) }, 'shore');
    L('omt-park', 'fill', 'park', { 'fill-color': '#b9c99a', 'fill-opacity': .55 });
    L('omt-bldg', 'fill', 'building', { 'fill-color': '#d6c8ae', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 15, .8] });
    L('omt-road', 'line', 'transportation', { 'line-color': '#fffaf0', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, .4, 16, 3] }, ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor']]]);
    S.tilesStatus = 'live';
  } catch { S.tilesStatus = 'embedded'; }
  render('src');
}
function initSvgMap(reason) { // a plain drawn map for browsers without WebGL: same land, same pins, no panning
  S.tilesStatus = 'svg'; S.mapNote = reason; $('map').hidden = true; const host = $('svgmap'); host.hidden = false;
  const k = 1000, cx = Math.cos(47.6 * Math.PI / 180), P = ([lon, lat]) => [((lon + 122.75) * cx * k).toFixed(1), ((48.0 - lat) * k).toFixed(1)];
  const ring = r => 'M' + r.map(P).join('L') + 'Z', line = c => 'M' + c.map(P).join('L');
  const core = (OC ? OC.land : landFC).features.map(f => f.geometry.coordinates.map(ring).join('')).join(''), shore = (OC ? OC.coast : coastFC).features.map(f => line(f.geometry.coordinates)).join('');
  const wide_ = OUT ? OUT.land.features.map(f => f.geometry.coordinates.map(ring).join('')).join('') : '', roads = OSMD?.roads ? OSMD.roads.features.filter(f => /^(mw|tr)$/.test(f.properties.c)).map(f => line(f.geometry.coordinates)).join('') : '';
  const names = [['Seattle', -122.30, 47.625], ['Tacoma', -122.43, 47.243], ['Everett', -122.19, 47.985], ['Bellevue', -122.19, 47.61], ['Bremerton', -122.65, 47.567]];
  host.innerHTML = `<svg viewBox="${(-122.62 + 122.75) * cx * k} ${(48.0 - 47.99) * k} ${0.42 * cx * k} ${0.79 * k}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path class="sl" d="${wide_}"/><path id="svgBand" d="${shore}" fill="none" stroke="#d9913c" stroke-width="2" stroke-linejoin="round"/>
    <path class="sl" d="${core}"/><path class="sc" d="${shore}"/><path class="sr1" d="${roads}"/>
    ${names.map(([n, lon, lat]) => `<text x="${P([lon, lat])[0]}" y="${P([lon, lat])[1]}">${n}</text>`).join('')}</svg>`;
  const svg = host.querySelector('svg');
  const place = () => { const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, sc = Math.min(r.width / vb.width, r.height / vb.height), ox = (r.width - vb.width * sc) / 2, oy = (r.height - vb.height * sc) / 2;
    if (r.width) for (const s of CONFIG.spots) { const [x, y] = P([s.lon, s.lat]).map(Number); Object.assign(markers[s.id].el.style, { left: ox + (x - vb.x) * sc + 'px', top: oy + (y - vb.y) * sc + 'px' }); } };
  for (const s of CONFIG.spots) { const el = markerEl(s); host.appendChild(el); markers[s.id] = { el }; }
  svgMap = { place }; const ro = new ResizeObserver(place); ro.observe(host); place();
}
function renderMapState() {
  const t = S.t, refSt = S.sel ? SPOT[S.sel].station : '9447130', h = levelAt(refSt, t);
  if (h != null) {
    const z = zoneWidths(h);
    if (map?.isStyleLoaded()) for (const k of ['low', 'mid', 'high']) for (const id of zoneIds(k)) if (map.getLayer(id)) map.setPaintProperty(id, 'line-width', bandWidth(z[k]));
    if (svgMap) $('svgBand').setAttribute('stroke-width', (z.low / 40).toFixed(2));
    renderChooser();
  }
  const sp = S.species ? Object.fromEntries(CONFIG.spots.map(s => [s.id, (S.cr[s.id]?.data || sampleCreatures(s.id)).find(c => c.id === S.species)?.L || 0])) : null;
  const spMax = sp ? Math.max(...Object.values(sp)) : 0;
  for (const s of CONFIG.spots) {
    const mk = markers[s.id]; if (!mk) continue;
    const ps = pinState(s.id);
    mk.el.className = 'mk pin ' + ps.k + (S.sel === s.id ? ' sel' : '') + (sp ? (sp[s.id] > 0 && sp[s.id] >= spMax * .6 ? ' sp' : ' dim') : '') + (LEARN.P.fav.includes(s.id) ? ' fav' : '');
    mk.k = ps.k; mk.el.innerHTML = `${PIN[ps.k]}<span class="nm">${esc(shortName(s))}</span>`;
    mk.el.setAttribute('aria-label', `${s.name}: ${pinWord(ps.k).toLowerCase()} for the ${lowLabel()}${sp ? `. ${CBY[S.species].name}: ${likeWord(sp[s.id]).toLowerCase()}` : ''}`);
  }
  recluster();
}
// Nearby pins merge into one numbered bubble so they never cover each other. Tap a bubble to zoom in.
// Names appear beside pins wherever there is room, best beaches first.
const clusterPool = [], PRANK = ['great', 'good', 'poor', 'none', 'closed'];
function recluster() {
  if (!map) return;
  const pts = CONFIG.spots.map(s => ({ s, p: map.project([s.lon, s.lat]) })), used = new Set(), groups = [];
  for (const a of pts) { if (used.has(a.s.id)) continue; const g = [a]; used.add(a.s.id);
    for (const b of pts) if (!used.has(b.s.id) && Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y) < 36) { g.push(b); used.add(b.s.id); }
    groups.push(g); }
  let k = 0; const boxes = [], solos = [], hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  for (const g of groups) {
    const solo = g.length === 1, x = g.reduce((a, q) => a + q.p.x, 0) / g.length, y = g.reduce((a, q) => a + q.p.y, 0) / g.length;
    boxes.push([x - 17, y - 17, x + 17, y + 17]);
    for (const q of g) markers[q.s.id].el.style.visibility = solo ? '' : 'hidden';
    if (solo) { solos.push(g[0]); continue; }
    const c = clusterPool[k] || (clusterPool[k] = makeCluster()); k++;
    const best = g.map(q => markers[q.s.id].k || 'poor').sort((a, b) => PRANK.indexOf(a) - PRANK.indexOf(b))[0];
    c.ids = g.map(q => q.s.id); c.m.setLngLat([g.reduce((a, q) => a + q.s.lon, 0) / g.length, g.reduce((a, q) => a + q.s.lat, 0) / g.length]); c.el.hidden = false;
    c.el.className = 'mk clu ' + best + (g.some(q => q.s.id === S.sel) ? ' sel' : ''); c.el.innerHTML = `<span class="pi">${g.length}</span>`;
    c.el.setAttribute('aria-label', `${g.length} beaches here: ${g.map(q => q.s.name).join(', ')}. Zoom in`);
  }
  for (; k < clusterPool.length; k++) clusterPool[k].el.hidden = true;
  const vw = map.getContainer().clientWidth;
  for (const q of solos.sort((a, b) => (b.s.id === S.sel) - (a.s.id === S.sel) || PRANK.indexOf(markers[a.s.id].k) - PRANK.indexOf(markers[b.s.id].k))) {
    const el = markers[q.s.id].el, w = shortName(q.s).length * 7.1 + 18, { x, y } = q.p;
    const R = [x + 15, y - 12, x + 17 + w, y + 12], L = [x - 17 - w, y - 12, x - 15, y + 12], free = b => b[0] > 2 && b[2] < vw - 2 && !boxes.some(o => !(o[0] === x - 17 && o[1] === y - 17) && hit(b, o));
    const side = free(R) ? 'r' : free(L) ? 'l' : ''; if (side) boxes.push(side === 'r' ? R : L);
    el.dataset.nm = side;
  }
}
function makeCluster() {
  const el = document.createElement('button'); el.type = 'button'; el.className = 'mk clu'; const c = { el, ids: [] };
  el.addEventListener('click', e => { e.stopPropagation(); fitTo(c.ids.map(id => SPOT[id]), { pad: 60, maxZoom: 15.5 }); });
  c.m = new maplibregl.Marker({ element: el }).setLngLat(CONFIG.map.center).addTo(map); return c;
}
function fitTo(ss, { pad = 40, maxZoom = 13, dur = 800 } = {}) {
  if (!map || !ss.length) return; const x = ss.map(s => s.lon), y = ss.map(s => s.lat);
  map.fitBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]], { padding: { top: pad + (wide() ? 50 : 64), bottom: pad, left: pad, right: pad + (wide() ? 40 : 20) }, maxZoom, duration: reduced ? 0 : dur });
}
function flyTo(spot, zoom = 14) { if (map) map.flyTo({ center: [spot.lon, spot.lat], zoom: Math.max(zoom, map.getZoom() > 15 ? map.getZoom() : 0), duration: reduced ? 0 : 1100 }); }
