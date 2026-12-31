// Antrųjų salių misijų daiktai: modeliai, pėdsakai po misijos ir rankų judesiai. Kviečiama iš js/models.js
(function () {
  const G = window.G, T = THREE, PI = Math.PI, sst = (a, b, x) => { const k = G.clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  // Judesys prie daikto: at – ką liečia ranka (daikto koordinatėmis), mv(t) – kaip juda dirbant, it – ką šnipas įsideda į kišenę, st – žingsnis artyn, ln – pasilenkimas
  const S = Math.sin, C = Math.cos;
  G.PROP_POSE = {
    visa: { at: [0, 1.06, .06], mv: t => [S(t * 1.6) * .1, Math.abs(S(t * 3.4)) * .1, 0], ln: .08 },
    fishkey: { at: [0, .86, .3], mv: t => [S(t * 2.2) * .13, 0, C(t * 2.2) * .07], it: 'fkey', tool: 'net', st: .12, ln: .16 },
    buoy: { at: [0, .95, .16], mv: t => [0, S(t * 7) * .055, 0], it: 'packet', st: .08, ln: .06 },
    seam: { at: [.05, 1.2, .22], mv: t => [0, S(t * 4.6) * .03, .05 + S(t * 4.6) * .07], ln: .05 },
    topstar: { at: [0, 1.84, .06], mv: t => [S(t * 5) * .05, S(t * 3.7) * .04, 0], it: 'topstar', st: .28, ln: .02 },
    rib: { at: [-.1, 1.22, .3], mv: t => [S(t * 6) * .07, S(t * 3.1) * .02, 0], it: 'rib', st: .12, ln: .05 },
    card: { at: [0, .93, .06], mv: t => [S(t * 4.4) * .17, .03 + S(t * 8.8) * .02, 0], it: 'card1', ln: .1 },
    suitcase: { at: [.05, .74, .2], mv: t => [S(t * 7) * .012, S(t * 9) * .012, 0], it: 'letter', st: .08, ln: .2 },
    sample: { at: [0, .98, .36], mv: t => [S(t * 3) * .05, 0, 0], it: 'winev', st: .1, ln: .1 },
    tune: { at: [0, .93, .86], mv: t => [S(t * 2.1) * .22, Math.abs(S(t * 7.5)) * .05, 0], st: .06, ln: .08 },
    visor: { at: [.02, 1.66, .16], mv: t => [0, S(t * 3.5) * .035, .01], ln: 0 },
    lens: { at: [.18, 1.04, .32], mv: t => [C(t * 5) * .04, S(t * 5) * .04, 0], it: 'lens1', st: .26, ln: .12 },
    cannon: { at: [.31, 1, .08], mv: t => [S(t * 4) * .02, S(t * 5.3) * .02, 0], tool2: 'match', st: .1, ln: .1 },
  };
  Object.assign(G.mk, (() => {
    const c = {}, M = (k, x) => c[k + (x ? 'x' : '')] || (c[k + (x ? 'x' : '')] = new T.MeshStandardMaterial({ color: k, roughness: .5, ...x })), me = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = true; return o; }, grp = (...a) => { const g = new T.Group(); a.forEach(o => g.add(o)); return g; }, brass = { metalness: .7, roughness: .3 };
    return {
      fkey: () => grp(me(new T.TorusGeometry(.03, .009, 8, 16).translate(0, .07, .02), M('#d9ae55', brass)), me(new T.CylinderGeometry(.008, .008, .1, 8).translate(0, -.005, .02), M('#d9ae55', brass)), me(new T.BoxGeometry(.035, .012, .01).translate(.018, -.045, .02), M('#d9ae55', brass))),
      net: () => { const o = grp(me(new T.CylinderGeometry(.009, .009, .62, 8).translate(0, -.12, 0), M('#7a4a26')), me(new T.TorusGeometry(.085, .009, 8, 20).rotateX(PI / 2).translate(0, -.44, .085), M('#7a4a26')), me(new T.SphereGeometry(.082, 12, 6, 0, PI * 2, PI / 2, PI / 2).scale(1, .7, 1).translate(0, -.44, .085), M('#e9f4ee', { transparent: true, opacity: .55, side: T.DoubleSide }))); o.rotation.x = -.35; return o; },
      topstar: () => me(starGeo(.1, .035).translate(0, .05, .03), M('#ffd45a', { emissive: '#c98a10', emissiveIntensity: .8 })),
      rib: () => { const o = me(new T.TorusGeometry(.14, .017, 7, 14, PI * .85), M('#f0e6cc')); o.rotation.z = -1.2; o.position.y = .02; return o; },
      lens1: () => grp(me(new T.CylinderGeometry(.045, .05, .1, 16).translate(0, .02, .03), M('#d9ae55', brass)), me(new T.CylinderGeometry(.036, .036, .104, 16).translate(0, .02, .03), M('#20222b'))),
      card1: () => grp(me(new T.BoxGeometry(.075, .11, .003).translate(0, .05, .02), M('#fffaf0')), me(new T.BoxGeometry(.028, .04, .002).translate(0, .05, .0225), M('#d3122f'))),
      winev: () => { const L = (a, n) => new T.LatheGeometry(a.map(q => new T.Vector2(...q)), n || 20); return grp(me(L([[0, -.185], [.036, -.185], [.04, -.178], [.04, -.06], [.034, -.035], [.016, -.005], [.0135, .01], [.0135, .05], [.017, .052], [.017, .062], [0, .062]]), M('#2f7a4a', { roughness: .15 })), me(L([[.0408, -.155], [.0408, -.085]]), M('#f5e9cc', { roughness: .8, side: T.DoubleSide })), me(L([[.0411, -.128], [.0411, -.112]]), M('#a3202c', { roughness: .8, side: T.DoubleSide })), me(new T.CylinderGeometry(.011, .011, .03, 10).translate(0, .07, 0), M('#c9a066'))); }, // laikomas už kaklelio
      money: () => { const o = grp(...[0, 1, 2, 3, 4].map(i => me(new T.BoxGeometry(.165, .082, .005).translate((i % 2) * .004, .035, .01 + i * .006), M(i % 2 ? '#8fd19a' : '#4f9c64')))); o.add(me(new T.BoxGeometry(.03, .086, .034).translate(0, .035, .022), M('#fffaf0'))); return o; },
      packet: () => grp(me(new T.BoxGeometry(.095, .065, .045).translate(0, .03, .03), M('#b98d55')), me(new T.BoxGeometry(.012, .068, .048).translate(0, .03, .03), M('#d3122f')), me(new T.BoxGeometry(.098, .012, .048).translate(0, .03, .03), M('#d3122f'))),
      match: () => grp(me(new T.CylinderGeometry(.004, .004, .1, 6).translate(0, .03, .03), M('#e2c08a')), me(new T.SphereGeometry(.016, 8, 8).scale(1, 1.7, 1).translate(0, .095, .03), new T.MeshBasicMaterial({ color: '#ffb23c' }))),
    };
  })());
  function starGeo(r, d) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, q = i % 2 ? r * .45 : r; i ? s.lineTo(C(a) * q, S(a) * q) : s.moveTo(C(a) * q, S(a) * q); } return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); }

  // c: { p, root, b, at, dm, boxg, ell, lathe, std, m (medžiagos), live, anim, specs, uses }
  // pėdsakas: specs[id](on, t, x, T, left) – on: misija atlikta, T: raundo laikas, left: šnipas jau nuėjo. uses[id](v) – ar kas nors daiktu naudojasi
  G.buildProp = c => {
    const { p, root, b, at, dm, boxg, ell, lathe, std, m, live, anim, specs, uses } = c, g = new T.Group(), k = p.skin; g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw || 0; root.add(g); const sub = (x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); g.add(o); return o; }, B = (geo, mt, s) => b.add(at(geo, p), mt, s), cyl = (r1, r2, h, n = 16) => new T.CylinderGeometry(r1, r2, h, n), spec = f => { specs[p.id] = f; };
    if (k === 'visa') {
      B(boxg(0, .48, 0, 1.12, .92, .42), m.wood); B(boxg(0, .965, .02, 1.2, .05, .52), m.dwood); B(boxg(0, .5, .215, .98, .74, .012), m.trim); B(boxg(0, .5, .224, .9, .66, .01), m.cloth); B(boxg(-.42, 1.02, -.12, .2, .06, .16), m.black); // pagalvėlė
      for (const s of [-1, 1]) B(boxg(s * .075, .996, .07, .15, .012, .2), std(s < 0 ? '#2c4a7a' : '#f3ecd8')); B(boxg(-.075, 1.003, .07, .13, .006, .18), m.paper); B(boxg(-.1, 1.007, .1, .05, .004, .065), std('#b98d68'), 0); B(lathe([[.001, 1], [.05, 1], [.05, 1.01], [.012, 1.02], [.012, 1.3], [.001, 1.3]], 12).translate(.46, 0, -.14), m.brass); B(ell(.46, 1.33, -.14, .1, .06, .1), m.glow, 0); // staliuko lempa
      const st = sub(-.3, .99, .06); dm(st, cyl(.035, .04, .05).translate(0, .025, 0), m.dwood); dm(st, cyl(.014, .018, .07).translate(0, .08, 0), m.wood); dm(st, ell(0, .13, 0, .032, .032, .032), m.wood); const mk = sub(.08, 1.006, .07); dm(mk, new T.TorusGeometry(.045, .008, 6, 20).rotateX(PI / 2), m.red); dm(mk, boxg(0, 0, 0, .07, .004, .018).rotateY(.4), m.red);
      spec((on, t, x, T, left) => { mk.visible = left; st.position.x = left ? .28 : -.3; });
    }
    if (k === 'fishkey') {
      B(lathe([[.5, 0], [.6, .04], [.58, .4], [.62, .44], [.62, .5], [.52, .5], [.5, .38], [.001, .36]], 32), m.stone); const w = std('#2f8fa8', { roughness: .08, metalness: .25, transparent: true, opacity: .72 }), wt = new T.Mesh(new T.CircleGeometry(.52, 32).rotateX(-PI / 2).translate(0, .44, 0), w); g.add(wt);
      for (let i = 0; i < 9; i++) { const a = i * 2.4; B(ell(C(a) * .56, .515, S(a) * .56, .07, .035, .05, 8, 6), m.stone); } for (const [x, z, s] of [[-.26, -.2, .11], [-.12, -.3, .08], [.3, -.12, .09]]) B(new T.CylinderGeometry(s, s, .012, 16, 1, false, .3, 5.7).translate(x, .452, z), m.leaf, 0);
      const fish = [0, 1, 2].map(i => { const o = new T.Group(), q = std(['#ff7a2e', '#fff3e0', '#ff9d3c'][i], { roughness: .4 }); dm(o, ell(0, 0, 0, .028, .02, .075, 10, 8), q); dm(o, new T.ConeGeometry(.03, .06, 6).rotateX(PI / 2).scale(.4, 1, 1).translate(0, 0, -.09), q); g.add(o); return o; }); anim.push(t => fish.forEach((o, i) => { const a = t * (.5 + i * .13) * (i % 2 ? -1 : 1) + i * 2, r = .2 + i * .09; o.position.set(C(a) * r, .43, S(a) * r); o.rotation.y = -a + (i % 2 ? PI : 0); }));
      const net = sub(0, 0, 0); { const o = G.mk.net(); o.scale.setScalar(1.25); o.rotation.set(0, 0, 0); net.add(o); } let use = 0, gone = 0; const put = () => { net.visible = !use; if (gone) { net.position.set(.1, .53, -.02); net.rotation.set(0, .5, PI / 2); } else { net.position.set(-.7, .62, -.05); net.rotation.set(.0, 0, -.16); } };
      spec((on, t, x, T, left) => { gone = left; put(); }); uses[p.id] = v => { use = v; put(); };
    }
    if (k === 'buoy') {
      for (const s of [-1, 1]) { B(cyl(.03, .03, 1.7, 10).translate(s * .4, .85, 0), m.dwood); B(boxg(s * .4, .04, 0, .1, .08, .42), m.dwood); } B(boxg(0, 1.7, 0, .9, .07, .07), m.dwood); B(boxg(0, .42, 0, .8, .05, .05), m.dwood); B(ell(-.4, 1.76, 0, .045, .045, .045), m.brass); B(ell(.4, 1.76, 0, .045, .045, .045), m.brass);
      const r = sub(0, 1.66, .085), W = std('#fbf7f0', { roughness: .5 }), RD = std('#e2412f', { roughness: .5 }), cut = new T.Group(); r.add(cut); dm(r, new T.TorusGeometry(.27, .075, 12, 36).translate(0, -.46, 0), W); for (let i = 0; i < 4; i++) dm(r, new T.TorusGeometry(.27, .079, 12, 8, .55).rotateZ(i * PI / 2 + .5).translate(0, -.46, 0), RD); for (const s of [-1, 1]) dm(r, new T.TubeGeometry(new T.LineCurve3(new T.Vector3(s * .02, .03, 0), new T.Vector3(s * .16, -.2, 0)), 1, .012, 6), m.paper);
      // ratas kabo lygiagrečiai stovui. Įpjovimas išilgai rato, priekyje (šnipo pusėje), toliau nuo lango esančioje rato dalyje: ji atsukta ir į šnipą, ir į snaiperį
      cut.position.set(0, -.46, 0); const mid = S(p.yaw || 0) > 0 ? 0 : PI, slit = (w, f, h, mt) => { const L = 1.05, R0 = .27 + h * C(f), q = new T.TorusGeometry(R0, w, 8, 28, L), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), a = Math.atan2(Y, X), k = Math.pow(S(PI * G.clamp(a / L, 0, 1)), .55), r = R0 + (Math.hypot(X, Y) - R0) * k; P.setXYZ(i, C(a) * r, S(a) * r, P.getZ(i) * k); } q.computeVertexNormals(); dm(cut, q.rotateZ(mid - L / 2).translate(0, 0, h * S(f)), mt); }, F = 1.95; slit(.015, F, .074, std('#1c100a', { roughness: 1 })); for (const e of [-1, 1]) slit(.011, F + e * .25, .077, std('#d8b06a', { roughness: 1 }));
      spec((on, t) => { cut.visible = on && t > .5; });
    }
    if (k === 'seam') { // prie suknelės prisiūtas lapelis: šnipo pusėje, priglunda prie audinio ir sukasi kartu su manekenu
      const D = (live.doll || []).find(d => Math.hypot(d.position.x - p.x, d.position.z - p.z) < .3), o = new T.Group(); if (D) D.add(o); const a0 = (p.yaw || 0) - (D ? D.userData.y : 0) + .12, w = .33;
      const P = (u, y, h) => { const a = a0 + u * w, r = .14 + (y - 1.03) * .2 + h, q = 1 / Math.hypot(S(a) / r, C(a) / (r * .72)); return [S(a) * q, y, C(a) * q]; }; // taškas ant liemens paviršiaus: u – į šoną (−1…1), y – aukštis
      const patch = (u1, u2, y1, y2, h, mt) => { const v = [], ix = [], n = 8; for (let i = 0; i <= n; i++) for (let j = 0; j < 3; j++) v.push(...P(u1 + (u2 - u1) * i / n, y1 + (y2 - y1) * j / 2, h)); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const e = new T.Mesh(g, mt); o.add(e); };
      const pap = std('#fbf2dc', { roughness: .9, side: T.DoubleSide }), ink = std('#7d715c', { roughness: 1, side: T.DoubleSide }), thr = std('#c8202c', { roughness: .8, side: T.DoubleSide }), y0 = 1.155, y1 = 1.245;
      patch(-1, 1, y0, y1, .004, pap); for (const [y, e] of [[1.222, .6], [1.204, .6], [1.186, .2]]) patch(-.6, e, y - .003, y + .003, .006, ink); for (let i = 0; i < 6; i++) { const u = -.92 + i * .335; for (const y of [y0 + .004, y1 - .01]) patch(u, u + .19, y, y + .006, .007, thr); } for (let i = 0; i < 3; i++) for (const u of [-.97, .89]) patch(u, u + .08, y0 + .016 + i * .024, y0 + .03 + i * .024, .007, thr);
      spec((on, t) => { o.visible = on && t > .6; if (D) D.userData.sewn = on; }); }
    if (k === 'topstar') spec((on, t) => { live.starGone = on && t > .55; if (live.star && (live.starGone || !live.starEgg)) live.star.visible = !live.starGone; });
    if (k === 'rib') { uses[p.id] = v => { live.shake = v; }; anim.push(t => { if (live.rib) live.rib.rotation.z = live.shake ? S(t * 6) * .05 : 0; }); spec((on, t) => { if (live.rib) live.rib.visible = !(on && t > .6); }); }
    if (k === 'card') {
      B(boxg(0, .82, 0, 1.2, .07, .7), m.dwood); B(boxg(0, .862, 0, 1.1, .012, .6), std('#1c7a55', { roughness: 1 })); for (const [x, z] of [[-.5, -.26], [.5, -.26], [-.5, .26], [.5, .26]]) B(lathe([[.03, 0], [.05, .1], [.03, .3], [.05, .78]], 8).translate(x, 0, z), m.dwood); for (let i = 0; i < 4; i++) for (let j = 0; j < 3 + i % 2 * 2; j++) B(cyl(.03, .03, .012).translate(.44 - (i % 2) * .075, .875 + j * .013, -.17 + (i >> 1) * .08), [m.red, m.paper, m.black, m.brass][i], 0); B(boxg(-.42, .895, -.12, .09, .05, .13), std('#33307a'));
      const K = [-1, 0, 1].map(i => { const o = sub(i * .17, .873, .07); dm(o, boxg(0, 0, 0, .095, .006, .14), m.paper); dm(o, boxg(0, .004, 0, .08, .003, .124), std('#33307a')); const r = boxg(0, -.004, 0, .035, .003, .05); dm(o, r, m.red); return o; }); let use = 0, left_ = 0; const put = t => K.forEach((o, i) => { const u = use && !left_; o.position.x = (i - 1) * .17 + (u ? S(t * 4.4 + i * 2.1) * .05 : 0); if (left_) { o.visible = i !== 1; o.rotation.z = i === 2 ? PI : 0; o.rotation.y = i === 2 ? .3 : 0; } else { o.visible = true; o.rotation.set(0, 0, 0); } }); anim.push(put); uses[p.id] = v => { use = v; };
      spec((on, t, x, T, left) => { left_ = left; });
    }
    if (k === 'suitcase') { let open = 0; spec((on, t, x, T, left) => { open = left ? sst(0, .4, T - x[4]) : 0; if (live.lid) live.lid.rotation.x = -.62 * open; }); }
    if (k === 'sample') { // čiaupas gulinčios statinės gale
      B(cyl(.02, .02, .12, 10).rotateX(PI / 2).translate(0, .98, .33), m.brass); B(cyl(.016, .02, .07, 10).translate(0, .945, .38), m.brass); B(boxg(0, 1.02, .37, .014, .06, .014), m.brass); B(boxg(0, 1.05, .37, .09, .016, .02), m.brass); for (const x of [-.09, .09]) for (const z of [.31, .47]) B(boxg(x, .3, z, .03, .6, .03), m.dwood); B(boxg(0, .61, .39, .25, .03, .23), m.dwood); // taburetė po čiaupu, ant jos butelis: šnipas jį išsineša
      const o = G.mk.winev(); o.position.set(0, .625 + .185, .39); g.add(o); spec((on, t) => { o.visible = !(on && t > .55); });
    }
    if (k === 'visor') { const V = (live.visors || []).find(v => Math.abs(v.x - p.x) < .1); let on_ = 0; spec((on, t, x, T, left) => { on_ = on && t > .5 && !left ? sst(.5, .9, t) : left ? 1 : 0; if (V) V.g.rotation.x = -1.05 * on_; }); }
    if (k === 'lens') spec((on, t) => { if (live.eyep) live.eyep.visible = !(on && t > .75); });
    if (k === 'cannon') {
      // vamzdis nukreiptas į kairę ir šiek tiek aukštyn, dagtis – storajame gale
      for (const z of [-.2, .2]) { B(boxg(-.03, .36, z, .95, .16, .07), m.wood); B(boxg(-.25, .5, z, .4, .14, .07), m.wood); for (const x of [-.37, .27]) { const r = x < 0 ? .27 : .2; B(new T.TorusGeometry(r - .03, .03, 8, 24).translate(x, r, z * 1.45), m.dwood); for (let i = 0; i < 4; i++) B(boxg(0, 0, 0, (r - .03) * 2, .025, .025).rotateZ(i * PI / 4).translate(x, r, z * 1.45), m.dwood, 0); B(cyl(.045, .045, .06, 12).rotateX(PI / 2).translate(x, r, z * 1.5), m.brass, 0); } }
      const bar = sub(-.1, .72, 0); bar.rotation.z = -.16; const gun = std('#15161b', { metalness: .2, roughness: .5 }); dm(bar, lathe([[.001, -.3], [.07, -.3], [.075, -.62], [.125, -.62], [.125, -.56], [.11, -.5], [.135, .1], [.15, .3], [.13, .42], [.03, .46], [.05, .49], [.001, .5]], 22).rotateZ(-PI / 2), gun); for (const x of [.3, .02, -.3]) dm(bar, new T.TorusGeometry(x > .2 ? .15 : x > 0 ? .133 : .12, .012, 8, 24).rotateY(PI / 2).translate(x, 0, 0), m.brass);
      const FU = new T.CatmullRomCurve3([new T.Vector3(.36, .13, 0), new T.Vector3(.37, .22, 0), new T.Vector3(.41, .27, .03), new T.Vector3(.47, .27, .06)]), N = 24, fz = dm(bar, new T.TubeGeometry(FU, N, .011, 6), m.paper), full = fz.geometry.index.count, sp = new T.Group(); bar.add(sp); dm(sp, ell(0, 0, 0, .024, .024, .024, 8, 6), new T.MeshBasicMaterial({ color: '#fff1b0' })).castShadow = false; const SP = Array.from({ length: 10 }, () => { const o = new T.Mesh(boxg(0, 0, 0, .011, .011, .05), new T.MeshBasicMaterial({ color: '#ffb23c' })); sp.add(o); return o; });
      const halo = new T.Mesh(ell(0, 0, 0, .08, .08, .08, 12, 8), new T.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: .35, depthWrite: false })); sp.add(halo);
      const fl = new T.Group(); fl.position.set(-.68, 0, 0); bar.add(fl); fl.add(new T.Mesh(new T.ConeGeometry(.24, .75, 10).rotateZ(PI / 2).translate(-.36, 0, 0), new T.MeshBasicMaterial({ color: '#ffd35a' })), new T.Mesh(ell(-.1, 0, 0, .22, .22, .22, 12, 8), new T.MeshBasicMaterial({ color: '#fff6d0' }))); const PF = Array.from({ length: 12 }, (_, i) => { const o = new T.Mesh(ell(0, 0, 0, 1, 1, 1, 12, 8), std('#d9d4cc', { transparent: true, opacity: .6, roughness: 1, depthWrite: false })); g.add(o); o.userData = [S(i * 7.3) * .5, C(i * 4.1) * .5, .5 + (i * .37) % 1]; return o; });
      let now = 0; anim.push(t => { now = t; });
      spec((on, t, x, T) => {
        const d = on ? T - x[1] : 0, F = G.FUSE, lit = on && d > .35 && d < F, k = lit ? (d - .35) / (F - .35) : on && d >= F ? 1 : 0, bo = on ? d - F : -1; fz.visible = k < 1; fz.geometry.setDrawRange(0, Math.ceil(N * (1 - k)) * full / N); sp.visible = lit; if (lit) { sp.position.copy(FU.getPoint(1 - k)); SP.forEach((o, i) => { const a = i * 2.4 + Math.floor(now * 18) * 1.7, r = .04 + ((now * 5 + i * .37) % 1) * .09; o.position.set(C(a) * r, S(a) * r + .02, S(a * 1.7) * r); o.rotation.set(a, a * 2, 0); }); halo.scale.setScalar(1 + S(now * 31) * .25); }
        fl.visible = bo >= 0 && bo < .13; fl.scale.setScalar(.7 + Math.max(0, bo) * 5); const rc = bo >= 0 ? Math.exp(-bo * 5) * sst(0, .05, bo) : 0; bar.position.x = -.1 + rc * .16; bar.rotation.z = -.16 - rc * .16; PF.forEach((o, i) => { const [a, c2, v] = o.userData, q = bo / (2.6 + v); o.visible = q >= 0 && q < 1; if (!o.visible) return; const e = 1 - Math.pow(1 - q, 3); o.position.set(-.9 - e * (.5 + v * .75), .85 + e * (.35 + a * .5) + q * .5, c2 * e * .9); o.scale.setScalar(.08 + e * (.2 + v * .14)); o.material.opacity = .55 * (1 - q); });
      });
    }
    specs[p.id] && specs[p.id](false, 0, null, 0, false);
  };
})();
