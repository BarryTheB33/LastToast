// Praeivių ir salių paslapčių peržiūra iš albumo: tikros raundo animacijos (js/eggs.js) meniu salėje.
// G.eggFx('run:rex', over) grąžina trukmę sekundėmis arba 0; .stop() grąžina buvusią salę, svečius ir kamerą.
(function () {
  const G = window.G, T = THREE, PI = Math.PI, S = Math.sin, C = Math.cos, TAN = Math.tan(PI / 8), cl = G.clamp, FIRST = 4711, FAR = 11 /* toliau gatvėje jau kitas namas */; let cur = null;
  const dec = (m, k) => (m.decor || []).find(d => d.k === k) || { x: 0, z: 0 };
  const icew = m => (G.windows(m).b || [])[0] || { u: 0, y0: 1, y1: 2.5 };
  // t – nuo kurios vietos rodoma, T – trukmė, r – greitis; c(salė, gyvi daiktai) – kas rodoma: vidurys x y z, plotis ir aukštis, kameros kampai; out – iš lauko
  const LIVE = {
    dino: { t: -.5, T: 8, c: m => { const p = dec(m, 'dino'); return { x: p.x + .15, y: 1.35, z: p.z, w: 4, h: 2.6, yaw: .3, pitch: .1 }; } },
    sarvai: { t: -.4, T: 6, c: (m, L) => { const q = L.armor[0].position; return { x: q.x, y: 1.5, z: q.z, w: 1, h: 1.25, yaw: q.x > 0 ? -.35 : .35, pitch: .06 }; } },
    zvakes: { t: 0, T: 6, c: m => { const p = dec(m, 'banquet'); return { x: p.x, y: 2.15, z: p.z, w: 3.5, h: 3.1, yaw: .25, pitch: .24 }; } },
    manekenai: { t: 10.5, T: 9, r: 3.5, c: (m, L) => { const p = L.doll.reduce((a, b) => b.position.x < a.position.x ? b : a).position; return { x: p.x, y: 1.05, z: p.z, w: 1.5, h: 1.75, yaw: p.x > 0 ? -.3 : .3, pitch: .1 }; } }, // pasisuka akimirksniu, todėl laikas bėga greičiau
    teleskopas: { t: -.4, T: 7, c: m => { const p = dec(m, 'telescope'), a = new T.Vector3(0, 1, 0).applyEuler(new T.Euler(-PI / 2 + 1.05, .5, 0, 'YXZ')); return { x: p.x + a.x * 1.15, y: 1.4 + a.y * 1.15, z: p.z + a.z * 1.15, w: 1.05, h: 1, yaw: .15, pitch: .3 }; } },
    eglute: { t: 0, T: 9, c: (m, L) => ({ x: L.star.position.x, y: 1.6, z: L.star.position.z, w: 1.2, h: 1.3, yaw: .15, pitch: .05 }) },
    lagaminas: { t: -.4, T: 5, c: m => { const p = dec(m, 'luggage'); return { x: p.x, y: .45, z: p.z, w: 1.1, h: .95, yaw: .15, pitch: .18 }; } },
    statine: { t: -.4, T: 5, c: m => { const p = dec(m, 'barrels'); return { x: p.x + .1, y: .65, z: p.z, w: 1.5, h: 1.4, yaw: .15, pitch: .14 }; } },
    gele: { t: -.4, T: 6, c: m => { const p = m.plants[0]; return { x: p.x + .1, y: .75, z: p.z, w: 1.2, h: 1.3, yaw: p.x > 0 ? -.3 : .3, pitch: .14, back: 2.5 }; } },
    ledkalnis: { t: m => 240 * (.5 + (icew(m).u - 10.5) / 140) - 40 - 17, T: 9, r: 4, c: m => ({ x: icew(m).u, y: (icew(m).y0 + icew(m).y1) / 2, z: -m.d / 2, w: 1.5, h: 1.9, yaw: .3, pitch: .04, back: 2 }) }, // plaukia prieš vieną langą
    voras: { t: -.3, T: 9, c: m => ({ x: m.w / 2 * .45, y: m.h - .95, z: -m.d / 2 - .5, w: 2, h: 1.9, yaw: -.15, pitch: -.02 }) },
    kauliukai: { t: -.2, T: 5.3, c: m => ({ x: 0, y: m.h + .4, z: m.d / 2 + .8, w: 3.4, h: 2.2, yaw: .12, pitch: .03, out: 1, fx: t => m.w / 2 * (cl(t / 5, 0, 1) * 2 - 1) * .85 }) },
    antspaudas: { t: 12.6, T: 8, r: 2.5, c: m => { const p = m.places.find(p => p.t === 'bar'), a = p.yaw || 0; return { x: p.x - 1.2 * S(a), y: 2.55, z: p.z - 1.2 * C(a), w: 1.7, h: 1.1, yaw: a + .15, pitch: .02 }; } },
  }, OFF = { statine: [13, 4], dino: [19, 0] };
  const cycle = (id, t) => { const o = OFF[id]; return o ? t + o[0] - o[1] : t; }; // pradžia sutampa su judesio pradžia, kad ir koks jo poslinkis

  // kamera, į kurią telpa q.w × q.h metrų plotas aplink tašką, kad ir kokio pločio langas
  const place = (v, q) => { const a = v.w / v.h, D = Math.min(q.out ? FAR : 99, Math.max(q.h / 2 / TAN, q.w / 2 / TAN / a) + (q.dz || 0)), cp = C(q.pitch), e = [q.x + S(q.yaw) * cp * D, q.y + S(q.pitch) * D, q.z + C(q.yaw) * cp * D]; return { p: e, to: [q.x, q.y, q.z], D, out: q.out || q.fr }; };
  const stop = () => {
    const c = cur; if (!c) return; cur = null; G.eggFx.on = ''; const v = c.v; delete v.advance; delete v.frame; v.eye = null; v.cutN = 0; for (const p of v.people) p.root.visible = true;
    if (v.party !== c.party) return; /* jau užkrautas raundas */ v.room.eggs.show(''); G.menuHall.back(c.old);
  };
  G.eggFx = (key, over) => {
    stop(); const [k, id] = key.split(':'), v = G.view, old = G.menuHall && G.menuHall.get(), E = G.eggSet(k).find(E => E.id === id), K = LIVE[id]; if (!old || !v || v.gal || !E || k === 'live' && !K) return 0; if (G.codeFx) G.codeFx.stop();
    const mi = G.MAPS.findIndex(m => m.id === (k === 'live' ? E.map : E.lane === 'gatve' ? 'mados' : 'ambasada')), sim = new G.Sim(FIRST, { map: mi, guests: 21, need: 1, of: 0, time: 1e6 }, { aiSpy: 1, priv: FIRST }), m = sim.map, R = k === 'live' ? K.r || 1 : 1;
    const party = { seed: sim.seed, map: m, looks: sim.looks.map((L, i) => old.looks[i] || L), plain: 1, missions: [], statues: sim.statues }; v.load(party); v.mode = 'orbit'; v.ringId = -1; v.setLaser(null); const eggs = v.room.eggs; eggs.show(k, id);
    const c = cur = { v, old, party, t: 0, id: key }; let D, at;
    if (k === 'run') { // praeivis eina tikru greičiu, tik labai greiti kiek lėčiau; kamera slenka kartu iš lauko pusės
      const q = eggs.run, X = m.w / 2, V = Math.min(E.v, 5), L = Math.min(2 * X + 2, V * 8), P = L / V, n = Math.max(1, Math.ceil(5 / P)), b = new T.Box3(), b1 = new T.Box3(); q.g.visible = true; q.g.position.x = 0; for (let i = 0; i < 24; i++) { q.f(i * .21); q.g.updateMatrixWorld(true); b.union(b1.setFromObject(q.o)); }
      const s = b.getSize(new T.Vector3()), o = b.getCenter(new T.Vector3()); c.T = P * n; at = t => { const i = Math.min(n - 1, Math.floor(t / P)), d = i % 2 ? -1 : 1, x = d * ((t / P - i) * L - L / 2), w = Math.max(s.x * 1.55, 1.1); q.g.rotation.y = d > 0 ? 0 : PI; q.g.position.x = x; q.o.scale.setScalar(q.k); q.f(t); const more = Math.max(0, w / 1.55 - (FAR - s.z / 2) * 2 * TAN * v.w / v.h * .8) / 2; /* ilgą praeivį siaurame ekrane kamera parodo nuo priekio iki galo */ return { x: x + d * (o.x + more * (1 - 2 * (t / P - i))) - x / L * (more ? 0 : w * .3), y: o.y + (E.lane === 'gatve' ? Math.max(s.y * 2.1, w / (v.w / v.h)) * .16 : 0), z: o.z, w, h: Math.max(s.y * 2.1, 1), yaw: .3, pitch: .1, dz: s.z / 2, out: 1 }; };
    } else { c.T = K.T; const q = K.c(m, v.room.eggs.c.live), a0 = typeof K.t === 'function' ? K.t(m) : K.t; at = t => { eggs.pv.t = Math.max(0, cycle(id, a0 + t * R)); return q.fx ? { ...q, x: q.fx(a0 + t * R) } : q; }; }
    // svečiai toliau gyvena savo gyvenimą; tie, kurie per šį laiką užstotų daiktą, nerodomi nuo pat pradžių
    const snaps = [], hide = new Set(), push = () => { const s = sim.snap(true); s.o = null; snaps.push(s); }; for (let i = 0; i < 200; i++) sim.tick(1 / 30); for (let i = 0; i < (c.T + 1) * 15; i++) { push(); sim.tick(1 / 30); sim.tick(1 / 30); }
    { const q = at(0), e = place(v, q); if (!q.out) for (const s of snaps) s.g.forEach((g, i) => { const dx = q.x - e.p[0], dz = q.z - e.p[2], L = Math.hypot(dx, dz) || 1, a = ((g[0] - e.p[0]) * dx + (g[1] - e.p[2]) * dz) / L, side = Math.abs((g[0] - e.p[0]) * dz - (g[1] - e.p[2]) * dx) / L, u = a / L; if (a > -.3 && u < 1 + (q.back || .35) / L && side < .5 + q.w * .42 * cl(u, 0, 1) && e.p[1] + (q.y - q.h / 2 - e.p[1]) * cl(u, 0, 1) < 2) hide.add(i); }); }
    const t0 = snaps[0].t, step = dt => { c.t = Math.min(c.T, c.t + dt); v.buf = snaps; v.sample(snaps, t0 + c.t, dt); v.people.forEach((p, i) => { p.root.visible = !hide.has(i); }); D = at(c.t); }, pr = Object.getPrototypeOf(v); step(0);
    v.advance = function (dt) { if (this.party !== party || G.S.party || this.mode !== 'orbit') { stop(); return; } if (c.hold) return; if (c.t >= c.T) { if (over) over(); else stop(); return; } step(Math.min(dt, .1)); };
    v.frame = function (dt) { const e = this.eye = place(this, D), q = D, cp = C(q.pitch), dz = e.p[2] - m.d / 2 - .2; this.cutN = !q.out && dz > 0 ? dz * cp * C(q.yaw) + e.p[1] * Math.max(0, S(q.pitch)) + .12 : 0; try { pr.frame.call(this, dt); } finally { this.eye = null; this.cutN = 0; } };
    c.step = step; G.eggFx.on = key; return c.T;
  };
  G.eggFx.stop = stop; G.eggFx.on = ''; G.eggFx.can = () => !matchMedia('(prefers-reduced-motion:reduce)').matches; G.eggFx.len = () => cur ? cur.T : 0; G.eggFx.seek = t => { const c = cur; if (!c) return; c.hold = 1; while (c.t < t - 1e-3) c.step(Math.min(1 / 30, t - c.t)); }; // seek – bandymams
})();
