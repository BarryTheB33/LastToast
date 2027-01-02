// Slaptų kodų vaizdai: trumpi efektai virš meniu, albumo paveikslėliai ir mygtukai B bei A. Žaidimo taisyklių neliečia.
// G.codeFx(id) – paleidžia efektą, grąžina trukmę sekundėmis (0 – tokio nėra); G.codeFx.stop() – nutraukia
// G.CODE_ART[id](x) – albumo paveikslėlis 320 × 220 drobėje
// G.codePad({ key, end, s }) – parodo B ir A; key('B' | 'A') paspaudus, end() laikui pasibaigus; G.codePad.hide() – paslepia
(function () {
  const G = window.G, PI = Math.PI, S = Math.sin, C = Math.cos, LN = '#170711', BR = '#f3c25c', BR2 = '#c98e2c', PP = '#fdf0d5', WI = '#7f1f39', cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = v => { v = cl(v); return v * v * (3 - 2 * v); }, back = v => { v = cl(v) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v; };
  // ---------- piešiniai: viskas apie (0, 0), storas tamsus kontūras kaip žaidimo mygtukų ----------
  const at = (x, px, py, s, a, f) => { x.save(); x.translate(px, py); x.rotate(a || 0); if (Array.isArray(s)) x.scale(...s); else x.scale(s, s); f(x); x.restore(); };
  const ink = (x, c, w = 3) => { x.lineJoin = x.lineCap = 'round'; x.fillStyle = c; x.fill(); if (w) { x.lineWidth = w; x.strokeStyle = LN; x.stroke(); } }, rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); }, el = (x, a, b, rx, ry, t = 0) => { x.beginPath(); x.ellipse(a, b, rx, ry, t, 0, 2 * PI); };
  const poly = (x, ...v) => { x.beginPath(); for (let i = 0; i < v.length; i += 2) x[i ? 'lineTo' : 'moveTo'](v[i], v[i + 1]); x.closePath(); };
  const glass = (x, c) => { x.fillStyle = x.strokeStyle = c; x.lineWidth = 1.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(-5, -7); x.lineTo(5, -7); x.quadraticCurveTo(5, 1, 0, 1); x.quadraticCurveTo(-5, 1, -5, -7); x.fill(); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 6); x.moveTo(-4, 7); x.lineTo(4, 7); x.stroke(); }; // taurė – žaidimo ženklas
  const note = x => { rr(x, -25, -14, 50, 28, 4); ink(x, '#5fae78'); rr(x, -20, -9.5, 40, 19, 2); x.lineWidth = 1.5; x.strokeStyle = '#2b6a45'; x.stroke(); el(x, 0, 0, 9, 9); ink(x, '#cfe8c9', 0); x.save(); x.scale(.85, .85); glass(x, '#2b6a45'); x.restore(); };
  const coin = x => { el(x, 0, 0, 13, 13); ink(x, BR); el(x, 0, 0, 9, 9); x.lineWidth = 1.6; x.strokeStyle = BR2; x.stroke(); x.save(); x.scale(.8, .8); glass(x, '#8a5a14'); x.restore(); };
  const heart = x => { x.beginPath(); x.moveTo(0, 32); x.bezierCurveTo(-46, 2, -36, -32, -15, -30); x.bezierCurveTo(-5, -29, 0, -20, 0, -16); x.bezierCurveTo(0, -20, 5, -29, 15, -30); x.bezierCurveTo(36, -32, 46, 2, 0, 32); ink(x, '#e2362f', 5); el(x, -16, -15, 7, 5, -.6); ink(x, '#ffb3a8', 0); };
  const vest = x => { x.beginPath(); x.moveTo(-26, -30); x.lineTo(-13, -34); x.quadraticCurveTo(0, -14, 13, -34); x.lineTo(26, -30); x.quadraticCurveTo(22, -12, 31, -4); x.lineTo(28, 32); x.lineTo(-28, 32); x.lineTo(-31, -4); x.quadraticCurveTo(-22, -12, -26, -30); ink(x, '#3f7fa8', 5); x.lineWidth = 3; x.strokeStyle = '#234f6d'; x.beginPath(); x.moveTo(0, -18); x.lineTo(0, 30); x.stroke(); for (const s of [-1, 1]) for (const y of [-2, 15]) { rr(x, s * 14 - 9, y, 18, 12, 3); ink(x, '#8fc3dd', 2.5); } };
  const star = (x, c, w = 4) => { const v = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 25, a = i * PI / 5 - PI / 2; v.push(C(a) * r, S(a) * r); } poly(x, ...v); ink(x, c, w); };
  const petal = (x, c) => { x.beginPath(); x.moveTo(0, 15); x.bezierCurveTo(-18, 4, -13, -15, 0, -11); x.bezierCurveTo(13, -15, 18, 4, 0, 15); ink(x, c, 2.5); x.beginPath(); x.moveTo(0, 10); x.lineTo(0, -3); x.lineWidth = 1.5; x.strokeStyle = '#ffffff55'; x.stroke(); };
  const ROSE = ['#9c1c3c', '#c42a4c', '#e2476a', '#f0718d'];
  const rose = (x, k) => { // k: 0 – pumpuras, 1 – išsiskleidusi
    x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 20); x.quadraticCurveTo(8, 60, -2, 104); x.lineWidth = 12; x.strokeStyle = LN; x.stroke(); x.lineWidth = 6; x.strokeStyle = '#3f8f58'; x.stroke(); at(x, 18, 66, [1, 1], -.5, x => { el(x, 10, 0, 20, 9); ink(x, '#4fa868', 3); }); at(x, -12, 82, [1, 1], .5, x => { el(x, -10, 0, 18, 8); ink(x, '#4fa868', 3); });
    [[6, 34], [5, 24], [4, 14]].forEach(([n, r], j) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + j * .5, q = r * (.3 + .7 * k); at(x, C(a) * q, S(a) * q * .9, (1.35 - j * .2) * (.62 + .38 * k), a + PI / 2, x => petal(x, ROSE[j])); } }); el(x, 0, 0, 10, 10); ink(x, ROSE[3], 2.5); x.beginPath(); x.arc(0, 0, 5, 0, 4.4); x.lineWidth = 2; x.strokeStyle = ROSE[0]; x.stroke();
  };
  const bag = x => { x.beginPath(); x.moveTo(-22, -58); x.quadraticCurveTo(-96, -20, -84, 48); x.quadraticCurveTo(-78, 74, 0, 74); x.quadraticCurveTo(78, 74, 84, 48); x.quadraticCurveTo(96, -20, 22, -58); x.closePath(); ink(x, '#c79a62', 6); x.beginPath(); x.moveTo(-62, 10); x.quadraticCurveTo(-60, -18, -38, -34); x.lineWidth = 7; x.strokeStyle = '#e6c492'; x.stroke(); poly(x, -24, -60, -42, -92, -16, -82, 0, -96, 16, -82, 42, -92, 24, -60); ink(x, '#c79a62', 6); rr(x, -30, -68, 60, 15, 7); ink(x, WI, 5); el(x, 0, 18, 31, 31); ink(x, PP, 5); x.save(); x.translate(0, 18); x.scale(2.5, 2.5); glass(x, WI); x.restore(); };
  const puff = (x, r, a) => { x.globalAlpha = a; el(x, 0, 0, r, r); ink(x, '#f4e6d8', 3); x.globalAlpha = 1; };
  const flyer = (x, t) => { // ponas su cilindru ir reaktyvine kuprine, skrenda dešinėn; be veido, su kumštinėmis rankomis
    for (const y of [-12, 4]) { const f = 1 + S(t * 47 + y) * .22; poly(x, -46, y - 8, -46 - 38 * f, y, -46, y + 8); ink(x, '#f08a2c', 3); poly(x, -46, y - 4, -46 - 20 * f, y, -46, y + 4); ink(x, '#ffe27a', 0); }
    const leg = S(t * 9) * 4; for (const [y, d] of [[22, leg], [30, -leg]]) { x.lineCap = 'round'; x.beginPath(); x.moveTo(-20, 16); x.lineTo(-52, y + d); x.lineWidth = 19; x.strokeStyle = LN; x.stroke(); x.lineWidth = 13; x.strokeStyle = '#2b2436'; x.stroke(); el(x, -60, y + d + 1, 10, 7, .2); ink(x, '#120a10', 3); }
    rr(x, -28, -13, 64, 34, 15); ink(x, '#352b45', 4); poly(x, 20, 20, 36, 2, 34, 18); ink(x, PP, 2); for (const y of [-26, -12]) { rr(x, -46, y, 48, 14, 7); ink(x, y < -20 ? '#d8dde2' : '#b4bcc4', 4); rr(x, -50, y + 2, 9, 10, 2); ink(x, BR2, 3); } x.beginPath(); x.moveTo(-4, -12); x.lineTo(2, 20); x.lineWidth = 5; x.strokeStyle = WI; x.stroke();
    x.beginPath(); x.moveTo(24, 8); x.lineTo(68, 4); x.lineWidth = 17; x.strokeStyle = LN; x.stroke(); x.lineWidth = 11; x.strokeStyle = '#352b45'; x.stroke(); el(x, 75, 3, 9, 8); ink(x, '#e0a878', 3);
    poly(x, 34, 4, 46, -4, 46, 10); ink(x, WI, 3); el(x, 50, -14, 16, 17, .3); ink(x, '#e0a878', 4); at(x, 48, -27, 1, -.12, x => { rr(x, -15, -31, 30, 28, 3); ink(x, '#231a2c', 4); rr(x, -15, -12, 30, 7, 0); ink(x, WI, 2); rr(x, -25, -6, 50, 8, 4); ink(x, '#231a2c', 4); });
  };
  const rays = (x, r, a, t) => { x.globalAlpha = a; for (let i = 0; i < 12; i++) { const b = i * PI / 6 + t * .4; poly(x, 0, 0, C(b - .1) * r, S(b - .1) * r, C(b + .1) * r, S(b + .1) * r); x.fillStyle = '#ffe9a8'; x.fill(); } x.globalAlpha = 1; };
  // krentantis daiktas: o – pradžios laikas, vieta, greitis, siūbavimas
  const rain = (r, n, a, b) => Array.from({ length: n }, () => ({ o: a + r() * (b - a), p: r(), v: .42 + r() * .28, s: .75 + r() * .6, f: r() * 6.3, w: 3 + r() * 4, k: r.int(4) }));
  const fall = (x, L, t, w, h, u, f) => { for (const q of L) { const d = t - q.o; if (d < 0) continue; const y = -40 * u + d * q.v * (h + 80 * u); if (y > h + 40 * u) continue; at(x, q.p * w + S(d * 2.2 + q.f) * 26 * u, y, u * q.s, S(d * 1.7 + q.f) * .7, x => f(x, q, d)); } };
  const flip = (q, d) => { const c = C(d * q.w + q.f); return Math.abs(c) < .12 ? .12 * (c < 0 ? -1 : 1) : c; };
  // ---------- efektai: T – trukmė, f(piešimo įrankis, laikas, plotis, aukštis, mastelis, duomenys) ----------
  const FX = {
    hesoyam: { T: 4.6, mk: r => rain(r, 46, 0, 2.2), f(x, t, w, h, u, L) {
      fall(x, L, t, w, h, u, (x, q, d) => { x.scale(1, flip(q, d)); note(x); });
      [[heart, .35, -1], [vest, .75, 1]].forEach(([f, o, s]) => { const k = back((t - o) / .45), b = 1 + Math.max(0, S((t - o) * 7)) * .07, a = 1 - sm((t - 3.7) / .5); if (t < o || a <= 0) return; at(x, w / 2 + s * 62 * u, h * .42, u * 1.35 * k * b, 0, x => { rays(x, 78, .5 * a * sm((t - o) * 3), t); x.globalAlpha = a; f(x); }); });
    } },
    aezakmi: { T: 4.6, f(x, t, w, h, u) {
      const a = sm(t / .25) * (1 - sm((t - 4.1) / .45)); at(x, w / 2, h * .3, u * 1.1, 0, x => { x.globalAlpha = a; rr(x, -172, -42, 344, 84, 22); ink(x, '#4b0f22', 5); rr(x, -164, -34, 328, 68, 16); x.lineWidth = 2; x.strokeStyle = BR2; x.stroke(); x.globalAlpha = 1;
        for (let i = 0; i < 5; i++) { const on = .2 + i * .14, off = 1.8 + (4 - i) * .45, d = t - off, k = back((t - on) / .3); if (t < on) continue; at(x, (i - 2) * 62, 0, d > 0 ? 1 : k * (1 + S(t * 9 + i) * .04), 0, x => { x.globalAlpha = a; star(x, d > 0 ? '#2e0a17' : BR); x.globalAlpha = 1; }); if (d > 0 && d < .6) for (let j = 0; j < 6; j++) { const b = j * PI / 3 + i, e = 14 + sm(d / .6) * 40; at(x, (i - 2) * 62 + C(b) * e, S(b) * e, .42 * (1 - d / .6), b + d * 5, x => star(x, '#ffe08a', 6)); } } });
    } },
    rocketman: { T: 4, f(x, t, w, h, u) {
      const M = 110 * u, go = q => { const k = q / 3.1; return [-M + k * (w + 2 * M), h * .6 - S(k * PI) * h * .24 - k * h * .16 + S(k * 13) * 10 * u]; };
      for (let i = Math.floor(cl(t - .2, 0, 3.1) / .07); i >= 0; i--) { const q = i * .07, d = t - .2 - q, [a, b] = go(q); if (d < 1.1) at(x, a - 50 * u, b + (S(i * 5) * 5 + d * 14) * u, u, 0, x => puff(x, 7 + d * 17, .8 * (1 - d / 1.1))); }
      const q = t - .2; if (q > 0 && q < 3.1) { const [a, b] = go(q), [c, d] = go(q + .02); at(x, a, b, u * 1.25, Math.atan2(d - b, c - a) * .8, x => flyer(x, t)); }
    } },
    rosebud: { T: 4.8, mk: r => [rain(r, 44, .9, 2.6), rain(r, 9, 1.1, 2.5), Array.from({ length: 22 }, () => [r() * 2 * PI, .6 + r() * .8, r() * 6, r.int(4)])], f(x, t, w, h, u, [P, M, B]) {
      const k = sm((t - .25) / .8), d = t - 1.15, X = w / 2, Y = h * .4, a = 1 - sm((t - 3.9) / .5); if (a > 0) at(x, X, Y, u * 1.15 * back(t / .4) * (d > 0 && d < .3 ? 1 + S(d / .3 * PI) * .14 : 1), S(t * 2) * .05, x => { rays(x, 105, .4 * a * k, t); x.globalAlpha = a; rose(x, k); });
      if (d > 0 && d < 1.5) for (const [b, v, f, c] of B) { const e = (1 - Math.pow(1 - d / 1.5, 3)) * 190 * v; at(x, X + C(b) * e * u, Y + (S(b) * e + d * d * 90) * u, u * (1 - sm((d - .9) / .6)) * 1.1, f + d * 4, x => petal(x, ROSE[c])); }
      fall(x, P, t, w, h, u, (x, q, d) => { x.scale(1.1, flip(q, d)); petal(x, ROSE[q.k]); }); fall(x, M, t, w, h, u, (x, q, d) => { x.scale(flip(q, d), 1); coin(x); });
    } },
    motherlode: { T: 4.8, mk: r => [Array.from({ length: 54 }, (_, i) => ({ a: -PI / 2 + (r() - .5) * 2.5, v: 330 + r() * 430, s: .8 + r() * .5, f: r() * 6.3, w: 3 + r() * 5, c: i % 3 === 0 })), rain(r, 18, 2, 3.1)], f(x, t, w, h, u, [B, L]) {
      const g = h * .7, hit = .62, pop = 1.5, d = t - pop, X = w / 2, z = u * 1.3; if (t < pop) { const k = cl(t / hit), y = -150 * u + k * k * (g + 150 * u), q = t - hit, sq = q > 0 ? Math.exp(-q * 6) * C(q * 24) * .3 : -.1, sw = q > .35 ? sm((q - .35) / .5) * .16 : 0, j = q > .35 ? S(q * 60) * 3 * u : 0; x.globalAlpha = .28 * k; el(x, X, g + 76 * z, 100 * z * k, 13 * z * k); x.fillStyle = '#000'; x.fill(); x.globalAlpha = 1; at(x, X + j, y + 74 * z * sq, [z * (1 + sq + sw), z * (1 - sq + sw)], 0, bag); if (q > 0 && q < .5) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) at(x, X + s * (80 + i * 18 + q * 130) * z, g + (70 - i * 8) * z, z, 0, x => puff(x, 9 + i * 3 + q * 14, .8 * (1 - q * 2))); return; }
      if (d < .35) at(x, X, g, z * (1 + d * 3), 0, x => rays(x, 130, .8 * (1 - d / .35), t)); if (d < .9) for (let i = 0; i < 9; i++) { const a = i * 2 * PI / 9 + .3, e = sm(d / .5) * 150 * z; at(x, X + C(a) * e, g + S(a) * e * .7 + d * d * 160 * u, z * (1 - sm((d - .4) / .5)), a + d * 6, x => { poly(x, -16, -12, 14, -16, 18, 8, -8, 15); ink(x, '#c79a62', 4); }); }
      for (const q of B) { const e = Math.min(1, h / (700 * u) * 1.1), px = X + C(q.a) * q.v * d * u * 1.1, py = g + S(q.a) * q.v * d * u * e * 1.25 + 330 * d * d * u * e; if (py < h + 40 * u) at(x, px, py, u * q.s, q.f + d * 1.5, x => { const c = flip(q, d); if (q.c) { x.scale(c, 1); coin(x); } else { x.scale(1, c); note(x); } }); }
      fall(x, L, t, w, h, u, (x, q, d) => { x.scale(1, flip(q, d)); note(x); });
    } },
  };
  // ---------- albumo paveikslėliai ----------
  const bg = (x, a, b) => { const g = x.createLinearGradient(0, 0, 0, 220); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 320, 220); }, put = (x, L, f) => L.forEach(([a, b, s, r], i) => at(x, a, b, s, r, x => f(x, i)));
  const inBox = f => x => { x.save(); x.beginPath(); x.rect(0, 0, 320, 220); x.clip(); f(x); x.restore(); };
  G.CODE_ART = {
    hesoyam: inBox(x => { bg(x, '#1d5a5f', '#0f353c'); put(x, [[40, 40, 1.2, -.4], [118, 26, 1, .3], [210, 32, 1.1, -.2], [286, 52, 1.2, .5], [30, 128, 1, .6], [292, 138, 1, -.5], [64, 192, 1.2, -.2], [160, 196, 1, .2], [250, 194, 1.2, .1]], note); at(x, 112, 112, 1.35, -.08, x => { rays(x, 56, .5, 0); heart(x); }); at(x, 208, 112, 1.3, .08, x => { rays(x, 56, .5, .3); vest(x); }); }),
    aezakmi: inBox(x => { bg(x, '#2a2350', '#6a2848'); [[0, 120, 60], [62, 146, 52], [116, 104, 58], [176, 138, 64], [242, 112, 78]].forEach(([a, y, w], n) => { x.fillStyle = n % 2 ? '#1c1638' : '#231b44'; x.fillRect(a, y, w, 110); x.fillStyle = '#ffd27a'; for (let i = a + 9; i < a + w - 10; i += 14) for (let j = y + 12; j < 210; j += 17) if ((i * 3 + j * 7) % 5 < 2) x.fillRect(i, j, 6, 8); }); put(x, [[44, 72, 1.15, 0], [102, 60, 1.15, 0], [160, 56, 1.15, 0], [218, 60, 1.15, 0], [276, 72, 1.15, 0]], (x, i) => star(x, i < 2 ? BR : '#3a1230')); }),
    rocketman: inBox(x => { bg(x, '#3f8fb0', '#bfe0d8'); put(x, [[60, 46, 1, 0], [84, 52, .8, 0], [252, 176, 1, 0], [276, 182, .8, 0]], x => puff(x, 20, .9)); put(x, [[18, 196, 1.5, 0], [42, 180, 1.2, 0], [64, 166, .95, 0], [82, 156, .7, 0]], x => puff(x, 15, 1)); at(x, 176, 112, 1.5, -.3, x => flyer(x, .4)); }),
    rosebud: inBox(x => { bg(x, '#f4c9a8', '#d98a8a'); put(x, [[36, 40, 1.3, .6], [84, 150, 1.2, -.5], [262, 36, 1.3, 2], [286, 128, 1.1, 1], [226, 178, 1.2, 3], [44, 104, 1, 2.4]], (x, i) => petal(x, ROSE[i % 4])); put(x, [[78, 76, 1.2, 0], [248, 88, 1.1, 0], [270, 190, 1.3, 0], [46, 190, 1.3, 0]], coin); at(x, 160, 92, 1.4, .05, x => rose(x, 1)); }),
    motherlode: inBox(x => { bg(x, '#7f1f39', '#3a0c1b'); at(x, 160, 118, 1, 0, x => rays(x, 210, .22, .2)); put(x, [[40, 60, 1.2, -.5], [84, 30, 1, .4], [244, 34, 1.1, -.3], [284, 76, 1.2, .6], [36, 150, 1.1, .3], [288, 158, 1.1, -.4]], note); at(x, 160, 128, 1.08, 0, bag); put(x, [[62, 198, 1.4, 0], [96, 206, 1.2, 0], [226, 206, 1.3, 0], [262, 196, 1.4, 0]], coin); }),
  };
  if (typeof document === 'undefined') return;
  // ---------- paleidimas: viena drobė virš meniu, paspaudimų neliečia ----------
  let cv = null, raf = 0, tm = 0; const stop = () => { cancelAnimationFrame(raf); clearTimeout(tm); if (cv) cv.remove(); cv = null; };
  G.codeFx = (id, seed) => {
    const E = FX[id]; if (!E) return 0; stop(); const c = cv = document.createElement('canvas'); c.id = 'cfx'; c.setAttribute('aria-hidden', 'true'); document.body.append(c); const x = c.getContext('2d');
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { c.className = 'still'; c.width = 640; c.height = 440; x.scale(2, 2); G.CODE_ART[id](x); tm = setTimeout(stop, 2500); return 2.5; } // mažiau judesio: tik paveikslėlis
    const dat = E.mk && E.mk(G.rng((seed === undefined ? Math.random() * 1e9 : seed) >>> 0)), t0 = performance.now(), W = () => c.clientWidth, H = () => c.clientHeight;
    G.codeFx.draw = t => { const w = W(), h = H(), k = Math.min(2, window.devicePixelRatio || 1), cw = Math.round(w * k), ch = Math.round(h * k); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } x.setTransform(k, 0, 0, k, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, w, h); E.f(x, t, w, h, cl(Math.min(w / 400, h / 520), .62, 1.6), dat); };
    const go = now => { const t = Math.max(0, now - t0) / 1000; if (t >= E.T) return stop(); G.codeFx.draw(t); raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); return E.T;
  };
  G.codeFx.stop = stop; G.CODE_T = Object.fromEntries(Object.entries(FX).map(([k, e]) => [k, e.T]));
  // ---------- B ir A mygtukai (telefone, po teisingų braukimų) ----------
  let pad = null, pt = 0; const hide = () => { clearTimeout(pt); if (pad) pad.remove(); pad = null; };
  G.codePad = ({ key, end, s = 6 } = {}) => {
    hide(); const d = pad = document.createElement('div'); d.id = 'cpad'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Slapto kodo mygtukai'); d.style.setProperty('--t', s + 's'); d.innerHTML = '<i></i><button type="button" data-k="B">B</button><button type="button" data-k="A">A</button>'; document.body.append(d);
    const arm = () => { clearTimeout(pt); d.classList.remove('run'); void d.offsetWidth; d.classList.add('run'); pt = setTimeout(() => { if (pad !== d) return; hide(); if (end) end(); }, s * 1000); }; arm();
    for (const e of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend']) d.addEventListener(e, v => v.stopPropagation()); // kad paspaudimas nebūtų palaikytas braukimu
    d.addEventListener('click', v => { v.stopPropagation(); const b = v.target.closest('button'); if (!b) return; arm(); if (key) key(b.dataset.k); }); return d;
  };
  G.codePad.hide = hide;
})();
