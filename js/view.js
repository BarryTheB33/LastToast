// Vaizdas: iš būsenų kadrų piešia sklandų 3D vaizdą. Tas pats kodas – gyvai partijai, tinklui ir įrašui.
(function () {
  const G = window.G, T = THREE, PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z), cl = G.clamp;
  const cl2 = (v, a) => cl(v, -a, a); G.WIDE = [15, 2.2]; // kiek toliau ir aukščiau pasitraukia kamera bendram vaizdui
  class View {
    constructor(cv, q) {
      this.cv = cv; this.q = q; const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: q > 0, powerPreference: 'high-performance' });
      r.shadowMap.enabled = q > 0; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
      this.post = new G.Post(r); this.scene = new T.Scene(); this.scene.fog = new T.Fog('#1a2140', 45, 150); this.cam = new T.PerspectiveCamera(50, 1, .08, 260);
      G.person.swap = L => { for (const p of [...this.people, ...(this.extra || [])]) if (p.L === L) p.dress(); };
      this.people = []; this.buf = []; this.rt = 0; this.mode = 'orbit'; this.time = 0;
      this.orb = { yaw: .35, pitch: .42, d: 15, x: 0, y: 1, z: 0, auto: 1 }; this.snp = { u: 0, yaw: 0, pitch: 0, zoom: 0, fov: 50 }; this.sc = { yaw: 0, pitch: .62, d: 6.2, id: -1 };
      const lg = new T.CylinderGeometry(.012, .012, 1, 6).rotateX(PI / 2).translate(0, 0, .5); this.laser = new T.Group(); this.beam = new T.Mesh(lg, new T.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false })); this.dot = new T.Mesh(new T.SphereGeometry(.045, 10, 8), new T.MeshBasicMaterial({ color: '#ff4a3a' })); this.laser.add(this.beam); this.laserTo = V(); this.laser.visible = this.dot.visible = false; this.las2 = this.laser.clone(); this.dot2 = this.dot.clone(); this.scene.add(this.laser, this.dot, this.las2, this.dot2);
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
      if (this.map !== party.map) this.slotP = null; if (!this.room || this.map !== party.map) { if (this.room) { this.scene.remove(this.room.root); this.room.dispose(); } this.map = party.map; this.room = G.buildRoom(party.map); if (this.q > 1) this.room.sun.shadow.mapSize.set(4096, 4096); this.scene.add(this.room.root); this.pass = G.buildPass(party.map); this.room.root.add(this.pass.root); this.passing = null; }
      for (const p of this.people) this.kill(p); for (const p of this.extra || []) this.kill(p);
      if (party.v) Object.assign(this.room.vary, party.v); this.party = party; this.people = party.looks.map((L, i) => { const p = new G.Person(L, i); this.scene.add(p.root); return p; }); this.extra = [];
      for (const pl of party.map.places) { const at = pl.keeper || pl.seat; if (!at) continue; const p = new G.Person(pl.keeper ? G.BARTENDER : G.PIANIST, 40 + pl.id); p.root.position.set(at.x, 0, at.z); p.root.rotation.y = pl.yaw; p.piano = !!pl.seat; this.scene.add(p.root); this.extra.push(p); }
      this.buf = []; this.po = null; this.pt = 0; this.rt = 0; this.lastT = undefined; this.marks = {}; this.shotT = 0;
    }
    kill(p) { this.scene.remove(p.root); this.free(p); }
    free(p) { p.gone = true; p.mesh.skeleton.dispose(); for (const k in p.props) p.props[k].traverse(o => { if (o.geometry) o.geometry.dispose(); }); } // medžiaga neatlaisvinama: kitaip šešėliuoklė kompiliuotųsi iš naujo
    push(s) { const b = this.buf; if (b.length && s.t < b[b.length - 1].t) return; if (b.length && s.t === b[b.length - 1].t) { b[b.length - 1] = s; return; } b.push(s); if (b.length > 40) b.shift(); }
    advance(dt, delay) { const b = this.buf; if (!b.length) return; const tg = b[b.length - 1].t - delay; if (Math.abs(tg - this.rt) > 1.2) this.rt = tg; else this.rt += dt * cl(1 + (tg - this.rt) * 2.5, .3, 1.8); this.sample(b, this.rt, dt); }
    sample(b, t, dt) { // interpoliacija tarp dviejų kadrų
      let i = b.length - 1; if (b.length > 60) { let lo = 0, hi = b.length - 1; while (lo < hi) { const m = lo + hi + 1 >> 1; if (b[m].t <= t) lo = m; else hi = m - 1; } i = lo; } else while (i > 0 && b[i].t > t) i--;
      const a = b[i], n = b[Math.min(i + 1, b.length - 1)], k = n.t > a.t ? cl((t - a.t) / (n.t - a.t), 0, 1) : 0; this.cur = a;
      if (Math.abs(t - (this.lastT ?? t)) > .6) { dt = 1; for (const p of this.people) { p.act = -1; p.lx = undefined; } } this.lastT = t; // peršokus laiką pozos nustatomos iš karto
      const wh = a.g.find(q => q[3] === G.ACT.WHISPER);
      this.people.forEach((p, j) => {
        const A = a.g[j], N = n.g[j]; if (!A || !N) return; const x = A[0] + (N[0] - A[0]) * k, z = A[1] + (N[1] - A[1]) * k, yaw = A[2] + G.angd(A[2], N[2]) * k; const d = p.lx === undefined ? 0 : Math.hypot(x - p.lx, z - p.lz); p.lx = x; p.lz = z; p.root.position.set(x, 0, z); p.root.rotation.y = yaw;
        let gz = 0; if (A[7] >= 0 && a.g[A[7]]) { const o = a.g[A[7]]; gz = G.angd(yaw, Math.atan2(o[0] - x, o[1] - z)); }
        p.pose(dt, { act: A[3], an: A[4], hold: A[5], drink: A[6] % 8, dk: A[6] >> 3 & 7, rh: A[6] >> 6, dist: Math.min(d, .2), gaze: gz, t: this.time, list: a.L, k: A[9] || 1, par: A[8] || 0, ear: (wh && wh[8] === j && this.people[a.g.indexOf(wh)]) || null, pal: A[3] === G.ACT.WHISPER || A[3] === G.ACT.FLIRT || A[3] === G.ACT.BUG ? this.people[A[8]] : null, work: A[10] ? G.work(A[3], G.SPECIALS[this.map.id].id) : null, sp: A[3] === G.ACT.CALL ? { id: 'phone', map: this.map, p: this.map.places.find(q => q.t === 'bar') } : A[3] === G.ACT.STEAL ? { id: 'steal', map: this.map, c: A[8], p: this.map.places[A[8] >> 1] } : A[3] === G.ACT.TAKE && G.SPECIALS[this.map.id].id === 'jackpot' ? { id: 'jackpot', map: this.map, m: this.machine(A), p: this.slotP } : A[3] === G.ACT.TAKE && (a.x || a.w !== undefined) ? { id: G.SPECIALS[this.map.id].id, map: this.map, dir: this.room.vary.dir, p: this.map.places[a.w !== undefined ? a.w : a.x[0]] } : null, bug: j === 0 ? a.b || 0 : 0 });
      });
      this.room.spec(a.x, t); this.room.idol(a.y, t); { const i = a.g.findIndex(q => q[3] === G.ACT.CALL), tk = i < 0 ? 0 : this.people[i].at / (a.g[i][9] || 1); this.room.phone(i < 0 || !a.g[i][10] && (tk < .45 || tk > 2.3) || a.g[i][10] && this.people[i].at < .45); } if (this.room.lever.m) this.room.lever.m.forEach((L, m) => { const i = a.g.findIndex(q => q[3] === G.ACT.TAKE && this.machine(q) === m); L.play(i < 0 ? -1 : a.g[i][10] ? 0 : this.people[i].at / (a.g[i][9] || 1)); L.set(i < 0 || a.g[i][10] ? 0 : this.people[i].at / (a.g[i][9] || 1)); }); this.po = a.o || null; this.pt = t;
      this.room.stands.forEach((g, j) => { const v = +a.s[j]; g.userData.opts.forEach((o, q) => o.visible = q === v && !a.h.includes(j)); });
    }
    frame(dt) { // kamera ir piešimas
      this.time += dt; this.room.tick(dt, this.time); const far = this.mode === 'spy' ? this.farK() : 0; this.room.front.visible = this.mode === 'sniper' || far > .5; this.passing = this.pass.show(this.buf.length || this.po ? this.po : null, this.pt, this.mode === 'spy'); G.edgeW.value.set(7 / this.w, 7 / this.h); this.r.toneMappingExposure = 1.12 * (1 - .3 * (this.pass.dim || 0)); const c = this.cam;
      for (const p of this.extra) { p.pose(dt, { act: 0, an: 0, hold: 0, drink: 0, dist: 0, gaze: Math.sin(this.time * .3 + p.seed) * .5, t: this.time }); if (p.piano) { const s = this.time; p.mesh.position.y = -.37; for (const i of [9, 12]) { p.b[i].rotation.x = -1.45; p.b[i + 1].rotation.x = 1.5; } p.arm(1, V(.17 + Math.sin(s * 3) * .1, 1.29 + Math.abs(Math.sin(s * 7)) * .03, .42), 0, -Math.PI / 2); p.arm(-1, V(-.17 + Math.sin(s * 2.3) * .1, 1.29 + Math.abs(Math.sin(s * 6 + 1)) * .03, .42), 0, -Math.PI / 2); } }
      if (this.mode === 'sniper') { const s = this.snp, wd = s.wide || 0; if (Math.abs(wd - (s.wd || 0)) > .001) { const q = this.sniperPos(), cp = Math.cos(s.pitch), k = q.z / Math.max(.2, cp * Math.cos(s.yaw)), X = this.map.w / 2, tx = cl2(q.x - Math.sin(s.yaw) * cp * k, X), ty = cl2(q.y + Math.sin(s.pitch) * k - 1.6, 1.8) + 1.6; s.wd = (s.wd || 0) + (wd - (s.wd || 0)) * (1 - Math.exp(-dt * 7)); if (Math.abs(wd - s.wd) < .002) s.wd = wd; this.lookAtPoint(tx, ty, 0); } if (s.goal >= 0 && this.people[s.goal]) { const g = this.people[s.goal].root.position, y0 = s.yaw, p0 = s.pitch; this.lookAtPoint(g.x, s.lock ? s.ay || 1.25 : 1.25, g.z); const ty = s.yaw, tp = s.pitch, near = Math.abs(ty - y0) + Math.abs(tp - p0) < .004, k = s.lock && (s.held = s.held || near) ? 1 : 1 - Math.exp(-dt * 11); s.yaw = y0 + (ty - y0) * k; s.pitch = p0 + (tp - p0) * k; if (Math.abs(ty - s.yaw) + Math.abs(tp - s.pitch) < .003 && !s.lock) s.goal = -1; } const f = s.zoom ? s.zfov || 15 : 50 * Math.max(1, 1.25 / Math.sqrt(c.aspect)); s.fov += (Math.min(f, 75) - s.fov) * (1 - Math.exp(-dt * 14)); c.fov = s.fov; c.position.copy(this.sniperPos()); c.rotation.set(s.pitch, s.yaw, Math.sin(this.time * .9) * .0004, 'YXZ'); }
      else if (this.mode === 'spy') { const s = this.sc, p = this.people[s.id]; if (far > 0) s.yaw = G.angd(0, s.yaw) * (1 - far * (1 - Math.exp(-dt * 6))); const tx = p.root.position.x, tz = p.root.position.z; const L = p.fall ? .6 : 1.35; const pt = s.pitch + (.2 - s.pitch) * far, cp = Math.cos(pt); const dd = s.d * Math.max(1, .82 / Math.sqrt(c.aspect)); this.sd = (this.sd || dd) + (dd - (this.sd || dd)) * (1 - Math.exp(-dt * 10)); const e = 1 - Math.exp(-dt * 7); if (this.ssid !== s.id) { this.ssid = s.id; this.sx = tx; this.sz = tz; } this.sx += (tx - this.sx) * e; this.sz += (tz - this.sz) * e; const cx = this.sx * (1 - far), cz = this.sz * (1 - far); c.position.set(cx + Math.sin(s.yaw) * cp * this.sd, L + Math.sin(pt) * this.sd, cz + Math.cos(s.yaw) * cp * this.sd); c.fov = 50; c.lookAt(cx, L - .25 + far * 1.6, cz); }
      else { const o = this.orb; if (o.auto) o.yaw = Math.sin(this.time * .07) * .55; if (o.follow >= 0 && this.people[o.follow]) { const p = this.people[o.follow].root.position; const k = 1 - Math.exp(-dt * 4); o.x += (p.x - o.x) * k; o.z += (p.z - o.z) * k; } const cp = Math.cos(o.pitch), dd = o.d * Math.max(1, .95 / Math.sqrt(c.aspect)); c.position.set(o.x + Math.sin(o.yaw) * cp * dd, Math.max(.4, o.y + Math.sin(o.pitch) * dd), o.z + Math.cos(o.yaw) * cp * dd); c.fov = 45; c.lookAt(o.x, o.y, o.z); }
      { const m = this.map, q = c.position, S = this.room.side; S.t.visible = this.mode !== 'spy' || far > .5; S.l.visible = q.x > -m.w / 2 + .1; S.r.visible = q.x < m.w / 2 - .1; S.b.visible = q.z > -m.d / 2 + .1; }
      c.near = Math.max(.08, this.mode === 'orbit' ? 0 : c.position.z - this.map.d / 2 - 15); if (this.shift || this.lift) c.setViewOffset(this.w, this.h, -this.w * (this.shift || 0), this.h * (this.lift || 0), this.w, this.h); else if (c.view) { c.clearViewOffset(); c.view = null; }
      c.updateProjectionMatrix(); c.updateMatrixWorld();
      if (this.laser.visible) { const k = 1 - Math.exp(-dt * 12); this.dot.position.lerp(this.laserTo, k); this.laser.lookAt(this.dot.position); this.laser.scale.z = this.laser.position.distanceTo(this.dot.position); }
      this.flash.intensity *= Math.exp(-dt * 14); if (this.ringId >= 0 && this.people[this.ringId]) { const p = this.people[this.ringId].root.position; this.pillar.visible = true; this.pillar.position.set(p.x, .03, p.z); const s = 1 + Math.sin(this.time * 4) * .06; this.pillar.scale.set(s, 1, s); } else this.pillar.visible = false;
      this.veil();
      if (this.q && this.post.ok) { this.post.vig.value = this.mode === 'sniper' ? .22 : .34; this.post.render(this.scene, c, this.q > 1); } else this.r.render(this.scene, c);
      { const on = this.focus && this.blur !== 0 && this.mode === 'sniper' && !this.snp.zoom ? 1 : 0; this.fk = on ? Math.min(1, (this.fk || 0) + dt * 5) : 0; if (this.fk > 0) { const s = this.snp, w = s.wd; s.wd = 0; const z0 = this.sniperPos().z; s.wd = w; (this.foc = this.foc || new G.Focus(this.r)).render(.28 * Math.max(.3, Math.min(1, z0 / this.sniperPos().z)), this.fk, this.blur === undefined ? 1 : this.blur / 50); } }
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
    project(x, y, z) { const v = V(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, on: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 }; }
    setLaser2(a) { this.las2.visible = this.dot2.visible = !!a; if (!a) return; this.las2.position.set(a[0], a[1] - .15, a[2]); this.dot2.position.set(a[3], a[4], a[5]); this.las2.lookAt(this.dot2.position); this.las2.scale.z = this.las2.position.distanceTo(this.dot2.position); }
    setLaser(a) { if (!a) { this.setLaser2(null); this.laser.visible = this.dot.visible = false; return; } const f = !this.laser.visible; this.laser.visible = this.dot.visible = true; this.laser.position.set(a[0], a[1] - .15, a[2]); this.laserTo.set(a[3], a[4], a[5]); if (f) this.dot.position.copy(this.laserTo); }
    muzzle() { this.flash.position.copy(this.mode === 'sniper' ? this.cam.position : this.laser.position); this.flash.intensity = 60; }
    portraits(looks) { return looks.map(L => G.img(`img/g${G.person.id(L)}.jpg`)); }
    get missing() { return this.party ? G.person.missing(this.party.looks) : 0; }
  }
  G.View = View;
})();
