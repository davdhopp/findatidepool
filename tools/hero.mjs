// Builds the start-screen tide pool scene from the site's own creature icons (src/ui.js icon()).
import fs from 'fs';
const ui = fs.readFileSync(process.argv[2], 'utf8');
const a = ui.indexOf('function icon(g, c, sz = 34) {'), b = ui.indexOf('\n}\n', a) + 2;
const icon = new Function(ui.slice(a, b) + '; return icon;')();
const put = (g, c, x, y, s, rot = 0) => icon(g, c, s).replace('<svg ', `<svg x="${x}" y="${y}" `).replace(' aria-hidden="true"', '')
  .replace(/^<svg([^>]*)>/, m => rot ? `${m}<g transform="rotate(${rot} 20 20)">` : m).replace(/<\/svg>$/, rot ? '</g></svg>' : '</svg>');
const W = 400, H = 170;
let s = `<svg class="hero-art" viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Illustration of a tide pool with sea stars, anemones, a crab, a nudibranch and an octopus">
<defs><linearGradient id="hpW" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3f8fae" stop-opacity="0"/><stop offset="1" stop-color="#3f8fae"/></linearGradient>
<linearGradient id="hpR" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6b6256"/><stop offset="1" stop-color="#4a443c"/></linearGradient>
<linearGradient id="hpP" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5fb0c9"/><stop offset="1" stop-color="#2f7d97"/></linearGradient></defs>
<path d="M0 58c34-8 60 6 96 0s62-14 100-8 70 12 112 4 62-8 92-4V0H0z" fill="url(#hpW)" opacity=".6"/>
<path d="M0 48c34-8 60 6 96 0s62-14 100-8 70 12 112 4 62-8 92-4" fill="none" stroke="#bfe3ee" stroke-width="1.6" opacity=".6"/>
<path d="M0 66c40-6 70 4 104-1s56-10 92-5 66 9 110 3 66-6 94-3" fill="none" stroke="#bfe3ee" stroke-width="1.2" opacity=".3" stroke-dasharray="6 7"/>
<path d="M0 110c18-26 52-34 84-28 22-14 52-16 74-4 20-12 54-14 78 2 24-16 66-14 90 4 30-10 58-4 74 14V${H}H0z" fill="url(#hpR)"/>
<path d="M-6 150c20-22 48-26 74-18 26-14 62-10 84 6 30-16 70-14 96 2 28-12 66-10 92 6 24-10 50-8 66 4V${H}H-6z" fill="#3b362f"/>
<ellipse cx="200" cy="124" rx="70" ry="17" fill="url(#hpP)"/><ellipse cx="200" cy="121" rx="62" ry="11" fill="#7cc4d8" opacity=".35"/>
<ellipse cx="330" cy="138" rx="38" ry="10" fill="url(#hpP)"/>
<ellipse cx="62" cy="142" rx="30" ry="8" fill="url(#hpP)" opacity=".9"/>
<g fill="#d9d2c3" opacity=".85">${[[118, 96], [126, 92], [122, 101], [292, 100], [300, 104], [286, 106], [34, 118], [42, 114]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>
`;
s += put('kelp', '#8d7a2e', 6, 84, 44, -18) + put('kelp', '#8a6a2a', 368, 92, 40, 16);
s += put('grass', '#4f8a3a', 236, 96, 30);
s += put('star', '#e8801f', 70, 70, 56, -12);
s += put('star', '#9a5ab8', 298, 76, 46, 18);
s += put('anemone', '#6aa36f', 152, 92, 36) + put('anemone', '#6aa36f', 176, 98, 28) + put('anemone', '#c23b4b', 252, 100, 30);
s += put('nudi', '#f0c419', 192, 110, 34);
s += put('crab', '#6b3d7a', 120, 120, 38, -8);
s += put('octopus', '#c0392b', 330, 110, 40, -10);
s += put('snail', '#d8c8a8', 30, 128, 24) + put('limpet', '#8a7d6b', 268, 130, 20);
s += '</svg>';
fs.writeFileSync(process.argv[3], s);
console.log('hero svg bytes', s.length);
