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
        if (!this.free(x, z, .2)) this.block[k] = 1; else if (!this.free(x, z)) this.cost[k] = 5; // ankštai prasispaudžiama tik kai kito kelio nėra
        for (const p of map.places) if (p.t === 'conv' && hyp(p.x - x, p.z - z) < 1.12) this.cost[k] = Math.max(3.5, this.cost[k]);
      }
    }
    X(i) { return (i + .5) * CELL - this.map.w / 2; } Z(j) { return (j + .5) * CELL - this.map.d / 2; }
    free(x, z, r = R) {
      const m = this.map;
      if (Math.abs(x) > m.w / 2 - r || Math.abs(z) > m.d / 2 - r) return false;
      for (const o of m.obst) if (Math.abs(x - o.x) < o.w / 2 + r && Math.abs(z - o.z) < o.d / 2 + r) return false;
      return true;
    }
    room(x, z) { // atstumas iki artimiausio daikto ar sienos; neigiamas – daikto viduje
      const m = this.map; let d = Math.min(m.w / 2 - Math.abs(x), m.d / 2 - Math.abs(z)); for (const o of m.obst) d = Math.min(d, Math.max(Math.abs(x - o.x) - o.w / 2, Math.abs(z - o.z) - o.d / 2)); return d;
    }
    line(ax, az, bx, bz, r) { const n = Math.ceil(hyp(bx - ax, bz - az) / .1); for (let k = 1; k < n; k++) if (!this.free(ax + (bx - ax) * k / n, az + (bz - az) * k / n, r)) return false; return true; }
    cell(x, z) {
      let i = clamp(Math.floor((x + this.map.w / 2) / CELL), 0, this.nx - 1), j = clamp(Math.floor((z + this.map.d / 2) / CELL), 0, this.nz - 1);
      if (!this.block[j * this.nx + i]) return [i, j];
      for (let r = 1; r < 12; r++) { let best = null, bd = 1e9; for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= this.nx || b >= this.nz || this.block[b * this.nx + a]) continue; const d = hyp(this.X(a) - x, this.Z(b) - z) + (this.line(x, z, this.X(a), this.Z(b), .02) ? 0 : 5); if (d < bd) { bd = d; best = [a, b]; } } if (best) return best; }
      return [i, j];
    }
    clear(ax, az, bx, bz, C = this.cost) {
      const d = hyp(bx - ax, bz - az), n = Math.ceil(d / .12);
      for (let k = 1; k < n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; const i = clamp(Math.floor((x + this.map.w / 2) / CELL), 0, this.nx - 1), j = clamp(Math.floor((z + this.map.d / 2) / CELL), 0, this.nz - 1); if (this.block[j * this.nx + i] || C[j * this.nx + i] > 1) return false; }
      return true;
    }
    path(ax, az, bx, bz, crowd) { // crowd – stovintys žmonės: juos geriau apeiti
      let C = this.cost; if (crowd && crowd.length) { C = C.slice(); for (const p of crowd) { const i0 = Math.floor((p.x + this.map.w / 2) / CELL), j0 = Math.floor((p.z + this.map.d / 2) / CELL); for (let j = Math.max(0, j0 - 2); j <= Math.min(this.nz - 1, j0 + 2); j++) for (let i = Math.max(0, i0 - 2); i <= Math.min(this.nx - 1, i0 + 2); i++) if (hyp(this.X(i) - p.x, this.Z(j) - p.z) < .5) C[j * this.nx + i] += 5; } }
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
          const c = g[k] + (di && dj ? 1.414 : 1) * C[q]; if (c < g[q]) { g[q] = c; from[q] = k; push([c + hyp(a - ti, b - tj), q]); }
        }
      }
      if (T !== S && from[T] < 0) return this.line(ax, az, bx, bz, .05) ? [{ x: bx, z: bz }] : [];
      const pts = []; for (let k = T; k !== S && k >= 0; k = from[k]) pts.push({ x: this.X(k % nx), z: this.Z(Math.floor(k / nx)) });
      pts.reverse(); const out = []; let cx = ax, cz = az, i = 0;
      while (i < pts.length) { let j = i; for (let q = pts.length - 1; q > i; q--) if (this.clear(cx, cz, pts[q].x, pts[q].z, C) && this.line(cx, cz, pts[q].x, pts[q].z, .24)) { j = q; break; } out.push(pts[j]); cx = pts[j].x; cz = pts[j].z; i = j + 1; }
      if (out.length) out.pop(); out.push({ x: bx, z: bz }); return out;
    }
  }

  // Kompiuterio žaidėjų nustatymai. Skaičiai parinkti treniruojant abu AI vieną prieš kitą (tools/ai/mokyti.cjs)
  G.AI = {
    snp: { w: { bug: 69.6, print: 45.6, swap: 10.7, list: 14.9, slot: 2.94, take: 7.74, wave: 64.4, film: 25.2, pocket: 24.3, fumble: 35.2, loupe: 22.8, steal: 10.6, poison: 35.8, phone: 26.7, hand: 41.8, ear: 8.71, radio: 48.6, hail: 14, give: 4.72, inspect: 2.19, flirt: 32.9, pass: 17, watch: 1.64, pat: 1.22 }, decay: 241, dw: 3.42, gs: 0.071, go: 2.2, need: 72, mar: 24, uT: 7.13, uM: 0.512, dead: 45.2, left: 17.5 },
    snpLv: { 1: { see: .075, mix: .3, plan: .3, sure: 1.1, idle: .5 }, 2: { see: .1, mix: .2, plan: .65, sure: 1, idle: .9 }, 3: { see: .08, mix: .12, plan: .85, sure: 1.1, idle: 1.2 } },
    spy: { gr: 2.5, s0: 12.3, s1: 43.3, c0: 1.23, ex: 4.49, t0: 0.1, t1: 3.22, gap: 2.45, wait: 19.7, cr: 0.404, n0: 5.03, n1: 20.9, wl: 43.6, stay: 5.34, hurry: 8.16, spare: 0 },
    spyLv: { 1: { care: 0, pick: 0, cover: 0, q: [.22, .78], mt: 1.2 }, 2: { care: .5, pick: 1, cover: 0, q: [.4, .9], mt: 1 }, 3: { care: 1, pick: 1, cover: 1, q: [.65, .96], mt: .9 } },
    // papildomos rolės (G.Crew, js/bots.js). prv – provokatorius, spt – spoteris, hint – kaip snaiperiai vertina spoterio ženklus ir rankogalį, duo – dviejų snaiperių derinimasis
    crew: {
      prv: { g0: 7.87, g1: 21.6, wait: 4.42, eye: 0.709, show: 0.401, off: 0.971, c0: 0.5, c1: 0.45, ape: 0.308, phys: 0.441 },
      spt: { see: 0.55, all: 2.2, fo: 0.122, ys: 0.4, rs: 0.75, lead: 0.5, gap: 2.04, idle: 17.3, ck: 0.296, ckv: 0.392 },
      hint: { rs: 0.45, ys: 0.0723, rp: 0.293, yp: 0.557, r: 0.285, y: 0.193, cuf: 0.364, hold: 4.18, real: 0.407, mime: 0.138, care: 1.3 },
      duo: { ask: 0.203, yes: 0.5, late: 0.4, top: 0.292, no: 0.418, m1: 0.123, m2: 0.514, mk: 0.498, apart: 0.351, sure: 1.2 }
    },
    // žioplos klaidos pagal lygį: retkarčiais apsižioplina net sunkus. Snaiperis ir spoteris kelioms sekundėms užsižiopso, šnipas pamiršta pažiūrėti, ar į jį nesitaiko, spoteris parodo ne tą, provokatorius vaidina niekam nematant
    fog: 3, // kiek bluras trukdo snaiperiui pastebėti judesius šalia taikiklio
    oops: { 1: .3, 2: .14, 3: .08 },
    // papildomų rolių lygiai: viskas, kas išmokta, veikia tik sunkiame (3). slow – kiek lėčiau veikia, err – kaip dažnai apsirinka, guess – kuri dalis spoterio geltonų „gal“ yra tik spėjimas apie eilinį svečią, wit – kiek taiko gudrybes, team – kiek kiekvienas iš dviejų kompiuterio snaiperių pastebi, palyginti su vienu
    crewLv: { 1: { slow: 1.9, err: .45, guess: .45, wit: 0, team: .7 }, 2: { slow: 1.35, err: .28, guess: .35, wit: .5, team: .7 }, 3: { slow: 1, err: .15, guess: .25, wit: 1, team: .6 } },
    cost: { bug: 0.49, pass: 0.5, flirt: 0.59, swap: 0.48, inspect: 0.43, print: 0.47, film: 0.53, list: 0.52, steal: 0.39, poison: 0.61, phone: 0.5, hand: 0.54, ident: 0.3, spec: 0.47 },
    risk: { bug: 0.24, pass: 0.19, flirt: 0.44, swap: 0.18, inspect: 0.13, print: 0.29, film: 0.4, list: 0.29, steal: 0.13, poison: 0.18, phone: 0.2, hand: 0.31, ident: 0.01, spec: 0.18 }
  };
  // ---------- simuliacija ----------
  const SECRET = [A.FILM, A.WAVE, A.WHISPER, A.FLIRT, A.BUG, A.LOUPE, A.PRINT, A.SWAP, A.LIST, A.TAKE, A.STEAL, A.POISON, A.CALL, A.HAND]; // prie šių judesių siunčiami papildomi duomenys pozai
  const FIXED = new Set(['seed', 'cfg', 'map', 'looks', 'missions', 'v', 'only', 'r', 'nav', 'waiter', 'spy', 'contact', 'target', 'prey', 'g', 'mini', 'events', 'pm', 'ex', 'xn', 'pv', 'acting']);
  // Provokatorius – antras šnipo pusės žaidėjas. Jo būsena laikoma atskirai (pv) ir veiksmui sukeičiama su šnipo (as), todėl vaikšto ir dirba lygiai tuo pačiu kodu; misijas tik suvaidina (mime)
  const ACTF = ['spy', 'missions', 'm', 'mini', 'move', 'after', 'missCd', 'inspected', 'flirtCd', 'film', 'tox', 'fake', 'aiSpy', 'watchCd', 'target', 'contact', 'prey', 'specAt', 'sigCd'], NOBODY = { id: -9, x: 999, z: 999, yaw: 0, there: false, place: -9, slot: -9, busy: 0, L: { n: '' } };
  const CUFF_T = 1.3, CUFF_W = 2; // rankogalio judesio trukmė ir pauzė prieš jį
  const LIE = 8; // kiek sekundžių guli apnuodytas svečias, kol išnyksta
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
      this.spy = sh[0]; this.contact = sh[1]; this.target = sh[2]; this.prey = sh[3] || sh[2]; this.spy.spy = true; // prey – kam skirta apnuodyta taurė
      { const q = G.rng((Math.floor(pv) ^ 0x2f6e2b1) >>> 0), o = sh.slice(4, 6); this.cand = q.shuffle([this.contact.id, ...o.map(g => g.id)]); this.ruled = {}; this.sig = null; } // kandidatai į ryšininkus misijai „Kas ryšininkas?“
      this.m = {}; for (const id of this.missions) this.m[id] = { p: 0, done: false, t: 0 }; if (!this.only && G.needsWho(this.missions)) this.m.ident = { p: 0, done: false, t: 0 };
      this.need = this.only ? 99 : Math.min(cfg.need, this.missions.length); this.film = -1; this.inspected = {}; this.flirtCd = 0; this.missCd = 0; this.watchCd = 0; this.watchN = 0; this.offer = null; this.hail = null; /* šnipo pakviestas padavėjas: { to, t – kada pajuda, till } */ this.spec = null;
      this.aiSpy = opt.aiSpy || 0; this.nextAi = 14 + r() * 10; this.move = null; this.after = [];
      this.conv = this.map.places.map(() => ({ sp: -1, next: 0 }));
      // pradinis išdėstymas
      const rel = { bug: this.g[0], pass: this.contact, flirt: this.target, poison: this.prey, hand: this.contact }[this.only], rels = this.only === 'ident' ? this.cand.map(i => this.g[i]) : rel ? [rel] : []; if (this.only === 'list') this.waiter.wait = 3;
      // dalis svečių raundą pradeda jau eidami (šnipas – su tokia pat tikimybe kaip kiti, kad pradžia jo neišduotų)
      const up = this.only ? [] : r.shuffle(this.g.slice(0, -1)).slice(0, Math.max(3, Math.round((this.g.length - 2) * .27)));
      for (const g of this.only ? [this.spy, ...rels, ...this.g.filter(q => q !== this.spy && !rels.includes(q))] : this.g) {
        if (g === this.waiter) { const p = this.rndPoint(); g.x = p.x; g.z = p.z; continue; } if (up.includes(g)) continue;
        const how = this.only ? 0 : r(), ob = how > .68; // stovintys: dalis beveik iškart eina kitur, dalis iškart imasi salės daiktų, kiti lieka kaip stovėję
        const o = this.freePlaces(g).filter(p => this.only === 'hand' && g === rel ? p.t !== 'conv' && p.slots.length > 1 : p.t === 'conv' ? !rels.includes(g) || p.id !== this.spy.place : (!this.only || g !== this.spy && !rels.includes(g)) && r() < .45), th = ob ? this.freePlaces(g).filter(p => ['statue', 'shelf', 'bar', 'prop'].includes(p.t) || p.skin === 'slots' && G.isSpec(this.map, p)) : [], p = th.length ? r.pick(th) : o.length ? r.pick(o) : r.pick(this.freePlaces(g));
        this.reserve(g, p); const s = p.slots[g.slot]; g.x = s.x; g.z = s.z; g.yaw = s.yaw; g.there = true; g.arr = 0;
        if (r() < .35) this.pour(g, 1 + r.int(3));
        if (rels.includes(g)) g.plan = this.only === 'hand' ? [{ w: 1e9 }] : [{ conv: 1, until: 1e9, stay: 1 }]; else if (g !== this.spy || this.aiSpy) { this.planAt(g, p, true); if (!this.only && how < .3) { const w = r.range(.3, 6); g.plan = [p.t === 'conv' ? { conv: 1, until: w } : { w }]; } /* pokalbyje – per conv, kad misijos žmogus palauktų ateinančio šnipo */ else if (th.length && g.plan[0] && g.plan[0].w) g.plan[0].w = r.range(.2, 2.5); }
      }
      for (const g of up) {
        let p; for (let i = 0; i < 40; i++) { p = this.rndPoint(); if (!this.g.some(q => q !== g && (q.there || q.path || q === this.waiter) && hyp(q.x - p.x, q.z - p.z) < .8)) break; } g.x = p.x; g.z = p.z;
        for (let i = 0; i < 5; i++) { this.choose(g); const e = g.path && g.path[g.path.length - 1]; if (e && hyp(e.x - g.x, e.z - g.z) > 1.6) break; } g.last = [];
        if (r() < .35) this.pour(g, 1 + r.int(3)); if (g.path && g.path.length) g.yaw = Math.atan2(g.path[0].x - g.x, g.path[0].z - g.z);
      }
      this.acting = null; this.pv = null; this.cuffT = 0; this.cuffQ = 0; this.cuffed = 0;
      if (cfg.pr && !this.only) { // provokatorius valdo ryšininką, o kai ryšininko raunde nėra – paprastą svečią
        const q = G.rng((Math.floor(pv) ^ 0x1b873593) >>> 0), m = {}; for (const id of this.pm) m[id] = { p: 0, done: false, t: 0 }; const T = sh.slice(4).filter(g => !this.cand.includes(g.id)), g = this.contact;
        this.pv = { spy: g, missions: this.pm, m, mini: null, move: null, after: [], missCd: 0, inspected: {}, flirtCd: 0, film: -1, tox: 0, fake: q.int(6), aiSpy: 0, watchCd: 1e9, target: q.pick(T.length ? T : [this.prey]), contact: NOBODY, prey: NOBODY, specAt: 0, sigCd: 0, on: 1, cuff: 0, used: 0, met: 0, see: 0 }; g.plan = []; if (g.path) g.path = g.path.slice();
      }
    }
    // ---------- provokatorius ----------
    of(g) { const v = this.pv; return g === this.spy ? this : v && v.on && g === v.spy ? v : null; } // kieno svečias: šnipo, provokatoriaus ar niekieno
    human(g) { const v = this.pv, R = this.acting || this; return !!g.spy && !R.aiSpy || !!v && !!v.on && g === v.spy; } // svečią valdo žmogus
    as(fn) { // fn įvykdoma provokatoriaus vardu
      const v = this.pv; if (!v || !v.on || this.acting) return; const o = {}; for (const k of ACTF) { o[k] = this[k]; this[k] = v[k]; } this.acting = o;
      try { return fn(); } finally { for (const k of ACTF) { v[k] = this[k]; this[k] = o[k]; } this.acting = null; }
    }
    // misija tik suvaidinama: pėdsako nepaliekančios – visu judesiu, kitos – kaip šnipui nutraukus darbą; statulėlė paslepiama atgal ta pati
    mime(id, o, q, act, k) {
      const s = this.spy, x = this.m[o.m], v = o.m === 'flirt' ? (q === 2 ? .5 : .34) : o.m === 'film' ? .5 : 1; q = Math.max(1, q);
      if (id === 'inspect') { act(A.LOUPE, k); this.inspected[s.st] = 1; } else if (id === 'print') act(A.PRINT, k); else if (id === 'phone') act(A.CALL, k); else if (id === 'flirt') { act(A.FLIRT, 1, this.target.id); this.flirtCd = this.t + 13; }
      else if (o.m === 'signal') act(A.WAVE, k, 0, 0); else if (o.m === 'tune') act(A.TAKE, k, this.spI(o.m));
      else if (id === 'swap') { s.touch = this.fake + 10; s.par = k; s.end = s.busy = this.t + 1.3 * k; }
      else { s.act = A.IDLE; s.end = this.t; s.busy = this.t + .3; if (id === 'filmget') { this.film = s.hold - 1; s.film = 1; } if (id === 'filmput') s.film = 0; }
      x.p = Math.min(1, x.p + v); if (x.p >= .999) { x.done = true; x.t = this.t; } this.pv.cuff = this.t + .05 + Math.random() * (CUFF_W - .05); return true;
    }
    pvTick(dt) {
      const v = this.pv; if (!v || !v.on) return; this.as(() => { this.miniTick(); this.runAfter(dt); }); const g = v.spy;
      if (v.cuff && !v.mini && this.t >= v.cuff && this.t >= g.busy && !v.after.length) { v.cuff = 0; this.setAct(g, A.CUFF, CUFF_T); }
    }
    // kada galima pakeisti svečią: '' – galima; half – dar pirma raundo pusė; used – jau pakeista; block – pirma šnipas turi jį atpažinti; busy – baigiamas veiksmas
    get pvWhy() {
      const v = this.pv; if (!v || !v.on || v.used || this.over) return 'used'; if (this.t < this.cfg.time / 2) return 'half'; if (!this.pvTo().length) return 'block';
      const g = v.spy; return v.mini || v.cuff || v.after.length || this.t < g.busy || this.sig || g === this.waiterTarget() || this.mini && this.mini.who === g ? 'busy' : '';
    }
    pvTo() {
      const v = this.pv, C = Object.values(this.crew || {}).map(c => c.g), ok = g => g.id && !g.staff && !g.dead && g !== this.spy && g !== v.spy && !C.includes(g.id) && !(this.mini && this.mini.who === g) && g !== this.waiterTarget() && !(this.gv && this.gv.indexOf(g.id) >= 0 && this.gv.indexOf(g.id) < 2);
      if (this.m.ident) return this.cand.map(i => this.g[i]).filter(g => ok(g) && g !== this.contact && (this.m.ident.done || !this.ruled[g.id]));
      return this.g.filter(g => ok(g) && g !== this.target && g !== this.prey && g !== v.target);
    }
    pvFree(g) { // svečią toliau valdo žaidimas: ką laiko rankoje, pirma padeda
      g.ord = null; g.alone = 0; g.plan = []; if (g.hold >= G.HOLD_STATUE) g.plan = [{ w: 1 }, { a: A.REACH, d: .8, fn: ['put'] }, { w: 2 }]; else if (g.there) this.planAt(g, this.map.places[g.place], true);
    }
    pvTake(g) { const v = this.pv, s = g.plan[0]; v.spy = g; v.after = s && s.fired && s.fn && s.fn[0] !== 'pull' ? [{ fired: 1, fn: s.fn }] : []; v.move = null; g.plan = []; g.ord = null; g.alone = 0; g.film = 0; }
    pvChange() {
      if (this.pvWhy) return false; const v = this.pv, old = v.spy, L = this.pvTo(), g = L[Math.floor(Math.random() * L.length)], f = old.film; this.pvTake(g); v.used = 1; v.see = 0; g.film = f; old.film = 0;
      if (this.m.ident && !this.m.ident.done) this.contact = g; this.pvFree(old); return true; // iki susitikimo ryšininko rolė eina kartu, po jo ryšininkas lieka senasis svečias
    }
    // žmogus išėjo – svečias lieka žaidimui; atėjo – perima tą patį svečią
    setPv(on) { const v = this.pv; if (!v || !!v.on === !!on) return; if (!on) { this.as(() => { this.quit(); this.steer(null); this.cut(); }); const g = v.spy, a = v.after[0]; v.on = 0; v.cuff = 0; v.after = []; this.pvFree(g); if (a) g.plan.unshift({ ...a, fired: 1 }); } else { v.on = 1; this.pvTake(v.spy); if (v.film >= 0 && v.m.film && !v.m.film.done) v.spy.film = 1; /* pusiau atlikta misija tęsiama */ } }
    newFake() { const n = k => this.statues.filter(q => q === k).length, L = [0, 1, 2, 3, 4, 5], m = Math.min(...L.map(n)), F = L.filter(k => n(k) === m), r = G.rng((this.num[0] * 100 + this.num[1] * 10 + this.num[2] + 1) * 7919 + Math.floor((this.t || 0) * 30)); return F[r.int(F.length)]; } // klastotės forma šiam raundui: jei įmanoma, tokia, kokios ant stalų nėra
    rndPoint() { for (; ;) { const x = (this.r() - .5) * this.map.w, z = (this.r() - .5) * this.map.d; if (this.nav.free(x, z, .5)) return { x, z }; } }
    ev(k, d = {}) { const e = { i: ++this.evn, t: +this.t.toFixed(2), k, ...d }; this.events.push(e); if (this.events.length > 200) this.events.shift(); return e; }
    places() { return this.map.places; }
    used(p) { const u = new Set(); for (const g of this.g) if (g.place === p.id) u.add(g.slot); else if (g.dead && !g.gone) { let b = -1, d = .75; p.slots.forEach((q, i) => { const k = hyp(q.x - g.x, q.z - g.z); if (k < d) { d = k; b = i; } }); if (b >= 0) u.add(b); } return u; } // ant gulinčio niekas nesistoja; užimama tik jo vieta, kad misija greta liktų įmanoma
    freePlaces(g) { return this.map.places.filter(p => p.id !== g.place && this.used(p).size < p.slots.length - (this.only && g !== this.spy ? 1 : 0)); }
    reserve(g, p, want) {
      const u = this.used(p); let best = -1, bd = 1e9; const w = this.waiter, W = w.path ? w.path[w.path.length - 1] : w; // kur stovi ar tuoj sustos padavėjas
      p.slots.forEach((s, i) => { if (u.has(i)) return; const d = i === want ? -1 : hyp(s.x - g.x, s.z - g.z) + (g !== w && hyp(s.x - W.x, s.z - W.z) < .5 ? 20 : 0); if (d < bd) { bd = d; best = i; } });
      if (best < 0) return false; g.place = p.id; g.slot = best; g.there = false; return true;
    }
    leave(g) { if (g.hold >= G.HOLD_STATUE) this.putStatue(g); g.place = -1; g.slot = -1; g.there = false; }
    leftOf(a, b) { return (b.x - a.x) * Math.cos(a.yaw) - (b.z - a.z) * Math.sin(a.yaw) > 0; }
    canWatch(p) { return G.isWin(p) && !(this.spec && this.spec[0] === p.id && p.skin === 'view'); } // laikrodis – tik žiūrint pro langą
    spI(m) { return G.specsOf(this.map.id).findIndex(q => q.id === m); } // kuri iš dviejų salės ypatingų misijų
    // laikrodis – ant kairės rankos: jei joje taurė, ji pirma perimama į dešinę
    lookWatch(g, a = A.WATCH, d = 1.7) { if (g.drink) { g.rh = 1; g.rht = this.t; } this.setAct(g, a, g.drink ? d + .5 : d); }
    secret(a, dur, k, touch = 0) { const s = this.spy; s.pb = 0; s.touch = touch; s.par = k; this.setAct(s, a, dur * k); }
    // minižaidimas: šnipo judesys prasideda iškart ir kartojasi, kol jis dirba; baigiasi per „do“ (pavyko ar ne) arba „quit“
    begin(id, x) {
      const s = this.spy, o = this.actions().find(a => a.id === id); if (!o || o.test !== 1 || id === 'watch') return false;
      const K = { pass: [A.WHISPER, this.contact], flirt: [A.FLIRT, this.target], bug: [A.BUG, this.g[0]], inspect: [A.LOUPE], print: [A.PRINT], filmget: [A.FILM], filmput: [A.FILM], list: [A.LIST], swap: [A.SWAP], steal: [A.STEAL], poison: [A.POISON], phone: [A.CALL], hand: [A.HAND, this.contact], spec: [o.m === 'signal' ? A.WAVE : A.TAKE] }[id]; if (!K) return false;
      const m = { id, o, t: this.t, who: K[1] || null, v: 0 }; if (id === 'swap') m.v = this.fake;
      if (id !== 'list') { const w = this.waiter; if (this.offer && this.offer.to === s.id) this.endOffer(); if (w.st === 'offer' && !this.offer) { w.act = A.IDLE; w.end = w.busy = this.t; } else if (w.st === 'arrive' && w.to === s.id) { w.path = null; w.st = 'pick'; w.wait = .4; } } // padavėjas netrukdo dirbti
      this.mini = m; s.pg = 0; this.move = null; if (id === 'bug' || id === 'flirt') this.shift(K[1]); this.secret(K[0], 99, 1, id === 'swap' ? m.v : m.who ? m.who.id : id === 'steal' ? this.idolC() : id === 'filmget' ? 1 : id === 'filmput' ? 2 : id === 'spec' ? this.spI(o.m) : 0); if (id === 'spec') this.specAt = this.pl(s).id;
      if (id === 'pass') this.ev('pass', { q: 1 }); this.miniTick(); return true;
    }
    miniTick() {
      const m = this.mini, s = this.spy; if (!m) return; const p = this.pl(s);
      if (m.who) m.who.busy = Math.max(m.who.busy, this.t + .4); // partneris stovi, kol šnipas dirba
      if (p && p.t === 'conv' && m.who && m.who.place === p.id && (m.id === 'pass' || m.id === 'flirt')) { const c = this.conv[p.id]; if (m.id === 'pass') c.sp = s.id; c.next = this.t + .4; }
      if (m.id === 'list') { if (!this.offer) { this.quit(); return; } this.offer.until = Math.max(this.offer.until, this.t + 1); this.waiter.end = this.waiter.busy = Math.max(this.waiter.busy, this.t + .5); }
      if (m.ai && m.id === 'filmget') { const k = (this.t - m.t) / (m.ai - m.t), n = k > .42 ? 2 : k > .08 ? 1 : 0; if (s.pg >> 1 < n) this.page(n === 2); } // kompiuterio šnipas mikrofilmą randa po antro lapo
      if (m.ai && m.o.m === 'tune') { const L = G.vary(this.seed).tune, n = Math.floor((this.t - m.t) / (m.ai - m.t) * (L.length + .5)); while ((m.n || 0) < Math.min(n, L.length)) { m.n = (m.n || 0) + 1; this.note(L[m.n - 1]); } }
      if (m.ai) { if (this.t >= m.ai) this.do(m.id, m.q); } else if (this.t - m.t > (this.only || this.slow ? 70 : G.MINI_MAX + 2)) this.do(m.id, 0);
    }
    page(v) { const m = this.mini; if (m && m.id === 'filmget') this.spy.pg = ((this.spy.pg >> 1) + 1 << 1) + (v ? 1 : 0); } // šnipas perverčia lapą; v – ar jame mikrofilmas
    note(n) { const m = this.mini; if (m && m.o.m === 'tune' && n >= 0 && n < 7) this.ev('note', { n: Math.floor(n) }); } // pianino nata girdima visiems; kas skambina, nepranešama
    jamTick() { for (const g of this.g) { if (!g.tn) continue; if (g.act !== A.TAKE || !g.pb || !g.tn.length) { g.tn = null; continue; } while (g.tn.length && this.t >= g.tn[0][0]) this.ev('note', { n: g.tn.shift()[1] }); } }
    quit() { const s = this.spy; if (!this.mini) return false; this.mini = null; s.act = A.IDLE; s.end = this.t; s.busy = this.t + .3; if (this.acting) this.pv.cuff = this.t + .05 + Math.random() * (CUFF_W - .05); else { this.missCd = this.t + 1.2; this.cuffCan(); } return true; }
    cuffCan() { if (this.cfg.pr && !this.cuffed) { this.cuffT = this.t + CUFF_W; if (this.aiSpy && this.r() < G.AI.crew.prv.ape) { this.cuffed = this.cuffQ = 1; this.cuffT = 0; } } } // po kiekvieno minižaidimo šnipas 2 s gali apsimesti provokatoriumi – pasitaisyti rankogalį
    setAct(g, a, dur) { if (g.rh && ![A.BUG, A.FLIRT, A.WHISPER, A.LAUGH, A.WATCH, A.RADIO, A.CUFF, A.HAIL].includes(a)) g.rh = 0; g.act = a; g.an = (g.an + 1) % 10; g.end = this.t + dur; g.busy = this.t + dur; }
    go(g, x, z) { const L = this.nav.path(g.x, g.z, x, z, this.g.filter(o => o !== g && !o.path && !((this.of(o) || {}).move) && hyp(o.x - x, o.z - z) > .3)); g.path = L.length ? L : [{ x, z }]; g.stuck = 0; g.rp = this.t; }
    walkTo(g, p, want) { if (g.place >= 0) this.leave(g); if (!this.reserve(g, p, want)) return false; const s = p.slots[g.slot]; this.go(g, s.x, s.z); return true; }
    pl(g) { return g.there ? this.map.places[g.place] : null; }
    // Atidėti veiksmai yra duomenys, ne funkcijos: taip vykstantį raundą galima perkelti kitam kompiuteriui
    run(g, o) {
      switch (o[0]) {
        case 'put': this.putStatue(g); break; case 'pull': break; case 'pick': g.st = o[1]; g.hold = G.HOLD_STATUE + this.statues[o[1]]; break; case 'hold': g.hold = o[1]; break; case 'drink': this.pour(g); break; case 'film': g.film = o[1]; if (o[1]) this.setAct(g, A.POCKET, .8); break; // iškart į kišenę
        case 'list': this.pour(g); this.endOffer(); break; case 'swap': this.statues[o[1]] = o[2]; g.hold = G.HOLD_STATUE + o[2]; break; case 'goto': this.goto(o[1], o[2] === null ? undefined : o[2]); break; case 'point': this.gotoPoint(o[1], o[2]); break;
      }
    }
    // šnipą vidury raundo perima kompiuteris (lv 1–3) arba žmogus (0)
    setAi(lv) { const s = this.spy; this.quit(); this.steer(null); this.move = null; this.cut(); s.plan = []; this.aiSpy = lv; this.nextAi = this.t + 5; }
    dump(full) { // full – be apvalinimo (testams)
      const o = {}; for (const k of Object.keys(this)) if (!FIXED.has(k)) o[k] = this[k]; o.events = this.events.slice(-8); o.mini = this.mini ? { ...this.mini, who: this.mini.who ? this.mini.who.id : -1 } : null; o.g = this.g.map(({ L, id, ...q }) => q);
      return { seed: this.seed, cfg: this.cfg, r: this.r.state(), s: [this.spy.id, this.contact.id, this.target.id, this.prey.id], ...(this.pv ? { pv: JSON.parse(JSON.stringify({ ...this.pv, spy: this.pv.spy.id, target: this.pv.target.id, contact: 0, prey: 0, mini: this.pv.mini ? { ...this.pv.mini, who: this.pv.mini.who ? this.pv.mini.who.id : -1 } : null })) } : {}), o: JSON.parse(JSON.stringify(o, (k, v) => !full && typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v)) };
    }
    static load(d) {
      const s = new Sim(d.seed, d.cfg), { g, mini, ...o } = d.o; s.r.state(d.r); s.g.forEach((q, i) => { const { L, id } = q; for (const k of Object.keys(q)) delete q[k]; Object.assign(q, { id, L }, g[i]); const w = q.path && q.path[0]; if (w && q.bn && w.x === q.bn.x && w.z === q.bn.z) q.bn = w; });
      Object.assign(s, o); [s.spy, s.contact, s.target, s.prey] = d.s.map(i => s.g[i]); s.mini = mini ? { ...mini, who: s.g[mini.who] || null } : null; s.pv = d.pv ? { ...d.pv, spy: s.g[d.pv.spy], target: s.g[d.pv.target], contact: NOBODY, prey: NOBODY, mini: d.pv.mini ? { ...d.pv.mini, who: s.g[d.pv.mini.who] || null } : null } : null; s.acting = null; return s;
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
      if (p.t === 'prop') { w(R_(1, 3)); for (let n = 1 + r.int(2); n > 0; n--) { q.push({ a: A.TAKE, d: .1, fn: ['pull'] }); w(R_(2, 5)); if (g.spy) q.push({ ai: 1 }); } w(R_(1, 5)); }
      else if (p.skin === 'slots' && G.isSpec(this.map, p)) { w(R_(1, 4)); for (let n = 1 + r.int(3); n > 0; n--) { q.push({ a: A.TAKE, d: .1, fn: ['pull'] }); w(R_(1.5, 5)); if (g.spy) q.push({ ai: 1 }); } w(R_(1, 4)); }
      else if (p.t === 'window' || p.t === 'painting' || p.t === 'piano') { w(R_(3, 8)); if (g.spy) q.push({ ai: 1 }); if (G.isSpec(this.map, p) && r() < .3) act(A.SPEC, 1.3); w(R_(4, 10)); }
    }
    get known() { return !this.m.ident || this.m.ident.done; } // ar šnipas jau žino, kas ryšininkas
    get letterOut() { return this.open('hand') && this.known; }
    isCand(g) { return this.open('ident') && this.cand.includes(g.id) && !this.ruled[g.id]; }
    // signalą mato šalia stovintis kandidatas: tame pačiame pokalbyje arba bet kur salėje, kad ir iš nugaros
    sigNear(g) { const s = this.spy; return !g.dead && !g.path && (g.there && s.there && g.place === s.place && this.inConv(g) || hyp(g.x - s.x, g.z - s.z) < 1.5); }
    // atsakymas į signalą: ryšininkas linkteli, o kiti kandidatai atkrenta
    sigTick() {
      const q = this.sig, c = this.contact; if (!q || this.t < q.t + 1.05) return; const pv = this.pv && this.pv.on && c === this.pv.spy, go = c.path || pv && this.pv.move, here = q.ids.includes(c.id) && !c.dead && (pv || !go && hyp(c.x - q.x, c.z - q.z) < .8); if (here && !go && this.t < c.busy && this.t < q.t + 3) return; this.sig = null;
      if (!here) { let n = 0; for (const i of q.ids) if (i !== c.id) { this.ruled[i] = 1; n++; } if (n) this.ev('noid'); return; }
      if (pv) { this.as(() => this.quit()); this.pv.met = this.pv.see = 1; } // ryšininkas – provokatorius: abu sužino, kas kitas
      if (!go) this.setAct(c, A.NOD, .95); const x = this.m.ident; x.p = 1; x.done = true; x.t = this.t; this.log.push([+this.t.toFixed(1), 'ident', 1]); this.missCd = this.t + 1.5; this.ev(this.missions.includes('ident') ? 'mission' : 'who', { m: 'ident', g: c.id });
    }
    open(k) { return !!this.m[k] && !this.m[k].done; }
    // pinigų laukiantis ryšininkas dažniau stovi prie lentynų, paveikslų, baro ar statulėlių ir nenueina, kol šnipas ten pat
    lingers(g) { const s = this.spy, p = this.pl(g); if (!this.letterOut || !p || p.t === 'conv' || s.place !== g.place) return false; this.planAt(g, p); g.plan = g.plan.filter(q => !q.next); if (!g.plan.length) g.plan = [{ w: 3 }]; return true; }
    // kompiuterio šnipas pinigus neša ten, kur ryšininkas stovi ne pokalbyje
    meet(s) {
      const w = this.contact; if (!this.letterOut || this.t < this.nextAi || this.t < this.missCd || this.after.length || s.hold && this.busyL(s) || s.plan[0] && s.plan[0].fired || s.hold >= G.HOLD_STATUE) return false;
      if (this.meets(s, w)) { this.aiDo('hand'); return true; } if (this.t < (this.meetT || 0) || !w.there || this.inConv(w) || s.place === w.place) return false; this.meetT = this.t + 5; const i = this.nextTo(w); if (i < 0) return false; s.plan = []; return !!this.goto(w.place, i);
    }
    nextTo(w, room) { const p = w.place >= 0 && this.map.places[w.place]; if (!p || p.t === 'conv') return -1; const u = this.used(p), L = [w.slot - 1, w.slot + 1].filter(i => p.slots[i]), i = L.find(i => !u.has(i)); return i !== undefined ? i : L.find(i => this.yielders(p, [i]).length) ?? -1; } // vieta greta ryšininko prie to paties daikto
    choose(g) {
      const r = this.r, opts = this.freePlaces(g).filter(p => !g.last.includes(p.id) || p.t === 'conv');
      const W = { conv: 3.4, statue: 2, shelf: 1.7, bar: 1.2, window: 1, painting: 1, piano: .8, prop: 1.4 };
      let sum = 0; const ws = opts.map(p => {
        let w = W[p.t]; const n = this.used(p).size;
        if (p.t === 'conv') w *= n === 0 ? .35 : n === 1 ? 1.7 : 1.1;
        if (p.t === 'statue' && g.hold) w = 0; if (p.t === 'bar' && g.drink && g.drink < 4) w *= .2;
        if (g.hold && p.t === 'shelf') w *= 3.5; if (g.id === 0) w *= p.t === 'conv' ? 1.8 : .35;
        if (g.spy && this.aiSpy) w = this.aiWeight(p, w); if (g === this.contact && this.letterOut) w *= p.t === 'conv' ? this.open('pass') ? .8 : .35 : p.slots.length < 2 ? .2 : 1.5;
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
      const C = this.crew = this.crew || {}; if (C[who]) return C[who]; const u = new Set(Object.values(C).map(c => c.g)), L = this.g.filter(g => !g.staff && g.id && !g.spy && g !== this.contact && g !== this.target && !(this.pv && g === this.pv.target) && !(this.m.poison && g === this.prey) && !(this.m.ident && this.cand.includes(g.id)) && !this.human(g) && !g.dead && !u.has(g.id));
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
      if (g.spy && this.aiSpy && this.tox && this.seek(g)) return;
      if (g.spy && this.aiSpy && this.meet(g)) return;
      if (this.sig && (!s || s.next) && this.sig.ids.includes(g.id)) return; // gavęs signalą nenueina, kol neatsakyta
      if (!s) { if (g === this.contact && this.lingers(g)) return; this.choose(g); return; }
      if (s.fired) { s.fn && this.run(g, s.fn); g.plan.shift(); return; }
      if (s.conv) {
        const p = this.pl(g), n = p ? this.present(p).length : 0;
        if (n < 2) g.alone = (g.alone || 0) + dt; else g.alone = 0;
        if (g === this.contact && this.letterOut && s.until > this.t + 13) s.until = this.t + this.r.range(4, 13);
        if (this.awaited(g)) { g.alone = 0; if (s.until < this.t + 3) s.until = this.t + this.r.range(5, 13); this.idleBits(g, dt); return; }
        if (g.spy && this.aiSpy && this.aiBored(g) && g !== this.waiterTarget()) { g.alone = 0; g.plan.shift(); return; }
        if (this.t > s.until && g !== this.waiterTarget() || g.alone > 11 && !s.stay) { g.alone = 0; g.plan.shift(); return; }
        if (g.spy && this.aiSpy) this.aiTry(g); this.idleBits(g, dt); return;
      }
      if (s.next && g === this.contact && this.letterOut && this.spy.place === g.place) { g.plan.shift(); return; }
      if (s.next) { g.plan.shift(); const p = this.pl(g), u = p && this.used(p), k = p ? [0, 1, 2].filter(i => !u.has(i) && !(g.spy && this.inspected[p.s0 + i])) : []; if (k.length) this.walkTo(g, p, this.r.pick(k)); return; }
      if (s.ai) { if (!(this.aiSpy && this.aiTry(g, true))) g.plan.shift(); else if (this.t >= g.busy) this.idleBits(g, dt); return; }
      if (s.need && !g.hold) { g.plan.shift(); return; }
      if (s.a === A.TAKE) { g.plan.shift(); const p = this.pl(g), sl = p && p.t !== 'prop'; if (!p || g.hold && g.drink || this.spec && this.spec[0] === g.place && (sl ? this.spec[3] === g.slot : !G.PLAYON[p.skin])) return; this.pull(g, p); return; }
      if (s.a) { this.setAct(g, s.a, s.d); s.fired = true; if (!s.fn) g.plan.shift(); return; }
      if (s.w !== undefined) { s.w -= dt; if (g.spy && this.aiSpy) this.aiTry(g); if (s.w <= 0) g.plan.shift(); else this.idleBits(g, dt); }
    }
    // svečias užsiima salės daiktu tuo pačiu judesiu kaip šnipas, tik nieko nepaima ir nepakeičia
    pull(g, p) {
      const sp = G.specOf(this.map, p); if (!sp) return; const W = G.work(A.TAKE, sp.id), k = this.r() < .5 ? .6 : .8; let h = this.r.range(2, p.t === 'prop' ? 6 : 8);
      if (sp.id === 'tune') { const L = G.jam(this.r); h = W[1] * k + L.length * .42; g.tn = L.map((n, i) => [this.t + W[1] * k + i * .42 + .1, n]); }
      g.pb = 1; g.pi = this.spI(sp.id); this.setAct(g, A.TAKE, h + (W[0] - W[2]) * k); g.wk = this.t + h; g.par = k;
    }
    idleBits(g, dt) {
      if (this.t < g.busy || g === this.waiterTarget()) return; const r = this.r;
      if (g.drink && g.drink < 4 && r() < dt / 13) { this.sip(g); return; }
      if (g.hold && g.hold < 20 && !this.busyL(g) && r() < dt / (this.pl(g) && this.pl(g).t === 'shelf' ? 1.6 : 6)) { this.setAct(g, A.READ, 1.15); return; } // knygas varto visi
      if (g.drink && !g.hold && !g.rh && r() < dt / 40) { g.rh = 1; g.rht = this.t + r.range(3, 9); } // taurę į kitą ranką perima ir paprasti svečiai
      if (r() < dt / 9 && g.hold < 20 && !(g.hold && g.drink) && this.canWatch(this.pl(g))) { this.lookWatch(g); return; }
      const p = this.pl(g); if (p && p.t === 'conv' && g.drink === 1 && g !== this.spy && !this.gv && r() < dt / 70) { const n = this.present(p).find(o => o !== g && o.id && o !== this.spy && !this.human(o) && !o.staff && !o.drink && this.t >= o.busy && o !== this.waiterTarget() && !(this.mini && this.mini.who === o) && this.beside(g, o)); if (n) { this.give(g, n, 0); return; } } // taurę perduoda ir paprasti svečiai
      if (p && p.t === 'conv' && !g.hold) { if (r() < dt / 30) this.setAct(g, A.LAUGH, 1.6); else if (r() < dt / 75) this.setAct(g, A.PAT, 1.1); }
    }
    // taurės perdavimas: [kas, kam, kada, ar su nuodais, etapas]. Gavęs svečias iškart atsigeria, apnuodytas po 5 s susmunka
    give(a, b, tox) { a.gt = b.id; b.drink = 0; this.gv = [a.id, b.id, +this.t.toFixed(3), tox, 0]; this.setAct(a, A.GIVE, 1.2); this.setAct(b, A.TRAY, .9); b.busy = this.t + 1.1; }
    giveTick() {
      const v = this.gv; if (!v) return; const a = this.g[v[0]], b = this.g[v[1]], t = this.t - v[2];
      if (v[4] === 0 && t >= .6) { b.dk = a.dk; a.drink = 0; b.drink = 1; v[4] = 1; } else if (v[4] === 1 && t >= 1) { this.setAct(b, A.SIP, 1.7); b.drink = 2; if (v[3]) v[4] = 2; else this.gv = null; } else if (v[4] === 2 && t >= 6) { this.gv = null; this.poisoner = a.id; this.fall(b); }
    }
    fall(g) {
      if (this.offer && this.offer.to === g.id) this.endOffer(); this.leave(g); g.path = null; g.ord = null; g.plan = []; g.hold = 0; g.drink = 0; g.dead = 1; g.gone = 0; g.deadT = this.t; g.act = A.DEAD; g.an = (g.an + 1) % 10; g.end = g.busy = 1e9; this.ev('dead', { g: g.id });
      for (const o of this.g) if (o !== g && !o.dead && !o.staff && !o.path && this.t >= o.busy && !(this.mini && (o === this.spy || o === this.mini.who)) && !(this.of(o) || {}).mini && hyp(o.x - g.x, o.z - g.z) < 2.4) this.setAct(o, A.PANIC, 1.3); // greta stovintys krūpteli
    }
    victim() { // apnuodyta taurė skirta tik raundo pradžioje parinktam svečiui
      const s = this.spy, g = this.prey; return g.dead || g.path || this.t < g.busy && g.act !== A.WHISPER && g.act !== A.READ || g === this.waiterTarget() || !this.near(s, g) ? null : g;
      for (const g of this.g) { if (g === s || !g.id || g.staff || g.dead || g.path || this.t < g.busy && g.act !== A.WHISPER && g.act !== A.READ || g === this.waiterTarget() || g === this.contact && U('pass') || g === this.target && U('flirt') || no.includes(g.id) || !this.near(s, g)) continue; const d = hyp(g.x - s.x, g.z - s.z); if (d < bd) { bd = d; b = g; } } return b;
    }
    sip(g) { if (g === this.spy && this.tox) return; this.setAct(g, A.SIP, 1.7); g.drink++; } // po trečio gurkšnio tuščia taurė dingsta iš rankos (moveAll)
    // ---------- kas stovi greta ir kuri ranka arčiau ----------
    inConv(g) { const p = this.pl(g); return !!p && p.t === 'conv'; }
    // pinigai paduodami tik abiem stovint greta prie to paties daikto, bet ne pokalbio rate
    meets(a, b) { return !b.dead && a.there && b.there && a.place === b.place && Math.abs(a.slot - b.slot) === 1 && !this.inConv(a) && b !== this.waiterTarget(); }
    behind(a, b) { return Math.cos(Math.atan2(a.x - b.x, a.z - b.z) - b.yaw) < .68; } // nugarą pasieksi tik iš šono arba iš už nugaros
    beside(a, b) { if (a.place !== b.place || !a.there || !b.there) return false; const n = this.map.places[a.place].slots.length, d = Math.abs(a.slot - b.slot); return d === 1 || d === n - 1; }
    // užduočiai pakanka stovėti šalia bet kur salėje; pokalbio rate greta – gretimos vietos
    near(a, b) { return this.beside(a, b) || !this.aiSpy && !b.path && hyp(a.x - b.x, a.z - b.z) < 1.2; }
    // kur atsistoti šalia žmogaus: laisva greta esanti pokalbio vieta [vieta, lizdas, jau tame pačiame pokalbyje] arba laisvas grindų taškas [x, z]
    wayTo(w, back) {
      const s = this.spy, p = this.pl(w), same = p && s.there && s.place === p.id; if (p && p.t === 'conv' && (same || !this.aiSpy && hyp(w.x - s.x, w.z - s.z) < 4.5)) { const i = this.sideSlot(p, w); if (i >= 0) return [p.id, i, same]; }
      if (this.aiSpy || w.path || hyp(w.x - s.x, w.z - s.z) > 4.5) return null; const b = this.beside1(w, back); return b && { 0: b.x, 1: b.z, 2: false, pt: 1 };
    }
    beside1(w, back) { // laisvas grindų taškas greta žmogaus
      const s = this.spy; let b = null, bd = 1e9;
      for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * Math.PI, q = { x: w.x + Math.sin(a) * .84, z: w.z + Math.cos(a) * .84 }; if (!this.nav.free(q.x, q.z) || back && !this.behind(q, w) || this.g.some(g => g !== s && g !== w && hyp(g.x - q.x, g.z - q.z) < .5)) continue; const d = hyp(q.x - s.x, q.z - s.z); if (d < bd) { bd = d; b = q; } }
      return b;
    }
    // žaidėjui siūloma tik „Atsistoti šalia“, kai jis jau toje pačioje vietoje; iki ten nueiti jis nusprendžia pats, todėl „Prieiti“ naudoja tik kompiuteris
    offers() { const s = this.spy; return this.actions().filter(a => !/^close/.test(a.id) || a.id === 'closeph' || s.there && { closer: this.target, closep: this.contact, closeh: this.contact, closeg: this.prey, closea: this.g[0] }[a.id].place === s.place); }
    approach(w, back) { if (!this.aiSpy && this.spy.there && w.place === this.spy.place && this.wantSlot(this.map.places[w.place], w) !== undefined) { this.goto(w.place, undefined, w); return; } const k = this.wayTo(w, back), s = this.spy; if (!k) return; if (!k.pt) { this.goto(k[0], k[1]); return; } if (this.settle(['point', k[0], k[1]])) return; this.leave(s); this.go(s, k[0], k[1]); }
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
    full(g) { const K = this.of(g); return !!K && (!!K.mini && K.mini.id !== 'list' || this.t < g.busy); } // šnipas dirba: padavėjas prie jo neina
    waiterTick(dt) {
      const w = this.waiter, H = this.hail, hg = H && this.g[H.to], call = !!H && this.t >= H.t && hg.there && !hg.path && hg.hold < 20 && !this.full(hg); if (H && (this.t > H.till || hg.dead)) { this.hail = null; return; }
      if (call && !this.offer && (w.st === 'pick' || w.st === 'arrive' && w.to !== hg.id)) { w.path = null; w.st = 'pick'; w.wait = 0; } /* pakviestas meta kitus reikalus */ if (w.path) return;
      if (w.wait > 0) { if (w.st === 'pick' && !this.offer && this.g.some(q => q !== w && !q.path && hyp(q.x - w.x, q.z - w.z) < .5)) { for (let i = 0; i < 12; i++) { const p = this.rndPoint(); if (!this.map.places.some(o => o.slots.some(q => hyp(q.x - p.x, q.z - p.z) < .6))) { this.go(w, p.x, p.z); return; } } } w.wait -= dt; return; } // nestovi kitame žmoguje
      if (w.st === 'pick') {
        const o = this.g.filter(g => g !== w && g.there && !g.path && g.hold < 20 && !this.full(g) && this.t - g.lastOffer > (this.wish === 'list' && g === this.spy ? 5 : 28)); if (!o.length && !call) { w.wait = 2; return; }
        o.sort((a, b) => a.lastOffer - b.lastOffer); const due = this.m.list && !this.m.list.done && o.includes(this.spy) && this.t - Math.max(0, this.spy.lastOffer) > this.cfg.time * .25; const v = this.pv, dv = v && v.on && v.m.list && !v.m.list.done && o.includes(v.spy) && this.t - Math.max(0, v.spy.lastOffer) > this.cfg.time * .25; const g = call ? hg : (due && this.r() < .6 || this.wish === 'list' && o.includes(this.spy)) ? this.spy : dv && this.r() < .6 ? v.spy : this.r.pick(o.slice(0, 5)); let best = null, bd = 1e9;
        for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI, x = g.x + Math.sin(a) * .85, z = g.z + Math.cos(a) * .85; if (!this.nav.free(x, z)) continue; if (this.g.some(q => { if (q === g || q === w) return false; const p = q.place >= 0 && this.map.places[q.place].slots[q.slot]; return hyp(q.x - x, q.z - z) < .5 || p && hyp(p.x - x, p.z - z) < .5; })) continue; const front = Math.abs(angd(g.yaw, Math.atan2(x - g.x, z - g.z))); const d = hyp(x - w.x, z - w.z) * .2 + (front > 2.4 ? 2 : front); if (d < bd) { bd = d; best = { x, z }; } }
        if (!best) { w.wait = 1; return; } w.to = g.id; this.go(w, best.x, best.z); w.st = 'arrive'; return;
      }
      if (w.st === 'arrive') {
        const g = this.g[w.to]; if (!g.there || g.path || this.full(g) || hyp(g.x - w.x, g.z - w.z) > 1.4) { w.st = 'pick'; w.wait = .5; return; }
        this.offer = { to: g.id, until: this.t + this.r.range(4.6, 5.5), dec: this.t + [this.r.range(.9, 2.2), this.r.range(2.2, 4.8), 99][this.r() < .62 ? 0 : this.r() < .7 ? 1 : 2] }; g.lastOffer = this.t; if (this.hail && this.hail.to === g.id) this.hail = null; w.look = g.id; this.setAct(w, A.OFFER, 5.5); w.st = 'offer'; return;
      }
      if (w.st === 'offer') {
        const g = this.waiterTarget(); if (!g) { w.st = 'pick'; w.wait = this.r.range(1.5, 4); w.look = -1; return; }
        if (!g.there || g.path) { this.endOffer(); return; }
        if (this.t > this.offer.until) { this.setAct(g, A.REFUSE, .9); this.endOffer(); return; }
        if (this.human(g) || g.spy && this.after.length) return;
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
        if (g.drink > 3 && g.act !== A.SIP) g.drink = 0; if (g.rh && (!g.drink || this.t > g.rht && this.t >= g.busy && !(this.of(g) || {}).mini)) g.rh = 0;
        if (g.path) {
          if (this.t < g.busy) { if (g.act === A.BUG) this.face(g, this.g[0], dt); continue; }
          const p = g.path[0], dx = p.x - g.x, dz = p.z - g.z, d = hyp(dx, dz), last = g.path.length === 1;
          if (d < (last ? .06 : .18)) {
            g.path.shift();
            if (!g.path.length) { g.path = null; g.act = A.IDLE; if (last) { g.x = g.place >= 0 ? p.x : g.x; g.z = g.place >= 0 ? p.z : g.z; } if (g.place >= 0) { g.there = true; g.arr = this.t; if (!this.human(g)) this.planAt(g, this.map.places[g.place]); } }
            continue;
          }
          let vx = dx / d, vz = dz / d; if (g.bn !== p || d < g.bd - .02) { g.bn = p; g.bd = d; g.stuck = 0; } else g.stuck += dt;
          if (this.t - (g.rp || 0) > .5 && (g.stuck > .35 || !last && !this.nav.line(g.x, g.z, p.x, p.z, .15))) { const e = g.path[g.path.length - 1], n = g.stuck; this.go(g, e.x, e.z); if (n > .35) g.av = this.t + 1; g.bn = null; continue; } // kelias užstotas ar nublokštas nuo jo: randa naują
          if (d > .5 && this.t > (g.av || 0)) for (const o of this.g) { if (o === g || o.gone) continue; const ox = o.x - g.x, oz = o.z - g.z, od = hyp(ox, oz); if (od < .85 && od > .01 && (ox * vx + oz * vz) / od > .3) { const side = (vx * oz - vz * ox) > 0 ? 1 : -1, k = (.85 - od) * 1.8; const nx = vx + side * vz * k, nz = vz - side * vx * k, n = hyp(nx, nz); if (this.nav.free(g.x + nx / n * .3, g.z + nz / n * .3, .2)) { vx = nx / n; vz = nz / n; } } }
          this.step(g, vx, vz, dt, d);
        } else if ((this.of(g) || {}).move && this.t >= g.busy && !(g === this.spy ? this.settle() : this.as(() => this.settle()))) {
          const mv = this.of(g).move; if (g.place >= 0) this.leave(g); this.step(g, mv.x, mv.z, dt, 9);
        } else {
          let ty = null;
          if (this.offer && this.offer.to === g.id) ty = Math.atan2(this.waiter.x - g.x, this.waiter.z - g.z) * .5 + g.yaw * .5, ty = g.yaw + angd(g.yaw, Math.atan2(this.waiter.x - g.x, this.waiter.z - g.z)) * .4;
          else if (g.there) ty = this.map.places[g.place].slots[g.slot].yaw;
          if (g.act === A.POISON && g.there && Math.cos(this.map.places[g.place].slots[g.slot].yaw) < -.5) ty = Math.PI - 1; // nuodus lašina pasisukę šonu: iš lauko matosi buteliukas
          if (g.hold && g.hold < 20 && g.there && this.map.places[g.place].t === 'shelf' && g.act !== A.REACH) { const q = this.map.places[g.place].slots[g.slot], sx = Math.sin(q.yaw), sd = Math.abs(sx) > .5 ? Math.sign(sx) : g.slot ? 1 : -1; ty = Math.atan2(sd * .9, -.44); } // skaito pasisukę šonu: iš lauko matosi puslapiai
          if (this.gv && this.t - this.gv[2] < 1.1 && this.gv.indexOf(g.id) >= 0 && this.gv.indexOf(g.id) < 2) { const o = this.g[this.gv[g.id === this.gv[0] ? 1 : 0]]; ty = Math.atan2(o.x - g.x, o.z - g.z); }
          if (g === this.waiter && this.offer) { const o = this.g[this.offer.to]; ty = Math.atan2(o.x - g.x, o.z - g.z); }
          if (g.act === A.BUG && !g.there) this.face(g, this.g[0], dt);
          if (this.of(g) && (g.act === A.WHISPER || g.act === A.FLIRT)) { const w = g.act === A.FLIRT ? this.of(g).target : this.contact; if (g.place !== w.place || !g.there) ty = Math.atan2(w.x - g.x, w.z - g.z) + (g.drink ? .6 : -.6); } // šalia rato: pasisuka laisva ranka
          if (ty !== null) g.yaw += clamp(angd(g.yaw, ty), -4.2 * dt, 4.2 * dt);
        }
      }
    }
    face(g, o, dt) { g.yaw += clamp(angd(g.yaw, Math.atan2(o.x - g.x, o.z - g.z)), -4 * dt, 4 * dt); }
    step(g, vx, vz, dt, maxd) {
      const ty = Math.atan2(vx, vz), a = angd(g.yaw, ty); g.yaw += clamp(a, -5.5 * dt, 5.5 * dt);
      const v = Math.min(g.spd * dt * (Math.abs(a) > 1.2 ? .35 : 1), maxd), N = this.nav, at = N.room(g.x, g.z), w = g.path && g.path.length === 1 && maxd < 1.2 ? Math.min(.2, N.room(g.path[0].x, g.path[0].z)) : .2; // į vietą prie pat daikto galima prieiti arčiau
      const ok = (x, z) => { const r = N.room(x, z); return r >= w || r >= at - 1e-6 && r < .2; }, to = (x, z) => ok(x, z) && (g.x = x, g.z = z, true);
      to(g.x + vx * v, g.z + vz * v) || Math.abs(vx) > .05 && to(g.x + vx * v, g.z) || Math.abs(vz) > .05 && to(g.x, g.z + vz * v) || [.6, -.6, 1.2, -1.2].some(q => g.path && to(g.x + (vx * Math.cos(q) + vz * Math.sin(q)) * v, g.z + (vz * Math.cos(q) - vx * Math.sin(q)) * v));
      if (g.act !== A.WALK) { g.act = A.WALK; g.an = (g.an + 1) % 10; } g.end = this.t + .15; g.look = -1;
    }

    // ---------- šnipo veiksmai ----------
    actions() {
      const s = this.spy, out = [], add = (id, n, m, test) => out.push({ id, n, m, test });
      const V = this.pv, ac = !!this.acting, cuff = () => { if (!ac && this.cfg.pr && !this.cuffed && this.t < this.cuffT) add('cuff', 'Apsimesti'); return out; };
      if (this.over || this.t < s.busy || this.after.length) return cuff(); const off = ac ? !!V.cuff : !!V && !!V.on && !!V.mini && this.contact === V.spy; // provokatorius misijos nesiima, kol nepasitaisė rankogalio; dirbančio ryšininko šnipas nekalbina
      const p = this.pl(s), M = id => this.m[id] && !this.m[id].done && !(off && (ac || id === 'pass' || id === 'hand')) && (this.known || id !== 'pass' && id !== 'hand'), ready = this.t > this.missCd;
      // viena ranka – vienas daiktas: jei laisvos rankos nėra, veiksmas rodomas užrakintas (2 – trukdo taurė, 3 – knyga)
      const T = (id, m, n, lock = s.hold ? this.busyL(s) : 0) => { if (M(m) && ready) add(id, n, m, lock || 1); };
      if (M('list') && ready && s.there && !s.path && !this.move && !this.offer && !this.hail && !(this.waiter.st === 'arrive' && this.waiter.to === s.id) && !this.tox) add('hail', 'Pakviesti padavėją', null, s.hold >= 20 || s.hold && s.drink ? 2 : 0); // tik kol reikia sąrašo
      if (this.offer && this.offer.to === s.id) { T('list', 'list', 'Nugvelbti svečių sąrašą', this.busyL(s)); if (!this.busyL(s)) add('take', 'Paimti gėrimą'); add('refuse', 'Atsisakyti'); }
      const still = !s.path && !this.move, C = this.contact, F = this.target, B = this.g[0], go = (id, m, w, back) => { if (!M(m) || !still) return; const here = s.there && s.place === w.place && s.place >= 0, k = here && this.wantSlot(p, w) !== undefined || this.wayTo(w, back); if (k) add(id, (here ? 'Atsistoti šalia ' : 'Prieiti prie ') + { bug: 'ambasadoriaus', pass: 'ryšininko', flirt: 'simpatijos', poison: 'taikinio' }[m], m); };
      if (this.meets(s, C)) T('hand', 'hand', 'Paduoti pinigus'); else if (M('hand') && still && C.there && this.nextTo(C) >= 0) add('closeh', 'Atsistoti šalia ryšininko', 'hand');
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
        if (!s.hold) { if (!(ac && this.stolen && this.stolen[0] === this.idolC())) T('steal', 'steal', 'Pavogti statulėlę'); add('book', 'Paimti knygą'); }
        else add('bookput', 'Grąžinti knygą');
      }
      if (s.hold && s.hold < 20 && !this.busyL(s) && !s.path && !this.move) { add('read', 'Versti puslapį');
      }
      { const sp = G.specOf(this.map, p); if (sp && s.hold < 20) T('spec', sp.id, sp.act); }
      if (p && p.t === 'bar' && !this.busyL(s)) add('order', 'Užsisakyti gėrimą');
      if (p && p.t === 'bar' && s.drink && s.drink < 4 && !this.tox) T('poison', 'poison', 'Įlašinti nuodų');
      if (p && p.t === 'bar' && s.hold < 20 && !this.tox) { if (s.slot === 1 || s.slot === 2) { if (!this.g.some(g => g !== s && g.act === A.CALL && g.place === p.id)) T('phone', 'phone', 'Paskambinti'); } else if (M('phone') && !this.move && (this.used(p).size < 4 && [1, 2].some(i => !this.used(p).has(i)) || this.yielders(p, [1, 2]).length)) add('closeph', 'Atsistoti prie telefono', 'phone'); }
      if (this.tox && s.drink && !this.gv) { const w = this.victim(); if (w) add('give', 'Paduoti gėrimą: ' + w.L.n, 'poison'); else if (!this.near(s, this.prey)) go('closeg', 'poison', this.prey); }
      if (s.drink && s.drink < 4 && !this.tox) add('sip', `Gurkštelėti (liko ${4 - s.drink})`);
      if (still && !this.sig && this.t > (this.sigCd || 0) && this.cand.some(i => this.isCand(this.g[i]) && this.sigNear(this.g[i]))) add('ear', 'Pasikrapštyti ausį', 'ident', s.hold && s.drink ? 2 : 0);
      if (p && p.t === 'conv') add('laugh', 'Nusijuokti');
      if (this.cd === null && s.hold < 20 && !s.path && !this.move && this.canWatch(p)) this.t > this.watchCd ? add('watch', 'Laikrodis (+laiko)', null, s.hold && this.busyL(s) || 1) : add('watch', 'Laikrodis', null, s.hold && this.busyL(s) || 0); // žiūrėti galima kiek norima; laiko prideda ne dažniau kaip kas 30 s
      if (!ac && this.canCall && !s.path && !this.move) add('call', 'Iškviesti užstojimą', null, s.hold && s.drink ? 2 : this.pass || this.passNext() && this.coverAt(this.passN, this.passI + 1) - this.t < 12 ? 4 : 0); // kartą per raundą; 4 – užstojimas jau čia arba tuoj bus
      return cuff();
    }
    // q: 2 puikiai, 1 gerai, 0 nepavyko
    do(id, q = 1) {
      const s = this.spy, mi = this.mini; if (mi && mi.id !== id) return false; const o = mi ? mi.o : this.actions().find(a => a.id === id); if (!o || o.test > 1) return false; this.mini = null; if (id === 'cuff') { this.cuffed = this.cuffQ = 1; this.cuffT = 0; return true; } if (mi && !this.acting) this.cuffCan();
      // po minižaidimo judesys tęsiamas nuo darbo pabaigos, be jo – parodomas visas
      const act = (a, k, touch = 0, wk = 1) => { const W = G.work(a, o.m); if (!mi) { if (wk) this.secret(a, W[0], k, touch); else this.setAct(s, a, W[0]); return this.t; } s.par = wk ? k : 1; s.end = s.busy = this.t + (W[0] - W[2]) * (wk ? k : 1); return this.t - W[2] * k; };
      if (o.test && q === 0 && !this.acting) {
        this.setAct(s, A.FUMBLE, 1.3); this.missCd = this.t + (this.only ? 2 : 6); if (id === 'watch') this.watchCd = this.t + (this.only ? 2 : 10);
        this.ev('fumble', { m: o.m || 'watch' }); this.log.push([+this.t.toFixed(1), o.m || 'watch', 0]); if (id === 'list') this.endOffer(); return true;
      }
      const WK = mi && G.work({ pass: A.WHISPER, bug: A.BUG, inspect: A.LOUPE, swap: A.SWAP, print: A.PRINT, list: A.LIST, filmget: A.FILM, filmput: A.FILM, steal: A.STEAL, poison: A.POISON, phone: A.CALL, hand: A.HAND, spec: o.m === 'signal' ? A.WAVE : A.TAKE }[id], o.m), k = mi ? WK ? Math.min(q === 2 ? .6 : .8, (id === 'filmget' ? .35 : q === 2 ? 1 : 1.4) / (WK[0] - WK[2])) : .8 : q === 2 ? G.FAST : 1, p = this.pl(s); // po minižaidimo judesys baigiamas ne ilgiau kaip per sekundę
      const prog = (m, v) => { const x = this.m[m]; x.p = Math.min(1, x.p + v); this.log.push([+this.t.toFixed(1), m, q]); this.missCd = this.t + 2.5; if (x.p >= .999) { x.done = true; x.t = this.t; this.ev('mission', { m }); this.checkDone(); } };
      if (this.acting && o.m && o.test) return this.mime(id, o, q, act, k);
      switch (id) {
        case 'list': { const t0 = act(A.LIST, k); this.listT = t0 + .45 * k; } this.list = 0; this.offer.until = this.t + 9; this.waiter.end = this.waiter.busy = s.end + .2; this.later(['list']); prog('list', 1); break;
        case 'take': this.take(s); break;
        case 'refuse': this.setAct(s, A.REFUSE, .9); this.endOffer(); break;
        case 'pass': act(A.WHISPER, k, this.contact.id); { const w = this.contact, c = p && this.conv[p.id]; if (c && w.place === p.id) { c.sp = s.id; c.next = s.end + .1; } w.busy = Math.max(w.busy, s.end + .1); } if (!mi) this.ev('pass', { q }); prog('pass', 1); break;
        case 'closer': this.approach(this.target); break;
        case 'closep': this.approach(this.contact); break;
        case 'ear': this.setAct(s, A.EAR, 1.3); this.sigCd = this.t + 4; this.sig = { t: this.t, x: this.contact.x, z: this.contact.z, ids: this.cand.filter(i => this.isCand(this.g[i]) && this.sigNear(this.g[i])) }; break;
        case 'closeh': { const C = this.contact, i = this.nextTo(C); if (i < 0) break; if (this.used(this.map.places[C.place]).has(i)) this.makeRoom(this.map.places[C.place], [i]); this.goto(C.place, i); break; }
        case 'hand': act(A.HAND, k, this.contact.id); this.contact.busy = Math.max(this.contact.busy, s.end + .1); prog('hand', 1); { const w = this.contact; if (!w.plan.length) w.plan = [{ w: this.r.range(3, 9) }]; } break;
        case 'closeg': this.approach(this.prey); break;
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
        case 'spec': { const t0 = o.m === 'signal' ? act(A.WAVE, k, 0, 0) : act(A.TAKE, k, this.spI(o.m)); this.spec = [p.id, +t0.toFixed(2), k, s.slot]; } prog(o.m, 1); break;
        case 'order': this.setAct(s, A.ORDER, 1.3); this.after = [{ w: 1.2 }, { a: A.TRAY, d: .8, fn: ['drink'] }]; break;
        case 'sip': this.sip(s); break;
        case 'call': this.passK = this.passN; this.passN = this.t + 10 - this.coverAt(0, this.passI + 1); this.lookWatch(s, A.RADIO, 2); break; // šnipas pakelia laikrodį prie burnos ir į jį kalba; vaizdas užstojamas lygiai po 10 s; įprastas trukdis lieka savo laiku
        case 'laugh': this.setAct(s, A.LAUGH, 1.6); break;
        case 'hail': this.hail = { to: s.id, t: +(this.t + this.r.range(3, 6)).toFixed(2), till: this.t + 40 }; this.setAct(s, A.HAIL, s.drink ? 1.9 : 1.4); break; // sekundei pakelia ranką; padavėjas ateina po kelių sekundžių
        case 'watch': this.lookWatch(s); if (this.t <= this.watchCd) break; this.watchN++; this.watchCd = this.t + 30; if (this.cd === null) this.left += q === 2 ? 25 : 12; this.ev('time', { v: q === 2 ? 25 : 12 }); if (this.only === 'watch') prog('watch', 1); break;
      }
      return true;
    }
    idolC() { const s = this.spy; return s.place * 2 + s.slot; }
    checkDone() { if (this.cd === null && this.missions.filter(m => this.m[m].done).length >= this.need) { this.cd = 10; this.ev('countdown'); } }
    // misijos žmogus lieka pokalbyje, kol ten stovi (ar ateina) šnipas, dar nebaigęs jo misijos; paskui išeina ne iškart, kad neišduotų
    awaited(g) { const s = this.spy, v = this.pv; if (v && v.on && g !== v.spy && v.spy.place >= 0 && v.spy.place === g.place && (g === this.g[0] && v.m.bug && !v.m.bug.done || g === v.target && v.m.flirt && !v.m.flirt.done)) return true; if (g !== s && this.isCand(g) && (s.place >= 0 && s.place === g.place || this.sig && this.sig.ids.includes(g.id))) return true; return g !== s && s.place >= 0 && s.place === g.place && [['bug', this.g[0]], ['flirt', this.target], ['pass', this.contact], ...(this.tox ? [['poison', this.prey]] : [])].some(([m, w]) => w === g && this.m[m] && !this.m[m].done); }
    // pilname pokalbyje šnipui vietą užleidžia vienas paprastas svečias
    yielders(p, at) { const s = this.spy, R = this.acting || this, V = this.pv && this.pv.on ? this.pv : null, no = [R.contact, R.target, R.m.poison && !R.m.poison.done && R.prey, this.waiterTarget(), R.mini && R.mini.who, ...(V ? [R.spy, V.spy, V.target] : [])], cd = g => !!R.m.ident && !R.m.ident.done && this.cand.includes(g.id) && !this.ruled[g.id]; return p.t !== 'conv' && p.t !== 'prop' && !at ? [] : this.g.filter(g => g.place === p.id && (!at || at.includes(g.slot)) && g !== s && g.id && !g.staff && !no.includes(g) && !cd(g) && !Object.values(this.crew || {}).some(c => c.g === g.id) && !(this.gv && this.gv.indexOf(g.id) >= 0 && this.gv.indexOf(g.id) < 2)); }
    makeRoom(p, at) {
      const L = this.yielders(p, at), f = L.filter(g => this.t >= g.busy), g = L.length && this.r.pick(f.length ? f : L); if (!g) return false;
      g.ord = null; g.plan = []; g.alone = 0; g.path = null; const o = this.freePlaces(g).filter(q => q.id !== p.id); if (o.length) this.walkTo(g, this.r.pick(o)); else { const q = this.rndPoint(); this.leave(g); this.go(g, q.x, q.z); g.plan = [{ w: 4 }]; } return true;
    }
    // kur šioje vietoje reikia misijai: greta jos žmogaus (jei vieta užimta – kas nors ją užleidžia) arba prie telefono. undefined – niekur arba jau ten
    // who – tik šalia šio žmogaus (mygtukas „Atsistoti šalia“)
    wantSlot(p, who) {
      const s = this.spy, here = s.place === p.id, U = k => this.m[k] && !this.m[k].done, hum = !this.aiSpy;
      if (!who && p.t === 'bar' && U('phone') && !(here && (!hum || s.slot === 1 || s.slot === 2))) { const u = this.used(p); return [1, 2].find(i => !u.has(i)) ?? (hum ? [1, 2].find(i => this.yielders(p, [i]).length) : undefined); }
      for (const [k, w] of [['bug', this.g[0]], ['flirt', this.target], ['pass', this.contact], ['hand', this.contact], ...(this.tox ? [['poison', this.prey]] : [])]) {
        if (!U(k) || who && w !== who || w.place !== p.id || here && (!hum || (k === 'bug' ? hyp(w.x - s.x, w.z - s.z) < 1.1 && this.behind(s, w) : k === 'hand' ? this.meets(s, w) : this.near(s, w))) || (k === 'hand' ? p.t === 'conv' || !this.letterOut : !hum && p.t !== 'conv') || k === 'pass' && hum && !this.known) continue;
        const n = p.slots.length, u = this.used(p), i = p.t !== 'conv' ? this.nextTo(w) : hum && this.sideSlot(p, w) < 0 ? [1, n - 1].map(d => (w.slot + d) % n).find(j => this.yielders(p, [j]).length) ?? -1 : this.sideSlot(p, w); if (i >= 0 && (hum || !u.has(i))) return i;
      }
    }
    goto(pid, slot, who) { const s = this.spy; if (this.over || this.mini) return false; const p = this.map.places[pid]; if (slot === undefined) { slot = this.wantSlot(p, who); if (slot !== undefined && !(s.place === pid && slot === s.slot) && this.used(p).has(slot) && !this.makeRoom(p, [slot])) slot = undefined; }
      if (p.t === 'statue' && s.place === pid && slot === undefined) { const u = this.used(p), f = [1, 2].map(i => (s.slot + i) % p.slots.length).filter(i => !u.has(i)); slot = f.find(i => !this.inspected[p.s0 + i]) ?? f[0]; if (slot === undefined) return false; } // prie to paties stalo – kita statulėlė
      if (s.place === pid && (slot === undefined || slot === s.slot)) return false; if (this.used(p).size >= p.slots.length && !this.makeRoom(p)) return false; this.move = null; if (this.settle(['goto', pid, slot === undefined ? null : slot])) return true; return this.walkTo(s, p, slot); }
    gotoPoint(x, z) { const s = this.spy; if (this.over || this.mini) return; const n = this.nearSlot(.6, x, z); if (n) { this.goto(n[0], n[1]); return; } if (this.settle(['point', x, z])) return; if (!this.nav.free(x, z)) { const [i, j] = this.nav.cell(x, z); x = this.nav.X(i); z = this.nav.Z(j); } if (s.place >= 0) this.leave(s); this.go(s, x, z); }
    nearSlot(d, x = this.spy.x, z = this.spy.z) { let b = null, bd = d; for (const p of this.map.places) { const u = this.used(p); p.slots.forEach((q, i) => { const k = hyp(q.x - x, q.z - z); if (!u.has(i) && k < bd) { bd = k; b = [p.id, i]; } }); } return b; }
    steer(v) { if (this.mini) { this.move = null; return; } const was = this.move; this.move = v; if (was && !v && !this.spy.path && this.spy.place < 0) { const n = this.nearSlot(.8); if (n) this.goto(n[0], n[1]); } if (v) this.cut(); if (v && this.spy.path) { this.spy.path = null; this.leave(this.spy); } }

    // ---------- kompiuterio valdomas šnipas ----------
    // su apnuodyta taure eina tiesiai prie taikinio; jei greta jo nėra vietos, kas nors ją užleidžia – kaip ir žaidėjui
    seek(s) {
      const w = this.prey, p = this.pl(w); if (this.t < (this.seekT || 0) || s.hold || w.dead || w.path || !w.there || !p || p.t !== 'conv' || s.place === p.id && this.beside(s, w)) return false; this.seekT = this.t + 4;
      const n = p.slots.length; let i = this.sideSlot(p, w); if (i < 0 && this.makeRoom(p, [1, n - 1].map(d => (w.slot + d) % n))) i = this.sideSlot(p, w); if (i < 0) return false; s.plan = []; return !!this.goto(p.id, i);
    }
    aiWeight(p, w) {
      const U = id => this.aiFor(id), mem = this.g.filter(g => g.place === p.id); let k = .5;
      if (U('ident') && mem.some(g => this.isCand(g) && g.there)) k = 5; if (p.t === 'conv') { if (U('pass') && this.known && mem.includes(this.contact)) k = 5; if (U('flirt') && mem.includes(this.target)) k = 5; if (U('bug') && mem.includes(this.g[0])) k = 5; }
      if (p.t === 'statue' && (U('swap') || U('inspect') || U('print'))) k = 3;
      if (p.t === 'shelf' && U('film')) k = this.film < 0 ? 3 : this.film !== p.sh ? 6 : .1;
      if (U('poison')) { if (this.tox) { if (p.t === 'conv' && mem.includes(this.prey)) k = 6; } else if (p.t === 'bar') k = Math.max(k, 5); }
      if (G.isWin(p) && (this.only === 'watch' || this.aiK.pick && this.t > this.watchCd && this.cd === null && this.left < G.AI.spy.wl)) k = this.only ? 9 : 2.5;
      if (p.t === 'bar' && U('phone')) k = Math.max(k, 4);
      if (p.t === 'shelf' && U('steal')) k = Math.max(k, 3);
      { const sp = G.specOf(this.map, p); if (sp && U(sp.id)) k = 6; }
      return w * (k > .5 && this.aiK.pick ? k * (1 + G.AI.spy.hurry * this.aiPress) : k);
    }
    // Šnipo sprendimai. Lygis (G.AI.spyLv): care – ar žiūri, kur nukreiptas snaiperio taikiklis; pick – ar renkasi saugiausias misijas; cover – ar naudojasi užstojimais; q – [puikiai, bent gerai].
    get aiK() { return G.AI.spyLv[this.aiSpy] || G.AI.spyLv[1]; }
    aiCost(m) { const c = G.AI.cost; return c[m] ?? (G.MISSIONS[m] && G.MISSIONS[m].map ? c.spec : .5); }
    aiRisk(m) { const c = G.AI.risk; return c[m] ?? (G.MISSIONS[m] && G.MISSIONS[m].map ? c.spec : .5); }
    // kurias misijas verta daryti: tiek pigiausių, kiek dar reikia
    aiWant() {
      const n = this.missions.filter(m => this.m[m].done).length; if (this.want && this.want.n === n) return this.want.l; const U = this.missions.filter(m => !this.m[m].done), w = U.map(m => [m, this.aiCost(m) + (this.known || m !== 'pass' && m !== 'hand' ? 0 : G.AI.cost.ident) + (G.AI.rnd ? this.r() * 9 : 0)]).sort((a, b) => a[1] - b[1]);
      const l = this.aiK.pick ? w.slice(0, Math.max(1, this.need - n) + (G.AI.spy.spare || 0)).map(q => q[0]) : U; this.want = { n, l }; return l;
    }
    get aiPress() { const P = G.AI.spy, n = this.missions.filter(m => this.m[m].done).length; return clamp((P.s1 - this.left / Math.max(1, this.need - n)) / Math.max(5, P.s1 - P.s0), 0, 1); } // 0 – laiko daug, 1 – reikia skubėti
    // pokalbyje, kuriame nėra ką veikti, neužsibūna
    aiBored(g) { const p = this.pl(g), K = this.aiK; if (!K.pick || this.only || this.cd !== null || !p || this.t < this.missCd || this.t - g.arr < G.AI.spy.stay * (.6 + (g.arr * 7 % 1) * .8) * (1 - .6 * this.aiPress)) return false; const M = this.present(p); return !(M.some(q => this.isCand(q)) && this.aiFor('ident') || M.includes(this.contact) && this.known && this.aiFor('pass') || M.includes(this.target) && this.aiFor('flirt') || M.includes(this.g[0]) && this.aiFor('bug') || this.tox && M.includes(this.prey)); }
    aiFor(m) { return m === 'ident' ? this.open('ident') && this.aiWant().some(k => k === 'pass' || k === 'hand') : this.open(m) && this.aiWant().includes(m); }
    aiLook() { const s = this.spy; if (this.blind) return 0; const L = this.gz; if (!L || !L.length) return .5; let v = 0; for (let i = 0; i + 1 < L.length; i += 2) v = Math.max(v, Math.exp(-((hyp(L[i] - s.x, L[i + 1] - s.z) / G.AI.spy.gr) ** 2))); return .25 + .75 * v; }
    aiCover() { if (this.pass) { const e = this.coverAt(this.pass[0], this.pass[1]) - this.t; if (e > 0) return e; } const q = this.passNext(); return q ? this.coverAt(q[0], q[1]) - this.t : 99; } // kiek liko iki užstojimo
    aiTry(g, force) {
      if (this.t < g.busy) return; const P = G.AI.spy, K = this.aiK, only = !!this.only; if (this.aiC > this.t) return force && this.aiWait; this.aiC = this.t + .2; const done = v => { this.aiWait = v; if (!v) this.aiW0 = 0; return v; };
      if (this.cd !== null && K.pick) return done(false);
      const all = this.actions().filter(a => a.m || this.only === a.id && ['watch', 'call'].includes(a.id) && !this.m[a.id].done), o = all.filter(a => !(a.test > 1)); 
      if (this.only === 'list' && this.t > this.nextAi && !g.drink && this.actions().some(a => a.id === 'hail' && !a.test)) { this.do('hail'); return done(false); } // pamokoje parodomas ir kvietimas
      if (!o.length) { if (this.t >= this.nextAi && !this.tox && all.some(a => a.test === 2) && g.drink && g.drink < 4) { this.sip(g); return done(true); } return done(this.aiExtra(null)); }
      if (only) { if (this.t < this.nextAi && !(force && this.t > this.missCd)) return done(false); this.aiDo(this.r.pick(o).id); return done(false); }
      const pr = this.aiPress; if (!this.aiW0) { this.aiW0 = this.t; this.aiEye = this.r() < K.care * (1 - G.AI.oops[this.aiSpy || 1]) ? 1 : 0; } const look = this.aiEye ? this.aiLook() : 0; // ar šį kartą pagalvojo apie snaiperį
      const L = o.map(a => { const w = K.pick ? this.aiFor(a.m) || a.id === 'give' : true; return [a, (P.c0 + this.aiRisk(a.m)) * look * (w ? 1 : P.ex)]; }).sort((a, b) => a[1] - b[1]), [a, risk] = K.pick ? L[0] : this.r.pick(L);
      const ready = this.t > this.missCd && (this.t >= this.nextAi || this.blind && this.t > this.missCd || force && this.t > (this.lastAi || 0) + P.gap); 
      if (ready && risk < P.t0 + P.t1 * pr) { this.lastAi = this.t; this.aiDo(a.id); return done(false); }
      // laukia, kol snaiperis nusisuks ar vaizdas bus užstotas
      const e = this.aiCover(), wait = this.aiEye && this.t - this.aiW0 < P.wait * (1 - pr) || this.aiEye && K.cover && e < P.wait; if (!wait) return done(this.aiExtra(null));
      if (K.cover && risk > P.cr && e > P.wait) this.aiExtra(a); const s = g.plan[0]; if (s && s.w !== undefined) s.w = Math.max(s.w, 1.5); if (s && s.conv) s.until = Math.max(s.until, this.t + 1.5); return done(true);
    }
    // pagalba be misijos: laikrodis prie lango, kai trūksta laiko, ir vienkartinis užstojimo iškvietimas
    aiExtra(a) {
      const P = G.AI.spy, K = this.aiK; if (this.only || this.cd !== null || this.t < this.missCd) return false; const A_ = id => this.actions().some(x => x.id === id && !(x.test > 1));
      if (a && K.cover && this.left > 25 && A_('call')) { this.do('call'); return true; }
      if (K.pick && this.aiFor('list') && this.aiLook() < .35 && this.t - Math.max(0, this.spy.lastOffer) > 15 && A_('hail')) { this.do('hail'); return true; }
      if (K.pick && this.t > this.watchCd && this.left < P.wl && A_('watch')) { this.aiDo('watch'); return true; } return false;
    }
    aiDo(id) { const K = this.aiK, x = this.r(), P = G.AI.spy, q = x < K.q[0] ? 2 : x < K.q[1] ? 1 : 0; if (id === 'watch' || !this.begin(id)) this.do(id, this.only === 'watch' ? 1 : q); else { this.mini.q = q; this.mini.ai = this.t + G.MINI_T[id] * K.mt * (q === 2 ? this.r.range(.65, .85) : this.r.range(.85, 1.35)); } this.nextAi = this.t + this.r.range(P.n0, P.n1); }

    // ---------- pabaiga ----------
    shoot(id) {
      if (this.over) return; const g = this.g[id]; if (!g || g.dead) return;
      g.path = null; if (g.hold >= 20) this.putStatue(g); g.act = A.DEAD; g.an = (g.an + 1) % 10; g.end = 1e9; g.busy = 1e9;
      this.ev('shot', { g: id }); this.finish(g.spy ? 'sniper' : 'spy', g.spy ? 'shot' : 'innocent', id);
    }
    finish(win, how, id = -1) {
      this.over = { win, how, hit: id, spy: this.spy.id, contact: this.contact.id, target: this.target.id, log: this.log, m: this.missions.map(m => [m, +this.m[m].p.toFixed(2)]), t: +this.t.toFixed(1), ...(this.pv ? { pv: [this.pv.spy.id, this.pm.filter(m => this.pv.m[m].done).length, this.pm.length] } : {}) };
      this.overT = 0; this.ev('over', { win, how }); if (this.pv) { const v = this.pv; if (v.spy.act === A.DEAD) v.mini = null; else this.as(() => { this.quit(); }); v.move = null; v.cuff = 0; v.after = []; } this.cuffQ = this.cuffT = 0; if (this.spy.act === A.DEAD) this.mini = null; else this.quit(); this.cuffT = 0; this.fin = this.only || how === 'shot' ? 0 : win === 'spy' ? 1 : 2; this.finT = +this.t.toFixed(2); this.fired = 0; for (const g of this.g) if (!g.dead) g.path = null;
      if (how === 'shot' || how === 'innocent') for (const g of this.g) if (g.id !== id && !g.dead) { g.path = null; g.act = A.PANIC; g.an = (g.an + 1) % 10; g.end = 1e9; g.busy = 1e9; }
    }
    get endT() { return this.fin === 1 ? G.FIN.end : this.fin === 2 ? G.FIN.end2 : 3.4; }
    // finalas: šnipas nušauna snaiperį arba snaiperis šnipą. eye – snaiperio vieta, ją prieš pabaigą nurodo kambario savininkas
    finale(dt) {
      const s = this.spy, T = this.overT, F = G.FIN, E = this.eye || (this.eye = [0, 2.6, this.map.d / 2 + Math.max(6, this.map.w * .6)]), dx = E[0] - s.x, dz = E[2] - s.z, L = dx * dx + dz * dz;
      if (T < (this.fin === 1 ? F.turn - .5 : .2)) return; if (this.pass && T > .8) this.pass = null;
      if (this.fin === 1) {
        if (T > F.turn) { if (s.act !== A.GUN) { if (s.hold >= G.HOLD_STATUE) this.putStatue(s); s.hold = s.drink = s.rh = 0; s.act = A.GUN; s.an = (s.an + 1) % 10; s.look = -1; } s.yaw += clamp(angd(s.yaw, Math.atan2(dx, dz)), -6 * dt, 6 * dt); }
      }
      // stovintys tarp jų pasitraukia iš kelio
      for (const g of this.g) { if (g === s || g.dead || g.act === A.DEAD) continue; const k = ((g.x - s.x) * dx + (g.z - s.z) * dz) / L; if (k <= .01 || k >= 1) continue; const ox = g.x - s.x - dx * k, oz = g.z - s.z - dz * k, d = hyp(ox, oz); if (d > .5) { if (g.act === A.WALK) g.act = A.IDLE; g.fs = 0; continue; }
        const n = Math.sqrt(L), q = g.fs || (g.fs = ox * dz - oz * dx >= 0 ? 1 : -1), v = 1.9 * dt, nx = g.x + dz / n * q * v, nz = g.z - dx / n * q * v; if (hyp(nx - s.x, nz - s.z) > .4 && this.nav.free(nx, nz, .12)) { g.x = nx; g.z = nz; if (g.act !== A.PANIC) g.act = A.WALK; } else if (!g.fb) { g.fb = 1; g.fs = -q; } }
      if (this.fired || T < (this.fin === 1 ? F.shot : F.shot2)) return; this.fired = 1;
      if (this.fin === 1) this.ev('snipe'); else { s.hold = s.hold < 20 ? 0 : (this.putStatue(s), 0); s.act = A.DEAD; s.an = (s.an + 1) % 10; this.ev('shot', { g: s.id }); }
      for (const g of this.g) if (g !== s && !g.dead && g.act !== A.DEAD) { g.act = A.PANIC; g.an = (g.an + 1) % 10; g.end = g.busy = 1e9; }
    }
    tick(dt) {
      this.t += dt; if (this.over) { this.overT += dt; if (this.fin) this.finale(dt); return; }
      this.miniTick(); if (this.over) return;
      if (this.cd !== null) { this.cd -= dt; if (this.cd <= 0) { this.cd = 0; this.finish('spy', 'missions'); return; } }
      else { this.left -= dt; if (this.left <= 0) { this.left = 0; this.finish('sniper', 'time'); return; } }
      { const x = this.spec; if (x && !x[4] && (this.spy.place !== x[0] || this.t > x[1] + 14)) x[4] = +(this.t + .5).toFixed(2); } // pėdsakas prie naujųjų daiktų pasirodo tik šnipui nuėjus
      { const x = this.spec; if (x && !this.boom && this.map.places[x[0]].skin === 'cannon' && this.t >= x[1] + G.FUSE) { this.boom = 1; this.ev('boom'); } else if (!x) this.boom = 0; }
      this.jamTick(); this.giveTick(); this.sigTick(); this.passTick(); this.runAfter(dt); if (this.cuffQ && this.t >= this.spy.busy && !this.after.length) { this.cuffQ = 0; this.setAct(this.spy, A.CUFF, CUFF_T); } this.pvTick(dt); this.convs(dt); this.waiterTick(dt);
      for (const g of this.g) if (g.dead && !g.gone && this.t > g.deadT + LIE) g.gone = 1; // gulintis svečias išnyksta, jo vieta atsilaisvina
      for (const g of this.g) if (!g.staff && !this.human(g)) this.brain(g, dt);
      this.moveAll(dt);
    }
    // Kranas ir platforma (PASS_ALT) kaskart grįžta ten, iš kur atvyko. Judantis užstojimas: kas 35–60 s, su įspėjimu; atgalinio skaičiavimo metu ir partijos gale neprasideda
    get canCall() { return (!this.only || this.only === 'call') && this.passN !== undefined && this.passK === undefined && this.cd === null && this.left > 13; }
    get called() { return this.passK > 0; } // iškviestas, bet dar neatkeliavęs
    coverAt(t0, i) { const L = G.PASS[this.map.id], p = L[i % L.length]; return t0 + G.PASS_WARN + p.d * G.passCover(p.k)[0]; } // kada trukdis tikrai uždengia langą
    passTick() {
      const L = G.PASS[this.map.id]; const ls = this.only === 'call'; if (!L || this.only && !ls) return; if (ls && this.pass && this.blind && !this.m.call.done) { const x = this.m.call; x.p = 1; x.done = true; x.t = this.t; this.ev('mission', { m: 'call' }); } // pamoka: savaime trukdžių nebūna, tik iškviesti
      if (this.passN === undefined) { this.passN = ls ? 1e6 : this.r.range(22, 40); this.passI = this.r.int(L.length); }
      if (this.pass && this.t > this.pass[0] + G.PASS_WARN + L[this.pass[1]].d + G.PASS_TAIL) this.pass = null; if (this.pass || this.t < this.passN || this.cd !== null && !this.called) return;
      if (!this.passNext()) return; const i = this.passI = (this.passI + 1) % L.length;
      const rd = this.r() < .5 ? 1 : -1, kd = L[i].k; this.pass = [+this.t.toFixed(2), i, G.PASS_ALT[kd] ? (this.passD = -(this.passD || -1)) : kd === 'smoke' ? -1 : rd]; if (this.called) { this.passN = Math.max(this.passK, this.t + 28); this.passK = ls ? undefined : 0; } else this.passN = this.t + this.r.range(35, 60);
    }
    passNext() { // kito trukdžio [pradžia, kuris] arba null, jei iki raundo galo jo nebus
      const L = G.PASS[this.map.id]; if (!L || this.only && !(this.only === 'call' && this.called) || this.passN === undefined || this.cd !== null && !this.called || this.over) return null;
      const i = (this.passI + 1) % L.length; return !this.called && this.left - Math.max(0, this.passN - this.t) < 10 + G.PASS_WARN + L[i].d + G.PASS_TAIL ? null : [+this.passN.toFixed(2), i];
    }
    get blind() { if (!this.pass) return false; const L = G.PASS[this.map.id][this.pass[1]], k = (this.t - this.pass[0] - G.PASS_WARN) / L.d, c = G.passCover(L.k); return k > c[0] && k < c[1] && (L.k !== 'lamps' || G.lampDark(k * L.d, this.t) > .5); }
    get late() { return this.missions.reduce((q, k, i) => q | (this.m[k].done && this.t >= this.m[k].t + (this.cfg.hints < 0 ? 0 : this.cfg.hints > 1 ? this.cfg.hints : G.HINT_LAG) ? 1 << i : 0), 0); } // atliktos misijos, kurias jau galima parodyti snaiperiui (bitais)
    // spoterio patikrinimas: ar šioje vietoje nuo raundo pradžios kas nors pasikeitė (kas tai padarė, nesakoma)
    changed(pid) {
      const p = this.map.places[pid]; if (!p) return false; if (p.t === 'statue') { const o = this.st0 || (this.st0 = G.makeParty(this.seed, this.cfg).statues); if (p.slots.some((_, i) => o[p.s0 + i] !== this.statues[p.s0 + i])) return true; }
      if (this.stolen && this.stolen[0] >> 1 === pid && this.t >= this.stolen[1]) return true; const x = this.spec, sp = x && x[0] === pid && x[4] && this.t >= x[4] && G.specOf(this.map, p); return !!sp && sp.id !== 'signal' && sp.id !== 'tune';
    }
    // Kompaktiška būsena vaizdui, tinklui ir įrašui
    snap(precise) {
      const f = precise ? v => v : v => Math.round(v * 100) / 100;
      return { t: f(this.t), l: Math.ceil(this.cd !== null ? this.cd : this.left), c: this.cd !== null ? 1 : 0, ...(this.mini && this.mini.id === 'spec' ? { w: this.specAt } : this.pv && this.pv.mini && this.pv.mini.id === 'spec' ? { w: this.pv.specAt } : {}), L: this.list || this.t < (this.listT || 0) ? 1 : 0, b: this.bugAt && this.t >= this.bugAt[0] ? this.bugAt[1] : 0, x: this.spec, ...(this.stolen ? { y: this.stolen } : {}), ...(this.pass ? { o: this.pass } : {}), ...(this.over && this.fin && this.eye ? { f: [this.fin, this.finT, ...this.eye.map(f)] } : {}), ...(this.cfg.hints && this.late ? { d: this.late } : {}), s: this.statues.join(''), h: this.g.filter(g => g.hold >= 20).map(g => g.st), g: this.g.map(g => [f(g.x), f(g.z), f(Math.atan2(Math.sin(g.yaw), Math.cos(g.yaw))), g.act, g.an, g.hold, g.drink && g.drink + 8 * g.dk + (g.rh ? 64 : 0), g.look, ...(g.gone ? [1] : g.act === A.GIVE ? [g.gt] : (K => g.act === A.TAKE && g.pb && !(K && K.mini) ? [g.pi, g.par || 1, this.t < (g.wk || 0) ? 1 : 0, 1] : K && SECRET.includes(g.act) ? g.act === A.FILM || g.act === A.WAVE ? [g.act === A.FILM ? g.touch : 0, g.act === A.FILM ? g.par : 1, K.mini ? 1 : 0, ...(g.act === A.FILM && K.mini ? [g.pg || 0] : [])] : [g.touch, g.par, K.mini ? 1 : 0] : [])(this.of(g)))]) };
    }
  }

  // ---------- kompiuterio valdomas snaiperis ----------
  // Mato tik tai, ką matytų žmogus: svečių judesius, salės pokyčius ir pranešimus. Kas šnipas, nežino.
  // Lygis lemia akylumą (LVL), o svoriai ir ribos (G.AI) išmokti iš AI raundų: tools/ai/mokyti.cjs
  const VIS = { [A.BUG]: 'bug', [A.PRINT]: 'print', [A.SWAP]: 'swap', [A.LIST]: 'list', [A.WAVE]: 'wave', [A.FILM]: 'film', [A.POCKET]: 'pocket', [A.FUMBLE]: 'fumble', [A.LOUPE]: 'loupe', [A.STEAL]: 'steal', [A.POISON]: 'poison', [A.CALL]: 'phone', [A.HAND]: 'hand', [A.EAR]: 'ear', [A.RADIO]: 'radio', [A.HAIL]: 'hail', [A.GIVE]: 'give', [A.INSPECT]: 'inspect', [A.FLIRT]: 'flirt', [A.WHISPER]: 'pass', [A.WATCH]: 'watch', [A.PAT]: 'pat' };
  const DOES = { statue: ['swap', 'inspect', 'print'], shelf: ['film', 'steal'], bar: ['poison', 'phone'] };
  class AiSniper {
    constructor(sim, level, P) { this.s = sim; this.lv = level; this.P = P || G.AI.snp; this.k = G.AI.snpLv[level]; this.sus = sim.g.map((g, i) => i === 0 || g.staff ? -99 : Math.random() * 6); this.focus = 1; this.next = 0; this.an = {}; this.ax = 0; this.az = 0; this.seen = 0; this.dz = sim.map.d / 2 + sim.map.w * .6; this.camx = 0; this.late = 0; this.was = []; this.wt = 0; }
    add(id, v) { if (this.sus[id] > -50) this.sus[id] += v; }
    // Ką mato: aplink taikiklį – ryškiai, o toliau tik tiek, kiek leidžia kambario bluras (kaip ir žmogui). Spoteriui (all) bluro nėra
    vis(x, z) { if (this.all) return this.all; const b = this.s.cfg.blur ?? 50; return hyp(x - this.ax, z - this.az) < 2.2 ? 2.1 : .9 * Math.exp(-b / 100 * G.AI.fog); }
    // kiek svečio vieta tinka dar neatliktoms misijoms
    chance(g) { const s = this.s, p = s.pl(g); if (!p) return 0; const L = s.missions, U = k => L.includes(k) && !(this.known && this.known[k]); if (p.t === 'conv') return (U('pass') ? .4 : 0) + (U('flirt') ? .5 : 0) + (U('bug') && s.g[0].place === p.id ? 1 : 0); const sp = G.specOf(s.map, p); return (DOES[p.t] || []).filter(U).length * .6 + (sp && U(sp.id) ? 1 : 0); }
    look() {
      const s = this.s, P = this.P, c = s.g.filter(q => q.id && !q.staff && !q.dead); this.next = s.t + P.dw * (.6 + Math.random() * .8);
      if (Math.random() < G.AI.oops[this.lv] * .5) { this.nap = this.next = s.t + 4 + Math.random() * 4; this.focus = c[Math.floor(Math.random() * c.length)].id; return; } // užsižiopsojo
      if (Math.random() > this.k.plan) { this.focus = c[Math.floor(Math.random() * c.length)].id; return; }
      let b = null, bs = -1e9; for (const q of c) { const v = Math.max(0, this.sus[q.id]) * P.gs + this.chance(q) * P.go + Math.random() - (this.mate && hyp(q.x - this.mate[0], q.z - this.mate[1]) < 2.5 ? G.AI.crew.duo.apart : 0); /* du snaiperiai pasidalina salę */ if (v > bs) { bs = v; b = q; } } this.focus = b.id;
    }
    tick(dt) {
      const s = this.s; if (s.over) return null; const g = s.g, P = this.P, K = this.k, W = P.w, dk = 1 - dt / P.decay; for (let i = 0; i < this.sus.length; i++) if (this.sus[i] > 0) this.sus[i] *= dk;
      if (s.t > this.next) this.look();
      const f = g[this.focus], k = 1 - Math.exp(-dt * 2.5); this.ax += (f.x - this.ax) * k; this.az += (f.z - this.az) * k; s.gz = [this.ax, this.az];
      const notice = K.see * (s.blind ? .15 : 1) * (s.t < (this.nap || 0) ? .1 : 1);
      if (s.t >= this.wt) { this.wt = s.t + 1; this.was.push(g.map(q => q.there ? q.place : -1)); if (this.was.length > 45) this.was.shift(); }
      for (const q of g) {
        const pp = s.pl(q), slot = q.act === A.TAKE && !!pp && (pp.t === 'prop' || pp.skin === 'slots'), mn = (s.of(q) || {}).mini, more = mn && !slot ? Math.floor((s.t - mn.t) / 2.6) : 0, a = q.an * 100 + q.act, b = a + more * 1e4; if (this.an[q.id] === b || !more && this.an[q.id] % 1e4 === a) continue; this.an[q.id] = b;
        if (this.sus[q.id] < -50) continue; const kd = q.act === A.TAKE ? slot ? 'slot' : 'take' : VIS[q.act]; if (!kd) continue;
        const near = !!this.all || hyp(q.x - this.ax, q.z - this.az) < 2.2; if (Math.random() > notice * this.vis(q.x, q.z)) continue; // spoteris (all) visą salę mato vienodai
        // iš toli judesį galima priskirti greta stovinčiam
        let id = q.id; if (Math.random() < K.mix * (near ? .5 : 1)) { const N = g.filter(o => o !== q && this.sus[o.id] > -50 && hyp(o.x - q.x, o.z - q.z) < 1.5); if (N.length) id = N[Math.floor(Math.random() * N.length)].id; }
        const v = W[kd]; if (v && !more && v > 8) (this.acts = this.acts || []).push([id, kd, s.t, q.place]); if (v) this.add(id, (more ? .3 : 1) * v * (.7 + Math.random() * .6));
      }
      for (const e of s.events) {
        if (e.i <= this.seen) continue; this.seen = e.i;
        if (e.k === 'dead') { this.sus[e.g] = -99; if (Math.random() < notice * 1.4) this.add(s.poisoner, P.dead); }
        if (e.k !== 'mission') continue; const map = s.spec && G.MISSIONS[e.m].map && e.m !== 'signal'; let L = null;
        const P0 = pl => { const q = pl && pl.slots[0]; return q ? this.vis(q.x, q.z) : .5; }, sw = s.spy; if (e.m === 'swap' && Math.random() < notice * this.vis(sw.x, sw.z)) L = g.filter(q => q.hold >= 20); else if (map && Math.random() < notice * 1.3 * P0(s.map.places[s.spec[0]])) L = s.present(s.map.places[s.spec[0]]);
        else if (e.m === 'list' && Math.random() < notice * this.vis(s.waiter.x, s.waiter.z)) { let b = null, bd = 2; for (const q of g) { const d = hyp(q.x - s.waiter.x, q.z - s.waiter.z); if (!q.staff && q.id && d < bd) { bd = d; b = q; } } L = b && [b]; }
        if (L) { (this.known = this.known || {})[e.m] = 1; for (const q of L) this.add(q.id, P.left / Math.sqrt(L.length)); }
      }
      // jei kambaryje rodomos atliktos misijos: prisimena, kas tuo metu stovėjo tinkamoje vietoje
      if (s.cfg.hints && s.late !== this.late) { const n = s.late & ~this.late; this.late = s.late; s.missions.forEach((m, i) => { if (!(n >> i & 1)) return; (this.known = this.known || {})[m] = 1; if (Math.random() > K.plan) return; const ago = Math.round(s.cfg.hints < 0 ? 0 : s.cfg.hints > 1 ? s.cfg.hints : G.HINT_LAG), w = this.was[this.was.length - 1 - ago]; if (!w) return; const L = g.filter(q => { const p = s.map.places[w[q.id]]; if (!p || this.sus[q.id] < -50) return false; const sp = G.specOf(s.map, p); return (DOES[p.t] || []).includes(m) || !!sp && sp.id === m || m === 'bug' && w[0] === p.id || (m === 'pass' || m === 'flirt') && p.t === 'conv'; }); for (const q of L) this.add(q.id, P.left / Math.max(1, L.length)); }); }
      // sustojęs vidury salės be reikalo kelia įtarimą, kad ir kas jis būtų
      for (const q of g) if (!q.there && q.act === A.IDLE && !q.path) this.add(q.id, dt * K.idle);
      let a = null, b = null; for (const q of g) { const v = this.sus[q.id]; if (v < -50) continue; if (!a || v > this.sus[a.id]) { b = a; a = q; } else if (!b || v > this.sus[b.id]) b = q; }
      const d = this.sus[a.id] - (b ? this.sus[b.id] : 0), urgent = s.cd !== null && s.cd < P.uT;
      if (s.t > 12 && (urgent ? d > P.uM : this.sus[a.id] > P.need * K.sure * (s.cfg.pr ? G.AI.crew.hint.care : 1) && /* žinodamas, kad yra provokatorius, neskuba */ d > P.mar)) { this.focus = a.id; this.next = s.t + 5; if (this.arm === a.id) { if (s.t > this.armT) { this.arm = null; return a.id; } } else { this.arm = a.id; this.armT = s.t + (urgent ? 1.5 : 2.6); } } else this.arm = null;
      return null;
    }
    aim() { return [this.camx, 3.6, this.dz, this.ax, 1.2, this.az]; }
  }
  G.Sim = Sim; G.AiSniper = AiSniper;
})(typeof window !== 'undefined' ? window : globalThis);
