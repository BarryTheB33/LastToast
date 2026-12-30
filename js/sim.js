// Vakarėlio simuliacija: be grafikos ir be tinklo. Vykdo ją šnipo kompiuteris.
(function (root) {
  const G = root.G, A = G.ACT, PI = Math.PI;
  const SPEED = 1.2, CELL = .25, R = .3;
  const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angd = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
  G.angd = angd; G.clamp = clamp;

  // ---------- kelio paieška ----------
  class Nav {
    constructor(map) {
      this.map = map; this.nx = Math.round(map.w / CELL); this.nz = Math.round(map.d / CELL);
      this.block = new Uint8Array(this.nx * this.nz); this.cost = new Float32Array(this.nx * this.nz).fill(1);
      for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
        const x = this.X(i), z = this.Z(j), k = j * this.nx + i;
        if (!this.free(x, z)) this.block[k] = 1;
        for (const p of map.places) if (p.t === 'conv' && hyp(p.x - x, p.z - z) < 1.12) this.cost[k] = 3.5;
      }
    }
    X(i) { return (i + .5) * CELL - this.map.w / 2; } Z(j) { return (j + .5) * CELL - this.map.d / 2; }
    free(x, z, r = R) {
      const m = this.map;
      if (Math.abs(x) > m.w / 2 - r || Math.abs(z) > m.d / 2 - r) return false;
      for (const o of m.obst) if (Math.abs(x - o.x) < o.w / 2 + r && Math.abs(z - o.z) < o.d / 2 + r) return false;
      return true;
    }
    cell(x, z) {
      let i = clamp(Math.floor((x + this.map.w / 2) / CELL), 0, this.nx - 1), j = clamp(Math.floor((z + this.map.d / 2) / CELL), 0, this.nz - 1);
      if (!this.block[j * this.nx + i]) return [i, j];
      for (let r = 1; r < 12; r++) { let best = null, bd = 1e9; for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= this.nx || b >= this.nz || this.block[b * this.nx + a]) continue; const d = hyp(this.X(a) - x, this.Z(b) - z); if (d < bd) { bd = d; best = [a, b]; } } if (best) return best; }
      return [i, j];
    }
    clear(ax, az, bx, bz) {
      const d = hyp(bx - ax, bz - az), n = Math.ceil(d / .12);
      for (let k = 1; k < n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; const i = clamp(Math.floor((x + this.map.w / 2) / CELL), 0, this.nx - 1), j = clamp(Math.floor((z + this.map.d / 2) / CELL), 0, this.nz - 1); if (this.block[j * this.nx + i] || this.cost[j * this.nx + i] > 1) return false; }
      return true;
    }
    path(ax, az, bx, bz) {
      const nx = this.nx, [si, sj] = this.cell(ax, az), [ti, tj] = this.cell(bx, bz), S = sj * nx + si, T = tj * nx + ti;
      const g = new Float32Array(nx * this.nz).fill(1e9), from = new Int32Array(nx * this.nz).fill(-1), done = new Uint8Array(nx * this.nz);
      const heap = [[0, S]]; g[S] = 0;
      const push = e => { heap.push(e); let i = heap.length - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break;[heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break;[heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
      while (heap.length) {
        const [, k] = pop(); if (done[k]) continue; done[k] = 1; if (k === T) break;
        const i = k % nx, j = (k - i) / nx;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= this.nz) continue;
          const q = b * nx + a; if (this.block[q] || done[q]) continue; if (di && dj && (this.block[j * nx + a] || this.block[b * nx + i])) continue;
          const c = g[k] + (di && dj ? 1.414 : 1) * this.cost[q]; if (c < g[q]) { g[q] = c; from[q] = k; push([c + hyp(a - ti, b - tj), q]); }
        }
      }
      if (T !== S && from[T] < 0) return [{ x: bx, z: bz }];
      const pts = []; for (let k = T; k !== S && k >= 0; k = from[k]) pts.push({ x: this.X(k % nx), z: this.Z(Math.floor(k / nx)) });
      pts.reverse(); const out = []; let cx = ax, cz = az, i = 0;
      while (i < pts.length) { let j = i; for (let q = pts.length - 1; q > i; q--) if (this.clear(cx, cz, pts[q].x, pts[q].z)) { j = q; break; } out.push(pts[j]); cx = pts[j].x; cz = pts[j].z; i = j + 1; }
      if (out.length) out.pop(); out.push({ x: bx, z: bz }); return out;
    }
  }

  // ---------- simuliacija ----------
  const SECRET = [A.FILM, A.WAVE, A.WHISPER, A.FLIRT, A.BUG, A.LOUPE, A.PRINT, A.SWAP, A.LIST, A.TAKE, A.STEAL, A.POISON, A.CALL]; // prie šių judesių siunčiami papildomi duomenys pozai
  const FIXED = new Set(['seed', 'cfg', 'map', 'looks', 'missions', 'v', 'only', 'r', 'nav', 'sm', 'waiter', 'spy', 'contact', 'target', 'g', 'mini', 'events']); // atkuriama iš raundo sėklos arba perkeliama atskirai
  class Sim {
    constructor(seed, cfg, opt = {}) {
      this.seed = seed; this.cfg = cfg; Object.assign(this, G.makeParty(seed, cfg));
      this.only = opt.only || ''; if (this.only) this.missions = [this.only]; this.wish = this.only; // „only“ – vienos užduoties pabandymas
      this.statues = this.statues.slice();
      const pv = opt.priv ?? (Math.random() * 4294967296), r = this.r = G.rng(pv); this.code = G.rng((Math.floor(pv) ^ 0x9e3779b9) >>> 0).shuffle([0, 1, 2, 3]).slice(0, 3); { const q = G.rng((Math.floor(pv) ^ 0x51ed270b) >>> 0); this.num = [q.int(10), q.int(10), q.int(10)]; } // telefono numeris; slaptažodis – šnipas jį mato prieš raundą
      this.fake = this.newFake();
      this.nav = new Nav(this.map); this.t = 0; this.left = cfg.time; this.events = []; this.evn = 0; this.log = []; this.over = null; this.cd = null;
      this.g = this.looks.map((L, id) => ({ id, L, x: 0, z: 0, yaw: r() * 6.28, act: 0, an: 0, end: 0, hold: 0, drink: 0, dk: 0, film: 0, place: -1, slot: -1, there: false, path: null, plan: [], wait: 0, spd: SPEED * (.96 + r() * .08), last: [], busy: 0, look: -1, lastOffer: -99, stuck: 0, away: 0 }));
      this.waiter = this.g[this.g.length - 1]; this.waiter.staff = true; this.list = 1; this.waiter.st = 'pick'; this.waiter.wait = 6;
      const guests = this.g.slice(1, -1), sh = r.shuffle(guests);
      this.spy = sh[0]; this.contact = sh[1]; this.target = sh[2]; this.spy.spy = true;
      this.m = {}; for (const id of this.missions) this.m[id] = { p: 0, done: false, t: 0 };
      this.need = this.only ? 99 : Math.min(cfg.need, this.missions.length); this.film = -1; this.inspected = {}; this.flirtCd = 0; this.missCd = 0; this.watchCd = 0; this.watchN = 0; this.offer = null; this.sm = G.SPECIALS[this.map.id]; this.spec = null;
      this.aiSpy = opt.aiSpy || 0; this.nextAi = 14 + r() * 10; this.move = null; this.after = [];
      this.conv = this.map.places.map(() => ({ sp: -1, next: 0 }));
      // pradinis išdėstymas
      const rel = { bug: this.g[0], pass: this.contact, flirt: this.target }[this.only]; if (this.only === 'list') this.waiter.wait = 3;
      // dalis svečių raundą pradeda jau eidami (šnipas – su tokia pat tikimybe kaip kiti, kad pradžia jo neišduotų)
      const up = this.only ? [] : r.shuffle(this.g.slice(0, -1)).slice(0, Math.max(3, Math.round((this.g.length - 2) * .27)));
      for (const g of this.only ? [this.spy, ...(rel ? [rel] : []), ...this.g.filter(q => q !== this.spy && q !== rel)] : this.g) {
        if (g === this.waiter) { const p = this.rndPoint(); g.x = p.x; g.z = p.z; continue; } if (up.includes(g)) continue;
        const o = this.freePlaces(g).filter(p => p.t === 'conv' ? g !== rel || p.id !== this.spy.place : (!this.only || g !== this.spy && g !== rel) && r() < .45), p = o.length ? r.pick(o) : r.pick(this.freePlaces(g));
        this.reserve(g, p); const s = p.slots[g.slot]; g.x = s.x; g.z = s.z; g.yaw = s.yaw; g.there = true; g.arr = 0;
        if (r() < .35) this.pour(g, 1 + r.int(3));
        if (g === rel) g.plan = [{ conv: 1, until: 1e9, stay: 1 }]; else if (g !== this.spy || this.aiSpy) this.planAt(g, p, true);
      }
      for (const g of up) {
        let p; for (let i = 0; i < 40; i++) { p = this.rndPoint(); if (!this.g.some(q => q !== g && (q.there || q.path || q === this.waiter) && hyp(q.x - p.x, q.z - p.z) < .8)) break; } g.x = p.x; g.z = p.z;
        for (let i = 0; i < 5; i++) { this.choose(g); const e = g.path && g.path[g.path.length - 1]; if (e && hyp(e.x - g.x, e.z - g.z) > 1.6) break; } g.last = [];
        if (r() < .35) this.pour(g, 1 + r.int(3)); if (g.path && g.path.length) g.yaw = Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z);
      }
    }
    newFake() { const n = k => this.statues.filter(q => q === k).length, L = [0, 1, 2, 3, 4, 5], m = Math.min(...L.map(n)), F = L.filter(k => n(k) === m), r = G.rng((this.num[0] * 100 + this.num[1] * 10 + this.num[2] + 1) * 7919 + Math.floor((this.t || 0) * 30)); return F[r.int(F.length)]; } // klastotės forma šiam raundui: jei įmanoma, tokia, kokios ant stalų nėra
    rndPoint() { for (; ;) { const x = (this.r() - .5) * this.map.w, z = (this.r() - .5) * this.map.d; if (this.nav.free(x, z, .5)) return { x, z }; } }
    ev(k, d = {}) { const e = { i: ++this.evn, t: +this.t.toFixed(2), k, ...d }; this.events.push(e); if (this.events.length > 200) this.events.shift(); return e; }
    places() { return this.map.places; }
    used(p) { const u = new Set(); for (const g of this.g) if (g.place === p.id) u.add(g.slot); else if (g.dead) p.slots.forEach((q, i) => { if (hyp(q.x - g.x, q.z - g.z) < .75) u.add(i); }); return u; } // ant gulinčio niekas nesistoja
    freePlaces(g) { return this.map.places.filter(p => p.id !== g.place && this.used(p).size < p.slots.length - (this.only && g !== this.spy ? 1 : 0)); }
    reserve(g, p, want) {
      const u = this.used(p); let best = -1, bd = 1e9;
      p.slots.forEach((s, i) => { if (u.has(i)) return; const d = i === want ? -1 : hyp(s.x - g.x, s.z - g.z); if (d < bd) { bd = d; best = i; } });
      if (best < 0) return false; g.place = p.id; g.slot = best; g.there = false; return true;
    }
    leave(g) { if (g.hold >= G.HOLD_STATUE) this.putStatue(g); g.place = -1; g.slot = -1; g.there = false; }
    leftOf(a, b) { return (b.x - a.x) * Math.cos(a.yaw) - (b.z - a.z) * Math.sin(a.yaw) > 0; }
    canWatch(p) { return G.isWin(p) && !(this.spec && this.spec[0] === p.id && this.sm.id === 'blind'); } // laikrodis – tik žiūrint pro langą
    secret(a, dur, k, touch = 0) { const s = this.spy; s.touch = touch; s.par = k; this.setAct(s, a, dur * k); }
    // minižaidimas: šnipo judesys prasideda iškart ir kartojasi, kol jis dirba; baigiasi per „do“ (pavyko ar ne) arba „quit“
    begin(id, x) {
      const s = this.spy, o = this.actions().find(a => a.id === id); if (!o || o.test !== 1 || id === 'watch') return false;
      const K = { pass: [A.WHISPER, this.contact], flirt: [A.FLIRT, this.target], bug: [A.BUG, this.g[0]], inspect: [A.LOUPE], print: [A.PRINT], filmget: [A.FILM], filmput: [A.FILM], list: [A.LIST], swap: [A.SWAP], steal: [A.STEAL], poison: [A.POISON], phone: [A.CALL], spec: [this.sm.id === 'signal' ? A.WAVE : A.TAKE] }[id]; if (!K) return false;
      const m = { id, o, t: this.t, who: K[1] || null, v: 0 }; if (id === 'swap') m.v = this.fake;
      if (id !== 'list') { const w = this.waiter; if (this.offer && this.offer.to === s.id) this.endOffer(); if (w.st === 'offer' && !this.offer) { w.act = A.IDLE; w.end = w.busy = this.t; } else if (w.st === 'arrive' && w.to === s.id) { w.path = null; w.st = 'pick'; w.wait = .4; } } // padavėjas netrukdo dirbti
      this.mini = m; this.move = null; if (id === 'bug' || id === 'flirt') this.shift(K[1]); this.secret(K[0], 99, 1, id === 'swap' ? m.v : m.who ? m.who.id : id === 'steal' ? this.idolC() : id === 'filmget' ? 1 : id === 'filmput' ? 2 : 0); if (id === 'spec') this.specAt = this.pl(s).id;
      if (id === 'pass') this.ev('pass', { q: 1 }); this.miniTick(); return true;
    }
    miniTick() {
      const m = this.mini, s = this.spy; if (!m) return; const p = this.pl(s);
      if (m.who) m.who.busy = Math.max(m.who.busy, this.t + .4); // partneris stovi, kol šnipas dirba
      if (p && p.t === 'conv' && m.who && m.who.place === p.id && (m.id === 'pass' || m.id === 'flirt')) { const c = this.conv[p.id]; if (m.id === 'pass') c.sp = s.id; c.next = this.t + .4; }
      if (m.id === 'list') { if (!this.offer) { this.quit(); return; } this.offer.until = Math.max(this.offer.until, this.t + 1); this.waiter.end = this.waiter.busy = Math.max(this.waiter.busy, this.t + .5); }
      if (m.ai) { if (this.t >= m.ai) this.do(m.id, m.q); } else if (this.t - m.t > (this.only || this.slow ? 70 : G.MINI_MAX + 2)) this.do(m.id, 0);
    }
    quit() { const s = this.spy; if (!this.mini) return false; this.mini = null; s.act = A.IDLE; s.end = this.t; s.busy = this.t + .3; this.missCd = this.t + 1.2; return true; }
    setAct(g, a, dur) { if (g.rh && ![A.BUG, A.FLIRT, A.WHISPER, A.LAUGH].includes(a)) g.rh = 0; g.act = a; g.an = (g.an + 1) % 10; g.end = this.t + dur; g.busy = this.t + dur; }
    go(g, x, z) { g.path = this.nav.path(g.x, g.z, x, z); g.stuck = 0; }
    walkTo(g, p, want) { if (g.place >= 0) this.leave(g); if (!this.reserve(g, p, want)) return false; const s = p.slots[g.slot]; this.go(g, s.x, s.z); return true; }
    pl(g) { return g.there ? this.map.places[g.place] : null; }
    // Atidėti veiksmai yra duomenys, ne funkcijos: taip vykstantį raundą galima perkelti kitam kompiuteriui
    run(g, o) {
      switch (o[0]) {
        case 'put': this.putStatue(g); break; case 'pick': g.st = o[1]; g.hold = G.HOLD_STATUE + this.statues[o[1]]; break; case 'hold': g.hold = o[1]; break; case 'drink': this.pour(g); break; case 'film': g.film = o[1]; if (o[1]) this.setAct(g, A.POCKET, .8); break; // iškart į kišenę
        case 'list': this.pour(g); this.endOffer(); break; case 'swap': this.statues[o[1]] = o[2]; g.hold = G.HOLD_STATUE + o[2]; break; case 'goto': this.goto(o[1], o[2] === null ? undefined : o[2]); break; case 'point': this.gotoPoint(o[1], o[2]); break;
      }
    }
    // šnipą vidury raundo perima kompiuteris (lv 1–3) arba žmogus (0)
    setAi(lv) { const s = this.spy; this.quit(); this.steer(null); this.move = null; this.cut(); s.plan = []; this.aiSpy = lv; this.nextAi = this.t + 5; }
    dump(full) { // full – be apvalinimo (testams)
      const o = {}; for (const k of Object.keys(this)) if (!FIXED.has(k)) o[k] = this[k]; o.events = this.events.slice(-8); o.mini = this.mini ? { ...this.mini, who: this.mini.who ? this.mini.who.id : -1 } : null; o.g = this.g.map(({ L, id, ...q }) => q);
      return { seed: this.seed, cfg: this.cfg, r: this.r.state(), s: [this.spy.id, this.contact.id, this.target.id], o: JSON.parse(JSON.stringify(o, (k, v) => !full && typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v)) };
    }
    static load(d) {
      const s = new Sim(d.seed, d.cfg), { g, mini, ...o } = d.o; s.r.state(d.r); s.g.forEach((q, i) => { const { L, id } = q; for (const k of Object.keys(q)) delete q[k]; Object.assign(q, { id, L }, g[i]); const w = q.path && q.path[0]; if (w && q.bn && w.x === q.bn.x && w.z === q.bn.z) q.bn = w; });
      Object.assign(s, o); [s.spy, s.contact, s.target] = d.s.map(i => s.g[i]); s.mini = mini ? { ...mini, who: s.g[mini.who] || null } : null; return s;
    }
    putStatue(g) { g.hold = 0; g.st = -1; }
    // Šnipo veiksmų pabaigos: daiktas rankoje pasikeičia judesiui pasibaigus, lygiai kaip botų
    later(fn) { this.after = [{ fired: 1, fn }]; }
    cut() { this.after = this.after[0] && this.after[0].fired ? [this.after[0]] : []; }
    runAfter(dt) {
      const s = this.spy; while (this.after.length && this.t >= s.busy) { const q = this.after[0]; if (q.w > 0) { q.w -= dt; return; } if (q.a && !q.fired) { this.setAct(s, q.a, q.d); q.fired = 1; return; } this.after.shift(); if (q.fn) this.run(s, q.fn); }
    }
    // Prieš išeidamas šnipas pabaigia judesį ir padeda statulėlę; true – veiksmas atidėtas
    settle(fn) {
      const s = this.spy; if (this.aiSpy) return false; this.cut();
      if (!this.after.length && s.hold >= G.HOLD_STATUE) { this.setAct(s, A.REACH, .8); this.later(['put']); }
      if (!this.after.length) return false; if (fn) this.after.push({ fn }); return true;
    }

    // ---------- botų planai ----------
    planAt(g, p, init) {
      const r = this.r, q = g.plan = []; const R_ = (a, b) => r.range(a, b);
      const w = s => q.push({ w: s }), act = (a, d, fn) => q.push({ a, d, fn });
      if (p.t === 'conv') q.push({ conv: 1, until: this.t + (init ? R_(2, 30) : R_(14, 42)) });
      if (p.t === 'statue') {
        w(R_(.5, 2)); const n = 1 + (r() < .3);
        for (let k = 0; k < n; k++) { act(A.REACH, .8, ['pick', p.s0 + g.slot]); w(R_(2, 5)); if (r() < .3) { act(A.INSPECT, 1.5); w(R_(1, 3)); } if (g.spy) q.push({ ai: 1 }); act(A.REACH, .8, ['put']); w(R_(1, 3)); }
        if (r() < .25) q.push({ next: 1 });
      }
      if (p.t === 'shelf') {
        w(R_(.5, 1.5)); if (g.spy && !g.hold && this.m.steal && !this.m.steal.done) q.push({ ai: 1 });
        if (g.hold) { w(R_(1, 5)); if (g.spy) q.push({ ai: 1 }); q.push({ a: A.REACH, d: .9, fn: ['hold', 0], need: 1 }); w(R_(.5, 3)); }
        else { act(A.REACH, .9, ['hold', G.HOLD_BOOK + p.sh]); w(R_(5, 11)); if (g.spy) q.push({ ai: 1 }); if (r() < .5 || g.spy && this.m.film && !this.m.film.done) q.push({ a: A.REACH, d: .9, fn: ['hold', 0], need: 1 }); w(R_(1, 3)); }
      }
      if (p.t === 'bar') { w(R_(.6, 2)); if (!this.busyL(g)) { act(A.ORDER, 1.3); w(1.2); act(A.TRAY, .8, ['drink']); } if (g.spy) { w(1); q.push({ ai: 1 }); } w(R_(4, 14)); }
      // kazino automatais žaidžia visi: judesys toks pat kaip šnipo, tik paveiksliukai nepasikeičia
      if (p.skin === 'slots' && G.isSpec(this.map, p)) { w(R_(1, 4)); for (let n = 1 + r.int(3); n > 0; n--) { q.push({ a: A.TAKE, d: .1, fn: ['pull'] }); w(R_(1.5, 5)); if (g.spy) q.push({ ai: 1 }); } w(R_(1, 4)); }
      else if (p.t === 'window' || p.t === 'painting' || p.t === 'piano') { w(R_(3, 8)); if (g.spy) q.push({ ai: 1 }); if (G.isSpec(this.map, p) && r() < .3) act(A.SPEC, 1.3); w(R_(4, 10)); }
    }
    choose(g) {
      const r = this.r, opts = this.freePlaces(g).filter(p => !g.last.includes(p.id) || p.t === 'conv');
      const W = { conv: 3.4, statue: 2, shelf: 1.7, bar: 1.2, window: 1, painting: 1, piano: .8 };
      let sum = 0; const ws = opts.map(p => {
        let w = W[p.t]; const n = this.used(p).size;
        if (p.t === 'conv') w *= n === 0 ? .35 : n === 1 ? 1.7 : 1.1;
        if (p.t === 'statue' && g.hold) w = 0; if (p.t === 'bar' && g.drink && g.drink < 4) w *= .2;
        if (g.hold && p.t === 'shelf') w *= 3.5; if (g.id === 0) w *= p.t === 'conv' ? 1.8 : .35;
        if (g.spy && this.aiSpy) w = this.aiWeight(p, w);
        if (p.skin === 'slots') w *= 2.4; w /= 1 + hyp(p.x - g.x, p.z - g.z) * .06; sum += w; return w;
      });
      if (!opts.length || sum <= 0) { const p = this.rndPoint(); this.leave(g); this.go(g, p.x, p.z); g.plan = [{ w: 2 }]; return; }
      let k = r() * sum, i = 0; while (i < ws.length - 1 && (k -= ws[i]) > 0) i++;
      const from = g.place; if (from >= 0) { g.last.push(from); if (g.last.length > 2) g.last.shift(); }
      this.walkTo(g, opts[i]);
    }
    // Stebėtojo svečias: parenka žaidimas (niekada ne šnipas, ryšininkas ar simpatija), po kiekvieno veiksmo – pauzė.
    // Kol stebėtojas nieko neliepia, svečias elgiasi pats, todėl iš šalies nuo kitų nesiskiria.
    crewOf(who) {
      const C = this.crew = this.crew || {}; if (C[who]) return C[who]; const u = new Set(Object.values(C).map(c => c.g)), L = this.g.filter(g => !g.staff && g.id && !g.spy && g !== this.contact && g !== this.target && !g.dead && !u.has(g.id));
      return L.length ? C[who] = { g: L[Math.floor(Math.random() * L.length)].id, t: 0 } : null;
    }
    crewSwap(who) { const c = this.crew && this.crew[who]; if (!c || this.over || this.t < c.t) return; this.g[c.g].ord = null; const was = c.g; delete this.crew[who]; for (let i = 0; i < 6; i++) { const n = this.crewOf(who); if (!n || n.g !== was) break; delete this.crew[who]; } if (this.crew[who]) this.crew[who].t = +(this.t + G.CREW_WAIT).toFixed(1); }
    order(who, k, x, z) {
      const c = this.crew && this.crew[who]; if (!c || this.over || this.t < c.t || !G.ORDERS[k] && k !== 'pt' || k === 'pt' && !(Number.isFinite(x) && Number.isFinite(z))) return false; const g = this.g[c.g], X = this.map.w / 2 - .3, Z = this.map.d / 2 - .3;
      if (k === 'bar' && g.drink || k === 'statue' && g.hold && g.hold < G.HOLD_STATUE) return false; if (k === 'pt') { x = clamp(x, -X, X); z = clamp(z, -Z, Z); if (!this.nav.free(x, z, .3)) return false; }
      c.t = +(this.t + G.CREW_WAIT).toFixed(1); g.ord = { k, x, z, z1: this.t + 12 }; return true;
    }
    obey(g) {
      const o = g.ord, s = g.plan[0]; if (this.t > o.z1) { g.ord = null; return false; } if (this.t < g.busy || g === this.waiterTarget() || this.mini && this.mini.who === g || s && s.fired) return false;
      const go = fn => { if (g.place >= 0) { g.last.push(g.place); if (g.last.length > 2) g.last.shift(); } g.ord = null; g.plan = []; g.alone = 0; g.path = null; fn(); return true; };
      if (o.k === 'pt') return go(() => { this.leave(g); this.go(g, o.x, o.z); g.plan = [{ w: 5 }]; });
      const t = G.ORDERS[o.k].t, L = this.freePlaces(g).filter(p => t.includes(p.t)).sort((p, q) => hyp(p.x - g.x, p.z - g.z) - hyp(q.x - g.x, q.z - g.z)); if (o.k === 'conv') L.sort((p, q) => (this.used(q).size > 0) - (this.used(p).size > 0));
      return L.length > 0 && go(() => this.walkTo(g, L[0]));
    }
    brain(g, dt) {
      if (g.ord && this.obey(g)) return;
      if (g.path || this.t < g.busy || g === this.spy && this.after.length) return; const s = g.plan[0];
      if (!s) { this.choose(g); return; }
      if (s.fired) { s.fn && this.run(g, s.fn); g.plan.shift(); return; }
      if (s.conv) {
        const p = this.pl(g), n = p ? this.present(p).length : 0;
        if (n < 2) g.alone = (g.alone || 0) + dt; else g.alone = 0;
        if (this.awaited(g)) { g.alone = 0; if (s.until < this.t + 3) s.until = this.t + this.r.range(5, 13); this.idleBits(g, dt); return; }
        if (this.t > s.until && g !== this.waiterTarget() || g.alone > 11 && !s.stay) { g.alone = 0; g.plan.shift(); return; }
        if (g.spy && this.aiSpy) this.aiTry(g); this.idleBits(g, dt); return;
      }
      if (s.next) { g.plan.shift(); const p = this.pl(g), u = p && this.used(p), k = p ? [0, 1, 2].filter(i => !u.has(i) && !(g.spy && this.inspected[p.s0 + i])) : []; if (k.length) this.walkTo(g, p, this.r.pick(k)); return; }
      if (s.ai) { if (!(this.aiSpy && this.aiTry(g, true))) g.plan.shift(); return; }
      if (s.need && !g.hold) { g.plan.shift(); return; }
      if (s.a === A.TAKE) { g.plan.shift(); if (!(this.spec && this.spec[3] === g.slot) && !(g.hold && g.drink)) this.pull(g); return; }
      if (s.a) { this.setAct(g, s.a, s.d); s.fired = true; if (!s.fn) g.plan.shift(); return; }
      if (s.w !== undefined) { s.w -= dt; if (g.spy && this.aiSpy) this.aiTry(g); if (s.w <= 0) g.plan.shift(); else this.idleBits(g, dt); }
    }
    pull(g) { const W = G.work(A.TAKE, this.sm.id), h = this.r.range(2, 8), k = this.r() < .5 ? .6 : .8; this.setAct(g, A.TAKE, h + (W[0] - W[2]) * k); g.wk = this.t + h; g.par = k; }
    idleBits(g, dt) {
      if (this.t < g.busy || g === this.waiterTarget()) return; const r = this.r;
      if (g.drink && g.drink < 4 && r() < dt / 13) { this.sip(g); return; }
      if (g.hold && g.hold < 20 && !this.busyL(g) && r() < dt / (this.pl(g) && this.pl(g).t === 'shelf' ? 1.6 : 6)) { this.setAct(g, A.READ, 1.15); return; } // knygas varto visi
      if (g.drink && !g.hold && !g.rh && r() < dt / 40) { g.rh = 1; g.rht = this.t + r.range(3, 9); } // taurę į kitą ranką perima ir paprasti svečiai
      if (r() < dt / 9 && g.hold < 20 && this.canWatch(this.pl(g))) { this.setAct(g, A.WATCH, 1.7); return; }
      const p = this.pl(g); if (p && p.t === 'conv' && g.drink === 1 && g !== this.spy && !this.gv && r() < dt / 70) { const n = this.present(p).find(o => o !== g && o.id && o !== this.spy && !o.staff && !o.drink && this.t >= o.busy && o !== this.waiterTarget() && !(this.mini && this.mini.who === o) && this.beside(g, o)); if (n) { this.give(g, n, 0); return; } } // taurę perduoda ir paprasti svečiai
      if (p && p.t === 'conv' && !g.hold) { if (r() < dt / 30) this.setAct(g, A.LAUGH, 1.6); else if (r() < dt / 75) this.setAct(g, A.PAT, 1.1); }
    }
    // taurės perdavimas: [kas, kam, kada, ar su nuodais, etapas]. Gavęs svečias iškart atsigeria, apnuodytas po 5 s susmunka
    give(a, b, tox) { this.gv = [a.id, b.id, +this.t.toFixed(3), tox, 0]; this.setAct(a, A.GIVE, 1.2); this.setAct(b, A.TRAY, .9); b.busy = this.t + 1.1; }
    giveTick() {
      const v = this.gv; if (!v) return; const a = this.g[v[0]], b = this.g[v[1]], t = this.t - v[2];
      if (v[4] === 0 && t >= .6) { b.dk = a.dk; a.drink = 0; b.drink = 1; v[4] = 1; } else if (v[4] === 1 && t >= 1) { this.setAct(b, A.SIP, 1.7); b.drink = 2; if (v[3]) v[4] = 2; else this.gv = null; } else if (v[4] === 2 && t >= 6) { this.gv = null; this.poisoner = a.id; this.fall(b); }
    }
    fall(g) {
      if (this.offer && this.offer.to === g.id) this.endOffer(); this.leave(g); g.path = null; g.ord = null; g.plan = []; g.hold = 0; g.drink = 0; g.dead = 1; g.act = A.DEAD; g.an = (g.an + 1) % 10; g.end = g.busy = 1e9; this.ev('dead', { g: g.id });
      for (const o of this.g) if (o !== g && !o.dead && !o.staff && !o.path && this.t >= o.busy && !(this.mini && (o === this.spy || o === this.mini.who)) && hyp(o.x - g.x, o.z - g.z) < 2.4) this.setAct(o, A.PANIC, 1.3); // greta stovintys krūpteli
    }
    victim() { // kam galima paduoti apnuodytą taurę: netinka tie, kurių reikia kitoms užduotims, ir stebėtojų valdomi svečiai
      const s = this.spy, no = Object.values(this.crew || {}).map(c => c.g), U = k => this.m[k] && !this.m[k].done; let b = null, bd = 9;
      for (const g of this.g) { if (g === s || !g.id || g.staff || g.dead || g.path || this.t < g.busy && g.act !== A.WHISPER && g.act !== A.READ || g === this.waiterTarget() || g === this.contact && U('pass') || g === this.target && U('flirt') || no.includes(g.id) || !this.near(s, g)) continue; const d = hyp(g.x - s.x, g.z - s.z); if (d < bd) { bd = d; b = g; } } return b;
    }
    sip(g) { if (g === this.spy && this.tox) return; this.setAct(g, A.SIP, 1.7); g.drink++; } // po trečio gurkšnio tuščia taurė dingsta iš rankos (moveAll)
    // ---------- kas stovi greta ir kuri ranka arčiau ----------
    behind(a, b) { return Math.cos(Math.atan2(a.x - b.x, a.z - b.z) - b.yaw) < .68; } // nugarą pasieksi tik iš šono arba iš už nugaros
    beside(a, b) { if (a.place !== b.place || !a.there || !b.there) return false; const n = this.map.places[a.place].slots.length, d = Math.abs(a.slot - b.slot); return d === 1 || d === n - 1; }
    // užduočiai pakanka stovėti šalia bet kur salėje; pokalbio rate greta – gretimos vietos
    near(a, b) { return this.beside(a, b) || !this.aiSpy && !b.path && hyp(a.x - b.x, a.z - b.z) < 1.2; }
    // kur atsistoti šalia žmogaus: laisva greta esanti pokalbio vieta [vieta, lizdas, jau tame pačiame pokalbyje] arba laisvas grindų taškas [x, z]
    wayTo(w, back) {
      const s = this.spy, p = this.pl(w), same = p && s.there && s.place === p.id; if (p && p.t === 'conv' && (same || !this.aiSpy && hyp(w.x - s.x, w.z - s.z) < 4.5)) { const i = this.sideSlot(p, w); if (i >= 0) return [p.id, i, same]; }
      if (this.aiSpy || w.path || hyp(w.x - s.x, w.z - s.z) > 4.5) return null; let b = null, bd = 1e9;
      for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * Math.PI, q = { x: w.x + Math.sin(a) * .84, z: w.z + Math.cos(a) * .84 }; if (!this.nav.free(q.x, q.z) || back && !this.behind(q, w) || this.g.some(g => g !== s && g !== w && hyp(g.x - q.x, g.z - q.z) < .5)) continue; const d = hyp(q.x - s.x, q.z - s.z); if (d < bd) { bd = d; b = q; } }
      return b && { 0: b.x, 1: b.z, 2: false, pt: 1 };
    }
    approach(w, back) { const k = this.wayTo(w, back), s = this.spy; if (!k) return; if (!k.pt) { this.goto(k[0], k[1]); return; } if (this.settle(['point', k[0], k[1]])) return; this.leave(s); this.go(s, k[0], k[1]); }
    handTo(a, b) { return this.leftOf(a, b) ? a.hold ? this.busyL(a) : 0 : a.hold ? 3 : 0; } // jei kliudo tik taurė, ji perimama į kitą ranką
    shift(w) { const s = this.spy; if (w && s.drink && !s.hold && (s.there && s.place === w.place || w === this.g[0]) && this.leftOf(s, w)) { s.rh = 1; s.rht = this.t; } }
    busyL(g) { return g.drink ? 2 : 0; } // kuo užimta kairė ranka
    sideSlot(p, who) { const u = this.used(p), n = p.slots.length, f = [1, n - 1].map(d => (who.slot + d) % n).filter(i => !u.has(i)); return f.length ? f[0] : -1; }
    waiterTarget() { return this.offer ? this.g[this.offer.to] : null; }
    present(p) { return this.g.filter(g => g.place === p.id && g.there); }

    convs(dt) {
      for (const p of this.map.places) {
        if (p.t !== 'conv') continue; const c = this.conv[p.id], mem = this.present(p);
        if (mem.length < 2) { c.sp = -1; for (const g of mem) g.look = -1; continue; }
        const sp = this.g[c.sp];
        if (this.t > c.next || !sp || sp.place !== p.id || !sp.there) {
          const o = mem.filter(g => g.id !== c.sp && this.t >= g.busy); if (!o.length) continue;
          const n = this.r.pick(o); c.sp = n.id; const d = this.r.range(2.6, 6.5); c.next = this.t + d + .3; n.act = A.TALK; n.an = (n.an + 1) % 10; n.end = this.t + d;
        }
        const s = this.g[c.sp]; for (const g of mem) g.look = g === s ? mem.find(q => q !== s).id : s.id;
      }
    }

    // ---------- padavėjas ----------
    get handsFull() { return !!this.mini && this.mini.id !== 'list' || this.t < this.spy.busy; } // šnipas dirba: padavėjas prie jo neina
    waiterTick(dt) {
      const w = this.waiter; if (w.path) return;
      if (w.wait > 0) { w.wait -= dt; return; }
      if (w.st === 'pick') {
        const o = this.g.filter(g => g !== w && g.there && !g.path && g.hold < 20 && !(g === this.spy && this.handsFull) && this.t - g.lastOffer > (this.wish === 'list' && g === this.spy ? 5 : 28)); if (!o.length) { w.wait = 2; return; }
        o.sort((a, b) => a.lastOffer - b.lastOffer); const due = this.m.list && !this.m.list.done && o.includes(this.spy) && this.t - Math.max(0, this.spy.lastOffer) > this.cfg.time * .25; const g = (due && this.r() < .6 || this.wish === 'list' && o.includes(this.spy)) ? this.spy : this.r.pick(o.slice(0, 5)); let best = null, bd = 1e9;
        for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI, x = g.x + Math.sin(a) * .85, z = g.z + Math.cos(a) * .85; if (!this.nav.free(x, z)) continue; if (this.g.some(q => q !== g && q !== w && hyp(q.x - x, q.z - z) < .5)) continue; const front = Math.abs(angd(g.yaw, Math.atan2(x - g.x, z - g.z))); const d = hyp(x - w.x, z - w.z) * .2 + (front > 2.4 ? 2 : front); if (d < bd) { bd = d; best = { x, z }; } }
        if (!best) { w.wait = 1; return; } w.to = g.id; this.go(w, best.x, best.z); w.st = 'arrive'; return;
      }
      if (w.st === 'arrive') {
        const g = this.g[w.to]; if (!g.there || g.path || g === this.spy && this.handsFull || hyp(g.x - w.x, g.z - w.z) > 1.4) { w.st = 'pick'; w.wait = .5; return; }
        this.offer = { to: g.id, until: this.t + this.r.range(4.6, 5.5), dec: this.t + [this.r.range(.9, 2.2), this.r.range(2.2, 4.8), 99][this.r() < .62 ? 0 : this.r() < .7 ? 1 : 2] }; g.lastOffer = this.t; w.look = g.id; this.setAct(w, A.OFFER, 5.5); w.st = 'offer'; return;
      }
      if (w.st === 'offer') {
        const g = this.waiterTarget(); if (!g) { w.st = 'pick'; w.wait = this.r.range(1.5, 4); w.look = -1; return; }
        if (!g.there || g.path) { this.endOffer(); return; }
        if (this.t > this.offer.until) { this.setAct(g, A.REFUSE, .9); this.endOffer(); return; }
        if (g.spy && (!this.aiSpy || this.after.length)) return;
        if (this.t > this.offer.dec && this.t >= g.busy) {
          if (g.spy && this.m.list && !this.m.list.done && this.t > this.missCd && this.r() < .8) { this.aiDo('list'); return; }
          if (!this.busyL(g) && this.r() < .65) this.take(g); else { this.setAct(g, A.REFUSE, .9); this.endOffer(); }
        }
      }
    }
    take(g) { this.setAct(g, A.TRAY, .9); this.pour(g); this.endOffer(); }
    pour(g, n = 1) { g.drink = n; g.dk = this.r.int(6); } // gėrimo rūšis atsitiktinė ir nieko nereiškia
    endOffer() { this.offer = null; this.waiter.end = this.t + .5; this.waiter.wait = 1; }

    // ---------- judėjimas ----------
    moveAll(dt) {
      for (const g of this.g) {
        if (g.act !== A.IDLE && this.t >= g.end && g.act !== A.DEAD) g.act = A.IDLE;
        if (g.drink > 3 && g.act !== A.SIP) g.drink = 0; if (g.rh && (!g.drink || this.t > g.rht && this.t >= g.busy && !(this.mini && g === this.spy))) g.rh = 0;
        if (g.path) {
          if (this.t < g.busy) { if (g.act === A.BUG) this.face(g, this.g[0], dt); continue; }
          const p = g.path[0], dx = p.x - g.x, dz = p.z - g.z, d = hyp(dx, dz), last = g.path.length === 1;
          if (d < (last ? .06 : .25)) {
            g.path.shift();
            if (!g.path.length) { g.path = null; g.act = A.IDLE; if (last) { g.x = g.place >= 0 ? p.x : g.x; g.z = g.place >= 0 ? p.z : g.z; } if (g.place >= 0) { g.there = true; g.arr = this.t; if (!g.spy || this.aiSpy) this.planAt(g, this.map.places[g.place]); } }
            continue;
          }
          let vx = dx / d, vz = dz / d; if (g.bn !== p || d < g.bd - .02) { g.bn = p; g.bd = d; g.stuck = 0; } else g.stuck += dt;
          const ghost = g.stuck > 2.5;
          if (d > .5 && g.stuck < 1.2) for (const o of this.g) { if (o === g) continue; const ox = o.x - g.x, oz = o.z - g.z, od = hyp(ox, oz); if (od < .85 && od > .01 && (ox * vx + oz * vz) / od > .3) { const side = (vx * oz - vz * ox) > 0 ? 1 : -1, k = (.85 - od) * 1.8; const nx = vx + side * vz * k, nz = vz - side * vx * k, n = hyp(nx, nz); vx = nx / n; vz = nz / n; } }
          this.step(g, vx, vz, dt, d, ghost);
        } else if (g === this.spy && this.move && this.t >= g.busy && !this.settle()) {
          if (g.place >= 0) this.leave(g); this.step(g, this.move.x, this.move.z, dt, 9);
        } else {
          let ty = null;
          if (this.offer && this.offer.to === g.id) ty = Math.atan2(this.waiter.x - g.x, this.waiter.z - g.z) * .5 + g.yaw * .5, ty = g.yaw + angd(g.yaw, Math.atan2(this.waiter.x - g.x, this.waiter.z - g.z)) * .4;
          else if (g.there) ty = this.map.places[g.place].slots[g.slot].yaw;
          if (g.act === A.POISON && g.there && Math.cos(this.map.places[g.place].slots[g.slot].yaw) < -.5) ty = Math.PI - 1; // nuodus lašina pasisukę šonu: iš lauko matosi buteliukas
          if (g.hold && g.hold < 20 && g.there && this.map.places[g.place].t === 'shelf' && g.act !== A.REACH) { const q = this.map.places[g.place].slots[g.slot], sx = Math.sin(q.yaw), sd = Math.abs(sx) > .5 ? Math.sign(sx) : g.slot ? 1 : -1; ty = Math.atan2(sd * .9, -.44); } // skaito pasisukę šonu: iš lauko matosi puslapiai
          if (this.gv && this.t - this.gv[2] < 1.1 && this.gv.indexOf(g.id) >= 0 && this.gv.indexOf(g.id) < 2) { const o = this.g[this.gv[g.id === this.gv[0] ? 1 : 0]]; ty = Math.atan2(o.x - g.x, o.z - g.z); }
          if (g === this.waiter && this.offer) { const o = this.g[this.offer.to]; ty = Math.atan2(o.x - g.x, o.z - g.z); }
          if (g.act === A.BUG && !g.there) this.face(g, this.g[0], dt);
          if (g === this.spy && (g.act === A.WHISPER || g.act === A.FLIRT)) { const w = g.act === A.FLIRT ? this.target : this.contact; if (g.place !== w.place || !g.there) ty = Math.atan2(w.x - g.x, w.z - g.z) + (g.drink ? .6 : -.6); } // šalia rato: pasisuka laisva ranka
          if (ty !== null) g.yaw += clamp(angd(g.yaw, ty), -4.2 * dt, 4.2 * dt);
        }
      }
    }
    face(g, o, dt) { g.yaw += clamp(angd(g.yaw, Math.atan2(o.x - g.x, o.z - g.z)), -4 * dt, 4 * dt); }
    step(g, vx, vz, dt, maxd, ghost) {
      const ty = Math.atan2(vx, vz), a = angd(g.yaw, ty); g.yaw += clamp(a, -5.5 * dt, 5.5 * dt);
      const v = Math.min(g.spd * dt * (Math.abs(a) > 1.2 ? .35 : 1), maxd), nx = g.x + vx * v, nz = g.z + vz * v, wasFree = this.nav.free(g.x, g.z, .2);
      if (ghost || !wasFree || this.nav.free(nx, nz, .2)) { g.x = nx; g.z = nz; } else if (this.nav.free(nx, g.z, .2)) g.x = nx; else if (this.nav.free(g.x, nz, .2)) g.z = nz;
      if (g.act !== A.WALK) { g.act = A.WALK; g.an = (g.an + 1) % 10; } g.end = this.t + .15; g.look = -1;
    }

    // ---------- šnipo veiksmai ----------
    actions() {
      const s = this.spy, out = [], add = (id, n, m, test) => out.push({ id, n, m, test });
      if (this.over || this.t < s.busy || this.after.length) return out;
      const p = this.pl(s), M = id => this.m[id] && !this.m[id].done, ready = this.t > this.missCd;
      // viena ranka – vienas daiktas: jei laisvos rankos nėra, veiksmas rodomas užrakintas (2 – trukdo taurė, 3 – knyga)
      const T = (id, m, n, lock = s.hold ? this.busyL(s) : 0) => { if (M(m) && ready) add(id, n, m, lock || 1); };
      if (this.offer && this.offer.to === s.id) { T('list', 'list', 'Nugvelbti svečių sąrašą', this.busyL(s)); if (!this.busyL(s)) add('take', 'Paimti gėrimą'); add('refuse', 'Atsisakyti'); }
      const still = !s.path && !this.move, C = this.contact, F = this.target, B = this.g[0], go = (id, m, w, back) => { const k = M(m) && still && this.wayTo(w, back); if (k) add(id, (k[2] ? 'Atsistoti šalia' : 'Prieiti') + (w === B ? ' ambasadoriaus' : ': ' + w.L.n).replace(' ambasadoriaus', k[2] ? ' ambasadoriaus' : ' prie ambasadoriaus'), m); };
      if (still) {
        if (this.near(s, C)) T('pass', 'pass', 'Pašnibždėti slaptažodį', 0); else go('closep', 'pass', C);
        if (this.t > this.flirtCd) { if (this.near(s, F)) T('flirt', 'flirt', 'Sužavėti: ' + F.L.n, s.there && s.place === F.place ? this.handTo(s, F) : s.drink && s.hold ? 2 : 0); else go('closer', 'flirt', F); }
      }
      if (hyp(B.x - s.x, B.z - s.z) < 1.1 && s.hold < 20 && this.behind(s, B)) T('bug', 'bug', 'Prisegti blakę', this.handTo(s, B)); else if (s.hold < 20) go('closea', 'bug', B, true);
      if (p && p.t === 'statue') {
        const st = p.s0 + s.slot;
        if (!s.hold) add('pick', 'Paimti statulėlę');
        else if (s.hold >= 20) { if (!this.inspected[st]) T('inspect', 'inspect', 'Apžiūrėti pro lupą'); T('swap', 'swap', 'Sukeisti su klastote', s.drink ? this.busyL(s) : s.hold - G.HOLD_STATUE === this.fake ? 5 : 0); T('print', 'print', 'Nupudruoti atspaudus'); add('look', 'Pavartyti'); add('put', 'Padėti atgal'); }
      }
      if (s.hold && s.hold < 20 && !s.path && !this.move && this.film < 0) T('filmget', 'film', 'Išimti mikrofilmą');
      if (s.film && s.hold && s.hold < 20 && s.hold - 1 !== this.film && !s.path && !this.move) T('filmput', 'film', 'Įdėti mikrofilmą į knygą');
      if (p && p.t === 'shelf') {
        if (!s.hold) { T('steal', 'steal', 'Pavogti statulėlę'); add('book', 'Paimti knygą'); }
        else add('bookput', 'Grąžinti knygą');
      }
      if (s.hold && s.hold < 20 && !this.busyL(s) && !s.path && !this.move) { add('read', 'Versti puslapį');
      }
      if (p && this.sm && G.isSpec(this.map, p) && s.hold < 20) T('spec', this.sm.id, this.sm.act);
      if (p && p.t === 'bar' && !this.busyL(s)) add('order', 'Užsisakyti gėrimą');
      if (p && p.t === 'bar' && s.drink && s.drink < 4 && !this.tox) T('poison', 'poison', 'Įlašinti nuodų');
      if (p && p.t === 'bar' && s.hold < 20 && !this.tox) { if (s.slot === 1 || s.slot === 2) T('phone', 'phone', 'Paskambinti'); else if (M('phone') && !this.move && (this.used(p).size < 4 && [1, 2].some(i => !this.used(p).has(i)) || this.yielders(p, [1, 2]).length)) add('closeph', 'Prieiti prie telefono', 'phone'); }
      if (this.tox && s.drink && !this.gv) { const w = this.victim(); if (w) add('give', 'Paduoti gėrimą: ' + w.L.n, 'poison'); }
      if (s.drink && s.drink < 4 && !this.tox) add('sip', `Gurkštelėti (liko ${4 - s.drink})`);
      if (p && p.t === 'conv') add('laugh', 'Nusijuokti');
      if (this.cd === null && s.hold < 20 && !s.path && !this.move && this.canWatch(p)) this.t > this.watchCd ? add('watch', 'Laikrodis (+laiko)', null, s.hold && this.busyL(s) || 1) : add('watch', 'Laikrodis', null, s.hold && this.busyL(s) || 0); // žiūrėti galima kiek norima; laiko prideda ne dažniau kaip kas 30 s
      if (this.canCall) add('call', 'Iškviesti užstojimą', null, this.pass || this.passNext() && this.coverAt(this.passN, this.passI + 1) - this.t < 12 ? 4 : 0); // kartą per raundą; 4 – užstojimas jau čia arba tuoj bus
      return out;
    }
    // q: 2 puikiai, 1 gerai, 0 nepavyko
    do(id, q = 1) {
      const s = this.spy, mi = this.mini; if (mi && mi.id !== id) return false; const o = mi ? mi.o : this.actions().find(a => a.id === id); if (!o || o.test > 1) return false; this.mini = null;
      // po minižaidimo judesys tęsiamas nuo darbo pabaigos, be jo – parodomas visas
      const act = (a, k, touch = 0, wk = 1) => { const W = G.work(a, this.sm && this.sm.id); if (!mi) { if (wk) this.secret(a, W[0], k, touch); else this.setAct(s, a, W[0]); return this.t; } s.par = wk ? k : 1; s.end = s.busy = this.t + (W[0] - W[2]) * (wk ? k : 1); return this.t - W[2] * k; };
      if (o.test && q === 0) {
        this.setAct(s, A.FUMBLE, 1.3); this.missCd = this.t + (this.only ? 2 : 6); if (id === 'watch') this.watchCd = this.t + 10;
        this.ev('fumble', { m: o.m || 'watch' }); this.log.push([+this.t.toFixed(1), o.m || 'watch', 0]); if (id === 'list') this.endOffer(); return true;
      }
      const WK = mi && G.work({ pass: A.WHISPER, bug: A.BUG, inspect: A.LOUPE, swap: A.SWAP, print: A.PRINT, list: A.LIST, filmget: A.FILM, filmput: A.FILM, steal: A.STEAL, poison: A.POISON, phone: A.CALL, spec: this.sm.id === 'signal' ? A.WAVE : A.TAKE }[id], this.sm.id), k = mi ? WK ? Math.min(q === 2 ? .6 : .8, (id === 'filmget' ? .35 : q === 2 ? 1 : 1.4) / (WK[0] - WK[2])) : .8 : q === 2 ? G.FAST : 1, p = this.pl(s); // po minižaidimo judesys baigiamas ne ilgiau kaip per sekundę
      const prog = (m, v) => { const x = this.m[m]; x.p = Math.min(1, x.p + v); this.log.push([+this.t.toFixed(1), m, q]); this.missCd = this.t + 2.5; if (x.p >= .999) { x.done = true; x.t = this.t; this.ev('mission', { m }); this.checkDone(); } };
      switch (id) {
        case 'list': { const t0 = act(A.LIST, k); this.listT = t0 + .45 * k; } this.list = 0; this.offer.until = this.t + 9; this.waiter.end = this.waiter.busy = s.end + .2; this.later(['list']); prog('list', 1); break;
        case 'take': this.take(s); break;
        case 'refuse': this.setAct(s, A.REFUSE, .9); this.endOffer(); break;
        case 'pass': act(A.WHISPER, k, this.contact.id); { const w = this.contact, c = p && this.conv[p.id]; if (c && w.place === p.id) { c.sp = s.id; c.next = s.end + .1; } w.busy = Math.max(w.busy, s.end + .1); } if (!mi) this.ev('pass', { q }); prog('pass', 1); break;
        case 'closer': this.approach(this.target); break;
        case 'closep': this.approach(this.contact); break;
        case 'closea': this.approach(this.g[0], true); break;
        case 'flirt': act(A.FLIRT, 1, this.target.id); this.flirtCd = this.t + (this.only ? 3 : 13); prog('flirt', q === 2 ? .5 : .34); break;
        case 'bug': act(A.BUG, k); this.bugAt = [this.t + (mi ? 0 : .5 * k), this.leftOf(this.g[0], s) ? 1 : -1]; prog('bug', 1); break;
        case 'pick': this.setAct(s, A.REACH, .8); { const st = p.s0 + s.slot; this.later(['pick', st]); } break;
        case 'put': this.setAct(s, A.REACH, .8); this.later(['put']); break;
        case 'look': this.setAct(s, A.INSPECT, 1.5); break;
        case 'inspect': act(A.LOUPE, k); this.inspected[s.st] = 1; prog('inspect', 1); break;
        case 'swap': { const v = this.fake, st = s.st; act(A.SWAP, k, v); this.later(['swap', st, v]); prog('swap', 1); break; }
        case 'print': act(A.PRINT, k); prog('print', 1); break;
        case 'phone': act(A.CALL, k); prog('phone', 1); break;
        case 'closeph': { const f = () => { const u = this.used(p); return [1, 2].find(i => !u.has(i)); }; if (f() === undefined) this.makeRoom(p, [1, 2]); const i = f(); if (i !== undefined) this.goto(p.id, i); break; }
        case 'poison': act(A.POISON, k); this.tox = 1; prog('poison', .5); break;
        case 'give': { const w = this.victim(); if (!w) return false; this.give(s, w, 1); this.tox = 0; prog('poison', .5); break; }
        case 'steal': { const c = this.idolC(), t0 = act(A.STEAL, k, c); this.stolen = [c, +t0.toFixed(2), +k.toFixed(3)]; prog('steal', 1); break; }
        case 'filmget': if (!mi) s.touch = 1; act(A.FILM, k, 1); this.film = s.hold - 1; this.later(['film', 1]); prog('film', .5); break;
        case 'filmput': if (!mi) s.touch = 2; act(A.FILM, k, 2); this.later(['film', 0]); prog('film', .5); break;
        case 'book': this.setAct(s, A.REACH, .9); this.later(['hold', 1 + p.sh]); break;
        case 'read': this.setAct(s, A.READ, 1.15); break;
        case 'bookput': this.setAct(s, A.REACH, .9); this.later(['hold', 0]); break;
        case 'spec': { const t0 = this.sm.id === 'signal' ? act(A.WAVE, k, 0, 0) : act(A.TAKE, k); this.spec = [p.id, +t0.toFixed(2), k, s.slot]; } prog(this.sm.id, 1); break;
        case 'order': this.setAct(s, A.ORDER, 1.3); this.after = [{ w: 1.2 }, { a: A.TRAY, d: .8, fn: ['drink'] }]; break;
        case 'sip': this.sip(s); break;
        case 'call': this.passK = this.passN; this.passN = this.t + 10 - this.coverAt(0, this.passI + 1); break; // vaizdas užstojamas lygiai po 10 s; įprastas trukdis lieka savo laiku
        case 'laugh': this.setAct(s, A.LAUGH, 1.6); break;
        case 'watch': this.setAct(s, A.WATCH, 1.7); if (this.t <= this.watchCd) break; this.watchN++; this.watchCd = this.t + 30; if (this.cd === null) this.left += q === 2 ? 25 : 12; this.ev('time', { v: q === 2 ? 25 : 12 }); break;
      }
      return true;
    }
    idolC() { const s = this.spy; return s.place * 2 + s.slot; }
    checkDone() { if (this.cd === null && this.missions.filter(m => this.m[m].done).length >= this.need) { this.cd = 10; this.ev('countdown'); } }
    // misijos žmogus lieka pokalbyje, kol ten stovi (ar ateina) šnipas, dar nebaigęs jo misijos; paskui išeina ne iškart, kad neišduotų
    awaited(g) { const s = this.spy; return g !== s && s.place >= 0 && s.place === g.place && [['bug', this.g[0]], ['flirt', this.target], ['pass', this.contact]].some(([m, w]) => w === g && this.m[m] && !this.m[m].done); }
    // pilname pokalbyje šnipui vietą užleidžia vienas paprastas svečias
    yielders(p, at) { const s = this.spy, no = [this.contact, this.target, this.waiterTarget(), this.mini && this.mini.who]; return p.t !== 'conv' && !at ? [] : this.g.filter(g => g.place === p.id && (!at || at.includes(g.slot)) && g !== s && g.id && !g.staff && !no.includes(g) && !Object.values(this.crew || {}).some(c => c.g === g.id) && !(this.gv && this.gv.indexOf(g.id) >= 0 && this.gv.indexOf(g.id) < 2)); }
    makeRoom(p, at) {
      const L = this.yielders(p, at), f = L.filter(g => this.t >= g.busy), g = L.length && this.r.pick(f.length ? f : L); if (!g) return false;
      g.ord = null; g.plan = []; g.alone = 0; g.path = null; const o = this.freePlaces(g).filter(q => q.id !== p.id); if (o.length) this.walkTo(g, this.r.pick(o)); else { const q = this.rndPoint(); this.leave(g); this.go(g, q.x, q.z); g.plan = [{ w: 4 }]; } return true;
    }
    goto(pid, slot) { const s = this.spy; if (this.over || this.mini) return false; const p = this.map.places[pid]; if (p.t === 'statue' && s.place === pid && slot === undefined) { const u = this.used(p), f = [1, 2].map(i => (s.slot + i) % p.slots.length).filter(i => !u.has(i)); slot = f.find(i => !this.inspected[p.s0 + i]) ?? f[0]; if (slot === undefined) return false; } // prie to paties stalo – kita statulėlė
      if (p.t === 'bar' && slot === undefined && s.place !== pid && this.m.phone && !this.m.phone.done) { const u = this.used(p); slot = [1, 2].find(i => !u.has(i)); } // arčiau telefono
      if (p.t === 'conv' && slot === undefined && s.place !== pid) for (const [k, w] of [['bug', this.g[0]], ['flirt', this.target], ['pass', this.contact]]) if (this.m[k] && !this.m[k].done && w.place === pid) { const i = this.sideSlot(p, w); if (i >= 0) slot = i; } // prie simpatijos stojama greta
      if (s.place === pid && (slot === undefined || slot === s.slot)) return false; if (this.used(p).size >= p.slots.length && !this.makeRoom(p)) return false; this.move = null; if (this.settle(['goto', pid, slot === undefined ? null : slot])) return true; return this.walkTo(s, p, slot); }
    gotoPoint(x, z) { const s = this.spy; if (this.over || this.mini) return; const n = this.nearSlot(.6, x, z); if (n) { this.goto(n[0], n[1]); return; } if (this.settle(['point', x, z])) return; if (!this.nav.free(x, z)) { const [i, j] = this.nav.cell(x, z); x = this.nav.X(i); z = this.nav.Z(j); } if (s.place >= 0) this.leave(s); this.go(s, x, z); }
    nearSlot(d, x = this.spy.x, z = this.spy.z) { let b = null, bd = d; for (const p of this.map.places) { const u = this.used(p); p.slots.forEach((q, i) => { const k = hyp(q.x - x, q.z - z); if (!u.has(i) && k < bd) { bd = k; b = [p.id, i]; } }); } return b; }
    steer(v) { if (this.mini) { this.move = null; return; } const was = this.move; this.move = v; if (was && !v && !this.spy.path && this.spy.place < 0) { const n = this.nearSlot(.8); if (n) this.goto(n[0], n[1]); } if (v) this.cut(); if (v && this.spy.path) { this.spy.path = null; this.leave(this.spy); } }

    // ---------- kompiuterio valdomas šnipas ----------
    aiWeight(p, w) {
      const U = id => this.m[id] && !this.m[id].done, mem = this.g.filter(g => g.place === p.id); let k = .5;
      if (p.t === 'conv') { if (U('pass') && mem.includes(this.contact)) k = 5; if (U('flirt') && mem.includes(this.target)) k = 5; if (U('bug') && mem.includes(this.g[0])) k = 5; }
      if (p.t === 'statue' && (U('swap') || U('inspect') || U('print'))) k = 3;
      if (p.t === 'shelf' && U('film')) k = this.film < 0 ? 3 : this.film !== p.sh ? 6 : .1;
      if (U('poison')) { if (this.tox) { if (p.t === 'conv') k = Math.max(k, 3); } else if (p.t === 'bar') k = Math.max(k, 5); }
      if (p.t === 'bar' && U('phone')) k = Math.max(k, 4);
      if (p.t === 'shelf' && U('steal')) k = Math.max(k, 3);
      if (this.sm && U(this.sm.id) && G.isSpec(this.map, p)) k = 6;
      return w * k;
    }
    aiTry(g, force) {
      if (this.t < this.nextAi && !(this.blind && this.t > this.missCd && this.r() < .3) && !(force && this.t > this.missCd && this.r() < .75) || this.t < g.busy) return;
      const all = this.actions().filter(a => a.m), o = all.filter(a => !(a.test > 1)); if (!o.length) { if (all.some(a => a.test === 2) && g.drink && g.drink < 4) { this.sip(g); return true; } return; } this.aiDo(this.r.pick(o).id);
    }
    aiDo(id) { const d = this.aiSpy, x = this.r(); const q = x < [0, .22, .4, .65][d] ? 2 : x < [0, .78, .9, .96][d] ? 1 : 0; if (id === 'watch' || !this.begin(id)) this.do(id, q); else { this.mini.q = q; this.mini.ai = this.t + G.MINI_T[id] * (q === 2 ? this.r.range(.65, .85) : this.r.range(.85, 1.35)); } this.nextAi = this.t + this.r.range(5, 15); }

    // ---------- pabaiga ----------
    shoot(id) {
      if (this.over) return; const g = this.g[id]; if (!g || g.dead) return;
      g.path = null; if (g.hold >= 20) this.putStatue(g); g.act = A.DEAD; g.an = (g.an + 1) % 10; g.end = 1e9; g.busy = 1e9;
      this.ev('shot', { g: id }); this.finish(g.spy ? 'sniper' : 'spy', g.spy ? 'shot' : 'innocent', id);
    }
    finish(win, how, id = -1) {
      this.over = { win, how, hit: id, spy: this.spy.id, contact: this.contact.id, target: this.target.id, log: this.log, m: this.missions.map(m => [m, +this.m[m].p.toFixed(2)]), t: +this.t.toFixed(1) };
      this.overT = 0; this.ev('over', { win, how });
      if (how === 'shot' || how === 'innocent') for (const g of this.g) if (g.id !== id && !g.dead) { g.path = null; g.act = A.PANIC; g.an = (g.an + 1) % 10; g.end = 1e9; g.busy = 1e9; }
    }
    tick(dt) {
      this.t += dt; if (this.over) { this.overT += dt; return; }
      this.miniTick(); if (this.over) return;
      if (this.cd !== null) { this.cd -= dt; if (this.cd <= 0) { this.cd = 0; this.finish('spy', 'missions'); return; } }
      else { this.left -= dt; if (this.left <= 0) { this.left = 0; this.finish('sniper', 'time'); return; } }
      this.giveTick(); this.passTick(); this.runAfter(dt); this.convs(dt); this.waiterTick(dt);
      for (const g of this.g) if (!g.staff && (!g.spy || this.aiSpy)) this.brain(g, dt);
      this.moveAll(dt);
    }
    // Kranas ir platforma (PASS_ALT) kaskart grįžta ten, iš kur atvyko. Judantis užstojimas: kas 35–60 s, su įspėjimu; atgalinio skaičiavimo metu ir partijos gale neprasideda
    get canCall() { return !this.only && this.passN !== undefined && this.passK === undefined && this.cd === null && this.left > 13; }
    get called() { return this.passK > 0; } // iškviestas, bet dar neatkeliavęs
    coverAt(t0, i) { const L = G.PASS[this.map.id], p = L[i % L.length]; return t0 + G.PASS_WARN + p.d * G.passCover(p.k)[0]; } // kada trukdis tikrai uždengia langą
    passTick() {
      const L = G.PASS[this.map.id]; if (!L || this.only) return; if (this.passN === undefined) { this.passN = this.r.range(22, 40); this.passI = this.r.int(L.length); }
      if (this.pass && this.t > this.pass[0] + G.PASS_WARN + L[this.pass[1]].d + G.PASS_TAIL) this.pass = null; if (this.pass || this.t < this.passN || this.cd !== null && !this.called) return;
      if (!this.passNext()) return; const i = this.passI = (this.passI + 1) % L.length;
      const rd = this.r() < .5 ? 1 : -1, kd = L[i].k; this.pass = [+this.t.toFixed(2), i, G.PASS_ALT[kd] ? (this.passD = -(this.passD || -1)) : kd === 'smoke' ? -1 : rd]; if (this.called) { this.passN = Math.max(this.passK, this.t + 28); this.passK = 0; } else this.passN = this.t + this.r.range(35, 60);
    }
    passNext() { // kito trukdžio [pradžia, kuris] arba null, jei iki raundo galo jo nebus
      const L = G.PASS[this.map.id]; if (!L || this.only || this.passN === undefined || this.cd !== null && !this.called || this.over) return null;
      const i = (this.passI + 1) % L.length; return !this.called && this.left - Math.max(0, this.passN - this.t) < 10 + G.PASS_WARN + L[i].d + G.PASS_TAIL ? null : [+this.passN.toFixed(2), i];
    }
    get blind() { if (!this.pass) return false; const L = G.PASS[this.map.id][this.pass[1]], k = (this.t - this.pass[0] - G.PASS_WARN) / L.d, c = G.passCover(L.k); return k > c[0] && k < c[1]; }
    get late() { return this.missions.reduce((q, k, i) => q | (this.m[k].done && this.t >= this.m[k].t + G.HINT_LAG ? 1 << i : 0), 0); } // atliktos misijos, kurias jau galima parodyti snaiperiui (bitais)
    // Kompaktiška būsena vaizdui, tinklui ir įrašui
    snap(precise) {
      const f = precise ? v => v : v => Math.round(v * 100) / 100;
      return { t: f(this.t), l: Math.ceil(this.cd !== null ? this.cd : this.left), c: this.cd !== null ? 1 : 0, ...(this.mini && this.mini.id === 'spec' ? { w: this.specAt } : {}), L: this.list || this.t < (this.listT || 0) ? 1 : 0, b: this.bugAt && this.t >= this.bugAt[0] ? this.bugAt[1] : 0, x: this.spec, ...(this.stolen ? { y: this.stolen } : {}), ...(this.pass ? { o: this.pass } : {}), ...(this.cfg.hints && this.late ? { d: this.late } : {}), s: this.statues.join(''), h: this.g.filter(g => g.hold >= 20).map(g => g.st), g: this.g.map(g => [f(g.x), f(g.z), f(Math.atan2(Math.sin(g.yaw), Math.cos(g.yaw))), g.act, g.an, g.hold, g.drink && g.drink + 8 * g.dk + (g.rh ? 64 : 0), g.look, ...(g.act === A.TAKE && !(this.mini && g === this.spy) && this.sm.id === 'jackpot' ? this.t < (g.wk || 0) ? [0, 1, 1] : [0, g.par || 1, 0] : g === this.spy && SECRET.includes(g.act) ? g.act === A.FILM || g.act === A.WAVE ? [g.act === A.FILM ? g.touch : 0, g.act === A.FILM ? g.par : 1, this.mini ? 1 : 0] : [g.touch, g.par, this.mini ? 1 : 0] : [])]) };
    }
  }

  // ---------- kompiuterio valdomas snaiperis ----------
  class AiSniper {
    constructor(sim, level) { this.s = sim; this.lv = level; this.sus = sim.g.map((g, i) => i === 0 || g.staff ? -99 : Math.random() * 6); this.focus = 1; this.next = 0; this.an = {}; this.ax = 0; this.az = 0; this.seen = 0; this.dz = sim.map.d / 2 + sim.map.w * .6; this.camx = 0; }
    tick(dt) {
      const s = this.s; if (s.over) return null; const lv = this.lv, g = s.g; for (let i = 0; i < this.sus.length; i++) if (this.sus[i] > 0) this.sus[i] *= 1 - dt / 110;
      if (s.t > this.next) { this.next = s.t + 1.5 + Math.random() * 3; const c = g.filter(q => q.id && !q.staff && !q.dead); c.sort((a, b) => this.sus[b.id] - this.sus[a.id]); this.focus = Math.random() < .5 ? c[Math.floor(Math.random() * 3)].id : c[Math.floor(Math.random() * c.length)].id; }
      const f = g[this.focus], k = 1 - Math.exp(-dt * 2.5); this.ax += (f.x - this.ax) * k; this.az += (f.z - this.az) * k;
      const notice = [0, .13, .26, .46][lv] * (s.blind ? .35 : 1);
      for (const q of g) {
        const slot = q.act === A.TAKE && s.sm.id === 'jackpot', more = q.spy && s.mini && !slot ? Math.floor((s.t - s.mini.t) / 2.6) : 0, a = q.an * 100 + q.act, b = a + more * 1e4; if (this.an[q.id] === b || !more && this.an[q.id] % 1e4 === a) continue; this.an[q.id] = b; if (this.sus[q.id] < -50) continue;
        const near = hyp(q.x - this.ax, q.z - this.az) < 2.2 ? 2.1 : .75; if (Math.random() > notice * near) continue;
        const add = { [A.BUG]: 40, [A.PRINT]: 26, [A.SWAP]: 14, [A.LIST]: 14, [A.TAKE]: slot ? 2 : 12, [A.WAVE]: 28, [A.FILM]: 18, [A.POCKET]: 12, [A.FUMBLE]: 46, [A.LOUPE]: 22, [A.STEAL]: 20, [A.POISON]: 22, [A.CALL]: 24, [A.GIVE]: 6, [A.INSPECT]: 2, [A.FLIRT]: 24, [A.WHISPER]: 22, [A.WATCH]: 5, [A.PAT]: 5 }[q.act]; if (add) this.sus[q.id] += (more ? .3 : 1) * add * (.7 + Math.random() * .6);
      }
      for (const e of s.events) {
        if (e.i <= this.seen) continue; this.seen = e.i;
        if (e.k === 'dead') { this.sus[e.g] = -99; if (Math.random() < notice * 1.4) this.sus[s.poisoner] += 32; }
        if (e.k === 'mission' && e.m === 'swap' && Math.random() < notice) for (const q of g) if (q.hold >= 20 && this.sus[q.id] > -50) this.sus[q.id] += 26;
        if (e.k === 'mission' && s.spec && e.m === s.sm.id && e.m !== 'signal' && Math.random() < notice * 1.3) for (const q of s.present(s.map.places[s.spec[0]])) if (this.sus[q.id] > -50) this.sus[q.id] += 24;
        if (e.k === 'mission' && e.m === 'list' && Math.random() < notice) { let b = null, bd = 2; for (const q of g) { const d = hyp(q.x - s.waiter.x, q.z - s.waiter.z); if (!q.staff && q.id && d < bd) { bd = d; b = q; } } if (b) this.sus[b.id] += 26; }
      }
      // klajojimas be tikslo kelia įtarimą
      const sp = s.spy; if (!s.aiSpy) { if (!sp.there && !sp.path) this.sus[sp.id] += dt * [0, .5, .9, 1.5][lv] * (s.move ? 1 : 1.6); if (sp.there && s.t - sp.arr > 60) this.sus[sp.id] += dt * .5; }
      const o = g.filter(q => this.sus[q.id] > -50).sort((a, b) => this.sus[b.id] - this.sus[a.id]), d = this.sus[o[0].id] - this.sus[o[1].id];
      const urgent = s.cd !== null && s.cd < 6, need = urgent ? 6 : [0, 70, 63, 60][lv];
      if (s.t > 12 && (urgent ? d > 2 : this.sus[o[0].id] > need && d > 22)) { this.focus = o[0].id; this.next = s.t + 5; if (this.arm === o[0].id) { if (s.t > this.armT) { this.arm = null; return o[0].id; } } else { this.arm = o[0].id; this.armT = s.t + (urgent ? 1.5 : 2.6); } } else this.arm = null;
      return null;
    }
    aim() { return [this.camx, 3.6, this.dz, this.ax, 1.2, this.az]; }
  }
  G.Sim = Sim; G.AiSniper = AiSniper;
})(typeof window !== 'undefined' ? window : globalThis);
