// Vaizdas: iš būsenų kadrų piešia sklandų 3D vaizdą. Tas pats kodas – gyvai partijai, tinklui ir įrašui.
(function () {
  const G = window.G, T = THREE, PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z), cl = G.clamp;
  const cl2 = (v, a) => cl(v, -a, a); G.WIDE = [15, 2.2]; // kiek toliau ir aukščiau pasitraukia kamera bendram vaizdui
  class View {
    constructor(cv, q) {
      this.cv = cv; this.q = q; const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: q > 0, powerPreference: 'high-performance' });
      r.shadowMap.enabled = q > 0; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
      this.post = new G.Post(r); this.scene = new T.Scene(); this.scene.fog = new T.Fog('#1a2140', 45, 150); this.cam = new T.PerspectiveCamera(50, 1, .08, 260);
      G.person.swap = L => { for (const p of [...this.people, ...(this.extra || []), ...(this.nest ? this.nest.people() : []), ...(this.gal ? [this.gal.p, ...(this.gal.act ? this.gal.act.ps : [])] : [])]) if (p.L === L) p.dress(); };
      this.people = []; this.buf = []; this.rt = 0; this.mode = 'orbit'; this.time = 0;
      this.orb = { yaw: .35, pitch: .42, d: 15, x: 0, y: 1, z: 0, auto: 1 }; this.snp = { u: 0, yaw: 0, pitch: 0, zoom: 0, fov: 50 }; this.sc = { yaw: 0, pitch: .62, d: 6.2, id: -1 };
      const lg = new T.CylinderGeometry(.012, .012, 1, 6).rotateX(PI / 2).translate(0, 0, .5); this.laser = new T.Group(); this.beam = new T.Mesh(lg, new T.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false })); this.dot = new T.Mesh(new T.SphereGeometry(.045, 10, 8), new T.MeshBasicMaterial({ color: '#ff4a3a' })); this.laser.add(this.beam); this.laserTo = V(); this.laser.visible = this.dot.visible = false; this.las2 = this.laser.clone(); this.dot2 = this.dot.clone(); this.las3 = this.laser.clone(); this.dot3 = this.dot.clone(); this.scene.add(this.laser, this.dot, this.las2, this.dot2, this.las3, this.dot3);
      { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.12, '#ffb0a0'); g.addColorStop(.3, '#ff2a1890'); g.addColorStop(1, '#ff100000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.globalCompositeOperation = 'lighter'; const s = x.createLinearGradient(0, 0, 128, 0); s.addColorStop(0, '#ff200000'); s.addColorStop(.5, '#ff6050c0'); s.addColorStop(1, '#ff200000'); x.fillStyle = s; x.fillRect(0, 61, 128, 6); this.glare = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); this.glare.visible = false; this.scene.add(this.glare); }
      this.pillar = new T.Mesh(new T.RingGeometry(.36, .43, 32).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffd873', transparent: true, opacity: .9, depthWrite: false })); this.pillar.visible = false; this.scene.add(this.pillar);
      this.flash = new T.PointLight('#fff2c8', 0, 30); this.scene.add(this.flash); this.ray = new T.Raycaster(); this.resize();
    }
    setQuality(q) { this.q = q; this.r.shadowMap.enabled = q > 0; this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); this.resize(); }
    // jei įrenginys nespėja, sumažinama vaizdo raiška; atsigavus pamažu grąžinama
    adapt(ms) {
      if (ms > 400) return; this.ft = (this.ft || 16) + (ms - (this.ft || 16)) * .04; this.fn = (this.fn || 0) + 1; if (this.fn < 90) return; const r = this.rs || 1;
      if (this.was && this.ft > this.was * .9) { this.rs = Math.min(1, r / .82); this.was = 0; if (!(this.ft > 30 && G.person.lite())) this.stop = 1; } // nepadėjo – stabdo ne piešimas
      else if (this.q === 1 && this.ft > 34 && r < .7 && this.post.ok) { this.post.ok = false; this.stop = 0; } // silpnam telefonui – be papildomų efektų
      else if (this.ft > 30 && r <= .67 && !G.person.low) { G.person.lite(); this.was = 0; }
      else if (!this.stop && !(this.was = 0) && this.ft > 30 && r > .67) { this.was = this.ft; this.rs = Math.max(.67, r * .82); }
      else if (this.ft < 18.5 && r < 1 && !this.up && this.fn > 1200) { this.up = 1; this.was = 0; this.rs = Math.min(1, r / .82); } else return; this.fn = 0; this.resize();
    }
    machine(q) { const p = this.slotP || (this.slotP = this.map.places.find(p => G.isSpec(this.map, p))), d = p.slots.map(o => Math.hypot(o.x - q[0], o.z - q[1])); return d[1] < d[0] ? 1 : 0; } // prie kurio automato stovi svečias
    resize() { const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight; this.w = w; this.h = h; const d = devicePixelRatio || 1; let pr = [Math.min(d, 1.25), Math.min(d, 2), Math.min(Math.max(d, 1.5), 3)][this.q];
      pr = Math.min(pr, Math.sqrt([2e6, 4.2e6, 9e6][this.q] / (w * h))) * (this.rs || 1); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); if (this.q) this.post.size(w, h, pr); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    load(party) {
      if (this.map !== party.map) this.slotP = null; if (!this.room || this.map !== party.map) { if (this.room) { this.scene.remove(this.room.root); this.room.dispose(); } this.map = party.map; this.pp = {}; this.room = G.buildRoom(party.map); if (this.q > 1) this.room.sun.shadow.mapSize.set(4096, 4096); this.scene.add(this.room.root); this.pass = G.buildPass(party.map); this.room.root.add(this.pass.root); this.passing = null; if (this.nest) { this.scene.remove(this.nest.root); this.nest.dispose(); for (const p of this.nest.people()) this.free(p); } this.nest = G.buildNest(party.map); this.scene.add(this.nest.root); } this.nest.reset(); this.aim1 = this.aim2 = null;
      for (const p of this.people) this.kill(p); for (const p of this.extra || []) this.kill(p);
      this.room.eggs.set(party.seed || 0, !party.plain); if (party.v) Object.assign(this.room.vary, party.v); this.party = party; this.people = party.looks.map((L, i) => { const p = new G.Person(L, i); this.scene.add(p.root); return p; }); this.extra = [];
      for (const pl of party.map.places) { const at = pl.keeper || pl.seat; if (!at) continue; const p = new G.Person(pl.keeper ? G.BARTENDER : G.PIANIST, 40 + pl.id); p.root.position.set(at.x, 0, at.z); p.root.rotation.y = pl.yaw; p.piano = !!pl.seat; this.scene.add(p.root); this.extra.push(p); }
      this.fin = null; this.fell = 0; this.buf = []; this.po = null; this.pt = 0; this.rt = 0; this.lastT = undefined; this.marks = {}; this.shotT = 0;      this.hats();
    }
    hats() { const s = G.S, on = !!G.hats && !s.net && ['menu', 'eggs', 'help'].includes(s.st); /* tik meniu salėje: nei kambaryje, nei raunde */ for (const p of [...this.people, ...this.extra]) { if (on) G.eggHat(p); if (p.hat) p.hat.visible = on; } }
    kill(p) { this.scene.remove(p.root); this.free(p); }
    free(p) { p.gone = true; p.mesh.skeleton.dispose(); for (const k in p.props) p.props[k].traverse(o => { if (o.geometry) o.geometry.dispose(); }); } // medžiaga neatlaisvinama: kitaip šešėliuoklė kompiliuotųsi iš naujo
    push(s) { const b = this.buf; if (b.length && s.t < b[b.length - 1].t) return; if (b.length && s.t === b[b.length - 1].t) { b[b.length - 1] = s; return; } b.push(s); if (b.length > 40) b.shift(); }
    advance(dt, delay) { const b = this.buf; if (!b.length) return; const tg = b[b.length - 1].t - delay; if (Math.abs(tg - this.rt) > 1.2) this.rt = tg; else this.rt += dt * cl(1 + (tg - this.rt) * 2.5, .3, 1.8); this.sample(b, this.rt, dt); }
    sample(b, t, dt) { // interpoliacija tarp dviejų kadrų
      let i = b.length - 1; if (b.length > 60) { let lo = 0, hi = b.length - 1; while (lo < hi) { const m = lo + hi + 1 >> 1; if (b[m].t <= t) lo = m; else hi = m - 1; } i = lo; } else while (i > 0 && b[i].t > t) i--;
      const a = b[i], n = b[Math.min(i + 1, b.length - 1)], k = n.t > a.t ? cl((t - a.t) / (n.t - a.t), 0, 1) : 0; this.cur = a;
      if (Math.abs(t - (this.lastT ?? t)) > .6) { dt = 1; for (const p of this.people) { p.act = -1; p.lx = undefined; } } this.lastT = t; // peršokus laiką pozos nustatomos iš karto
      this.fin = a.f ? { k: a.f[0], T: t - a.f[1], e: V(a.f[2], a.f[3], a.f[4]), id: a.g.findIndex(q => q[3] === G.ACT.GUN) } : null;
      const wh = a.g.find(q => q[3] === G.ACT.WHISPER), hn = a.g.find(q => q[3] === G.ACT.HAND), gv = a.g.find(q => q[3] === G.ACT.GIVE && q[8] >= 0);
      this.people.forEach((p, j) => {
        const A = a.g[j], N = n.g[j]; if (!A || !N) return; const x = A[0] + (N[0] - A[0]) * k, z = A[1] + (N[1] - A[1]) * k, yaw = A[2] + G.angd(A[2], N[2]) * k; const d = p.lx === undefined ? 0 : Math.hypot(x - p.lx, z - p.lz); p.lx = x; p.lz = z; p.root.position.set(x, 0, z); p.root.rotation.y = yaw;
        let gz = 0; if (A[7] >= 0 && a.g[A[7]]) { const o = a.g[A[7]]; gz = G.angd(yaw, Math.atan2(o[0] - x, o[1] - z)); }
        const sid = A[3] === G.ACT.TAKE ? G.specsOf(this.map.id)[A[8] || 0].id : null; // kuri salės ypatinga misija
        p.pose(dt, { act: A[3], an: A[4], hold: A[5], drink: A[6] % 8, dk: A[6] >> 3 & 7, rh: A[6] >> 6, dist: Math.min(d, .2), gaze: gz, t: this.time, list: a.L, k: A[9] || 1, par: A[8] || 0, off: A[3] === G.ACT.DEAD && !!A[8], from: hn && hn[8] === j && this.people[a.g.indexOf(hn)] || null, ear: (wh && wh[8] === j && this.people[a.g.indexOf(wh)]) || null, pal: A[3] === G.ACT.WHISPER || A[3] === G.ACT.FLIRT || A[3] === G.ACT.BUG || A[3] === G.ACT.HAND ? this.people[A[8]] : null, mate: gv && (gv === A ? this.people[A[8]] : gv[8] === j && A[3] === G.ACT.TRAY && this.people[a.g.indexOf(gv)]) || null, gun: this.fin && A[3] === G.ACT.GUN ? { T: this.fin.T, e: this.mode === 'sniper' ? this.sniperPos() : this.fin.e } : null, pg: A[11] || 0, work: A[10] ? G.work(A[3], sid) : null, sp: A[3] === G.ACT.CALL ? { id: 'phone', map: this.map, p: this.map.places.find(q => q.t === 'bar') } : A[3] === G.ACT.STEAL ? { id: 'steal', map: this.map, c: A[8], p: this.map.places[A[8] >> 1] } : sid === 'jackpot' ? { id: 'jackpot', map: this.map, m: this.machine(A), p: this.slotP } : sid && A[8] ? { id: sid, map: this.map, play: !!A[11], p: this.pp[sid] || (this.pp[sid] = G.specPlace(this.map, sid)) } : sid && (a.x || a.w !== undefined) ? { id: sid, map: this.map, dir: this.room.vary.dir, p: this.map.places[a.w !== undefined ? a.w : a.x[0]] } : null, bug: j === 0 ? a.b || 0 : 0 });
      });
      this.room.use(a.g.filter(q => q[3] === G.ACT.TAKE && q[8]).map(q => this.pp[G.specsOf(this.map.id)[q[8]].id].id)); this.room.spec(a.x, t); this.room.idol(a.y, t); { const i = a.g.findIndex(q => q[3] === G.ACT.CALL), tk = i < 0 ? 0 : this.people[i].at / (a.g[i][9] || 1); this.room.phone(i < 0 || !a.g[i][10] && (tk < .45 || tk > 2.3) || a.g[i][10] && this.people[i].at < .45); } if (this.room.lever.m) this.room.lever.m.forEach((L, m) => { const i = a.g.findIndex(q => q[3] === G.ACT.TAKE && !q[8] && this.machine(q) === m); L.play(i < 0 ? -1 : a.g[i][10] ? 0 : this.people[i].at / (a.g[i][9] || 1)); L.set(i < 0 || a.g[i][10] ? 0 : this.people[i].at / (a.g[i][9] || 1)); }); this.po = a.o || null; this.pt = t;
      this.room.stands.forEach((g, j) => { const v = +a.s[j]; g.userData.opts.forEach((o, q) => o.visible = q === v && !a.h.includes(j)); });
    }
    // svečių peržiūra: vienas svečias ant pokalbių kilimo mažame tuščiame pasirinktos salės kambarėlyje; gal = { yaw, pitch, d } – kamera aplink jį
    guest(L, k = 0) {
      const G0 = this.gal; this.galStop(); if (G0) { G0.sc.remove(G0.p.root); this.free(G0.p); } if (G0 && (!L || G0.k !== k)) { G0.room.dispose(); } if (!L) { this.gal = null; return; }
      let g = G0 && G0.k === k ? G0 : null; if (!g) {
        const M = G.MAPS[k], m = { ...M, w: 5.4, d: 5.4, h: Math.min(M.h, 3.9), places: [{ id: 0, t: 'conv', x: 0, z: 0, yaw: 0, slots: [] }], pillars: [], plants: [], decor: [], center: null, bare: 1 }, { sc, room } = this.galRoom(m);
        g = { sc, room, k, m, yaw: G0 ? G0.yaw : .35, pitch: G0 ? G0.pitch : .16, d: G0 ? G0.d : 3.7, z: G0 ? G0.z : 3.7 };
      }
      g.p = new G.Person(L, 3); g.sc.add(g.p.root); this.gal = g;
    }
    extraPose(p, dt) { // barmenas ir pianistė
      p.pose(dt, { act: 0, an: 0, hold: 0, drink: 0, dist: 0, gaze: Math.sin(this.time * .3 + p.seed) * .5, t: this.time }); if (p.piano) { const s = this.time; p.mesh.position.y = -.37; for (const i of [9, 12]) { p.b[i].rotation.x = -1.45; p.b[i + 1].rotation.x = 1.5; } p.arm(1, V(.17 + Math.sin(s * 3) * .1, 1.29 + Math.abs(Math.sin(s * 7)) * .03, .42), 0, -Math.PI / 2); p.arm(-1, V(-.17 + Math.sin(s * 2.3) * .1, 1.29 + Math.abs(Math.sin(s * 6 + 1)) * .03, .42), 0, -Math.PI / 2); }
    }
    galRoom(m) {
      const sc = new T.Scene(), room = G.buildRoom(m), S = room.side; sc.environment = this.scene.environment; sc.environmentIntensity = this.scene.environmentIntensity; sc.background = new T.Color(m.pal.sky[0]); sc.add(room.root); room.front.visible = false;
      const n = m.places[0].t === 'conv' ? 0 : 1, w = room.walls[n]; S.f = (n ? S.l : S.b).clone(); S.f.rotation.y = Math.PI / (1 + n); room.root.add(S.f); if (w) { const q = w.clone(); q.position.set(0, 0, m.d / 2); q.rotation.y = Math.PI; room.root.add(q); } // ketvirta siena: salėje jos nėra, nes pro ten žiūri snaiperis
      return { sc, room };
    }
    // veiksmo peržiūra: svečio vietoje atsiranda scena su reikiamu daiktu ir žmonėmis (js/show.js); a – scenarijus, be jo svečias vėl stovi vienas
    galAct(role, a) {
      const g = this.gal; if (!g) return; const key = a && G.showKey(g.k, a), o = g.act && g.act.key === key ? g.act : null; if (!o) this.galStop(); if (!a) return; let c = o; if (o) this.galOut(o); else {
        const m = G.showScene(g.k, a), R = this.galRoom(m); c = Object.assign(Object.create(this), { ...R, map: m, key, pp: {}, slotP: null, mode: 'gal', fin: null, people: null, extra: [] }); Object.assign(R.room.vary, G.vary(7)); g.pitch = .16; g.yaw = G.showYaw(a, m);
        for (const pl of m.places) { const at = pl.keeper || pl.seat; if (!at) continue; const p = new G.Person(pl.keeper ? G.BARTENDER : G.PIANIST, 40); p.root.position.set(at.x, 0, at.z); p.root.rotation.y = pl.yaw; p.piano = !!pl.seat; R.sc.add(p.root); c.extra.push(p); }
      }
      c.a = a; c.role = role; c.run = () => { const s = c.sim = new G.Show(g.p.L, g.k, role, a, c.map); if (!c.people) { c.people = s.g.map((q, i) => { const p = new G.Person(q.L, 3 + i); c.sc.add(p.root); return p; }); c.ps = c.people.concat(c.extra); } c.lastT = undefined; for (const p of c.people) { p.act = -1; p.lx = undefined; } }; c.run(); g.act = c; if (!o) { g.tx = c.sim.me.x; g.tz = c.sim.me.z; }
    }
    galOut(c) { for (const p of c.people || []) { c.sc.remove(p.root); this.free(p); } c.people = null; }
    galStop() { const g = this.gal, c = g && g.act; if (!c) return; this.galOut(c); for (const p of c.extra) this.free(p); c.room.dispose(); g.act = null; }
    galFrame(dt) {
      const g = this.gal, c = this.cam, X = g.act, room = (X || g).room, S = room.side, k = cl((g.z - 1) / 2.7, 0, 1), y = (1.56 - .64 * k) * g.p.L.H; g.z += (g.d - g.z) * (1 - Math.exp(-dt * 10)); this.time += dt; room.tick(dt, this.time); let tx = 0, tz = 0;
      if (X) { // scena žengia tais pačiais žingsniais kaip raundas, pabaigta kartojama
        const s0 = X.sim; if (s0.end) X.run(); const s = X.sim; s.tick(Math.min(dt, .05)); X.sample([s.snap(true)], s.t, Math.max(dt, .001)); X.people.forEach((p, i) => p.root.visible = s.seen.includes(i)); for (const p of X.extra) this.extraPose(p, dt);
        const q = s.me.there && s.pal.there ? s.pal : null, e = 1 - Math.exp(-dt * 4); tx = s.me.x; tz = s.me.z; if (q) { tx += (q.x - tx) * .35; tz += (q.z - tz) * .35; } g.tx += (tx - g.tx) * e; g.tz += (tz - g.tz) * e; tx = g.tx; tz = g.tz;
      } else g.p.pose(dt, { act: 0, an: 0, hold: 0, drink: 0, dist: 0, gaze: 0, t: this.time });
      const dd = g.z * Math.max(1, .64 / c.aspect), q = Math.cos(g.pitch), P = c.position; if (c.view) { c.clearViewOffset(); c.view = null; } c.near = Math.max(.08, dd - (X ? 3.2 : 2.9)); /* kas už kameros pusės sienos (turėklai), nupjaunama */ c.fov = 40; P.set(tx + Math.sin(g.yaw) * q * dd, Math.max(.12, y + Math.sin(g.pitch) * dd), tz + Math.cos(g.yaw) * q * dd); c.lookAt(tx, y, tz); c.updateProjectionMatrix(); G.edgeW.value.set(7 / this.w, 7 / this.h);
      const R = 2.58; S.l.visible = P.x > -R; S.r.visible = P.x < R; S.b.visible = P.z > -R; S.f.visible = P.z < R; S.t.visible = P.y < (X ? X.map : g.m).h - .2; // siena tarp kameros ir svečio dingsta
      const sc = (X || g).sc; G.lit.k.value = 1; if (this.q && this.post.ok) { this.post.vig.value = .2; this.post.render(sc, c, this.q > 1); } else this.r.render(sc, c);
    }
    frame(dt) { // kamera ir piešimas
      if (this.gal) return this.galFrame(dt);
      this.time += dt; this.room.tick(dt, this.time); this.room.eggs.tick(this.buf.length || this.po ? this.pt : this.time); const far = this.mode === 'spy' ? this.farK() : 0; this.room.front.visible = this.mode === 'sniper' || far > .5 || !!(this.eye && this.eye.out); this.passing = this.pass.show(this.buf.length || this.po ? this.po : null, this.pt, this.mode === 'spy'); G.edgeW.value.set(7 / this.w, 7 / this.h); const c = this.cam;
      for (const p of this.extra) this.extraPose(p, dt);
      if (this.mode === 'sniper') { const s = this.snp, wd = s.wide || 0; if (Math.abs(wd - (s.wd || 0)) > .001) { const q = this.sniperPos(), cp = Math.cos(s.pitch), k = q.z / Math.max(.2, cp * Math.cos(s.yaw)), X = this.map.w / 2, tx = cl2(q.x - Math.sin(s.yaw) * cp * k, X), ty = cl2(q.y + Math.sin(s.pitch) * k - 1.6, 1.8) + 1.6; s.wd = (s.wd || 0) + (wd - (s.wd || 0)) * (1 - Math.exp(-dt * 7)); if (Math.abs(wd - s.wd) < .002) s.wd = wd; this.lookAtPoint(tx, ty, 0); } if (s.goal >= 0 && this.people[s.goal]) { const g = this.people[s.goal].root.position, y0 = s.yaw, p0 = s.pitch; this.lookAtPoint(g.x, s.lock ? s.ay || 1.25 : 1.25, g.z); const ty = s.yaw, tp = s.pitch, near = Math.abs(ty - y0) + Math.abs(tp - p0) < .004, k = s.lock && (s.held = s.held || near) ? 1 : 1 - Math.exp(-dt * 11); s.yaw = y0 + (ty - y0) * k; s.pitch = p0 + (tp - p0) * k; if (Math.abs(ty - s.yaw) + Math.abs(tp - s.pitch) < .003 && !s.lock) s.goal = -1; } const f = s.zoom ? s.zfov || 15 : 50 * Math.max(1, 1.25 / Math.sqrt(c.aspect)); s.fov += (Math.min(f, 75) - s.fov) * (1 - Math.exp(-dt * 14)); c.fov = s.fov; c.position.copy(this.sniperPos()); c.rotation.set(s.pitch, s.yaw, Math.sin(this.time * .9) * .0004, 'YXZ'); if (this.fell > 0) { this.fell += dt; const q = Math.min(1, this.fell / .9), k = q * q; c.rotation.z += k * .7; c.rotation.x += k * .5; c.position.y -= k * 1.1; } }
      else if (this.mode === 'spy') { const s = this.sc, p = this.people[s.id]; if (far > 0) s.yaw = G.angd(0, s.yaw) * (1 - far * (1 - Math.exp(-dt * 6))); const tx = p.root.position.x, tz = p.root.position.z; const L = p.fall ? .6 : 1.35; const pt = s.pitch + (.2 - s.pitch) * far, cp = Math.cos(pt); const dd = s.d * Math.max(1, .82 / Math.sqrt(c.aspect)); this.sd = (this.sd || dd) + (dd - (this.sd || dd)) * (1 - Math.exp(-dt * 10)); const e = 1 - Math.exp(-dt * 7); if (this.ssid !== s.id) { this.ssid = s.id; this.sx = tx; this.sz = tz; } this.sx += (tx - this.sx) * e; this.sz += (tz - this.sz) * e; const cx = this.sx * (1 - far), cz = this.sz * (1 - far); c.position.set(cx + Math.sin(s.yaw) * cp * this.sd, L + Math.sin(pt) * this.sd, cz + Math.cos(s.yaw) * cp * this.sd); c.fov = 50; c.lookAt(cx, L - .25 + far * 1.6, cz); }
      else if (this.eye) { const e = this.eye; c.position.set(...e.p); c.fov = 45; c.lookAt(...e.to); } // albumo peržiūros kamera (js/peek.js)
      else { const o = this.orb; if (o.auto) o.yaw = Math.sin(this.time * .07) * .55; if (o.follow >= 0 && this.people[o.follow]) { const p = this.people[o.follow].root.position; const k = 1 - Math.exp(-dt * 4); o.x += (p.x - o.x) * k; o.z += (p.z - o.z) * k; } const cp = Math.cos(o.pitch), dd = o.d * Math.max(1, .95 / Math.sqrt(c.aspect)); c.position.set(o.x + Math.sin(o.yaw) * cp * dd, Math.max(.4, o.y + Math.sin(o.pitch) * dd), o.z + Math.cos(o.yaw) * cp * dd); c.fov = 45; c.lookAt(o.x, o.y, o.z); }
      { const m = this.map, q = c.position, S = this.room.side; S.t.visible = this.mode !== 'spy' || far > .5; S.l.visible = q.x > -m.w / 2 + .1; S.r.visible = q.x < m.w / 2 - .1; S.b.visible = q.z > -m.d / 2 + .1; }
      c.near = Math.max(.08, this.mode === 'orbit' ? this.cutN || 0 : c.position.z - this.map.d / 2 - 15); if (this.shift || this.lift) c.setViewOffset(this.w, this.h, -this.w * (this.shift || 0), this.h * (this.lift || 0), this.w, this.h); else if (c.view) { c.clearViewOffset(); c.view = null; }
      c.updateProjectionMatrix(); c.updateMatrixWorld();
      this.nestTick(dt);
      if (this.laser.visible) { const k = 1 - Math.exp(-dt * 12); this.dot.position.lerp(this.laserTo, k); this.laser.lookAt(this.dot.position); this.laser.scale.z = this.laser.position.distanceTo(this.dot.position); }
      this.finale(dt); this.flash.intensity *= Math.exp(-dt * 14); if (this.ringId >= 0 && this.people[this.ringId]) { const p = this.people[this.ringId].root.position; this.pillar.visible = true; this.pillar.position.set(p.x, .03, p.z); const s = 1 + Math.sin(this.time * 4) * .06; this.pillar.scale.set(s, 1, s); } else this.pillar.visible = false;
      this.veil(); if (this.room.hush) this.room.hush(this.mode === 'sniper' ? this.pass.dark || 0 : 0); G.lit.k.value = 1 - (this.pass.dark || 0) * (this.mode === 'sniper' ? 1 : .65); G.lit.box.value.set(this.map.w / 2 + .12, this.map.h + .1, this.map.d / 2 + .05); // šnipas tamsoje dar mato
      if (this.q && this.post.ok) { this.post.vig.value = this.mode === 'sniper' ? .22 : .34; this.post.render(this.scene, c, this.q > 1); } else this.r.render(this.scene, c);
      { const on = this.focus && this.blur !== 0 && this.mode === 'sniper' && !this.snp.zoom ? 1 : 0; this.fk = on ? Math.min(1, (this.fk || 0) + dt * 5) : 0; if (this.fk > 0) { const s = this.snp, w = s.wd; s.wd = 0; const z0 = this.sniperPos().z; s.wd = w; (this.foc = this.foc || new G.Focus(this.r)).render(.28 * Math.max(.3, Math.min(1, z0 / this.sniperPos().z)), this.fk, this.blur === undefined ? 1 : this.blur / 50); } } G.lit.k.value = 1;
    }
    // snaiperis savo slėptuvėje: rodomas visiems, kas žiūri iš salės; lazeris eina iš jo šautuvo
    nestTick(dt) {
      const N = this.nest, c = this.cam, f = this.fin, F = G.FIN; if (!N) return; const on = N.root.visible = !this.eye && this.mode !== 'sniper' && c.position.z < N.z - 2.2; if (!on) return; const A = [this.aim1, this.aim2], W = this.crew || [];
      if (f) { const q = this.people[this.fsp >= 0 ? this.fsp : f.id], s = f.k === 2 ? F.shot2 : F.shot; if (q && f.T > .6) { const p = q.root.position, go = [p.x, f.k === 2 && f.T > s ? .9 : 1.3, p.z]; if (f.k === 2) A[N.near(f.e.x)] = [f.e.x, f.e.y, f.e.z, ...go]; else { A[0] = [f.e.x, 0, 0, ...go]; if (f.e2) A[1] = [f.e2.x, 0, 0, ...go]; } } if (f.k === 2 && f.T > s && f.T < s + .5) N.recoil(N.near(f.e.x), f.T - s); if (f.k === 1) { if (f.T > s) N.hit(0); else N.alive(0); if (f.e2) { if (f.T > s + (f.pair ? F.pair : F.next)) N.hit(1); else N.alive(1); } } } else { N.alive(0); N.alive(1); }
      N.tick(dt, this.time, A, !!(W[0] || A[1]), !!W[1]); const d = c.getWorldDirection(new T.Vector3()), see = d.z > -.6; for (const p of N.people()) p.mesh.visible = see && !!p.rec.ok;
      if (this.laser.visible) this.laser.position.copy(N.tips[0]); if (this.las2.visible) { this.las2.position.copy(N.tips[1]); this.las2.lookAt(this.dot2.position); this.las2.scale.z = this.las2.position.distanceTo(this.dot2.position); }
    }
    // finalo lazeris: iš šnipo pistoleto į snaiperį arba iš snaiperio į šnipą
    finale() {
      const f = this.fin, F = G.FIN, own = this.mode === 'sniper', G3 = this.glare; let on = 0, a, b; G3.visible = false;
      if (f && f.k === 1 && f.id >= 0 && f.T > F.laser) { const p = this.people[f.id], g = p.gun; if (g) { g.updateWorldMatrix(true, true); const tip = g.localToWorld(V(0, -.024, .168)), mz = g.localToWorld(V(0, .046, .405)), w = Math.max(0, 1 - (f.T - F.laser) / (F.shot - F.laser - .55)), e = own ? this.cam.position.clone() : f.e.clone(); e.x += Math.sin(f.T * 5) * w * w * 2.2; e.y += Math.sin(f.T * 3.4 + 1) * w * w * 1.1; e.y -= own ? .03 : 0; a = tip; b = e; on = f.T < F.shot + .12;
        const s = f.T - F.shot; if (own && on) { G3.visible = true; G3.position.copy(tip); G3.scale.setScalar(.1 + .26 * Math.pow(1 - w, 6) * (1 + Math.sin(f.T * 23) * .06)); G3.material.color.set('#ffffff'); } if (s > 0 && s < .11) { G3.visible = true; G3.position.copy(mz); G3.scale.setScalar(own ? .7 : .42); G3.material.color.set('#ffd9a0'); if (!f.fl && !this.ffl) { this.ffl = 1; this.flash.position.copy(mz); this.flash.intensity = 9; } } else if (s < 0) this.ffl = 0; } }
      if (f && f.k === 2 && f.T > .6 && f.T < F.shot2 + .05 && this.fsp >= 0 && this.people[this.fsp]) { const q = this.people[this.fsp].root.position, w = Math.max(0, 1 - (f.T - .6) / (F.shot2 - 1.1)); if (this.nest.root.visible) a = this.nest.tips[this.nest.near(f.e.x)].clone(); else { a = f.e.clone(); a.y -= .15; } b = V(q.x + Math.sin(f.T * 4.4) * w * w * 1.8, 1.32 + Math.sin(f.T * 3 + 1) * w * w * .5, q.z); const n = a.clone().sub(b).setY(0).normalize(); b.addScaledVector(n, .17); on = 1; }
      this.las3.visible = !!on && !(own && f.k === 2); this.dot3.visible = !!on && !(own && f.k === 1); if (!on) return; this.las3.position.copy(a); this.dot3.position.copy(b); this.las3.lookAt(b); this.las3.scale.set(own ? .3 : .8, own ? .3 : .8, a.distanceTo(b) * (own ? .72 : 1));
    }
    // šnipui trukdis piešiamas į atskirą paveikslą ir uždedamas 20 % stiprumu: matyti, kada vaizdas užstotas, bet niekas nepaslepiama
    veil() {
      const on = this.pass.ghost; if (!on) { if (this.vq) this.vq.visible = false; return; } const r = this.r, c = this.cam, pr = r.getPixelRatio() * .7, W = Math.max(8, Math.floor(this.w * pr)), H = Math.max(8, Math.floor(this.h * pr));
      if (!this.vt) {
        this.vt = new T.WebGLRenderTarget(W, H, { type: this.post.ok ? T.HalfFloatType : T.UnsignedByteType, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) });
        this.vq = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: this.vt.texture }, d: { value: this.vt.depthTexture } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
          fragmentShader: 'varying vec2 u; uniform sampler2D t, d; void main() { vec4 c = texture2D(t, u); if (c.a < .02) discard; gl_FragDepth = texture2D(d, u).r; gl_FragColor = vec4(c.rgb / c.a, c.a * .2);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
        this.vq.frustumCulled = false; this.vq.renderOrder = 999; this.scene.add(this.vq);
      }
      if (this.vt.width !== W || this.vt.height !== H) this.vt.setSize(W, H); if (this.vl !== this.room) { this.vl = this.room; this.scene.traverse(o => { if (o.isLight) o.layers.enable(1); }); }
      const a = r.getClearAlpha(), col = r.getClearColor(new T.Color()), sh = r.shadowMap.autoUpdate; this.vq.visible = true; r.shadowMap.autoUpdate = false; r.setClearColor(0, 0); r.setRenderTarget(this.vt); c.layers.set(1); r.render(this.scene, c); c.layers.set(0); r.setRenderTarget(null); r.setClearColor(col, a); r.shadowMap.autoUpdate = sh;
    }
    farK() { const k = Math.min(1, Math.max(0, ((this.sd || 0) - 12) / 6)); return k * k * (3 - 2 * k); } // kiek šnipo kamera perėjusi į bendrą vaizdą iš lauko
    sniperPos() { const m = this.map; const f = this.snp.wd || 0; return V(this.snp.u * (m.w / 2 + .5), 2.6 + f * G.WIDE[1], m.d / 2 + Math.max(6, m.w * .6) - Math.abs(this.snp.u) + f * G.WIDE[0]); } // f – atsitraukimas bendram vaizdui
    lookAtPoint(x, y, z) { const p = this.sniperPos(), dx = x - p.x, dy = y - p.y, dz = z - p.z; this.snp.yaw = Math.atan2(-dx, -dz); this.snp.pitch = Math.atan2(dy, Math.hypot(dx, dz)); }
    // žmogus po taikikliu (žmonės – cilindrai, baldai – tikra geometrija)
    pick(nx = 0, ny = 0, extra = 0) {
      this.ray.setFromCamera({ x: nx, y: ny }, this.cam); const o = this.ray.ray.origin, d = this.ray.ray.direction; let best = -1, bt = 1e9;
      [...this.people, ...(this.extra || [])].forEach((p, i) => { if (i >= this.people.length) i = -1; if (p.fall) return; const q = p.root.position, hw = p.L.dress === 'gown' ? .27 : .22, top = 1.83 * p.L.H + (p.L.hat === 'top' ? .15 : 0); const R = hw + extra; const ox = o.x - q.x, oz = o.z - q.z, a = d.x * d.x + d.z * d.z, b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - R * R, D = b * b - a * c; if (D < 0 || a < 1e-6) return; const t = (-b - Math.sqrt(D)) / a, y = o.y + d.y * t; if (t > 0 && y > -.05 && y < top + extra && t < bt) { bt = t; best = i; } });
      const h = this.ray.intersectObjects(this.room.solids.filter(q => q.parent.visible), false).find(q => !q.object.material.transparent); if (h && h.distance < bt) { bt = h.distance; best = -1; } if (bt > 1e8) bt = 40; return { id: best, p: o.clone().addScaledVector(d, bt) };
    }
    floorAt(nx, ny) { this.ray.setFromCamera({ x: nx, y: ny }, this.cam); const o = this.ray.ray.origin, d = this.ray.ray.direction; if (d.y > -.02) return null; const t = -o.y / d.y, x = o.x + d.x * t, z = o.z + d.z * t; return Math.abs(x) < this.map.w / 2 && Math.abs(z) < this.map.d / 2 ? { x, z } : null; }
    project(x, y, z) { const v = V(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, back: v.z >= 1, on: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 }; }
    setLaser2(a) { this.aim2 = a || null; this.las2.visible = this.dot2.visible = !!a; if (!a) return; this.las2.position.set(a[0], a[1] - .15, a[2]); this.dot2.position.set(a[3], a[4], a[5]); this.las2.lookAt(this.dot2.position); this.las2.scale.z = this.las2.position.distanceTo(this.dot2.position); }
    setLaser(a) { this.aim1 = a || null; if (!a) { this.setLaser2(null); this.laser.visible = this.dot.visible = false; return; } const f = !this.laser.visible; this.laser.visible = this.dot.visible = true; this.laser.position.set(a[0], a[1] - .15, a[2]); this.laserTo.set(a[3], a[4], a[5]); if (f) this.dot.position.copy(this.laserTo); }
    muzzle() { if (this.nest && !this.fin) this.nest.recoil(this.nest.near(this.laser.position.x), 0); this.flash.position.copy(this.mode === 'sniper' ? this.cam.position : this.laser.position); this.flash.intensity = 60; }
    portraits(looks) { return looks.map(L => G.img(`img/g${G.person.id(L)}.jpg`)); }
    get missing() { return this.party ? G.person.missing(this.party.looks) : 0; }
  }
  G.View = View;
})();
