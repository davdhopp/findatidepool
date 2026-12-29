
// ============================ 8. ART ============================
// Original, procedurally drawn field-guide plates. Each species gets a tide-pool scene and a detailed
// illustration built from a few shared renderers with species parameters. Pure SVG, no outside art,
// generated only when a creature is opened. Motion is CSS transform/opacity only and stops under reduced motion.
const ART = (() => {
  let uid = 0;
  const f1 = x => x.toFixed(1);
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function mix(hex, t) { // t>0 lighten toward white, t<0 darken toward black
    const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(t >= 0 ? v + (255 - v) * t : v * (1 + t)));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function smooth(p, closed = true) { // Catmull-Rom spline through points
    const n = p.length, g = i => p[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]; let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
      d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`; }
    return closed ? d + 'Z' : d;
  }
  const blob = (cx, cy, rx, ry, n, r, j = .18) => smooth([...Array(n)].map((_, i) => { const a = i / n * 2 * Math.PI, k = 1 + (r() - .5) * 2 * j; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; }));
  const grad = (id, c1, c2, rad = true, o = '') => rad ? `<radialGradient id="${id}" cx=".38" cy=".32" r=".8"${o}><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>` : `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"${o}><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;

  // ---- the tide pool around every creature
  function scene(u, r, inner, bed = 'rock') {
    const caus = [...Array(5)].map((_, i) => `<path class="caus" style="animation-delay:-${i * 1.7}s" d="M${-40 + i * 10} ${30 + i * 34}q30 -14 60 0t60 0t60 0t60 0t60 0t60 0t60 0" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="${6 - i * .6}"/>`).join('');
    const far = blob(70, 250, 140, 60, 9, r, .12), mid = blob(300, 262, 150, 62, 9, r, .14);
    const sand = bed === 'sand' ? `<path d="M0 205Q90 190 180 200T360 196V260H0Z" fill="#c9b48e"/><path d="M0 222Q100 210 200 220T360 214V260H0Z" fill="#b59e76"/>${[...Array(18)].map(() => `<circle cx="${f1(r() * 360)}" cy="${f1(210 + r() * 45)}" r="${f1(.8 + r() * 1.6)}" fill="#8f7a58" opacity=".55"/>`).join('')}` :
      `<path d="${far}" fill="#3e5560"/><path d="${mid}" fill="#2f434c"/>${[...Array(7)].map(() => `<path d="${blob(r() * 360, 225 + r() * 30, 16 + r() * 14, 7 + r() * 5, 7, r, .3)}" fill="#d7849a" opacity=".55"/>`).join('')}${[...Array(14)].map(() => { const x = r() * 360, y = 222 + r() * 34, s = 2 + r() * 2.5; return `<path d="M${f1(x - s)} ${f1(y)}l${f1(s * .6)} ${f1(-s)}h${f1(s * .8)}l${f1(s * .6)} ${f1(s)}z" fill="#d9d2c3" opacity=".8"/>`; }).join('')}`;
    const bub = [...Array(6)].map((_, i) => `<circle class="bub" style="animation-delay:-${(i * 1.1).toFixed(1)}s" cx="${f1(40 + r() * 280)}" cy="${f1(200 + r() * 40)}" r="${f1(1.5 + r() * 2.5)}" fill="none" stroke="#e9fbff" stroke-opacity=".7"/>`).join('');
    return `<defs>${grad('w' + u, '#3d9bb8', '#0b3047', false)}<radialGradient id="l${u}" cx=".25" cy="0" r="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="v${u}" cx=".5" cy=".5" r=".75"><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>
      <rect width="360" height="260" fill="url(#w${u})"/><rect width="360" height="260" fill="url(#l${u})"/><g>${caus}</g>${sand}${inner}${bub}<rect width="360" height="260" fill="url(#v${u})" pointer-events="none"/>`;
  }
  const shadow = d => `<path d="${d}" fill="#000" opacity=".28" transform="translate(7 9)"/>`;

  // ---- renderers
  function star(u, r, p) {
    const cx = 180, cy = 142, n = p.arms || 5, R = p.R || 96, base = R * (p.disc || .32), sp = Math.PI / n * (p.width || .5), pts = [], spine = [];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * 2 * Math.PI / n + (r() - .5) * .14, len = R * (.88 + r() * .16), curl = (r() - .5) * (p.curl || .35);
      const P = (rad, off) => { const b = a + off + curl * (rad / len) ** 2; return [cx + Math.cos(b) * rad, cy + Math.sin(b) * rad]; };
      pts.push(P(base * 1.05, -sp), P(len * .55, -sp * .42), P(len * .93, -sp * .12), P(len, 0), P(len * .93, sp * .12), P(len * .55, sp * .42), P(base * 1.05, sp));
      const v = a + Math.PI / n; pts.push([cx + Math.cos(v) * base * .92, cy + Math.sin(v) * base * .92]);
      spine.push({ a, len, curl, P });
    }
    const d = smooth(pts);
    let tex = '';
    if (p.tex === 'spines') for (const s of spine) for (let k = .18; k < .92; k += .085) for (const o of [-.22, 0, .22]) { const [x, y] = s.P(s.len * k, o * sp * (1.1 - k)); tex += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(2.6 - k * 1.5)}" fill="${mix(p.c, .65)}" opacity=".9"/>`; }
    if (p.tex === 'blotch' || p.tex === 'smooth') for (let k = 0; k < (p.tex === 'blotch' ? 26 : 14); k++) { const s = spine[k % n], [x, y] = s.P(s.len * (.15 + r() * .7), (r() - .5) * sp * .5); tex += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(4 + r() * 7)}" ry="${f1(3 + r() * 5)}" fill="${p.c2}" opacity="${p.tex === 'smooth' ? .75 : .5}"/>`; }
    if (p.tex === 'fine') for (const s of spine) for (let k = .2; k < .95; k += .05) { const [x, y] = s.P(s.len * k, (r() - .5) * sp * .5); tex += `<circle cx="${f1(x)}" cy="${f1(y)}" r="1" fill="${mix(p.c, .5)}" opacity=".7"/>`; }
    const ring = [...Array(n)].map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return `<circle cx="${f1(cx + Math.cos(a) * base * .45)}" cy="${f1(cy + Math.sin(a) * base * .45)}" r="2.6" fill="${mix(p.c, .7)}"/>`; }).join('');
    return `<defs>${grad('s' + u, mix(p.c, .25), mix(p.c, -.35))}</defs>${shadow(d)}<g class="breathe"><path d="${d}" fill="url(#s${u})" stroke="${mix(p.c, -.5)}" stroke-width="1.2"/>${tex}${ring}<circle cx="${cx}" cy="${cy}" r="3.4" fill="${mix(p.c, -.45)}"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="5" transform="translate(-2 -2) scale(1)" clip-path="none"/></g>`;
  }
  function anemone(u, r, p) {
    const cx = 180, top = p.tall ? 112 : 150, bot = 232, w = p.tall ? 30 : 42, n = p.n || 36;
    const col = `M${cx - w - 6} ${bot}C${cx - w - 2} ${bot - 40} ${cx - w + 2} ${top + 30} ${cx - w} ${top}H${cx + w}C${cx + w - 2} ${top + 30} ${cx + w + 2} ${bot - 40} ${cx + w + 6} ${bot}Z`;
    let deco = '';
    if (p.pattern === 'blotch') for (let i = 0; i < 16; i++) deco += `<ellipse cx="${f1(cx + (r() - .5) * w * 1.7)}" cy="${f1(top + 12 + r() * (bot - top - 20))}" rx="${f1(4 + r() * 6)}" ry="${f1(3 + r() * 4)}" fill="${i % 2 ? '#3f7a45' : '#a8212f'}" opacity=".85"/>`;
    if (p.pattern === 'gravel') for (let i = 0; i < 30; i++) { const x = cx + (r() - .5) * w * 1.9, y = top + 8 + r() * (bot - top - 10); deco += `<path d="M${f1(x)} ${f1(y)}l${f1(2 + r() * 3)} ${f1(-1 - r() * 2)}l${f1(1 + r() * 2)} ${f1(2 + r() * 2)}z" fill="${['#cfc6b4', '#9c8f7a', '#e9e2d3', '#7d6f5e'][i % 4]}"/>`; }
    if (p.pattern === 'lines') for (let i = -3; i <= 3; i++) deco += `<path d="M${cx + i * w / 3.5} ${top + 6}Q${cx + i * w / 3.2} ${(top + bot) / 2} ${cx + i * w / 3} ${bot - 4}" stroke="${mix(p.col, -.18)}" stroke-width="1.4" fill="none" opacity=".6"/>`;
    let tent = '';
    if (p.plume) { for (let i = 0; i < 80; i++) { const a = Math.PI * (1.02 + r() * .96), rad = 18 + r() * 50, x = cx + Math.cos(a) * rad * 1.25, y = top - 8 + Math.sin(a) * rad * .9; tent += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(3.5 + r() * 5)}" fill="${mix(p.tent, (r() - .5) * .14)}" stroke="${mix(p.tent, -.16)}" stroke-width=".5" opacity=".92"/>`; }
      for (let i = 0; i < 90; i++) { const a = Math.PI * (1 + r()), rad = 40 + r() * 34, x = cx + Math.cos(a) * rad * 1.25, y = top - 8 + Math.sin(a) * rad * .9; tent += `<path d="M${f1(x)} ${f1(y)}l${f1(Math.cos(a) * 5)} ${f1(Math.sin(a) * 5)}" stroke="${mix(p.tent, -.2)}" stroke-width=".7"/>`; } }
    else for (let i = 0; i < n; i++) { const a = Math.PI * (1.04 + i / (n - 1) * .92) + (r() - .5) * .06, L = (p.len || 46) * (.75 + r() * .4), sx = cx + Math.cos(a) * (w - 6), sy = top - 2 + Math.sin(a) * 9, ex = sx + Math.cos(a) * L, ey = sy + Math.sin(a) * L * .85 - 6, mx = sx + Math.cos(a + .3) * L * .5, my = sy + Math.sin(a + .3) * L * .5;
      tent += `<path d="M${f1(sx)} ${f1(sy)}Q${f1(mx)} ${f1(my)} ${f1(ex)} ${f1(ey)}" stroke="${mix(p.tent, -.22)}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M${f1(sx)} ${f1(sy)}Q${f1(mx)} ${f1(my)} ${f1(ex)} ${f1(ey)}" stroke="${p.bands ? `url(#b${u})` : p.tent}" stroke-width="3.6" stroke-linecap="round" fill="none"/>${p.tip ? `<circle cx="${f1(ex)}" cy="${f1(ey)}" r="2.6" fill="${p.tip}"/>` : ''}`; }
    const disc = `<ellipse cx="${cx}" cy="${top}" rx="${w + 2}" ry="10" fill="${mix(p.tent, -.3)}"/>${[...Array(16)].map((_, i) => { const a = i / 16 * 2 * Math.PI; return `<path d="M${cx} ${top}l${f1(Math.cos(a) * (w - 2))} ${f1(Math.sin(a) * 8)}" stroke="${mix(p.tent, .3)}" stroke-width=".8" opacity=".6"/>`; }).join('')}<ellipse cx="${cx}" cy="${top}" rx="7" ry="3" fill="${mix(p.tent, -.55)}"/>`;
    return `<defs>${grad('a' + u, mix(p.col, .2), mix(p.col, -.35), false, ' gradientTransform="rotate(90 .5 .5)"')}<linearGradient id="b${u}"><stop offset="0" stop-color="${p.tent}"/><stop offset=".5" stop-color="${mix(p.tent, .5)}"/><stop offset="1" stop-color="${p.tent}"/></linearGradient></defs>
      ${shadow(col)}<path d="${col}" fill="url(#a${u})"/>${deco}<g class="sway">${tent}${p.plume ? '' : disc}</g>`;
  }
  function crab(u, r, p) {
    const cx = 180, cy = 150, s = p.shape;
    const body = s === 'cancer' ? smooth([[cx - 68, cy - 6], [cx - 52, cy - 34], [cx - 20, cy - 44], [cx + 20, cy - 44], [cx + 52, cy - 34], [cx + 68, cy - 6], [cx + 40, cy + 26], [cx - 40, cy + 26]]) :
      s === 'shield' ? smooth([[cx, cy - 52], [cx + 34, cy - 30], [cx + 44, cy + 10], [cx + 22, cy + 38], [cx - 22, cy + 38], [cx - 44, cy + 10], [cx - 34, cy - 30]]) :
      smooth([[cx - 52, cy - 8], [cx - 40, cy - 30], [cx, cy - 36], [cx + 40, cy - 30], [cx + 52, cy - 8], [cx + 34, cy + 22], [cx - 34, cy + 22]]);
    const leg = (side, i) => { const bx = cx + side * (s === 'shield' ? 32 : 44), by = cy - 4 + i * 11, L = s === 'shield' ? 1.5 : 1, k1 = [bx + side * 26 * L, by - 14 + i * 3], k2 = [k1[0] + side * 22 * L, k1[1] + 22 + i * 4], k3 = [k2[0] + side * 8, k2[1] + 14];
      return `<path d="M${bx} ${by}L${f1(k1[0])} ${f1(k1[1])}L${f1(k2[0])} ${f1(k2[1])}L${f1(k3[0])} ${f1(k3[1])}" stroke="${mix(p.c, -.35)}" stroke-width="${7 - i * .6}" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M${bx} ${by}L${f1(k1[0])} ${f1(k1[1])}L${f1(k2[0])} ${f1(k2[1])}" stroke="${mix(p.c, .15)}" stroke-width="${3 - i * .3}" stroke-linecap="round" fill="none"/>${p.hairy ? [...Array(6)].map((_, j) => { const x = k1[0] + (k2[0] - k1[0]) * j / 6, y = k1[1] + (k2[1] - k1[1]) * j / 6; return `<path d="M${f1(x)} ${f1(y)}l${side * 3} 4" stroke="${mix(p.c, -.5)}" stroke-width=".9"/>`; }).join('') : ''}`; };
    const claw = side => { const ax = cx + side * 36, ay = cy - 24, ex = cx + side * 70, ey = cy - 58, sz = p.big ? 1.35 : 1;
      return `<g class="tap" style="transform-origin:${ax}px ${ay}px;animation-delay:${side > 0 ? '-1.6s' : '0s'}"><path d="M${ax} ${ay}Q${cx + side * 58} ${cy - 30} ${ex} ${ey}" stroke="${mix(p.c, -.3)}" stroke-width="11" stroke-linecap="round" fill="none"/>
        <path d="M${ex - side * 10} ${ey + 8}C${ex - side * 14} ${ey - 16 * sz} ${ex + side * 22 * sz} ${ey - 26 * sz} ${ex + side * 26 * sz} ${ey - 8}C${ex + side * 16 * sz} ${ey - 10} ${ex + side * 8} ${ey - 4} ${ex + side * 18 * sz} ${ey + 4}C${ex + side * 6} ${ey + 14} ${ex - side * 6} ${ey + 14} ${ex - side * 10} ${ey + 8}Z" fill="url(#c${u})" stroke="${mix(p.c, -.5)}"/>
        ${p.tips ? `<path d="M${f1(ex + side * 20 * sz)} ${f1(ey - 12)}l${side * 7} 4l${-side * 4} 4z" fill="${p.tips}"/>` : ''}${p.spots ? [...Array(7)].map(() => `<circle cx="${f1(ex + side * r() * 18)}" cy="${f1(ey - 10 + r() * 14)}" r="1.6" fill="${p.spots}"/>`).join('') : ''}</g>`; };
    const marks = p.spots ? [...Array(12)].map(() => `<circle cx="${f1(cx + (r() - .5) * 70)}" cy="${f1(cy - 20 + r() * 34)}" r="${f1(1 + r() * 1.6)}" fill="${p.spots}" opacity=".8"/>`).join('') : '';
    const front = s === 'cancer' ? [...Array(9)].map((_, i) => `<circle cx="${f1(cx - 48 + i * 12)}" cy="${f1(cy - 38 + Math.abs(i - 4) * 3)}" r="3" fill="${mix(p.c, -.2)}"/>`).join('') : '';
    return `<defs>${grad('c' + u, mix(p.c, .3), mix(p.c, -.3))}</defs>${shadow(body)}${[0, 1, 2, 3].map(i => leg(-1, i) + leg(1, i)).join('')}${claw(-1)}${claw(1)}
      <path d="${body}" fill="url(#c${u})" stroke="${mix(p.c, -.55)}" stroke-width="1.3"/>${front}${marks}<path d="M${cx - 30} ${cy - 18}Q${cx} ${cy - 30} ${cx + 30} ${cy - 18}" stroke="#fff" stroke-opacity=".22" stroke-width="5" fill="none"/>
      ${[-1, 1].map(sd => `<path d="M${cx + sd * 10} ${cy - 34}l${sd * 4} -12" stroke="${mix(p.c, -.4)}" stroke-width="3"/><circle cx="${cx + sd * 14}" cy="${cy - 47}" r="4" fill="#111"/><circle cx="${cx + sd * 13}" cy="${cy - 48.5}" r="1.2" fill="#fff"/>`).join('')}`;
  }
  function shell(u, r, p, cx = 180, cy = 150, R = 58) { // spiral gastropod shell
    let d = `M${cx} ${cy}`; for (let k = 0; k < 120; k++) { const a = k / 120 * 5 * Math.PI, rad = R * Math.exp(.19 * (a - 5 * Math.PI)); d += `L${f1(cx + Math.cos(a) * rad)} ${f1(cy + Math.sin(a) * rad * .92)}`; }
    const bands = p.bands ? [...Array(5)].map((_, i) => `<circle cx="${cx}" cy="${cy}" r="${R * (.32 + i * .16)}" fill="none" stroke="${p.bands}" stroke-width="3" opacity=".5"/>`).join('') : '';
    return `<defs>${grad('h' + u, mix(p.c, .35), mix(p.c, -.35))}</defs><ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${R * .92}" fill="url(#h${u})" stroke="${mix(p.c, -.5)}"/>${bands}<path d="${d}" fill="none" stroke="${mix(p.c, -.45)}" stroke-width="2"/><ellipse cx="${cx - R * .3}" cy="${cy - R * .35}" rx="${R * .35}" ry="${R * .18}" fill="#fff" opacity=".25" transform="rotate(-25 ${cx} ${cy})"/>`;
  }
  function moon(u, r, p) { const foot = blob(180, 186, 132, 40, 12, r, .1); return `${shadow(foot)}<path d="${foot}" fill="#e7c9b7" opacity=".92"/><path d="${blob(180, 186, 118, 32, 12, r, .08)}" fill="#f1d9ca" opacity=".8"/>${[...Array(30)].map(() => `<circle cx="${f1(70 + r() * 220)}" cy="${f1(168 + r() * 34)}" r="${f1(1 + r() * 1.4)}" fill="#c99d86" opacity=".6"/>`).join('')}<g class="breathe">${shell(u, r, p, 180, 140, 66)}</g><path d="M40 222c10-22 60-22 70 0" fill="none" stroke="#a48e68" stroke-width="9" opacity=".8"/>`; }
  function dogwinkle(u, r, p) {
    const cx = 180, top = 64, bot = 214, d = smooth([[cx, top], [cx + 22, top + 40], [cx + 40, top + 92], [cx + 30, bot - 18], [cx, bot], [cx - 28, bot - 16], [cx - 38, top + 92], [cx - 20, top + 40]]);
    let fr = ''; for (let k = 0; k < 6; k++) { const y = top + 30 + k * 24, w = 14 + k * 5; fr += `<path d="M${cx - w} ${y}Q${cx} ${y + 8} ${cx + w} ${y}" stroke="${mix(p.c, -.35)}" stroke-width="2" fill="none"/>${[...Array(5)].map((_, j) => `<path d="M${f1(cx - w + j * w / 2)} ${f1(y + 2)}l${f1(-3 + j)} 7" stroke="${mix(p.c, .4)}" stroke-width="2.4" stroke-linecap="round"/>`).join('')}`; }
    const eggs = [...Array(14)].map((_, i) => `<ellipse cx="${f1(70 + (i % 5) * 9 + r() * 3)}" cy="${f1(212 - Math.floor(i / 5) * 13)}" rx="3.4" ry="7.5" fill="#f2cf4a" stroke="#c9a12c"/>`).join('');
    return `<defs>${grad('d' + u, mix(p.c, .3), mix(p.c, -.3))}</defs>${shadow(d)}<path d="${d}" fill="url(#d${u})" stroke="${mix(p.c, -.5)}"/>${fr}<ellipse cx="${cx + 6}" cy="${bot - 40}" rx="11" ry="20" fill="${mix(p.c, -.55)}"/>${eggs}`;
  }
  function chiton(u, r, p) {
    const cx = 180, cy = 148, rx = p.big ? 118 : 96, ry = p.big ? 62 : 48, gd = `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`;
    let plates = '';
    if (!p.big) for (let i = 0; i < 8; i++) { const x = cx - rx * .72 + i * rx * .205, h = ry * (.78 - Math.abs(i - 3.5) * .06);
      plates += `<rect x="${f1(x)}" y="${f1(cy - h)}" width="${f1(rx * .19)}" height="${f1(h * 2)}" rx="${f1(rx * .08)}" fill="url(#k${u})" stroke="${mix(p.c, -.5)}"/>`;
      if (p.lines) for (let j = 0; j < 5; j++) plates += `<path d="M${f1(x + 2)} ${f1(cy - h + 6 + j * h * .36)}l${f1(rx * .05)} 5l${f1(rx * .05)} -5l${f1(rx * .05)} 5" stroke="${j % 2 ? '#fff' : '#5b1a2a'}" stroke-width="1.3" fill="none" opacity=".85"/>`; }
    else plates = [...Array(70)].map(() => `<circle cx="${f1(cx + (r() - .5) * rx * 1.7)}" cy="${f1(cy + (r() - .5) * ry * 1.5)}" r="${f1(1.2 + r() * 2)}" fill="${mix(p.c, -.25)}" opacity=".7"/>`).join('') + `<ellipse cx="${cx - 30}" cy="${cy - 22}" rx="50" ry="14" fill="#fff" opacity=".14"/>`;
    const bristle = p.bristle ? [...Array(80)].map((_, i) => { const a = i / 80 * 2 * Math.PI, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; return `<path d="M${f1(x)} ${f1(y)}l${f1(Math.cos(a) * 9)} ${f1(Math.sin(a) * 9)}" stroke="#5c4a2a" stroke-width="1.4"/>`; }).join('') : '';
    const pink = p.lines ? `<path d="${blob(cx, cy + 20, rx + 40, ry + 22, 10, r, .2)}" fill="#e08aa3" opacity=".75"/>` : '';
    return `<defs>${grad('k' + u, mix(p.c, .3), mix(p.c, -.3))}</defs>${pink}${shadow(gd)}${bristle}<path d="${gd}" fill="${p.big ? `url(#k${u})` : p.girdle}" stroke="${mix(p.c, -.5)}"/>${plates}`;
  }
  function limpets(u, r, p) { let o = ''; for (const [x, y, s] of [[140, 170, 1.2], [232, 186, .9], [196, 120, .7]]) { const d = `M${x - 48 * s} ${y}Q${x} ${y - 60 * s} ${x + 48 * s} ${y}Q${x} ${y + 12 * s} ${x - 48 * s} ${y}Z`; o += `${shadow(d)}<path d="${d}" fill="url(#m${u})" stroke="${mix(p.c, -.5)}"/>${[...Array(11)].map((_, i) => `<path d="M${x} ${f1(y - 34 * s)}L${f1(x - 46 * s + i * 9.2 * s)} ${f1(y + 2)}" stroke="${i % 2 ? '#efe7d6' : mix(p.c, -.45)}" stroke-width="${f1(2 * s)}" opacity=".8"/>`).join('')}`; }
    return `<defs>${grad('m' + u, mix(p.c, .4), mix(p.c, -.3))}</defs>${o}`; }
  function mussels(u, r, p) { let o = ''; for (let i = 0; i < 6; i++) { const x = 110 + i * 30 + r() * 10, y = 160 + (i % 2) * 22, a = -40 + i * 16 + r() * 10, d = `M${x} ${y + 40}C${x - 22} ${y + 10} ${x - 10} ${y - 44} ${x + 8} ${y - 50}C${x + 24} ${y - 40} ${x + 22} ${y + 10} ${x} ${y + 40}Z`;
      o += `<g transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})">${shadow(d)}<path d="${d}" fill="url(#u${u})" stroke="#0b1424"/>${[.3, .55, .8].map(k => `<path d="M${f1(x - 14 * k)} ${f1(y + 40 - 70 * k)}Q${x} ${f1(y + 46 - 70 * k)} ${f1(x + 14 * k)} ${f1(y + 40 - 70 * k)}" stroke="#4a5f86" stroke-width="1" fill="none" opacity=".7"/>`).join('')}<path d="M${x + 4} ${y - 40}Q${x + 14} ${y - 10} ${x + 6} ${y + 26}" stroke="#a7b6d8" stroke-width="2.5" opacity=".45" fill="none"/></g>`; }
    o += [...Array(16)].map(() => `<path d="M${f1(120 + r() * 140)} ${f1(196 + r() * 10)}l${f1((r() - .5) * 30)} ${f1(14 + r() * 16)}" stroke="#7a6a3a" stroke-width=".8"/>`).join('');
    return `<defs>${grad('u' + u, '#3e5579', '#0f1a2e')}</defs>${o}`; }
  function barnacles(u, r, p) { let o = ''; const pos = [[110, 196, 1.1], [160, 186, 1.3], [214, 192, 1.2], [260, 200, 1], [136, 150, .9], [190, 142, 1], [240, 152, .9], [92, 160, .7], [290, 168, .8]];
    for (const [x, y, s] of pos) { const w = 30 * s, h = 30 * s; o += `${shadow(`M${x - w} ${y}L${x - w * .4} ${y - h}H${x + w * .4}L${x + w} ${y}Z`)}<path d="M${x - w} ${y}L${x - w * .4} ${y - h}H${x + w * .4}L${x + w} ${y}Z" fill="url(#r${u})" stroke="#8d8676"/>${[-.6, -.2, .2, .6].map(k => `<path d="M${f1(x + k * w)} ${y}L${f1(x + k * w * .45)} ${f1(y - h)}" stroke="#8d8676" stroke-width="1.2"/>`).join('')}<path d="M${f1(x - w * .3)} ${f1(y - h)}L${x} ${f1(y - h - 5 * s)}L${f1(x + w * .3)} ${f1(y - h)}" fill="#6b6457"/>`; }
    const [x, y] = [160, 186 - 39]; o += `<g class="cirri" style="transform-origin:${x}px ${y}px">${[...Array(6)].map((_, i) => `<path d="M${x} ${y}q${-14 + i * 6} -20 ${-6 + i * 3} -36q${4} ${6} ${2} ${10}" stroke="#f4e6c8" stroke-width="1.6" fill="none"/>`).join('')}</g>`;
    return `<defs>${grad('r' + u, '#f3eee3', '#b9b1a0')}</defs>${o}`; }
  function aeolid(u, r, p) {
    const cx = 180, cy = 172, body = smooth([[cx - 120, cy + 6], [cx - 90, cy - 14], [cx + 40, cy - 20], [cx + 112, cy - 6], [cx + 124, cy + 8], [cx + 40, cy + 18], [cx - 90, cy + 16]]);
    let cer = ''; const N = p.dense ? 60 : 34;
    for (let i = 0; i < N; i++) { const t = i / N, x = cx - 80 + t * 180 + (r() - .5) * 8, y = cy - 14 - r() * 4, L = (p.dense ? 30 : 34) * (1 - Math.abs(t - .45)) + 12, a = -Math.PI / 2 + (r() - .5) * .9;
      cer += `<path d="M${f1(x)} ${f1(y)}q${f1(Math.cos(a) * L * .5 + 3)} ${f1(Math.sin(a) * L * .6)} ${f1(Math.cos(a) * L)} ${f1(Math.sin(a) * L)}" stroke="${p.cer}" stroke-width="${p.dense ? 6 : 7}" stroke-linecap="round" fill="none"/>${p.tip ? `<circle cx="${f1(x + Math.cos(a) * L)}" cy="${f1(y + Math.sin(a) * L)}" r="2.4" fill="${p.tip}"/>` : ''}`; }
    const line = p.line ? `<path d="M${cx - 110} ${cy + 6}Q${cx} ${cy + 16} ${cx + 116} ${cy + 4}" stroke="${p.line}" stroke-width="3" fill="none"/><path d="M${cx + 70} ${cy - 10}L${cx + 116} ${cy - 2}" stroke="${p.line}" stroke-width="2.4"/>` : '';
    return `<defs>${grad('n' + u, mix(p.c, .4), mix(p.c, -.15))}</defs>${shadow(body)}<path d="${body}" fill="url(#n${u})" opacity=".92"/>${line}<g class="sway">${cer}</g>
      <path d="M${cx + 100} ${cy - 8}q8 -22 4 -30M${cx + 88} ${cy - 10}q6 -22 0 -30" stroke="${mix(p.c, -.2)}" stroke-width="4.5" stroke-linecap="round" fill="none"/><path d="M${cx + 118} ${cy + 4}q22 2 30 -10M${cx + 116} ${cy + 10}q24 8 34 2" stroke="${mix(p.c, -.1)}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;
  }
  function dorid(u, r, p) { const cx = 180, cy = 160, d = `M${cx - 108} ${cy}a108 58 0 1 0 216 0a108 58 0 1 0 -216 0`;
    const dots = [...Array(70)].map(() => `<circle cx="${f1(cx + (r() - .5) * 190)}" cy="${f1(cy + (r() - .5) * 90)}" r="${f1(1 + r() * 2.4)}" fill="#3b2d12" opacity=".75"/>`).join('');
    const gill = [...Array(9)].map((_, i) => { const a = i / 9 * 2 * Math.PI; return `<path d="M${cx - 70} ${cy - 18}l${f1(Math.cos(a) * 18)} ${f1(Math.sin(a) * 12 - 6)}" stroke="#fff8d8" stroke-width="3" stroke-linecap="round"/>`; }).join('');
    return `<defs>${grad('e' + u, mix(p.c, .45), mix(p.c, -.25))}</defs>${shadow(d)}<path d="${d}" fill="url(#e${u})" stroke="${mix(p.c, -.4)}"/>${dots}<g class="sway" style="transform-origin:${cx - 70}px ${cy - 18}px">${gill}</g>${[-1, 1].map(s => `<path d="M${cx + 80} ${cy - 20 + s * 10}l12 -16" stroke="${mix(p.c, -.35)}" stroke-width="6" stroke-linecap="round"/>`).join('')}<ellipse cx="${cx - 20}" cy="${cy - 30}" rx="60" ry="12" fill="#fff" opacity=".22"/>`; }
  function cucumber(u, r, p) { const crev = `M60 230C110 150 250 150 300 230Z`; let br = '';
    for (let i = 0; i < 10; i++) { const a = Math.PI * (1.08 + i * .093), L = 70 + r() * 20, sx = 180, sy = 170, ex = sx + Math.cos(a) * L, ey = sy + Math.sin(a) * L;
      br += `<path d="M${sx} ${sy}L${f1(ex)} ${f1(ey)}" stroke="${p.c}" stroke-width="4" stroke-linecap="round"/>`;
      for (let k = .35; k < 1; k += .16) { const x = sx + Math.cos(a) * L * k, y = sy + Math.sin(a) * L * k; for (const s of [-1, 1]) br += `<path d="M${f1(x)} ${f1(y)}l${f1(Math.cos(a + s * .7) * 12 * (1.1 - k))} ${f1(Math.sin(a + s * .7) * 12 * (1.1 - k))}" stroke="${mix(p.c, .2)}" stroke-width="2" stroke-linecap="round"/>`; } }
    return `<path d="${crev}" fill="#1c2a30"/><path d="${blob(180, 205, 60, 26, 9, r, .1)}" fill="#6b3d22"/><g class="sway" style="transform-origin:180px 170px">${br}</g>`; }
  function urchin(u, r, p) { const cx = 180, cy = 160, R = 56; let sp = '';
    for (let i = 0; i < 110; i++) { const a = r() * 2 * Math.PI, L = R + 18 + r() * 22; sp += `<path d="M${f1(cx + Math.cos(a) * R * .8)} ${f1(cy + Math.sin(a) * R * .75)}L${f1(cx + Math.cos(a) * L)} ${f1(cy + Math.sin(a) * L * .85)}" stroke="${mix(p.c, (r() - .5) * .3)}" stroke-width="2.2" stroke-linecap="round"/>`; }
    return `<defs>${grad('i' + u, mix(p.c, .3), mix(p.c, -.45))}</defs>${shadow(`M${cx - R} ${cy}a${R} ${R * .85} 0 1 0 ${R * 2} 0a${R} ${R * .85} 0 1 0 ${-R * 2} 0`)}<ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${R * .85}" fill="url(#i${u})"/><g class="breathe">${sp}</g>`; }
  function fish(u, r, p) { const cx = 180, cy = 170, d = smooth([[cx - 96, cy], [cx - 70, cy - 30], [cx - 10, cy - 26], [cx + 70, cy - 10], [cx + 96, cy - 4], [cx + 70, cy + 6], [cx - 10, cy + 22], [cx - 70, cy + 26]]);
    const blot = [...Array(22)].map(() => `<ellipse cx="${f1(cx - 80 + r() * 160)}" cy="${f1(cy - 14 + r() * 28)}" rx="${f1(4 + r() * 8)}" ry="${f1(3 + r() * 5)}" fill="${mix(p.c, r() > .5 ? -.35 : .3)}" opacity=".8"/>`).join('');
    const fin = [...Array(9)].map((_, i) => `<path d="M${cx - 40} ${cy + 8}l${f1(-10 + i * 5)} ${f1(30 - Math.abs(i - 4) * 2)}" stroke="${mix(p.c, -.3)}" stroke-width="1.4"/>`).join('');
    return `<defs>${grad('f' + u, mix(p.c, .3), mix(p.c, -.3))}</defs>${shadow(d)}<g class="sway" style="transform-origin:${cx + 90}px ${cy}px"><path d="M${cx + 90} ${cy - 2}l34 -22v46z" fill="${mix(p.c, -.15)}"/></g><path d="M${cx - 50} ${cy - 26}Q${cx} ${cy - 54} ${cx + 60} ${cy - 12}" fill="${mix(p.c, -.1)}" opacity=".85"/><path d="${d}" fill="url(#f${u})" stroke="${mix(p.c, -.5)}"/>${blot}<path d="M${cx - 40} ${cy + 8}l-12 34h40z" fill="${mix(p.c, .1)}" opacity=".85"/>${fin}<circle cx="${cx - 66}" cy="${cy - 10}" r="7" fill="#e7d27a"/><circle cx="${cx - 66}" cy="${cy - 10}" r="3.6" fill="#111"/>`; }
  function eel(u, r, p) { let d = 'M60 180'; for (let x = 60; x <= 320; x += 20) d += `L${x} ${f1(180 + Math.sin(x / 34) * 16)}`;
    const cres = [...Array(12)].map((_, i) => { const x = 80 + i * 20, y = 180 + Math.sin(x / 34) * 16 - 8; return `<path d="M${x - 5} ${f1(y)}a6 5 0 0 0 10 0" stroke="#f7ead0" stroke-width="2" fill="none"/>`; }).join('');
    return `<g class="sway" style="transform-origin:320px 180px"><path d="${d}" stroke="${mix(p.c, -.4)}" stroke-width="22" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${p.c}" stroke-width="17" stroke-linecap="round" fill="none"/>${cres}<circle cx="66" cy="176" r="3.4" fill="#111"/></g><path d="${blob(262, 116, 104, 40, 9, r, .12)}" fill="#33474f"/>`; }
  function kelp(u, r, p) { let o = ''; const n = p.branch ? 0 : 3;
    for (let i = 0; i < n; i++) { const bx = 120 + i * 60, L = 190 - i * 20, pts = []; for (let k = 0; k <= 12; k++) { const y = 230 - k * L / 12, w = 16 * Math.sin(Math.PI * k / 12) + 3, x = bx + Math.sin(k * .7 + i) * 18; pts.push([x - w + Math.sin(k * 2.3) * 3, y]); }
      const right = pts.map(([x, y], k) => [x + 2 * (16 * Math.sin(Math.PI * k / 12) + 3) + Math.sin(k * 3.1) * 3, y]).reverse();
      o += `<g class="sway" style="animation-delay:-${i * 1.3}s;transform-origin:${bx}px 230px"><path d="${smooth(pts.concat(right))}" fill="url(#g${u})" stroke="${mix(p.c, -.35)}"/><path d="${smooth(pts.map(([x, y], k) => [x + 16 * Math.sin(Math.PI * k / 12) + 3, y]), false)}" stroke="${mix(p.c, .3)}" stroke-width="1.2" fill="none" opacity=".6"/></g>`; }
    if (p.branch) { const br = (x, y, a, L, dpt) => { if (dpt > 4) return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="7" ry="11" fill="${mix(p.c, .15)}" stroke="${mix(p.c, -.3)}" transform="rotate(${f1(a * 57.3 + 90)} ${f1(x)} ${f1(y)})"/>${[...Array(4)].map(() => `<circle cx="${f1(x + (r() - .5) * 9)}" cy="${f1(y + (r() - .5) * 12)}" r="1.3" fill="${mix(p.c, -.3)}"/>`).join('')}`;
        const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; return `<path d="M${f1(x)} ${f1(y)}L${f1(ex)} ${f1(ey)}" stroke="${p.c}" stroke-width="${f1(9 - dpt * 1.4)}" stroke-linecap="round"/>` + br(ex, ey, a - .38 - r() * .2, L * .78, dpt + 1) + br(ex, ey, a + .38 + r() * .2, L * .78, dpt + 1); };
      o += `<g class="sway" style="transform-origin:180px 236px">${br(180, 236, -Math.PI / 2, 46, 0)}</g>`; }
    return `<defs>${grad('g' + u, mix(p.c, .3), mix(p.c, -.25), false)}</defs>${o}`; }
  function lettuce(u, r, p) { let o = ''; for (let i = 0; i < 4; i++) { const d = blob(130 + i * 34, 170 - i * 10, 80 - i * 8, 42 - i * 4, 16, r, .22); o += `<g class="sway" style="animation-delay:-${i}s;transform-origin:${130 + i * 34}px 210px"><path d="${d}" fill="${mix(p.c, i * .08)}" opacity=".78" stroke="${mix(p.c, -.3)}" stroke-width=".8"/></g>`; } return o; }
  function grass(u, r, p) { let o = ''; for (let i = 0; i < 11; i++) { const x = 70 + i * 22 + r() * 8, h = 150 + r() * 50, lean = (r() - .5) * 60; o += `<g class="sway" style="animation-delay:-${(i * .6).toFixed(1)}s;transform-origin:${f1(x)}px 236px"><path d="M${f1(x)} 236C${f1(x + lean * .2)} ${f1(236 - h * .4)} ${f1(x + lean * .7)} ${f1(236 - h * .7)} ${f1(x + lean)} ${f1(236 - h)}" stroke="${mix(p.c, (r() - .5) * .25)}" stroke-width="7" stroke-linecap="round" fill="none"/></g>`; } return o; }
  function octopus(u, r, p) { // a round mantle, two raised eyes and eight curling arms, sitting on the rock
    const D = mix(p.c, -.28), L = mix(p.c, .3); let arms = '';
    const A = [[-118, 38, 1], [-92, 62, 1], [-54, 74, 1], [-18, 80, 1], [18, 80, -1], [54, 74, -1], [92, 62, -1], [118, 38, -1]];
    [0, 7, 1, 6, 2, 5, 3, 4].forEach(k => { const [dx, dy, c] = A[k], sx = 180 + dx * .24, sy = 156, ex = 180 + dx, ey = 156 + dy, d = `M${f1(sx)} ${sy}C${f1(sx + dx * .1)} ${f1(sy + 34)} ${f1(ex + c * 34)} ${f1(ey + 4)} ${f1(ex)} ${f1(ey - 2)}c${-c * 14} ${-3} ${-c * 16} ${-20} ${-c * 3} ${-20}c${c * 7} 0 ${c * 7} 9 ${c * 1} 10`;
      const pt = t => { const u1 = 1 - t, q = (a, b, e, f) => u1 ** 3 * a + 3 * u1 * u1 * t * b + 3 * u1 * t * t * e + t ** 3 * f; return [q(sx, sx + dx * .1, ex + c * 34, ex), q(sy, sy + 34, ey + 4, ey - 2)]; };
      arms += `<path d="${d}" stroke="${D}" stroke-width="17" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${k % 2 ? p.c : mix(p.c, .08)}" stroke-width="12" stroke-linecap="round" fill="none"/>${[.3, .44, .58, .72, .86].map(t => { const [x, y] = pt(t); return `<circle cx="${f1(x)}" cy="${f1(y + 2)}" r="2.3" fill="#f6dccf"/>`; }).join('')}`; });
    const mantle = 'M146 150C118 112 124 48 182 44C240 48 246 112 216 150C208 172 154 172 146 150Z';
    return `<defs>${grad('o' + u, L, D)}</defs><ellipse cx="180" cy="224" rx="150" ry="20" fill="#0a2230" opacity=".35"/>${arms}<g class="breathe"><path d="${mantle}" fill="url(#o${u})" stroke="${D}" stroke-width="2"/>
      ${[...Array(26)].map(() => { const a = r() * 6.28, q = Math.sqrt(r()); return `<circle cx="${f1(182 + Math.cos(a) * q * 42)}" cy="${f1(94 + Math.sin(a) * q * 40)}" r="${f1(1.4 + r() * 2.6)}" fill="${mix(p.c, r() > .5 ? -.3 : .35)}" opacity=".7"/>`; }).join('')}</g>
      ${[[158, -1], [204, 1]].map(([x, k]) => `<ellipse cx="${x}" cy="142" rx="13" ry="11" fill="${mix(p.c, .12)}" stroke="${D}" stroke-width="1.5"/><ellipse cx="${x + k}" cy="142" rx="8" ry="7" fill="#f1dc92"/><rect x="${x + k - 6}" y="140.3" width="12" height="3.6" rx="1.8" fill="#14100c"/>`).join('')}`; }
  function generic(u, r, p) { return `<circle cx="180" cy="150" r="54" fill="none" stroke="#e9fbff" stroke-width="6" opacity=".8"/><path d="M220 190l46 46" stroke="#e9fbff" stroke-width="10" stroke-linecap="round" opacity=".8"/><path d="M150 150q15 -20 30 0t30 0" stroke="#e9fbff" stroke-width="4" fill="none" opacity=".7"/>`; }

  // ---- species parameters
  const SPEC = {
    ochre: [star, { c: '#7d3fa0', tex: 'spines' }], mottled: [star, { c: '#9a7aa8', c2: '#e3b9a4', tex: 'blotch', width: .4, disc: .24, R: 104 }],
    leather: [star, { c: '#5b6f8f', c2: '#d9693f', tex: 'smooth', width: .62, disc: .4, R: 88 }], blood: [star, { c: '#c8102e', tex: 'fine', width: .34, disc: .2, R: 100, curl: .55 }],
    sunflower: [star, { c: '#c85a9e', arms: 20, tex: 'fine', width: .55, disc: .42, R: 110, curl: .5 }],
    aggregating: [anemone, { col: '#7aa176', tent: '#9fd3a4', tip: '#e86a92', pattern: 'gravel' }], plumose: [anemone, { col: '#f3eee4', tent: '#fbf7ee', plume: 1, tall: 1, pattern: 'lines' }],
    painted: [anemone, { col: '#c84a55', tent: '#e3c3b2', bands: 1, pattern: 'blotch', len: 40, n: 30 }],
    purplecrab: [crab, { shape: 'oval', c: '#6b3d7a', spots: '#d8b7e6' }], hairycrab: [crab, { shape: 'oval', c: '#7f8a5a', hairy: 1 }],
    redrock: [crab, { shape: 'cancer', c: '#b8452f', tips: '#111', big: 1 }], kelpcrab: [crab, { shape: 'shield', c: '#6b7a2c' }],
    hermit: [generic, {}], // drawn specially in plate()
    moonsnail: [moon, { c: '#d8c3a0' }], dogwinkle: [dogwinkle, { c: '#d8c8a8' }],
    linedchiton: [chiton, { c: '#d65a5a', girdle: '#a33a3a', lines: 1 }], mossychiton: [chiton, { c: '#6f7b4c', girdle: '#4b4128', bristle: 1 }], gumboot: [chiton, { c: '#a3402c', big: 1 }],
    limpet: [limpets, { c: '#8a7d6b' }], mussel: [mussels, {}], barnacle: [barnacles, {}],
    hermissenda: [aeolid, { c: '#d8eef3', cer: '#e07a2a', tip: '#fff', line: '#3fb6e8' }], shaggy: [aeolid, { c: '#c9b79c', cer: '#9b876b', dense: 1 }], sealemon: [dorid, { c: '#f0c419' }],
    cucumber: [cucumber, { c: '#f08a2a' }], urchin: [urchin, { c: '#7aa05a' }], sculpin: [fish, { c: '#7d8a5c' }], gunnel: [eel, { c: '#b88a4a' }],
    sugarkelp: [kelp, { c: '#9a7430' }], rockweed: [kelp, { c: '#8d7a2e', branch: 1 }], ulva: [lettuce, { c: '#6cc24a' }], eelgrass: [grass, { c: '#4f8a3a' }], octopus: [octopus, { c: '#b5523b' }]
  };
  SPEC.redoctopus = [octopus, { c: '#c0392b' }];
  // Animals outside the field guide get a plate drawn from their group's shape in their group's colour.
  const BYG = { star: c => [star, { c, arms: 5 }], anemone: c => [anemone, { col: c, tent: '#e8d9c8', n: 34, len: 34 }], plume: c => [anemone, { col: c, tent: '#f3ece0', pattern: 'lines', n: 46, len: 30, plume: 1 }], crab: c => [crab, { shape: 'oval', c }], hermit: c => [crab, { shape: 'oval', c, hairy: 1 }], snail: c => [dogwinkle, { c }], chiton: c => [chiton, { c, girdle: '#6b5a40' }], limpet: c => [limpets, { c }], mussel: () => [mussels, {}], barnacle: () => [barnacles, {}], nudi: c => [aeolid, { c: '#e8e2d6', cer: c, tip: '#fff' }], cucumber: c => [cucumber, { c }], urchin: c => [urchin, { c }], fish: c => [fish, { c }], eel: c => [eel, { c }], kelp: c => [kelp, { c }], lettuce: c => [lettuce, { c }], grass: c => [grass, { c }], octopus: c => [octopus, { c }] };
  const SANDY = new Set(['moonsnail', 'eelgrass', 'hermit', 'sculpin', 'ulva']);
  function plate(id, label, grp) {
    const u = ++uid, r = rng([...id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % 2147483646 + 1), [fn, p] = SPEC[id] || (grp && BYG[grp.g] ? BYG[grp.g](grp.color) : [generic, {}]);
    // hermit: draw the crab parts behind the shell, then the shell on top
    const inner = id === 'hermit' ? `<g transform="translate(-40 6) scale(.8)" transform-origin="180 150">${crab(u, r, { shape: 'oval', c: '#c0392b', hairy: 1 })}</g>${shell(u, r, { c: '#a0522d', bands: '#e6c9a0' }, 214, 146, 62)}` : fn(u, r, p);
    return `<svg class="plate" viewBox="0 0 360 260" role="img" aria-label="${label || 'Illustration'}"><g>${scene(u, r, `<g class="creature">${inner}</g>`, SANDY.has(id) ? 'sand' : 'rock')}</g></svg>`;
  }
  return { plate, mix };
})();
