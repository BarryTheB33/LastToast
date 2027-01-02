// Pasienio dokumentai slapto kodo scenai (js/codes3.js) ir albumui: pasas, leidimas, asmens priedas, skiepų pažymėjimas, ieškomieji.
// Asmuo sugalvojamas pagal scenoje stovintį svetį; su tikru partijos šnipu neturi nieko bendra.
(function () {
  const G = window.G, PI = Math.PI;
  const HAIR = { short: 'trumpi plaukai', updo: 'sukelti plaukai', bob: 'plaukai iki smakro', bun: 'plaukai kuode', long: 'ilgi plaukai', bald: 'be plaukų', fringe: 'praplikęs', wavy: 'banguoti plaukai', wild: 'pasišiaušę plaukai', pixie: 'labai trumpi plaukai', afro: 'garbanoti plaukai', slick: 'lygūs plaukai' }, HAT = { top: 'cilindras', beret: 'beretė', captain: 'kapitono kepurė', cap: 'kariška kepurė', fedora: 'skrybėlė', cloche: 'skrybėlaitė' };
  const NM = ['Brunonas', 'Feliksas', 'Leonas', 'Otonas', 'Viktoras', 'Hubertas'], NF = ['Ofelija', 'Viktorija', 'Greta', 'Klara', 'Matilda', 'Irma'], SM = ['Tostauskas', 'Šešėlis', 'Taurelis', 'Smokingas', 'Šnabždys', 'Užuolaida'], SF = ['Tostauskaitė', 'Šešėlytė', 'Taurelė', 'Perlaitė', 'Šnabždytė', 'Užuolaida'];
  const two = n => (n < 10 ? '0' : '') + n;
  // visi dokumentai ima duomenis iš čia, todėl jie visada sutampa
  G.paperWho = (L, R) => { const p = a => a[Math.floor(R() * a.length)], f = !!L.f, q = [HAIR[L.hair] || 'plaukai'].concat(L.hat ? HAT[L.hat] || 'kepurė' : [], L.beard ? 'barzda' : L.stache ? 'ūsai' : [], L.glasses ? 'akiniai' : L.goggles ? 'lakūno akiniai' : L.monocle ? 'monoklis' : []).slice(0, 3), d = q.join(', ');
    return { name: p(f ? NF : NM), sur: p(f ? SF : SM), sex: f ? 'M' : 'V', dob: `19${48 + Math.floor(R() * 14)}.${two(1 + Math.floor(R() * 12))}.${two(1 + Math.floor(R() * 28))}`, iss: p(['Vakarinė', 'Kaukynė', 'Šampanė', 'Tylieji Kiemai']), exp: '1987.12.31', no: `T${Math.floor(R() * 9e3 + 1e3)}-${p(['KX', 'VR', 'ŠN', 'PZ'])}${Math.floor(R() * 90 + 10)}`, job: L.n || 'Svečias', h: Math.round((f ? 168 : 178) * (L.H || 1)), kg: Math.round((f ? 60 : 74) * (.35 + .65 * (L.b || 1))), look: d.charAt(0).toUpperCase() + d.slice(1) }; };

  const F = (x, s, c, w = 700) => { x.fillStyle = c; x.font = `${w} ${s}px Outfit, sans-serif`; x.textBaseline = 'alphabetic'; }, T = (x, t, a, b, s, c, o = {}) => { F(x, s, c, o.w); x.textAlign = o.a || 'left'; x.letterSpacing = (o.l || 0) + 'px'; x.fillText(t, a, b, o.m); x.letterSpacing = '0px'; }, box = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, fr = (x, c, a, b, w, h, k) => { box(x, c, a, b, w, k); box(x, c, a, b + h - k, w, k); box(x, c, a, b, k, h); box(x, c, a + w - k, b, k, h); };
  const field = (x, k, v, a, b, w, o = {}) => { T(x, k, a, b, o.k || 11, o.c || '#6b4a3a', { l: .6 }); T(x, v, a + (o.in || 0), b + (o.d || 21), o.s || 20, o.v || '#2b2430', { m: w - (o.in || 0), w: 600 }); box(x, o.u || '#a98a76', a, b + (o.d || 21) + 5, w, 2); };
  const lines = (x, t, a, b, w, s, c, lh) => { F(x, s, c, 600); x.textAlign = 'left'; let r = ''; for (const q of t.split(' ')) { const n = r ? r + ' ' + q : q; if (x.measureText(n).width > w && r) { x.fillText(r, a, b); b += lh; r = q; } else r = n; } x.fillText(r, a, b); };
  // popieriaus kraštas laipteliais: k – bangos gylis, s – žingsnis
  const edge = (x, c, w, h, k, s) => { x.fillStyle = c; x.fillRect(k, k, w - 2 * k, h - 2 * k); for (let i = k; i < w - k; i += 2 * s) { x.fillRect(i, 0, s, k + 1); x.fillRect(i, h - k - 1, s, k + 1); } for (let i = k; i < h - k; i += 2 * s) { x.fillRect(0, i, k + 1, s); x.fillRect(w - k - 1, i, k + 1, s); } };
  const spots = (x, w, h, c, n) => { x.globalAlpha = .16; for (let i = 0; i < n; i++) box(x, c, (i * 137) % (w - 24) + 10, (i * 89) % (h - 24) + 10, 4 + i % 3 * 4, 4); x.globalAlpha = 1; };
  // mūsų herbas: skydas su taure ir dviem žvakėmis, sudėtas iš kvadratėlių
  const ART = ['..#########..', '.#.........#.', '#..#######..#', '#..#.....#..#', '#..#.....#..#', '#...#...#...#', '#....###....#', '#.....#.....#', '.#....#....#.', '..#.#####.#..', '...#.....#...', '....#####....'], arms = (x, a, b, s, c) => { ART.forEach((r, j) => [...r].forEach((q, i) => { if (q === '#') box(x, c, a + (i - 6.5) * s, b + (j - 6) * s, s + .3, s + .3); })); };
  const photo = (x, a, b, w, h, ph, ink = '#3a3440') => { box(x, '#b9b4b0', a, b, w, h); if (ph) { const s = x.imageSmoothingEnabled; x.imageSmoothingEnabled = false; x.drawImage(ph, a, b, w, h); x.imageSmoothingEnabled = s; } fr(x, ink, a - 3, b - 3, w + 6, h + 6, 3); };

  G.PAPERS = {
    pass: { w: 400, h: 570, f(x, p, ph) { // pasas: viršuje viza, apačioje asmens duomenys
      const N = '#26315c'; box(x, N, 0, 0, 400, 570); box(x, '#eaa9b2', 12, 12, 376, 546); spots(x, 400, 570, '#b96f74', 60); x.globalAlpha = .28; arms(x, 200, 92, 7.6, '#5a5564'); x.globalAlpha = 1;
      T(x, 'TOSTIJOS RESPUBLIKA', 200, 36, 15, N, { a: 'center', l: 2 }); T(x, 'ATVYKIMO VIZA', 200, 160, 20, N, { a: 'center', l: 3 }); x.strokeStyle = '#d9a021'; x.lineWidth = 4; x.setLineDash([12, 8]); x.strokeRect(36, 172, 328, 90); x.setLineDash([]);
      box(x, '#c98f92', 12, 281, 376, 3); box(x, '#f6ccd0', 12, 284, 376, 3); box(x, N, 0, 276, 12, 14); box(x, N, 388, 276, 12, 14);
      T(x, 'PASAS', 30, 314, 21, N, { l: 4 }); T(x, 'TOSTIJA', 370, 314, 16, N, { a: 'right', l: 3 }); T(x, `${p.sur}, ${p.name}`, 30, 346, 26, '#2b2430', { m: 340 }); box(x, N, 30, 356, 340, 3);
      photo(x, 33, 373, 124, 155, ph, N); const o = { c: '#8a4a58', u: '#c98f92' }; field(x, 'GIMIMO DATA', p.dob, 178, 381, 120, o); field(x, 'LYTIS', p.sex, 314, 381, 56, o); field(x, 'IŠDAVIMO VIETA', p.iss, 178, 428, 192, o); field(x, 'GALIOJA IKI', p.exp, 178, 475, 192, o); T(x, p.no, 370, 541, 22, N, { a: 'right', l: 2 });
    } },
    permit: { w: 300, h: 560, f(x, p) { // atvykimo leidimas
      const B = '#7a5a3a', I = { c: B, u: B, s: 20 }; edge(x, '#cfe0b8', 300, 560, 8, 10); spots(x, 300, 560, '#8fa878', 40); fr(x, B, 20, 20, 260, 520, 4); fr(x, B, 28, 28, 244, 504, 2);
      T(x, 'ATVYKIMO', 150, 66, 25, '#4a3a2a', { a: 'center', l: 3 }); T(x, 'LEIDIMAS', 150, 94, 25, '#4a3a2a', { a: 'center', l: 3 }); field(x, 'PAVARDĖ, VARDAS', `${p.sur}, ${p.name}`, 44, 196, 212, I); field(x, 'PASO NUMERIS', p.no, 44, 248, 212, I); field(x, 'TIKSLAS', 'POKYLIS', 44, 300, 212, I); field(x, 'TRUKMĖ', '1 VAKARAS', 44, 352, 212, I); field(x, 'UŽSIĖMIMAS', p.job, 44, 404, 212, I); field(x, 'ATVYKTI IKI', '1987.01.31', 44, 456, 212, I); T(x, 'Pokylių ministerija', 150, 519, 17, '#4a3a2a', { a: 'center', w: 600 });
      x.save(); x.translate(214, 143); x.rotate(-.14); x.globalAlpha = .62; fr(x, '#d3202c', -38, -38, 76, 76, 5); arms(x, 0, 0, 4.6, '#d3202c'); x.restore();
    } },
    id: { w: 300, h: 370, f(x, p) { // asmens tapatybės priedas
      const V = '#6a4a92'; x.fillStyle = '#f3d8dc'; x.fillRect(0, 0, 300, 370); x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(272, 28, 11, 0, 7); x.fill(); x.restore(); spots(x, 300, 370, '#c89aa4', 30); fr(x, '#d8a8b4', 8, 8, 284, 354, 3);
      T(x, 'ASMENS PRIEDAS', 22, 40, 20, V, { l: 1.5 }); const o = { c: V, u: '#c4a4cc', s: 23, d: 24 }; field(x, 'ŪGIS', p.h + ' cm', 22, 68, 116, o); field(x, 'SVORIS', p.kg + ' kg', 160, 68, 116, o); T(x, 'APRAŠYMAS', 22, 126, 11, V, { l: .6 }); lines(x, p.look, 22, 148, 256, 19, '#2b2430', 23); T(x, 'PIRŠTINĖ', 22, 216, 11, V, { l: .6 }); fr(x, '#c4a4cc', 22, 224, 92, 104, 3);
      x.save(); x.translate(64, 280); x.fillStyle = '#3a3048'; x.beginPath(); x.ellipse(0, -2, 23, 34, 0, 0, 7); x.ellipse(24, 8, 9, 18, .6, 0, 7); x.fill(); x.strokeStyle = '#f3d8dc'; x.lineWidth = 2; for (let i = 1; i < 6; i++) { x.beginPath(); x.ellipse(0, 4, i * 4.4, i * 6.4, 0, PI * .95, PI * 2.05); x.stroke(); } x.restore();
      T(x, 'GALIOJA IKI', 134, 292, 13, '#c8283f', { l: 1 }); T(x, p.exp, 134, 322, 26, '#c8283f');
    } },
    vac: { w: 400, h: 290, f(x, p) { // skiepų pažymėjimas
      const B = '#8a5a24'; edge(x, '#f0d478', 400, 290, 9, 9); spots(x, 400, 290, '#c89a34', 40); fr(x, B, 20, 20, 360, 250, 5); fr(x, B, 30, 30, 340, 230, 2); T(x, 'SKIEPŲ PAŽYMĖJIMAS', 48, 66, 21, '#5a3a14', { l: 1, m: 250 }); box(x, B, 318, 44, 40, 40); box(x, '#f0d478', 333, 49, 10, 30); box(x, '#f0d478', 323, 59, 30, 10);
      const o = { c: B, u: B, s: 18 }; field(x, 'PAVARDĖ, VARDAS', `${p.sur}, ${p.name}`, 48, 96, 304, o); field(x, 'PASO NUMERIS', p.no, 48, 144, 304, o); [['nuo pagirių', '1986.11.04'], ['nuo įtarimų', '1986.12.18']].forEach(([a, b], i) => { T(x, a, 48, 204 + i * 26, 17, '#5a3a14', { w: 600 }); T(x, b, 352, 204 + i * 26, 17, '#5a3a14', { a: 'right', w: 600 }); });
    } },
    want: { w: 300, h: 420, f(x, p, ph, L = []) { // ieškomi asmenys
      box(x, '#f4f1ea', 0, 0, 300, 420); fr(x, '#3a3440', 10, 10, 280, 400, 2); box(x, '#3a3440', 10, 10, 280, 44); T(x, 'IEŠKOMI', 150, 41, 26, '#f4f1ea', { a: 'center', l: 5 }); for (let i = 0; i < 3; i++) { const y = 70 + i * 112; photo(x, 26, y, 78, 96, L[i]); T(x, ['Taurių vagis', 'Ausų kasytojas', 'Dingęs tostas'][i], 120, y + 30, 20, '#3a3440', { m: 160 }); box(x, '#b9b4b0', 120, y + 44, 150, 6); box(x, '#b9b4b0', 120, y + 58, 110, 6); box(x, '#c8283f', 120, y + 76, 84, 8); }
    } }
  };
  G.paperArt = (k, p, ph, L) => { const D = G.PAPERS[k], c = document.createElement('canvas'); c.width = D.w * 2; c.height = D.h * 2; const x = c.getContext('2d'); x.scale(2, 2); D.f(x, p, ph, L); return c; };
  // nespalvota smulkių taškelių nuotrauka iš piešinio f(x) 32 × 40 drobėje
  G.paperPhoto = f => { const c = document.createElement('canvas'); c.width = 48; c.height = 60; f(c.getContext('2d'), 48, 60); return c; };
})();
