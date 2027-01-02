// Judantys užstojimai: pro salės langą trumpam praslenka kas nors tematiška ir pridengia vaizdą snaiperiui.
// Viskas pririšta prie salės, ne prie kameros: atkeliauja iš toli arba visada stovi vietoje (vėliava, kranas, platforma).
// k: 0..1 – dengia langą, k < 0 – artėja, k > 1 – tolsta. Laiką ir kryptį skelbia partijos kūrėjas (sim.js), todėl abu žaidėjai ir įrašas mato tą patį.
(function () {
  const G = window.G, T = THREE, PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), sst = (a, b, x) => { const k = G.clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .7, emissive: c, emissiveIntensity: .16, ...o }), glow = c => new T.MeshBasicMaterial({ color: c });
  const box = (x, y, z, w, h, d) => new T.BoxGeometry(w, h, d).translate(x, y, z), cyl = (x, y, z, r, l, ax = 'z', n = 18) => { const g = new T.CylinderGeometry(r, r, l, n); if (ax === 'z') g.rotateX(PI / 2); if (ax === 'x') g.rotateZ(PI / 2); return g.translate(x, y, z); };
  const sign = (txt, bg, fg, w, h, art) => { const t = G.canvasTex(w, h, (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); if (art) art(x, W, H); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = H * .62; do x.font = `700 ${z}px Outfit, Futura, sans-serif`; while (x.measureText(txt).width > W * .88 && (z -= 2) > 8); x.fillText(txt, W / 2, H / 2 + z * .05); }); return new T.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .3, roughness: .7 }); };
  const face = (x, y, z, w, h) => new T.PlaneGeometry(w, h).translate(x, y, z); // į snaiperį atsukta plokštuma
  const build = f => { const g = new T.Group(), b = new G.Batch(g); f((geo, m) => b.add(geo, m, 0), g); b.flush(); return g; };
  // slenka tiesiai; lift – kiek už salės kraštų pakyla (paukščiai iš dangaus) arba nusileidžia (nuo žemės), bot – žemiausia riba
  // slow < 1 – prie lango pristabdo (vidurio greitis, palyginti su vidutiniu), kad vaizdas būtų uždengtas ilgiau
  const ease = (k, a) => { const u = 2 * k - 1, v = Math.abs(u); return v > 1 ? Math.sign(u) * (1 + (v - 1) * (3 - 2 * a)) : a * u + (1 - a) * u * u * u; };
  const slide = (g, len, X, lift = 0, bot = -9, slow = 1) => (k, dir) => { const S = X + 4.6 + len / 2, x = S * ease(k, slow), o = Math.max(0, Math.abs(x) - X - 2.5); g.position.x = dir * x; g.position.y = Math.max(bot, lift * o * o / (o + 5)); };

  // spiečiuje kiekvienas pakyla ar nusileidžia pagal savo vietą, ne pagal spiečiaus vidurį
  const hop = (X, lift, bot = -9) => x => { const o = Math.max(0, Math.abs(x) - X - 2.5); return Math.max(bot, lift * o * o / (o + 5)); };
  // daug vienodų detalių piešiama vienu kartu: roots nėra scenoje, iš jų imamos tik padėtys
  function swarm(g, roots) {
    const B = new Map(), F = new T.Matrix4().makeScale(1, 1, -1), M = new T.Matrix4();
    for (const o of roots) { o.updateMatrixWorld(true); o.traverse(m => { if (!m.isMesh) return; const f = m.matrixWorld.determinant() < 0, k = m.geometry.uuid + m.material.uuid + f; if (!B.has(k)) B.set(k, { f, L: [], geo: m.geometry, mat: m.material }); B.get(k).L.push(m); }); }
    for (const b of B.values()) { b.I = new T.InstancedMesh(b.geo, b.mat, b.L.length); b.I.frustumCulled = false; b.I.instanceMatrix.setUsage(T.DynamicDrawUsage); if (b.f) b.I.scale.z = -1; g.add(b.I); }
    return () => { for (const o of roots) o.updateMatrixWorld(true); for (const b of B.values()) { b.L.forEach((m, i) => b.I.setMatrixAt(i, b.f ? M.multiplyMatrices(F, m.matrixWorld) : m.matrixWorld)); b.I.instanceMatrix.needsUpdate = true; } };
  }

  // paukščiai ir drugeliai: kūnas ir du plasnojantys sparnai
  function flock(X, { n, size, body, wing, tip, spread = 8, flap = 13, y = [.5, 3.5], bug, lift = .42, bot, beak = '#f0a030', belly, hook, sharp }) {
    // paukščio sparnas – iš dviejų dalių su plunksnų krašteliu; drugelio – raštuotas, su gyslomis ir tamsiu apvadu. Galva į +x, sparnas į +z
    const g = new T.Group(), L = [], flat = (f, n = 5) => { const q = new T.Shape(); f(q); return new T.ShapeGeometry(q, n).rotateX(PI / 2); }, lathe = P => new T.LatheGeometry(P.map(([x, r]) => new T.Vector2(r, x)), 12).rotateZ(-PI / 2), dk = mat('#15121a');
    const wingTex = c => G.canvasTex(128, 192, (x, w, h) => { x.fillStyle = '#1c1420'; x.fillRect(0, 0, w, h); const blob = (cx, cy, rx, ry, a) => { const q = x.createRadialGradient(w / 2, h * .48, 4, w / 2, h * .48, h * .5); q.addColorStop(0, '#fff3c0'); q.addColorStop(.3, c); q.addColorStop(1, c); x.fillStyle = q; x.beginPath(); x.ellipse(cx * w, cy * h, rx * w, ry * h, a, 0, 7); x.fill(); }; blob(.66, .73, .25, .2, .15); blob(.3, .68, .17, .14, -.2); blob(.62, .33, .28, .17, 0); blob(.26, .33, .18, .14, 0); x.strokeStyle = '#1c1420'; x.lineWidth = 3.5; for (const [a, b] of [[.98, .9], [.8, .97], [.55, .95], [.2, .8], [.02, .55], [.05, .25]]) { x.beginPath(); x.moveTo(w * .5, h * .02); x.quadraticCurveTo(w * (.5 + (a - .5) * .4), h * b * .5, w * a, h * b); x.stroke(); } x.fillStyle = '#fffaf0'; for (const [a, b] of [[.95, .86], [.86, .94], [.72, .97], [.98, .72], [.12, .76], [.05, .62], [.24, .84]]) { x.beginPath(); x.arc(a * w, b * h, 4.5, 0, 7); x.fill(); } });
    const bm = mat(body), wm = [].concat(wing).map(c => { if (!bug) return mat(c, { side: T.DoubleSide, emissiveIntensity: .25 }); const t = wingTex(c); return new T.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .3, side: T.DoubleSide, roughness: .8 }); }), tm = mat(tip || body, { side: T.DoubleSide }), bkm = mat(beak);
    const bg = bug ? lathe([[-.3, 0], [-.26, .03], [-.05, .035], [.02, .05], [.1, .05], [.14, .035], [.18, .045], [.23, .03], [.245, 0]]) : lathe([[-.44, 0], [-.4, .035], [-.25, .09], [-.05, .135], [.1, .135], [.22, .1], [.28, .085], [.34, .095], [.4, .08], [.44, .045], [.455, 0]]), eye = new T.SphereGeometry(1, 8, 6).scale(.019, .019, .088).translate(.375, .03, 0), bk = new T.ConeGeometry(hook ? .055 : .032, hook ? .13 : .15, 8).rotateZ(-PI / 2 - (hook ? .7 : .08)).translate(hook ? .46 : .51, -.005, 0), bl = belly && new T.SphereGeometry(1, 12, 8).scale(.25, .1, .1).translate(.02, -.045, 0);
    const tail = flat(q => { const l = hook ? 1.15 : .72; q.moveTo(-.3, -.04); for (let i = 0; i <= 5; i++) { const a = (i / 5 - .5) * (hook ? .3 : .62), r = l - .3 + (.5 - Math.abs(i / 5 - .5)) * (hook ? .3 : .06); if (i) q.lineTo(-.3 - (r - .05) * Math.cos(a - .05), (r - .05) * Math.sin(a - .05)); q.lineTo(-.3 - r * Math.cos(a), r * Math.sin(a)); } q.lineTo(-.3, .04); q.closePath(); });
    const ant = bug && flat(q => { q.moveTo(.2, 0); q.quadraticCurveTo(.34, .04, .42, .13); q.lineTo(.44, .12); q.quadraticCurveTo(.36, .02, .22, -.01); q.closePath(); });
    const w1 = bug ? flat(q => { q.moveTo(.12, .02); q.bezierCurveTo(.2, .35, .34, .62, .47, .76); q.bezierCurveTo(.5, .88, .36, .86, .24, .74); q.bezierCurveTo(.1, .66, .03, .52, -.04, .46); q.bezierCurveTo(-.1, .62, -.26, .68, -.38, .56); q.bezierCurveTo(-.5, .42, -.34, .1, -.1, .02); q.closePath(); }, 8) : flat(q => { q.moveTo(.2, 0); q.quadraticCurveTo(.3, .3, .2, .5); q.lineTo(-.12, .5); for (let i = 1; i <= 4; i++) { const z = .5 - i * .125; q.quadraticCurveTo(-.25 - i * .012, z + .07, -.14 - i * .012, z); } q.closePath(); });
    if (bug) { const u = w1.attributes.uv, p = w1.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + .46) / .95, 1 - p.getZ(i) / .86); }
    const w2 = bug ? null : flat(q => { q.moveTo(.2, 0); if (sharp) { q.quadraticCurveTo(.2, .35, -.2, .92); q.quadraticCurveTo(-.16, .4, -.13, 0); } else { q.quadraticCurveTo(.21, .3, .1, .6); for (let i = 0; i < 5; i++) { const x = .06 - i * .055, z = .6 - i * .1; q.quadraticCurveTo(x - .02, z + .06, x - .05, z - .02); q.lineTo(x - .045, z - .13); } } q.lineTo(-.13, 0); q.closePath(); });
    for (let i = 0; i < n; i++) {
      const o = new T.Group(), c = wm[i % wm.length]; o.add(new T.Mesh(bg, bm)); if (bug) o.add(new T.Mesh(ant, dk)); else { o.add(new T.Mesh(eye, dk), new T.Mesh(bk, bkm), new T.Mesh(tail, tm)); if (bl) o.add(new T.Mesh(bl, belly.m || (belly = { m: mat(belly) }).m)); }
      const W = [1, -1].map(s => { const a = new T.Group(); a.scale.z = s; a.add(new T.Mesh(w1, c)); if (bug && s > 0) { const m = new T.Mesh(ant, dk); m.scale.z = -1; o.add(m); } let e = null; if (w2) { e = new T.Group(); e.position.set(0, .02, .5); e.add(new T.Mesh(w2, tm)); a.add(e); } o.add(a); return [a, e, s]; });
      const s = size * rnd(.8, 1.25), q = { o, W, x: rnd(-spread / 2, spread / 2), y: y[0] + (y[1] - y[0]) * ((i * .618) % 1), z: rnd(-.7, .7), p: rnd(0, 7), f: flap * rnd(.85, 1.15), a: rnd(.08, .25) }; o.scale.setScalar(s); L.push(q);
    }
    const mv = slide(g, spread, X), up = hop(X, lift, bot), put = swarm(g, L.map(q => q.o));
    return { g, tick(k, dir, t) { mv(k, dir); for (const q of L) { q.o.position.set(q.x + Math.sin(t * 2 + q.p) * q.a, q.y + Math.sin(t * 3.1 + q.p) * (bug ? .3 : .14) + up(q.x + g.position.x), q.z); q.o.rotation.set((bug ? .75 : .35) + Math.sin(t * 2 + q.p) * .15, dir > 0 ? 0 : PI, Math.sin(t * 3 + q.p) * .15, 'YXZ'); if (dir < 0) q.o.rotation.x *= -1; const a = Math.sin(t * q.f + q.p) * (bug ? 1.15 : .75) + .15; for (const [w, e, s] of q.W) { w.rotation.x = -a * s; if (e) e.rotation.x = -(Math.sin(t * q.f + q.p - .9) * .6); } } put(); } };
  }
  // garas, rūkas, debesis, pūga: minkšti kamuoliai
  function puffs(X, { n = 34, c = '#ffffff', size = 2.6, len = 9, y = [.4, 3.4], op = .9, rise = 0, flakes = 0, lift = 0, bot, src }) {
    const g = new T.Group(), t = G.canvasTex(128, 128, (x, W) => { const a = x.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.6, 'rgba(255,255,255,.96)'); a.addColorStop(.82, 'rgba(255,255,255,.5)'); a.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = a; x.fillRect(0, 0, W, W); });
    const L = []; for (let i = 0; i < n; i++) { const m = new T.SpriteMaterial({ map: t, color: new T.Color(c).multiplyScalar(rnd(.84, 1)), transparent: true, opacity: op, depthWrite: true, alphaTest: .34 * op, fog: false }), s = new T.Sprite(m), u = (i + .5) / n; const e = Math.min(1, 2.4 * Math.sin(u * PI)); L.push({ s, x: (u - .5) * len, y: y[0] + (y[1] - y[0]) * ((i * .618) % 1), z: i * .004, r: size * rnd(.75, 1.25) * (.6 + .5 * e), p: rnd(0, 7) }); g.add(s); }
    let fl = null; if (flakes) { const p = new Float32Array(flakes * 3); for (let i = 0; i < flakes; i++) { p[i * 3] = rnd(-len, len); p[i * 3 + 1] = rnd(-.5, 4.6); p[i * 3 + 2] = rnd(-.8, .9); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(p, 3)); fl = new T.Points(q, new T.PointsMaterial({ color: '#ffffff', size: .09, map: t, transparent: true, depthWrite: false })); fl.frustumCulled = false; g.add(fl); }
    const mv = slide(g, len, X), up = hop(X, lift, bot);
    return { g, tick(k, dir, t) { mv(k, dir); const ks = G.clamp(k, 0, 1); for (const q of L) { let e = 1, y = q.y + up(q.x + g.position.x), z = q.z; if (src) { const x = (q.x + g.position.x) * dir, a = sst(src[0] - .3, src[0] + 4, x); e = sst(src[0] - .5, src[0] + 2.6, x) * sst(X + 9, X + 3, x); y = src[1] + (y - src[1]) * a + sst(X, X + 9, x) * 3; z -= (1 - a) * 1.6; } q.s.visible = e > .02; q.s.position.set(q.x + Math.sin(t * 1.3 + q.p) * .25, y + Math.sin(t * 1.1 + q.p) * .15 + rise * ks, z); q.s.scale.setScalar(Math.max(.01, e) * q.r * (1 + Math.sin(t * 1.7 + q.p) * .08)); } if (fl) fl.position.y = -((t * 1.5) % .8); } };
  }
  // vėjo nešami lapai, žiedlapiai ar kortos
  function flutter(X, { n = 90, size = .55, art, w = 1, h = 1, spread = 9, lift = 0, bot, src, low }) {
    const g = new T.Group(), ms = art.map(f => { const t = G.canvasTex(96 * w, 96 * h, f); return new T.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25, side: T.DoubleSide, alphaTest: .5, roughness: .8 }); }), geo = new T.PlaneGeometry(w, h), L = [];
    for (let i = 0; i < n; i++) { const m = new T.Mesh(geo, ms[i % ms.length]); m.scale.setScalar(size * rnd(.75, 1.3)); L.push({ m, x: rnd(-spread / 2, spread / 2), y: .1 + 3.8 * ((i * .618) % 1), z: rnd(-.8, .8), a: rnd(0, 7), b: rnd(1.5, 4), c: rnd(1, 3) }); }
    for (const q of L) q.k = q.m.scale.x; const mv = slide(g, spread, X), up = hop(X, lift, bot), put = swarm(g, L.map(q => q.m)); return { g, tick(k, dir, t) { mv(k, dir); for (const q of L) { let y = q.y + Math.sin(t * 2.1 + q.a) * .35 + up(q.x + g.position.x), z = q.z; if (src) { const x = (q.x + g.position.x) * dir, a = sst(src[0], src[0] + 3.5, x), f = Math.max(0, x - X - 1.5); y = Math.max(low + .1, src[1] + (y - src[1]) * a - f * f * .12); z -= (1 - a) * 1.7; q.m.scale.setScalar(Math.max(.001, sst(src[0] - .1, src[0] + .8, x)) * q.k); } q.m.position.set(q.x + Math.sin(t * q.c + q.a) * .4, y, z); q.m.rotation.set(Math.sin(t * q.b + q.a) * .9, Math.sin(t * q.c + q.a * 2) * .9, q.a + t * q.c * .8); } put(); } };
  }
  const leaf = (c, v) => (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = c; x.beginPath(); const N = 5; for (let i = 0; i <= 60; i++) { const a = i / 60 * 2 * PI, q = W * (.37 + .09 * Math.cos(a * N) + .03 * Math.cos(a * 15)); x.lineTo(W / 2 + Math.sin(a) * q, H / 2 - Math.cos(a) * q); } x.fill(); x.strokeStyle = v; x.lineWidth = 3; for (let i = 0; i < N; i++) { const a = i / N * 2 * PI; x.beginPath(); x.moveTo(W / 2, H / 2); x.lineTo(W / 2 + Math.sin(a) * W * .36, H / 2 - Math.cos(a) * W * .36); x.stroke(); } };
  const petal = c => (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = c; x.beginPath(); x.moveTo(W / 2, H * .94); x.bezierCurveTo(-W * .1, H * .5, W * .2, 0, W / 2, H * .16); x.bezierCurveTo(W * .8, 0, W * 1.1, H * .5, W / 2, H * .94); x.fill(); };
  const card = (q, c) => (x, W, H) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, W, H); x.strokeStyle = '#c9b48a'; x.lineWidth = 4; x.strokeRect(2, 2, W - 4, H - 4); x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${H * .5}px serif`; x.fillText(q, W / 2, H * .54); x.font = `700 ${H * .19}px serif`; x.fillText('A', W * .16, H * .14); x.fillText('A', W * .84, H * .88); };
  const back = (x, W, H) => { x.fillStyle = '#b01c3c'; x.fillRect(0, 0, W, H); x.strokeStyle = '#ffe3b0'; x.lineWidth = 4; x.strokeRect(7, 7, W - 14, H - 14); x.lineWidth = 2; for (let i = -H; i < W + H; i += 14) { x.beginPath(); x.moveTo(i, 9); x.lineTo(i + H, H - 9); x.moveTo(i + H, 9); x.lineTo(i, H - 9); x.stroke(); } };
  function cloth(X, bands) {
    const W = X * 1.95, x0 = -(X + 1), g = new T.Group(), nx = 44, ny = 8, L = bands.map((q, i) => { const geo = new T.PlaneGeometry(1, 1, nx, ny), m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: q.c || '#ffffff', map: q.map || null, emissive: q.c || '#ffffff', emissiveMap: q.map || null, emissiveIntensity: .21, side: T.DoubleSide, roughness: q.map ? .85 : .35 })); m.frustumCulled = false; g.add(m); return { ...q, geo, i, p0: geo.attributes.position.array.slice(), ph: q.ph || 0, amp: q.amp || 1 }; });
    const pm = mat('#c99a3a', { metalness: .5 }); g.add(build(a => { a(cyl(x0, 2.2, 0, .07, 4.4, 'y'), pm); a(new T.SphereGeometry(.16, 14, 10).translate(x0, 4.5, 0), mat('#e8b64c')); for (const y of [.35, 4.1]) { a(box(x0, y, -1, .1, .1, 2), pm); a(box(x0, y, -1.95, .4, .4, .08), pm); } }));
    return { g, perm: 1, tick(k, dir, t) { const o = k === null ? 0 : sst(-.3, .2, k) * sst(1.35, .8, k); for (const { geo, p0, H, y, ph, amp, i } of L) { const P = geo.attributes.position, a = P.array; for (let j = 0; j < P.count; j++) { const u = p0[j * 3] + .5, v = p0[j * 3 + 1] + .5, w = Math.sin(u * 9 - t * 11 + v * 1.4 + ph) * (.12 + .88 * o) * amp, c = Math.sin(u * 14 + v * .8 + Math.sin(t * 1.3)) * (1 - o); a[j * 3] = x0 + u * (.42 + (W - .42) * o) - (1 - v) * c * .05; a[j * 3 + 1] = y - H * (1 - v) * (1 + (1 - o) * .15) - u * u * (1 - o) * (H > 2 ? 1.2 : .5) + w * .16 * u; a[j * 3 + 2] = (w * .3 + c * .16) * Math.min(1, u * 3) + i * .03; } P.needsUpdate = true; geo.computeVertexNormals(); } } };
  }
  const K = {
    // prie stiebo visada kabo vėliava; vėjo gūsis ją išskleidžia per visą langą
    flag: X => cloth(X, [{ H: 3.1, y: 3.75, map: G.canvasTex(820, 300, (x, w, h) => { // staigmena: linkėjimai iš Arstotzkos
      x.fillStyle = '#a3231f'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d1a1c'; x.fillRect(0, 0, w, 16); x.fillRect(0, h - 16, w, 16); x.fillStyle = '#f0dfb4'; const q = 12, y0 = 30;
      ['1', '11', '11.......11', '1......1111', '11...111111', '11111111111', '1111111111', '111111111.1', '1111111.11', '11111.11', '111.1', '11', '111', '1111', '1.1.1'].forEach((r, j) => [...r].forEach((c, k) => { if (c === '1') for (const d of k ? [-k, k] : [0]) x.fillRect(w / 2 + (d - .5) * q, y0 + j * q, q + .5, q + .5); })); x.fillRect(w / 2 + 1.5 * q, y0 + q, q, q); x.fillStyle = '#a3231f'; x.fillRect(w / 2 + 2, y0 + q + 2, 6, 6);
      x.fillStyle = '#f0dfb4'; x.font = '800 40px Outfit, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GLORY TO ARSTOTZKA', w / 2, h - 46);
    }) }]),
    // mados namų šilko audiniai, pakabinti ant stiebo prie vitrinos
    silk: X => cloth(X, ['#ff5fa2', '#fff0f6', '#7a2bd0'].map((c, i) => ({ H: 1.3, y: 3.85 - i * 1.05, c, ph: i * 1.7, amp: 1.7 }))),
    // šventiniai balionai, paleisti pievoje šalia: atplaukia pažeme ir pakyla į dangų
    balloons(X, low) {
      const g = new T.Group(), ms = ['#1f8a5a', '#fff0cc', '#c8202e', '#e8b64c'].map(c => mat(c, { roughness: .25, emissiveIntensity: .25 })), st = mat('#e6dcc8'), L = [], sp = new T.SphereGeometry(1, 20, 14).scale(.42, .5, .42), kn = new T.ConeGeometry(.07, .1, 8).translate(0, -.53, 0), ln = new T.CylinderGeometry(.008, .008, 1.1, 4).translate(0, -1.1, 0);
      for (let i = 0; i < 146; i++) { const o = new T.Group(), m = ms[i % 4]; o.add(new T.Mesh(sp, m), new T.Mesh(kn, m), new T.Mesh(ln, st)); o.scale.setScalar(rnd(.85, 1.25)); L.push({ o, x: 29 * (((i * .618) % 1) - .5), y: .1 + 3.8 * ((i * .7548 + .1) % 1), z: rnd(-.7, .7), p: rnd(0, 7) }); }
      const mv = slide(g, 29, X), put = swarm(g, L.map(q => q.o)); return { g, tick(k, dir, t) { mv(k, dir); for (const q of L) { const x = (q.x + g.position.x) * dir, o = Math.max(0, Math.abs(x) - X); q.o.position.set(q.x + Math.sin(t * 1.4 + q.p) * .2, q.y + (x < 0 ? Math.max(low + .9, -o * .22) : o * .5), q.z); q.o.rotation.z = Math.sin(t * 1.8 + q.p) * .16; } put(); } };
    },
    cards: (X, low) => flutter(X, { spread: 31, low, src: [-(X + 2.6), 2.6], n: 310, size: .8, w: .7, art: [card('♥', '#c8202e'), back, card('♠', '#17131c'), card('♦', '#c8202e'), back, card('♣', '#17131c')] }),
    leaves: X => flutter(X, { spread: 31, lift: .16, n: 440, size: .86, art: [leaf('#d9622a', '#8a3414'), leaf('#e3a32e', '#96601a'), leaf('#a8302a', '#651a18'), leaf('#7d8f3a', '#4d5a1e')] }),
    petals: (X, low) => flutter(X, { spread: 31, lift: -.2, bot: low + .4, n: 620, size: .66, art: [petal('#ff8fc0'), petal('#ffd1e4'), petal('#fff2f6'), petal('#e65aa0')] }),
    smoke: X => puffs(X, { lift: .12, n: 98, c: '#9a939c', size: 2.5, len: 27, rise: .6, op: .92 }),
    sparrows: X => flock(X, { n: 155, size: 1.05, belly: '#e6d2b4', beak: '#5a4636', body: '#9a6a42', wing: ['#7c5434', '#b98a5c'], tip: '#3f2b1e', spread: 31, flap: 18 }),
    butterflies: (X, low) => flock(X, { lift: -.2, bot: low + .3, n: 215, size: 1.3, body: '#2a1a1a', wing: ['#ff9a2e', '#4aa8ff', '#ffd94a', '#ff6fa8', '#9b6bff'], bug: 1, spread: 31, flap: 15, y: [.4, 3.6] }),
    parrots: X => flock(X, { n: 80, size: 1.5, hook: 1, beak: '#f4ead6', body: '#d8322c', wing: ['#2f8fe0', '#f2b52e', '#2fae5a'], tip: '#1f4fa8', spread: 31, flap: 11 }),
    gulls: X => flock(X, { n: 78, size: 1.7, sharp: 1, body: '#f4f6f8', wing: '#dfe6ec', tip: '#6d7884', spread: 31, flap: 7 }),
    pigeons: X => flock(X, { n: 118, size: 1.35, belly: '#c3c9d6', beak: '#4a4650', body: '#8e96a8', wing: ['#aab2c2', '#7d8698', '#d9dde6'], tip: '#4a5266', spread: 31, flap: 14 }),
    crows: X => flock(X, { n: 100, size: 1.5, beak: '#4b4756', body: '#23212c', wing: '#34313f', tip: '#191722', spread: 31, flap: 9 }),
    steam: X => puffs(X, { src: [-(X + 2.4), .9], n: 98, c: '#f1eee8', size: 2.5, len: 27, rise: .5 }),
    fog: (X, low) => puffs(X, { lift: -.5, bot: Math.max(-3.5, low), n: 98, c: '#c9d2e2', size: 2.5, len: 27, y: [.1, 3.3], op: .85 }),
    cloud: X => puffs(X, { lift: .2, n: 98, c: '#dfe6f6', size: 2.6, len: 27 }),
    snow: X => puffs(X, { lift: .25, n: 86, c: '#eef5ff', size: 2.4, len: 27, op: .9, flakes: 1600 }),
    // šviesų gedimas: salės lempos užgęsta ir vėl įsižiebia maždaug kartą per sekundę, ne staigiai, kad nevargintų akių. dark – kiek dabar tamsu (0–1)
    lamps() {
      const o = { g: new T.Group(), lamp: 1, dark: 0, tick(k, dir, t) { o.dark = G.lampDark(k * 5.4, t); } }; return o;
    },
  };

  let rides = 0; // dideli modeliai – js/ride.js

  // visi salės užstojimai paruošiami iš anksto, kad partijoje vaizdas neužstrigtų
  G.buildPass = function (map) {
    if (!rides) { rides = 1; Object.assign(K, G.rides({ mat, glow, box, cyl, sign, face, build, slide, sst, ease, swarm })); } const root = new T.Group(), low = G.LOW[map.id], L = (G.PASS[map.id] || []).map(p => { const o = K[p.k](map.w / 2, low, map.h); o.g.visible = !!o.perm; root.add(o.g); if (o.still) root.add(o.still); return o; }); root.position.set(0, 0, map.d / 2 + 2.1); let warm = 3;
    if (map.id === 'laivas') root.add(build(a => { const m = mat('#c99a3a', { metalness: .5 }), dk = mat('#191521'); for (const s of [-1, 1]) { const x = s * (map.w / 2 + 2.4); a(cyl(x, .9, -1.7, .2, .7), m); a(cyl(x, .9, -1.35, .3, .14), m); a(cyl(x, .9, -1.27, .2, .02), dk); } })); // garo vamzdžiai
    return { root, L, ghost: false, show(o, t, spy) { // o = [pradžia, kuris, kryptis]; spy – šnipo vaizdas: trukdis matomas, bet permatomas (sluoksnis 1, view.js jį uždeda atskirai)
      const p = o && G.PASS[map.id][o[1]], k = p ? (t - o[0] - G.PASS_WARN) / p.d : -9, ok = !!p && k <= 1 + G.PASS_TAIL / p.d; let glow = 0; L.forEach((q, i) => { const on = ok && i === o[1], gh = on && spy; if (!!q.gh !== gh) { q.gh = gh; q.g.traverse(m => m.layers.set(gh ? 1 : 0)); } q.g.visible = on || !!q.perm; if (q.lamp && on) glow = 1; if (on || q.perm) q.tick(on ? k : null, on ? o[2] : 0, t, on ? Math.round(o[0] * 10) + 1 : 0); else if (warm > 0) { q.g.visible = true; q.g.position.y = -60; q.g.traverse(m => { m.frustumCulled = false; }); } }); if (warm > 0 && !--warm) L.forEach(q => { if (!q.perm) { q.g.position.y = 0; q.g.visible = false; } });
      this.ghost = ok && spy && !glow; this.dark = glow ? L[o[1]].dark : 0; return p && k <= 1 ? { p, k, id: o[0] } : null; } };
  };
})();
