// Režimo „Verus“ (dvi komandos, kiekvienoje šnipas ir snaiperis) judesiai: pabaigos scenos ir savo šnipo ženkliukas.
// Čia nėra žaidimo taisyklių: kas laimėjo, nusprendžia js/sim.js ir iškviečia G.duel.start. Sąsaja:
//   start(sim, { kind, win, lose, sn, eyes, team }) – pradeda sceną. kind: 'win' | 'spyshot' | 'draw' | 'drawshot' (abu šnipai jau nušauti, snaiperiai nuleidžia šautuvus); win, lose – šnipų numeriai (laimėjusios ir pralaimėjusios
//     komandos; lygiosioms tvarka nesvarbi); sn – laimėjusios komandos snaiperio numeris 0 arba 1; eyes – abiejų snaiperių vietos [[x, y, z], [x, y, z]]; team – šnipo win komanda 0 arba 1
//   tick(sim, dt) – kviečiama kas žingsnį, kol sim.duel; pati šaudo įvykius „snipe“ { n – nušauto snaiperio numeris, g } ir „shot“ { g }
//   snap(sim) – kadro laukas D; len(kind) – scenos trukmė sekundėmis; done(sim) – ar baigta
//   cam(view, { gun, sn }) – kas kadrą nukreipia kamerą (gun – žiūri snaiperis, sn – jo numeris), grąžina, ar rodyti taikiklio apskritimą
//   say(view, { side, gun }) – užrašas { t, c }: side 1 – žiūrovo komanda laimėjo, 0 – pralaimėjo, -1 – stebėtojas; c – won | lost | draw
//   badge(view, id, team) – komandos ženkliukas virš svečio galvos; id -1 – nuimti visus
(function () {
  const G = window.G, T = THREE, A = G.ACT, PI = Math.PI, F = G.FIN, hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // laser2, shot2 – laimėjusio snaiperio taikymasis ir šūvis į priešų šnipą; go, out – lygiųjų scenoje šnipai pajuda ir išeina pro duris
  const K = { cut: 5, laser2: 5.1, shot2: 6.6, go: .7, out: 6, end: { win: 8.6, spyshot: 6, draw: 9, drawshot: 4.6 } }, DW = .98, DH = 2.15;
  const TEAM = [{ n: 'Mėlynieji', c: '#2f9dff' }, { n: 'Rožiniai', c: '#ff4f9e' }]; G.TEAMS = TEAM;

  // ---------- scena simuliacijoje ----------
  // laisva sienos vieta durims: be paveikslų, lentynų ir baldų, prie jos galima prieiti
  function doors(s, a, b) {
    const m = s.map, X = m.w / 2, Z = m.d / 2, L = [], near = (x, z) => m.places.some(p => p.t !== 'conv' && hyp(p.x - x, p.z - z) < (p.t === 'bar' ? 1.9 : p.t === 'shelf' ? 1.35 : 1.25));
    const add = (x, z, yaw, c) => { const nx = Math.sin(yaw), nz = Math.cos(yaw); let bad = near(x, z) ? 30 : 0; for (const u of [-.55, -.25, 0, .25, .55]) for (const v of [.35, .7]) if (!s.nav.free(x + nx * v + nz * u, z + nz * v - nx * u, .1)) bad += 6; L.push({ x, z, yaw, c: c + bad }); };
    for (let x = -X + .9; x <= X - .89; x += .2) add(x, -Z, 0, 0); for (let z = -Z + .9; z <= Z - 1.6; z += .2) { add(-X, z, PI / 2, 1.2); add(X, z, -PI / 2, 1.2); }
    const way = (g, d) => { const nx = Math.sin(d.yaw), nz = Math.cos(d.yaw), crowd = s.g.filter(o => o !== g && !o.dead), p = s.nav.path(g.x, g.z, d.x + nx * .6, d.z + nz * .6, crowd); p.push({ x: d.x - nx * .55, z: d.z - nz * .55 }); let n = 0, x = g.x, z = g.z; for (const q of p) { n += hyp(q.x - x, q.z - z); x = q.x; z = q.z; } return { p, n }; };
    const pick = (g, no) => { let B = null; for (const d of L.filter(d => !no || hyp(d.x - no.x, d.z - no.z) > 2.2).map(d => [d, d.c + Math.abs(hyp(d.x - g.x, d.z - g.z) - 4)]).sort((p, q) => p[1] - q[1]).slice(0, 12)) { const w = way(g, d[0]), c = d[1] + Math.abs(w.n - 5) * (w.n > 7 ? 2.5 : .8); if (!B || c < B.c) B = { c, d: d[0], w }; } return B; };
    const p = pick(a), q = pick(b, p.d); return [p, q].map(o => ({ d: [o.d.x, o.d.z, o.d.yaw], p: o.w.p, n: o.w.n }));
  }
  function start(s, o) {
    const D = s.duel = { k: o.kind, t: s.t, w: o.win, l: o.lose, s: o.sn ? 1 : 0, e: o.eyes, tm: o.team ? 1 : 0, n: 0 }; s.fin = 0; s.pass = null; for (const g of s.g) if (!g.dead && g.act !== A.DEAD) { g.path = null; if (g.act === A.WALK) g.act = A.IDLE; }
    if (o.kind === 'draw') { const S = [s.g[o.win], s.g[o.lose]], R = doors(s, S[0], S[1]); D.go = R.map((r, i) => ({ g: S[i], p: r.p, i: 0, v: cl(r.n / (K.out - K.go - .2), .55, 1.6) })); D.d = R.map(r => r.d); }
    return D;
  }
  const free = (s, g) => { if (g.hold >= G.HOLD_STATUE) s.putStatue(g); g.hold = g.drink = g.rh = 0; g.path = null; g.look = -1; };
  // kas stovi tarp šaunančiojo ir jo taikinio, pasitraukia į šoną
  function aside(s, L, W, dt) {
    for (const g of s.g) {
      if (g === W || g.dead || g.act === A.DEAD) continue; let mv = 0;
      L.forEach(([q, E], j) => {
        if (mv || q === g && j === 0) return; const own = q === g, o = own ? W : g, dx = E[0] - q.x, dz = E[2] - q.z, n = hyp(dx, dz), k = ((o.x - q.x) * dx + (o.z - q.z) * dz) / n / n; if (k <= .01 || k >= 1) return; const ox = o.x - q.x - dx * k, oz = o.z - q.z - dz * k, fs = 'fs' + j, fb = 'fb' + j; if (hyp(ox, oz) > .5) { g[fs] = 0; return; }
        const d = g[fs] || (g[fs] = (ox * dz - oz * dx >= 0 ? 1 : -1) * (own ? -1 : 1)), v = 1.9 * dt, nx = g.x + dz / n * d * v, nz = g.z - dx / n * d * v; if (L.every(([w]) => w === g || hyp(nx - w.x, nz - w.z) > .4) && s.nav.free(nx, nz, .12)) { g.x = nx; g.z = nz; mv = 1; if (g.act !== A.PANIC) g.act = A.WALK; } else if (!g[fb]) { g[fb] = 1; g[fs] = -d; }
      });
      if (!mv && g.act === A.WALK) g.act = A.IDLE;
    }
  }
  function tick(s, dt) {
    const D = s.duel, t = s.t - D.t, E = D.e, w = s.g[D.w], l = s.g[D.l], win = D.k === 'win';
    if (D.k === 'draw') {
      for (const o of D.go) { const g = o.g; if (t < K.go || o.i >= o.p.length) continue; if (!o.on) { o.on = 1; if (g.hold >= G.HOLD_STATUE) s.putStatue(g); g.hold = 0; g.look = -1; g.an = (g.an + 1) % 10; } g.act = A.WALK; let v = o.v * dt;
        while (v > 0 && o.i < o.p.length) { const q = o.p[o.i], dx = q.x - g.x, dz = q.z - g.z, n = hyp(dx, dz); if (n > .01) g.yaw += cl(G.angd(g.yaw, Math.atan2(dx, dz)), -7 * dt, 7 * dt); if (n <= v) { g.x = q.x; g.z = q.z; v -= n; o.i++; } else { g.x += dx / n * v; g.z += dz / n * v; v = 0; } } if (o.i >= o.p.length) g.act = A.IDLE; }
      return;
    }
    if (D.k === 'drawshot') return; if (t < F.turn - .5) return; const e = E[1 - D.s];
    if (t > F.turn) { if (w.act !== A.GUN) { free(s, w); w.act = A.GUN; w.an = (w.an + 1) % 10; } w.yaw += cl(G.angd(w.yaw, Math.atan2(e[0] - w.x, e[2] - w.z)), -6 * dt, 6 * dt); }
    aside(s, [[w, e], ...(win && l.act !== A.DEAD ? [[l, E[D.s]]] : [])], w, dt);
    if (!D.n && t >= F.shot) { D.n = 1; s.ev('snipe', { n: 1 - D.s, g: w.id }); for (const g of s.g) if (g !== w && !g.dead && g.act !== A.DEAD) { g.act = A.PANIC; g.an = (g.an + 1) % 10; g.end = g.busy = 1e9; } }
    if (win && D.n === 1 && t >= K.shot2) { D.n = 2; free(s, l); l.act = A.DEAD; l.an = (l.an + 1) % 10; s.ev('shot', { g: l.id }); }
  }
  const r2 = v => Math.round(v * 100) / 100;
  const snap = s => { const D = s.duel; return D ? [D.k, r2(D.t), D.w, D.l, D.s, D.tm, ...D.e[0].slice(0, 3).map(r2), ...D.e[1].slice(0, 3).map(r2), ...(D.d ? D.d.flat().map(r2) : [])] : undefined; };

  // ---------- scena vaizde ----------
  function at(v, a, t) {
    const E = [new T.Vector3(a[6], a[7], a[8]), new T.Vector3(a[9], a[10], a[11])], k = a[0], s = a[4], ls = 1 - s, q = t - a[1], gun = v.mode === 'sniper', N = v.nest, D = { k, T: q, w: a[2], l: a[3], s, ls, tm: a[5], E, d: a.length > 12 ? [a.slice(12, 15), a.slice(15, 18)] : null, f: null };
    if (k === 'win' || k === 'spyshot') { const my = gun && (v.sn || 0) === ls, e = my ? v.sniperPos() : N && N.root.visible && N.eye(ls) || E[ls]; D.f = { k: 1, T: q, e, spy: a[2], g: [{ i: a[2], T: q, e, my }] }; }
    return D;
  }
  // slėptuvė: pralaimėjęs snaiperis taikosi į jį šaunantį šnipą ir krinta, laimėjęs taikosi į priešų šnipą
  function nest(v, N, L) {
    const D = v.duel, P = i => v.people[i] && v.people[i].root.position, w = P(D.w), l = P(D.l), set = (i, p, y) => { L[i] = [D.E[i].x, D.E[i].y, D.E[i].z, p ? p.x : 0, y, p ? p.z : 0]; }; if (!D.f) { const y = D.k === 'drawshot' && D.T > 1.4 ? -5 : .9; for (const i of [0, 1]) { L[i] = [D.E[i].x, D.E[i].y, D.E[i].z, D.E[i].x * .6, y, y < 0 ? D.E[i].z - 4 : 0]; N.alive(i); } return; }
    set(D.ls, w, 1.3); set(D.s, D.k === 'win' ? l : null, D.k === 'win' && D.T < K.shot2 ? 1.25 : .9); N.alive(D.s); if (D.T > F.shot + .4) N.hit(D.ls); else N.alive(D.ls); if (D.k === 'win' && D.T > K.shot2 && D.T < K.shot2 + .5) N.recoil(D.s, D.T - K.shot2);
  }
  function lasers(v) { // laimėjusio snaiperio lazeris į priešų šnipą
    const D = v.duel, [las, dot] = v.fl3[1], p = v.people[D.l]; if (D.k !== 'win' || !p || D.T < K.laser2 || D.T > K.shot2 + .05) return; const mine = v.mode === 'sniper' && (v.sn || 0) === D.s, q = p.root.position, w = Math.max(0, 1 - (D.T - K.laser2) / (K.shot2 - K.laser2 - .5)), a = v.nest && v.nest.root.visible ? v.nest.tips[D.s].clone() : D.E[D.s].clone().setY(D.E[D.s].y - .15);
    const b = new T.Vector3(q.x + Math.sin(D.T * 4.4) * w * w * 1.6, 1.2 + Math.sin(D.T * 3 + 1) * w * w * .5, q.z); b.addScaledVector(a.clone().sub(b).setY(0).normalize(), .18); las.visible = !mine; dot.visible = true; las.position.copy(a); dot.position.copy(b); las.lookAt(b); las.scale.set(.8, .8, a.distanceTo(b));
  }
  // durys, pro kurias lygiųjų atveju išeina šnipai: atsiveria prieš šnipą ir už jo užsidaro
  function door(v, d) {
    const P = v.map.pal || {}, g = new T.Group(), M = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: .7, ...o }), tr = M(P.trim || '#d9b04a'), wd = M(P.wall2 || '#5a3a28'), pn = M(P.trim || '#d9b04a', { roughness: .5 }), bx = (x, y, z, w, h, e, m, to = g) => { const q = new T.Mesh(new T.BoxGeometry(w, h, e).translate(x, y, z), m); q.receiveShadow = true; to.add(q); return q; };
    const hall = new T.Mesh(new T.PlaneGeometry(DW, DH).translate(0, DH / 2, .03), new T.MeshBasicMaterial({ color: '#d9964a' })); g.add(hall); for (const s of [-1, 1]) bx(s * (DW / 2 + .07), DH / 2, .05, .14, DH, .16, tr); bx(0, DH + .09, .05, DW + .42, .18, .2, tr); bx(0, .015, .1, DW, .03, .24, tr);
    const lf = new T.Group(); lf.position.set(-DW / 2, 0, .09); bx(DW / 2, DH / 2, 0, DW, DH, .05, wd, lf); for (const y of [.58, 1.55]) { bx(DW / 2, y, .03, DW * .66, .74, .016, pn, lf); bx(DW / 2, y, .042, DW * .56, .62, .016, wd, lf); } const kn = new T.Mesh(new T.SphereGeometry(.045, 12, 8).translate(DW - .1, 1.05, .07), pn); lf.add(kn); g.add(lf); g.position.set(d[0], 0, d[1]); g.rotation.y = d[2]; v.scene.add(g); return { g, lf };
  }
  function clear(v) { for (const o of v.dz || []) { v.scene.remove(o.g); o.g.traverse(q => { if (q.isMesh) { q.geometry.dispose(); q.material.dispose(); } }); } v.dz = null; for (const p of v.people || []) p.root.visible = true; }
  function frame(v) {
    const D = v.duel; if (!D || !D.d) { if (v.dz) clear(v); return; } if (!v.dz) v.dz = D.d.map(d => door(v, d));
    v.dz.forEach((o, i) => { const d = D.d[i], p = v.people[i ? D.l : D.w]; if (!p) return; const q = p.root.position, u = (q.x - d[0]) * Math.sin(d[2]) + (q.z - d[1]) * Math.cos(d[2]), in_ = u < -.4; /* kiek iki durų sienos */ if (!in_) o.out = 0; else if (!o.out) o.out = D.T; const w = hyp(q.x - d[0], q.z - d[1]); o.k = in_ ? Math.min(o.k || 0, 1 - sst(0, .5, D.T - o.out)) : sst(2, 1.15, w); o.lf.rotation.y = -1.75 * o.k; p.root.visible = !in_; });
  }

  // ---------- kamera ir užrašai ----------
  function cam(v, { gun, sn = 0 } = {}) {
    const D = v.duel; if (!D) return false; const t = D.T, win = D.k === 'win';
    if (gun) {
      const s = v.snp; s.wide = 0; if (!D.f) { s.zoom = 0; s.goal = -1; s.lock = 0; const y = s.yaw, p = s.pitch; v.lookAtPoint(0, 1.1, 0); s.yaw = y + (s.yaw - y) * .06; s.pitch = p + (s.pitch - p) * .06; return false; }
      if (t < F.turn - .1) return !!s.zoom; const foe = win && sn === D.s && t > K.cut - .2, id = foe ? D.l : D.w, P = v.people[id], p = P.root.position, e = v.sniperPos(), low = foe && t > K.shot2; if (s.goal !== id) { s.goal = id; s.lock = 1; s.held = 0; } s.ay = (low ? .75 : foe && t > F.shot ? 1.15 : 1.3) * P.L.H;
      if (sn === D.ls && t > F.shot) { s.zoom = 0; return false; } if (t > F.turn + .15) { s.zoom = 1; s.zfov = Math.max(5, Math.atan((low ? 1.7 : 1.1) / hyp(p.x - e.x, p.z - e.z)) * 360 / PI / Math.min(1, v.cam.aspect)); } return !!s.zoom;
    }
    const nz = v.nest, ph = !D.f ? D.k === 'drawshot' && t > 1.9 ? 'N' : 'd' : t < F.turn - .2 ? '' : win && t > K.shot2 + .25 ? 'c' : win && t > K.cut ? 'b' : t > F.shot + .18 && (win || t < K.cut + 1) ? 'n' : 'a'; if (!ph || D.T < .05) return false; const o = v.orb; if (v.dph === ph && v.mode === 'orbit') return false; v.dph = ph; v.mode = 'orbit';
    if (ph === 'd') Object.assign(o, { auto: 0, follow: -1, x: 0, z: -.6, y: 1, pitch: .42, d: v.map.w * .98, yaw: 0 });
    else if (ph === 'n' || ph === 'N') { const e = ph === 'n' ? nz.eye(D.ls) || D.E[D.ls] : D.E[0].clone().lerp(D.E[1], .5), x = nz.eye(0) && ph === 'N' ? (nz.eye(0).x + (nz.eye(1) || nz.eye(0)).x) / 2 : e.x; Object.assign(o, { auto: 0, follow: -1, x, z: nz.z, y: 2.25, pitch: .02, d: ph === 'n' ? 4 : 5, yaw: PI + (x > 0 ? .3 : -.3) }); } // slėptuvė iš arti
    else if (ph === 'c') Object.assign(o, { pitch: .62, y: .5, d: 4.2 }); // krentantis šnipas iš viršaus, kad neužstotų svečiai
    else { const id = ph === 'a' ? D.w : D.l, e = D.E[ph === 'a' ? D.ls : D.s], p = v.people[id].root.position, y = Math.atan2(e.x - p.x, e.z - p.z); Object.assign(o, { auto: 0, follow: id, x: p.x, z: p.z, y: 1.15, pitch: ph === 'a' ? .1 : .3, d: ph === 'a' ? 3.3 : 3.8, yaw: ph === 'a' ? y + (p.x > 0 ? -.6 : .6) : y + (p.x > 0 ? -.75 : .75) }); }
    return false;
  }
  function say(v, { side = -1, gun = false } = {}) {
    const D = v.duel; if (!D || D.T < .35) return { t: '', c: '' }; const t = D.T; if (D.k === 'drawshot') return { t: t < 2 ? 'Abu šnipai nušauti' : 'Lygiosios', c: 'draw' }; if (D.k === 'draw') return { t: t < K.out + 1.2 ? 'Abu šnipai ramiai išeina' : 'Lygiosios', c: 'draw' };
    const me = side === 1 ? 0 : side === 0 ? 1 : -1, N = [TEAM[D.tm].n, TEAM[1 - D.tm].n], his = i => me < 0 ? ['Mėlynųjų', 'Rožinių'][i ? 1 - D.tm : D.tm] : i === me ? 'Jūsų' : 'Priešų', low = i => his(i).toLowerCase(), last = D.k === 'win' ? K.shot2 : F.shot, c = side === 1 ? 'won' : side === 0 ? 'lost' : 'draw', R = x => ({ t: x, c: '' }), you = side === 0 && gun, aim = side === 1 && gun;
    if (t > last + 1) return { t: side === 1 ? 'Jūsų komanda laimėjo' : side === 0 ? 'Jūsų komanda pralaimėjo' : `Laimėjo ${N[0].toLowerCase()}`, c }; if (t < F.turn) return R('');
    if (t < F.shot + .2) return R(`${his(0)} šnipas taikosi į ${you ? 'jus' : low(1) + ' snaiperį'}`); if (D.k !== 'win' || t < K.cut) return R(`${his(0)} šnipas nušovė ${you ? 'jus' : low(1) + ' snaiperį'}`);
    return R(t < K.shot2 + .1 ? aim ? 'Jūs taikotės į priešų šnipą' : `${his(0)} snaiperis taikosi į ${low(1)} šnipą` : aim ? 'Jūs nušovėte priešų šnipą' : `${his(0)} snaiperis nušovė ${low(1)} šnipą`);
  }

  // ---------- ženkliukas ----------
  const TX = [];
  function icon(t) { // 0 – skritulys, 1 – rombas: komandas galima atskirti ir be spalvos; viduje – šnipo skrybėlė ir akiniai
    if (TX[t]) return TX[t]; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 128; c.height = 160; const sh = (r, f) => { x.beginPath(); x.moveTo(64 - r * .36, 64 + r * .78); x.lineTo(64, 64 + r * 1.42); x.lineTo(64 + r * .36, 64 + r * .78); x.closePath(); x.fillStyle = f; x.fill(); x.beginPath(); if (t) { x.save(); x.translate(64, 64); x.rotate(PI / 4); x.roundRect(-r * .8, -r * .8, r * 1.6, r * 1.6, r * .24); x.restore(); } else x.arc(64, 64, r, 0, 7); x.fill(); };
    sh(60, '#14101c'); sh(55, '#ffffff'); sh(47, TEAM[t].c); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(64, 60, 31, 6.5, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(45, 58); x.quadraticCurveTo(46, 34, 56, 35); x.quadraticCurveTo(64, 40, 72, 35); x.quadraticCurveTo(82, 34, 83, 58); x.closePath(); x.fill(); for (const q of [53, 75]) { x.beginPath(); x.arc(q, 77, 8.5, 0, 7); x.fill(); } x.fillRect(58, 74, 12, 4);
    const q = TX[t] = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; q.anisotropy = 4; return q;
  }
  const mark = t => { const s = new T.Sprite(new T.SpriteMaterial({ map: icon(t), transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.center.set(.5, .06); s.renderOrder = 5; return s; };
  function badge(v, id, team = 0) {
    const B = v.bdg || {}, del = k => { v.scene.remove(B[k].s); B[k].s.material.dispose(); delete B[k]; }; if (id < 0) { for (const k in B) del(k); v.bdg = null; return; } if (B[id] && B[id].t === team) return; if (B[id]) del(id); B[id] = { s: mark(team), t: team }; v.scene.add(B[id].s); v.bdg = B;
  }
  function badges(v) { // ekrane visada panašaus dydžio; scenoje ženkliukus turi abu šnipai ir juos mato visi
    const D = v.duel; if (D) { badge(v, D.w, D.tm); badge(v, D.l, 1 - D.tm); } const c = v.cam;
    for (const k in v.bdg || {}) { const s = v.bdg[k].s, p = v.people[k]; if (!p) { s.visible = false; continue; } const q = p.root.position; s.visible = p.root.visible && (!p.fall || !!D); s.material.depthTest = !(D && p.fall > .5); const top = p.fall > .5 ? .5 : (p.L.hat === 'top' ? 2.14 : p.L.hat ? 2.02 : 1.9) * p.L.H, h = cl(2 * Math.tan(c.fov * PI / 360) * c.position.distanceTo(q) * 38 / v.h, .1, .42); s.position.set(q.x, top + h * .1 + Math.sin(v.time * 2.4) * h * .06, q.z); s.scale.set(h * .8, h, 1); }
  }
  G.DUEL = K; G.duel = { start, tick, snap, at, nest, lasers, frame, clear, cam, say, badge, badges, len: k => K.end[k], done: s => !!s.duel && s.t - s.duel.t >= K.end[s.duel.k] };
})();
