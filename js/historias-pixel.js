/** Escenas pixel art de aventura gráfica: fondos y personajes pintados píxel a píxel (320×180). */
(function (global) {
  'use strict';
  const PLACES = {
    bosque: '#1e4228', ciudad: '#20263d', espacio: '#141329', castillo: '#4a4e5c',
    cueva: '#2b201b', playa: '#cbb070', desierto: '#be8a49', laboratorio: '#5f7787',
    casa: '#6b4630', montaña: '#465363'
  };
  const SKY = {
    dia: ['#2c6fb8', '#68b4e8', '#c8ecff'],
    atardecer: ['#2a1b47', '#b8494e', '#f29a52'],
    noche: ['#050714', '#11193b', '#263466']
  };
  const COLORS = {
    roj: '#c93838', azul: '#2f63d6', verde: '#278f52', negr: '#1b1e29', blanc: '#e8edf4',
    rubi: '#e4be4a', amarill: '#e4be4a', pelirroj: '#b84e28', rosa: '#ff4da6',
    morad: '#7643c2', gris: '#798291', castañ: '#5e3a23', marr: '#5e3a23',
    naranj: '#da7628', plate: '#b5c2d1', dorad: '#d8ab34', cian: '#38f2ff'
  };
  const PALETTE = [
    '#050714', '#11193b', '#1b1e29', '#263466', '#2a1b47', '#3a2014', '#4a2c1c', '#5e3a23',
    '#6b5134', '#798291', '#8a6b4a', '#b5c2d1', '#e8edf4', '#1e4228', '#1f5a36', '#278f52',
    '#4ea85a', '#244a4a', '#2aa0b0', '#38f2ff', '#2f63d6', '#7643c2', '#b8494e', '#c93838',
    '#ff4da6', '#da7628', '#d8ab34', '#e4be4a', '#ffe2a0', '#eab893', '#c68a64', '#f2c7a6'
  ];
  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  const FEMALE_NOUNS = /\b(mujer|chica|niña|señora|dama|reina|princesa|bruja|hechicera|sacerdotisa|guerrera|cazadora|elfa|hada|valquiria|chica\s+cyber)\b/i;
  const MALE_NOUNS = /\b(hombre|chico|niño|señor|rey|príncipe|brujo|hechicero|guerrero|caballero|soldado|anciano)\b/i;
  const NAME_GENDER = new Map([
    ['ana', 'f'], ['elena', 'f'], ['sofia', 'f'], ['sofía', 'f'], ['maria', 'f'], ['maría', 'f'],
    ['lucia', 'f'], ['lucía', 'f'], ['valeria', 'f'], ['carmen', 'f'], ['laura', 'f'], ['paula', 'f'],
    ['alba', 'f'], ['clara', 'f'], ['sara', 'f'], ['nerea', 'f'], ['irene', 'f'], ['raquel', 'f'],
    ['carlos', 'm'], ['juan', 'm'], ['pedro', 'm'], ['luis', 'm'], ['diego', 'm'], ['pablo', 'm'],
    ['lucas', 'm'], ['mateo', 'm'], ['javier', 'm'], ['hugo', 'm'], ['alejandro', 'm'], ['tomas', 'm'],
    ['luca', 'm'], ['nikita', 'n'], ['sasha', 'n'], ['noa', 'n'], ['ariel', 'n']
  ]);

  const find = (text, fallback) => {
    const hit = Object.entries(COLORS).find(([k]) => new RegExp(`(^|[^a-záéíóúñ])${k}`, 'i').test(text));
    return hit?.[1] || fallback;
  };

  function inferGender(description, name = '') {
    const desc = String(description || '').toLowerCase();
    const cleanName = String(name || '').trim().split(/\s+/)[0]?.toLowerCase() || '';
    let score = 0;

    if (FEMALE_NOUNS.test(desc)) score += 4;
    if (MALE_NOUNS.test(desc)) score -= 4;

    if (/\b(una|la)\s+(?:joven|anciana|vieja|alta|baja|rubia|castaña|pelirroja|fuerte|maga|hacker|piloto|androide)\b/.test(desc)) score += 2;
    if (/\b(un|el)\s+(?:joven|anciano|viejo|alto|bajo|rubio|castaño|pelirrojo|fuerte|mago|hacker|piloto|androide)\b/.test(desc)) score -= 2;
    if (/\b(ella|femenina|embarazada|falda|vestido\s+largo|maquillaje|pestañas)\b/.test(desc)) score += 2;
    if (/\b(él|masculino|barba|bigote)\b/.test(desc)) score -= 2;

    const known = NAME_GENDER.get(cleanName);
    if (known === 'f') score += 3;
    else if (known === 'm') score -= 3;
    else if (cleanName && /[aá]$/.test(cleanName) && cleanName.length > 2) score += 1;
    else if (cleanName && /[oó]$/.test(cleanName) && cleanName.length > 2) score -= 1;

    if (score >= 2) return 'f';
    if (score <= -2) return 'm';
    return 'n';
  }

  function look(description, index = 0, name = '') {
    const d = String(description || '').toLowerCase();
    const hair = d.match(/(?:pelo|cabello|melena|barba|trenzas|coleta)\s+(?:de\s+)?([a-záéíóúñ]+)/)?.[1]
      || d.match(/\b(rubi\w*|pelirroj\w*|canos\w*|plat\w*|ros\w*|peliazul\w*)\b/)?.[1] || '';
    const type = /robot|androide|cyborg/.test(d) ? 'robot'
      : /(^|\s)(perr|gat|lobo|zorro|oso|osa|animal|mascota)/.test(d) ? 'animal'
      : /drag[oó]n|monstruo|ogro|alien/.test(d) ? 'monstruo'
      : /mag[oa]\b|bruj|hechicer/.test(d) ? 'mago'
      : /guerrer|caballer|soldad/.test(d) ? 'guerrero' : 'humano';
    const clothes = d.replace(/(?:pelo|cabello|melena|barba)\s+(?:de\s+)?[a-záéíóúñ]+/g, '');
    const gender = inferGender(d, name);
    const hairStyle = /coleta|ponytail/.test(d) ? 'coleta'
      : /melena|largo|larg[oa]|trenzas/.test(d) ? 'largo'
      : /corto|rapad/.test(d) ? 'corto' : (gender === 'f' ? 'largo' : 'normal');
    const outfit = /vestido|falda/.test(d) ? 'falda'
      : /chaqueta|cazadora|hoodie/.test(d) ? 'chaqueta' : 'normal';

    return {
      type,
      gender,
      hairStyle,
      outfit,
      hair: find(type === 'animal' ? d : hair, ['#5e3a23', '#1b1e29', '#e4be4a'][index % 3]),
      body: find(clothes, ['#2f63d6', '#c93838', '#278f52', '#ff4da6'][index % 4]),
      pose: /corri|huy|persig|salt/.test(d) ? 'accion' : /pens|mir|observ|esper/.test(d) ? 'alerta' : 'reposo'
    };
  }

  const W = 320, H = 180, FLOOR = 122;
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const y = rgb(b); return '#' + rgb(a).map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const dark = (c, t = .35) => mix(c, '#0b0716', t), light = (c, t = .3) => mix(c, '#fff1cf', t);

  const qCache = new Map();
  function snapPalette(hex) {
    if (qCache.has(hex)) return qCache.get(hex);
    const [r, g, b] = rgb(hex);
    let best = PALETTE[0], bestD = Infinity;
    for (const p of PALETTE) {
      const [pr, pg, pb] = rgb(p);
      const d = (r - pr) ** 2 * 0.3 + (g - pg) ** 2 * 0.59 + (b - pb) ** 2 * 0.11;
      if (d < bestD) { bestD = d; best = p; }
    }
    qCache.set(hex, best);
    return best;
  }

  function quantizeCanvas(ctx, w, h, strength = 1) {
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] < 16) continue;
        const bias = ((BAYER4[y & 3][x & 3] / 16) - 0.5) * 28 * strength;
        const hex = '#' + [0, 1, 2].map(k => Math.max(0, Math.min(255, d[i + k] + bias | 0)).toString(16).padStart(2, '0')).join('');
        const [pr, pg, pb] = rgb(snapPalette(hex));
        d[i] = pr; d[i + 1] = pg; d[i + 2] = pb; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function brush(ctx, seed, opts = {}) {
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0)); };
    const poly = (pts, c) => {
      const ys = pts.map(p => p[1]);
      for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
        const xs = [];
        pts.forEach(([x1, y1], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; if ((y1 <= y + .5) !== (y2 <= y + .5)) xs.push(x1 + (y + .5 - y1) / (y2 - y1) * (x2 - x1)); });
        xs.sort((p, q) => p - q);
        for (let i = 0; i + 1 < xs.length; i += 2) r(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]), 1, c);
      }
    };
    const oval = (cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / (ry + .5)) ** 2)); r(cx - w, cy + y, w * 2 + 1, 1, c); } };
    const fade = (y0, y1, stops) => {
      for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
        const t = (y - y0) / (y1 - y0) * (stops.length - 1), i = Math.min(stops.length - 2, t | 0);
        r(x, y, 1, 1, stops[t - i > (BAYER4[y & 3][x & 3] + .5) / 16 ? i + 1 : i]);
      }
    };
    const grain = (x, y, w, h, colors, n, len = 2) => { for (let i = 0; i < n; i++) r(x + rnd() * w, y + rnd() * h, 1 + rnd() * len, 1, colors[rnd() * colors.length | 0]); };
    const glow = (cx, cy, rad, c, force = .7) => {
      const step = opts.neon ? 1 : 2;
      for (let y = -rad; y <= rad; y += step) for (let x = -rad; x <= rad; x += step) {
        const dist = Math.hypot(x, y);
        if (dist > rad) continue;
        const k = (1 - dist / rad) * force;
        if (k > (BAYER4[(cy + y) & 3][(cx + x) & 3] + .5) / 16) r(cx + x, cy + y, step, step, c);
      }
    };
    const strokeLine = (x0, y0, x1, y1, c, w = 1) => {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
      for (let i = 0; i <= steps; i++) {
        const t = steps ? i / steps : 0;
        r(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w, w, c);
      }
    };
    return { r, poly, oval, fade, grain, glow, strokeLine, rnd };
  }

  function background(b, place, time) {
    const { r, poly, oval, fade, grain, glow, strokeLine, rnd } = b;
    const night = time === 'noche', synth = place === 'ciudad' || place === 'espacio';
    const tint = c => night ? mix(c, '#0e1440', .55) : time === 'atardecer' ? mix(c, '#7a2a4a', .25) : c;
    const ground = (base, n = 900) => { fade(FLOOR, H, [light(tint(base), .08), tint(base), dark(tint(base), .5)]); grain(0, FLOOR, W, H - FLOOR, [dark(tint(base), .25), light(tint(base), .15)], n, 4); };
    const ridge = (y, amp, c) => { const pts = [[0, FLOOR]]; for (let x = 0; x <= W; x += 20) pts.push([x, y + rnd() * amp]); pts.push([W, FLOOR]); poly(pts, c); };
    const window_ = (x, y, w, h) => { r(x - 3, y - 3, w + 6, h + 6, '#2a1a12'); for (let i = 0; i < h; i++) r(x, y + i, w, 1, mix(SKY[time][0], SKY[time][2], i / h)); };
    const outdoor = !['laboratorio', 'casa', 'cueva'].includes(place);

    if (outdoor) {
      const sky = place === 'espacio' ? ['#03030c', '#140f30', '#32215a'] : synth ? ['#06091e', '#1a1548', '#4a1d6b'] : SKY[time];
      fade(0, FLOOR, sky);
      if (night || synth) for (let i = 0; i < 95; i++) r(rnd() * W, rnd() * 82, 1, 1, rnd() > .7 ? '#38f2ff' : '#e8f0ff');
      else for (let i = 0; i < 9; i++) { const x = rnd() * W, y = 12 + rnd() * 45, c = mix(sky[1], '#ffe6d0', .35); oval(x | 0, y | 0, 22, 3, c); oval(x + 9 | 0, y - 3 | 0, 11, 3, light(c, .25)); }
      const sun = synth ? '#ff4da6' : night ? '#e9efff' : '#ffe2a0', sy = time === 'atardecer' ? 66 : 28;
      glow(262, sy, synth ? 24 : 28, sun, .85); oval(262, sy, 9, 9, sun); if (night && !synth) oval(266, sy - 3, 6, 6, '#c3cdec');
    }

    if (place === 'bosque') {
      fade(0, 74, ['#1b1829', '#2b3a3a', '#4f6d5a']);
      ridge(56, 22, tint('#263b38'));
      ground('#2d4a2c', 1200);
      grain(0, FLOOR - 6, W, 24, ['#6b5134', '#9c6c46', '#1f3322'], 420, 3);
      for (let i = 0; i < 11; i++) {
        const bx = (i * 32 + (rnd() * 14 | 0)) % W;
        const baseY = FLOOR + (i % 3) * 5;
        const trunkC = i % 2 ? '#3a2418' : '#261812';
        strokeLine(bx, baseY, bx + (rnd() * 18 - 9 | 0), 34 + (rnd() * 26 | 0), trunkC, 6);
        for (let b = 0; b < 3; b++) {
          const ex = bx + (rnd() * 54 - 27 | 0), ey = 26 + (rnd() * 44 | 0);
          strokeLine(bx, 68 - b * 10, ex, ey, trunkC, 3);
          if (i > 5 && b === 0) strokeLine(bx, 68, ex, ey, '#38f2ff', 1);
        }
        oval(bx + (rnd() * 10 - 5 | 0), 36 + (rnd() * 24 | 0), 24, 12, dark(tint('#278f52'), .35));
      }
      poly([[128, FLOOR + 6], [192, FLOOR + 6], [268, H], [66, H]], tint('#6b5134'));
      grain(86, 132, 152, 48, ['#9c6c46', '#6b5134', '#3a2418'], 320, 3);
      grain(0, FLOOR + 18, W, 38, ['#050714', '#1b1e29'], 260, 5);
    } else if (place === 'ciudad') {
      ground('#1b1e29', 450);
      for (let x = 0; x < W;) {
        const w = 32 + rnd() * 28 | 0, hgt = 56 + rnd() * 58 | 0, y = FLOOR - hgt;
        const c = tint(['#263466', '#2a1b47', '#1b1e29', '#32215a'][rnd() * 4 | 0]);
        const neon = rnd() > .5 ? '#ff4da6' : '#38f2ff';
        r(x, y, w, hgt, c);
        r(x, y, w, 2, neon);
        r(x, y, 2, hgt, neon);
        r(x + w - 2, y, 2, hgt, '#050714');
        for (let wy = y + 8; wy < FLOOR - 22; wy += 13) {
          for (let wx = x + 6; wx < x + w - 8; wx += 11) {
            const lit = rnd() < (night ? .65 : .25);
            r(wx, wy, 6, 8, lit ? (rnd() > .7 ? '#ff4da6' : '#ffe2a0') : '#11193b');
          }
        }
        x += w;
      }
      r(0, FLOOR, W, 7, '#263466');
      r(0, FLOOR, W, 1, '#38f2ff');
    } else if (place === 'castillo') {
      ridge(70, 20, tint('#3e4a62')); ground('#5b5a58');
      const stone = (x, y, w, h) => { const c = tint('#77727e'); r(x, y, w, h, c); for (let yy = y; yy < y + h; yy += 8) { r(x, yy, w, 1, dark(c)); for (let xx = x + ((yy - y) / 8 % 2) * 7; xx < x + w; xx += 14) r(xx, yy, 1, 8, dark(c)); } grain(x, y, w, h, [light(c, .15), dark(c, .15)], w * h / 40); r(x + w - 5, y, 5, h, dark(c)); };
      stone(50, 62, 220, 60); for (let x = 50; x < 266; x += 16) stone(x, 54, 9, 8);
      for (const x of [34, 250]) { stone(x, 30, 36, 94); poly([[x - 4, 31], [x + 18, 4], [x + 40, 31]], tint('#8c2f3a')); poly([[x + 18, 4], [x + 40, 31], [x + 22, 31]], tint('#621f30')); r(x + 15, 48, 6, 12, night ? '#ffc766' : '#1d1a2a'); }
      oval(160, 94, 20, 18, '#1a1014'); r(140, 94, 41, 30, '#1a1014'); for (let x = 144; x < 178; x += 7) r(x, 86, 1, 38, '#5a3a24');
      for (const x of [126, 192]) { r(x, 96, 3, 14, '#2a1c14'); oval(x + 1, 92, 3, 5, '#ffb13c'); glow(x + 1, 92, 18, '#ff9a30', .85); }
    } else if (place === 'casa' || place === 'laboratorio') {
      const lab = place === 'laboratorio', wall = tint(lab ? '#46606c' : '#7a4a44');
      fade(0, FLOOR, [dark(wall, .45), wall, dark(wall, .15)]);
      for (let x = 0; x < W; x += lab ? 40 : 12) r(x, 0, lab ? 1 : 3, FLOOR, dark(wall, .3));
      ground(lab ? '#3d4a58' : '#6e4428', 300);
      for (let i = -9; i <= 9; i++) poly([[160 + i * 20, FLOOR], [161 + i * 20, FLOOR], [161 + i * 46, H], [160 + i * 46, H]], dark(tint(lab ? '#3d4a58' : '#6e4428'), .45));
      r(0, FLOOR - 5, W, 5, '#2a1812');
      window_(132, 24, 56, 48); r(159, 24, 2, 48, '#2a1a12'); r(132, 47, 56, 2, '#2a1a12');
      if (lab) for (const x of [14, 232]) { r(x, 46, 74, 76, '#1b2530'); for (let i = 0; i < 3; i++) { r(x + 5, 52 + i * 18, 30, 13, '#0c4a46'); grain(x + 7, 54 + i * 18, 24, 9, ['#38f2ff'], 16, 4); } glow(x + 20, 70, 24, '#38f2ff', .5); }
      else {
        for (const x of [16, 232]) { r(x, 30, 72, 92, '#3a2014'); for (let y = 36; y < 110; y += 19) { r(x + 4, y, 64, 15, '#1c0f0a'); for (let bx = x + 5; bx < x + 66;) { const w = 2 + rnd() * 4 | 0, bh = 9 + rnd() * 6 | 0; r(bx, y + 15 - bh, w, bh, tint(['#9a3b32', '#2f6a5a', '#b08a3a', '#3d4a7a', '#7a5a8a'][rnd() * 5 | 0])); bx += w + 1; } r(x + 2, y + 15, 68, 3, '#5a3420'); } }
        r(106, 66, 3, 56, '#2a1a10'); poly([[100, 66], [115, 66], [111, 54], [104, 54]], '#ffe2a0'); glow(107, 66, 26, '#da7628', .8);
        oval(160, 152, 80, 14, tint('#6a2430')); oval(160, 152, 66, 10, tint('#8c3a3a'));
      }
    } else if (place === 'cueva') {
      fade(0, H, ['#050714', '#3a2014', '#4a2c1c', '#1b1e29']); grain(0, 20, W, 160, ['#5e3a23', '#261812', '#050714'], 1500, 5);
      for (let x = 0; x < W; x += 14 + rnd() * 16) { poly([[x - 9, 0], [x + 9, 0], [x, 18 + rnd() * 42]], '#1b1e29'); const hg = 14 + rnd() * 26; poly([[x - 7, FLOOR + 4], [x + 2, FLOOR - hg], [x + 9, FLOOR + 4]], '#3a2014'); }
      for (const x of [36, 108, 258]) { poly([[x, FLOOR - 16], [x + 6, FLOOR + 2], [x - 6, FLOOR + 2]], '#38f2ff'); poly([[x, FLOOR - 16], [x + 6, FLOOR + 2], [x, FLOOR + 2]], '#2aa0b0'); glow(x, FLOOR - 6, 22, '#38f2ff', .85); }
    } else if (place === 'playa') {
      fade(78, FLOOR, [tint('#2a6f9e'), tint('#3fa3b8')]); grain(0, 80, W, 40, [light(tint('#3fa3b8'), .5), tint('#1f5578')], 260, 9); ground('#d8b574'); grain(0, FLOOR, W, 3, ['#e8edf4'], 70, 8);
      for (const [x, d] of [[34, 1], [286, -1]]) { for (let i = 0; i < 20; i++) r(x + d * i * i / 40, FLOOR + 14 - i * 5, 6, 5, i % 2 ? '#5e3a23' : '#8a6b4a'); const tx = x + d * 10 + 3; for (const [dx, dy] of [[-28, 8], [-18, -12], [2, -18], [22, -10], [30, 10]]) poly([[tx, 36], [tx + dx, 36 + dy], [tx + dx * .5, 42 + dy * .5]], tint(dy < 0 ? '#278f52' : '#1f5a36')); }
    } else if (place === 'desierto') {
      ridge(82, 14, tint('#b8494e')); ridge(100, 14, tint('#da7628')); ground('#e4be4a'); grain(0, 130, W, 40, [light(tint('#e4be4a'), .3)], 80, 14);
      for (const x of [38, 274]) { const c = tint('#278f52'); r(x, 82, 8, 52, c); r(x - 10, 98, 10, 6, c); r(x - 10, 86, 6, 16, c); r(x + 8, 106, 10, 6, c); r(x + 13, 92, 6, 18, c); r(x + 6, 82, 2, 52, dark(c)); }
    } else if (place === 'montaña') {
      for (const [x, y, c] of [[60, 30, '#263466'], [240, 22, '#11193b'], [150, 46, '#798291']]) { poly([[x - 95, FLOOR], [x, y], [x + 95, FLOOR]], tint(c)); poly([[x, y], [x + 95, FLOOR], [x + 12, FLOOR]], dark(tint(c), .25)); poly([[x - 21, y + 20], [x, y], [x + 22, y + 21], [x + 8, y + 16], [x, y + 25], [x - 9, y + 15]], '#e8edf4'); }
      ground('#4ea85a');
    } else if (place === 'espacio') {
      oval(52, 44, 27, 27, '#c93838'); oval(47, 39, 20, 19, '#da7628'); grain(34, 26, 36, 34, ['#b8494e', '#e4be4a'], 70, 6); poly([[6, 56], [98, 28], [100, 31], [8, 60]], '#ffe2a0');
      fade(FLOOR - 12, H, ['#263466', '#11193b', '#050714']); for (let x = 0; x <= W; x += 32) poly([[x, FLOOR - 12], [x + 1, FLOOR - 12], [x * 2 - 159, H], [x * 2 - 160, H]], '#38f2ff');
      glow(160, 140, 48, '#38f2ff', .35);
    }
  }

  function props(b, text) {
    const { r, poly, oval, glow } = b, t = String(text || '').toLowerCase();
    if (/cofre|tesoro|ba[uú]l/.test(t)) { r(262, 148, 34, 18, '#5e3a23'); oval(279, 148, 17, 6, '#8a6b4a'); r(262, 152, 34, 2, '#d8ab34'); r(276, 150, 6, 7, '#ffe2a0'); }
    if (/cristal|gema|joya|amuleto/.test(t)) { poly([[44, 140], [52, 151], [44, 166], [36, 151]], '#38f2ff'); poly([[44, 140], [52, 151], [44, 166]], '#2aa0b0'); glow(44, 152, 16, '#38f2ff', .85); }
    if (/libro|diario|pergamino|mapa/.test(t)) { poly([[222, 166], [239, 160], [239, 170], [222, 175]], '#e8edf4'); poly([[239, 160], [256, 166], [256, 175], [239, 170]], '#b5c2d1'); }
    if (/vela|farol|linterna|antorcha|hoguera|fuego/.test(t)) { r(72, 156, 8, 10, '#3a2014'); poly([[70, 156], [76, 140], [82, 156]], '#da7628'); poly([[73, 156], [76, 147], [79, 156]], '#ffe2a0'); glow(76, 150, 20, '#da7628', .85); }
    if (/llave/.test(t)) { oval(92, 166, 4, 4, '#d8ab34'); r(96, 165, 14, 2, '#d8ab34'); r(106, 167, 2, 4, '#d8ab34'); }
  }

  function sprite(c, seed) {
    const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 96;
    const ctx = canvas.getContext('2d'), { r, poly, oval } = brush(ctx, seed);
    const { type, hair, body, pose, gender, hairStyle, outfit } = c;
    const big = type === 'monstruo', robot = type === 'robot';
    const female = gender === 'f' && !big && !robot;
    const skin = robot ? '#b5c2d1' : big ? '#4ea85a' : ['#eab893', '#c68a64', '#f2c7a6'][seed % 3];

    if (type === 'animal') {
      oval(29, 78, 14, 7, hair); oval(29, 75, 11, 4, light(hair, .2));
      for (const x of [18, 24, 34, 39]) { r(x, 80, 4, 10, x % 2 ? hair : dark(hair)); r(x, 88, 5, 2, light(hair)); }
      poly([[16, 76], [5, 62], [8, 59], [20, 73]], hair); oval(42, 67, 9, 8, hair);
      for (const x of [35, 46]) poly([[x, 62], [x + 2, 52], [x + 7, 61]], hair);
      r(40, 65, 2, 3, '#050714'); r(46, 65, 2, 3, '#050714'); oval(46, 71, 4, 3, light(hair, .35)); r(48, 69, 3, 2, '#c93838'); r(36, 73, 13, 2, body);
      return canvas;
    }

    const w = big ? 5 : 0, step = pose === 'accion' ? 5 : 0;
    const leg = robot ? '#263466' : '#1b1e29', boot = robot ? '#798291' : '#3a2014';
    const shL = female ? 24 : 22 - w;
    const shR = female ? 40 : 42 + w;
    const waistL = female ? 27 : 25 - w;
    const waistR = female ? 37 : 39 + w;
    const hipL = outfit === 'falda' ? 19 : (female ? 22 : 23 - w);
    const hipR = outfit === 'falda' ? 45 : (female ? 42 : 41 + w);
    const hem = type === 'mago' || outfit === 'falda' ? 84 : 63;

    if (outfit !== 'falda' || type === 'mago') {
      poly([[25 - w, 58], [31, 58], [30 - step, 86], [23 - w - step, 86]], leg);
      poly([[33, 58], [39 + w, 58], [41 + w + step, 86], [34 + step, 86]], dark(leg, .2));
    }
    r(22 - w - step, 85, 10, 5, boot); r(33 + step, 85, 11 + w, 5, boot); r(22 - w - step, 85, 10, 1, light(boot));

    const up = pose === 'alerta' ? 10 : 0;
    poly([[shL - 2, 34], [shL + 3, 34], [waistL - 3, 58], [waistL - 7, 57]], dark(body, .2));
    poly([[shR - 3, 34], [shR + 2, 34], [waistR + 7, 58 - up], [waistR + 3, 60 - up]], body);
    r(waistL - 7, 57, 5, 6, skin); r(waistR + 3, 58 - up, 5, 6, skin);

    poly([[shL, 34], [shR, 34], [waistR, 50], [hipR, hem], [hipL, hem], [waistL, 50]], body);
    poly([[shL, 34], [28, 34], [28, hem], [hipL, hem], [waistL, 50]], dark(body));
    poly([[37, 35], [shR, 34], [waistR, 50], [38, 58]], light(body, .25));
    poly([[28, 34], [36, 34], [32, 43]], robot || big ? light(body) : '#e8edf4');
    r(31, 43, 1, hem - 44, dark(body, .45));
    r(waistL, 52, waistR - waistL, 3, '#3a2014'); r(30, 52, 4, 3, '#e4be4a');

    r(29, 29, 6, 5, dark(skin, .2)); oval(32, 21, big ? 10 : (female ? 7 : 8), 10, skin);
    r(24, 17, 3, 12, dark(skin, .22));

    if (robot) {
      r(24, 17, 17, 6, '#11193b'); r(26, 19, 13, 2, '#38f2ff'); r(31, 6, 2, 6, '#798291');
      oval(32, 5, 2, 2, '#ff4da6'); r(28, 27, 9, 2, '#798291');
    } else {
      for (const x of [27, 34]) {
        r(x, 19, 4, 1, dark(big ? skin : hair, .3));
        r(x, 21, 3, 2, '#e8edf4');
        r(x + 1, 21, 1, 2, '#050714');
        if (female) r(x + 3, 21, 1, 1, '#050714');
      }
      r(33, 22, 1, 4, dark(skin, .28));
      r(30, 27, 5, 1, female ? '#ff4da6' : '#c93838');

      if (big) {
        for (const x of [23, 38]) poly([[x, 15], [x + (x < 32 ? -3 : 6), 4], [x + 5, 13]], '#e8edf4');
        r(29, 28, 2, 2, '#e8edf4'); r(34, 28, 2, 2, '#e8edf4');
      } else if (type === 'mago') {
        r(23, 16, 4, 20, hair); r(38, 16, 4, 20, dark(hair));
        poly([[24, 15], [34, 0], [41, 15]], body); poly([[34, 0], [41, 15], [36, 15]], dark(body));
        r(19, 14, 27, 3, dark(body, .2)); r(24, 12, 17, 2, '#e4be4a');
      } else if (female) {
        oval(32, 13, 9, 5, hair);
        const len = hairStyle === 'largo' || hairStyle === 'coleta' ? 38 : 22;
        r(22, 14, 4, len, hair);
        r(38, 14, 4, len, dark(hair));
        if (hairStyle === 'coleta') poly([[39, 14], [52, 22], [50, 48], [41, 34]], hair);
      } else {
        oval(32, 13, 9, 5, hair); r(23, 13, 4, 11, hair); r(38, 13, 4, 9, dark(hair));
        r(27, 14, 9, 3, hair); r(30, 9, 8, 2, light(hair));
      }
    }

    if (type === 'mago') { r(48 + w, 22, 3, 68, '#5e3a23'); oval(49, 19, 4, 4, '#38f2ff'); r(48, 17, 2, 2, '#e8edf4'); }
    if (type === 'guerrero') {
      r(shL, 34, shR - shL, 12, '#798291'); r(shL, 34, shR - shL, 2, '#e8edf4');
      r(31, 36, 2, 10, '#263466'); r(49, 24, 3, 36, '#e8edf4'); r(45, 58, 11, 3, '#e4be4a');
      oval(15, 52, 8, 11, '#798291'); oval(15, 52, 4, 6, body);
    }
    return canvas;
  }

  function place_(ctx, c, x, place, time, seed) {
    const s = sprite(c, seed), sctx = s.getContext('2d'), data = sctx.getImageData(0, 0, 64, 96), d = data.data;
    const solid = i => d[i * 4 + 3] > 128, edge = [];
    for (let i = 0; i < 64 * 96; i++) {
      if (!solid(i) && [1, -1, 64, -64].some(o => i + o >= 0 && i + o < 64 * 96 && solid(i + o))) edge.push(i);
    }
    const synth = place === 'ciudad' || place === 'espacio';
    const outline = synth ? [255, 77, 166, 255] : [12, 8, 20, 255];
    for (const i of edge) {
      const x0 = i % 64;
      d.set(synth && x0 < 32 ? [56, 242, 255, 255] : outline, i * 4);
    }
    sctx.putImageData(data, 0, 0);
    if (time !== 'dia' && !synth) quantizeCanvas(sctx, 64, 96, 0.45);
    brush(ctx, 1).oval(x, 164, 19, 4, '#050714');
    ctx.drawImage(s, x - 32, 165 - 90);
  }

  function normalizeCastMember(item, index) {
    if (typeof item === 'string') {
      const name = item.split(',')[0]?.trim() || `Personaje ${index + 1}`;
      return { name, ...look(item, index, name) };
    }
    const name = item?.name || `Personaje ${index + 1}`;
    const desc = item?.description || item?.desc || '';
    const base = look(desc, index, name);
    return {
      ...base,
      ...item,
      name,
      gender: item?.gender || base.gender,
      hairStyle: item?.hairStyle || base.hairStyle,
      outfit: item?.outfit || base.outfit
    };
  }

  async function renderer() {
    return {
      async paint({ lugar, momento, texto }, cast = [], index = 0) {
        const place = PLACES[lugar] ? lugar : 'bosque', time = SKY[momento] ? momento : 'dia';
        const synth = place === 'ciudad' || place === 'espacio';
        const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d'), b = brush(ctx, place.length * 97 + time.length * 13 + 5, { neon: synth });
        background(b, place, time);
        props(b, texto);
        quantizeCanvas(ctx, W, H, synth ? 0.65 : 1.0);
        const list = (Array.isArray(cast) ? cast : []).slice(0, 4).map(normalizeCastMember);
        const gap = list.length > 3 ? 48 : 60, shift = [0, -24, 24][index % 3];
        list.forEach((c, i) => place_(ctx, c, 160 + shift + (i - (list.length - 1) / 2) * gap | 0, place, time, [...(c.name || 'a')].reduce((n, l) => n + l.charCodeAt(0), i + 1)));
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if ((Math.hypot((x - 160) / 185, (y - 90) / 112) - .84) * 2.2 > (BAYER4[y & 3][x & 3] + .5) / 16) {
            ctx.fillStyle = '#050714';
            ctx.fillRect(x, y, 1, 1);
          }
        }
        return canvas.toDataURL('image/png');
      },
      dispose() { },
    };
  }

  global.CeltigorPixel = { renderer, look, places: Object.keys(PLACES) };
})(window);