// Laisvas pasivaikščiojimas: be laiko ir be pabaigos, visos salės misijos kartojamos kiek norima.
// Šnipu vaikšto žaidėjas; snaiperiui (watch) misiją jo nurodymu atlieka artimiausias svečias.
(() => {
  const G = window.G, A = G.ACT, hyp = Math.hypot;
  const PEOPLE = { pass: 'contact', hand: 'contact', flirt: 'target' }, TABLE = { swap: 1, inspect: 1, print: 1 };
  G.FreeSim = class extends G.Sim {
    constructor(seed, cfg, opt = {}) {
      super(seed, cfg, { ...opt, only: 'free' }); this.watch = !!opt.watch; this.missions = [...G.MISSION_IDS, 'ident', ...G.specsOf(this.map.id).map(q => q.id)]; this.job = null; this.redo = {}; this.fails = 0;
      this.m = {}; for (const k of this.missions) this.m[k] = { p: 0, done: this.watch, t: 0 }; if (this.watch) this.spy.spy = false;
    }
    get known() { return true; }
    // vaizdo trukdžiai: savaime nevyksta, paleidžia žaidėjas; n – numeris salės sąraše
    passTick() { const L = G.PASS[this.map.id]; if (this.pass && this.t > this.pass[0] + G.PASS_WARN + L[this.pass[1]].d + G.PASS_TAIL) this.pass = null; }
    cover(n) { const L = G.PASS[this.map.id], p = L[n], o = this.pass; if (!p) return; if (o && G.PASS_ALT[L[o[1]].k] && this.t - o[0] - G.PASS_WARN < L[o[1]].d / 2) this.passD = -this.passD; /* nutrauktas kelias: daiktas liko, kur buvo */ this.pass = [+this.t.toFixed(2), n, G.PASS_ALT[p.k] ? (this.passD = -(this.passD || -1)) : p.k === 'smoke' ? -1 : this.r() < .5 ? 1 : -1]; }
    newCand() { const L = this.r.shuffle(this.g.filter(g => g.id && !g.staff && !g.dead && g !== this.spy && g !== this.target && g !== this.prey && g !== this.waiterTarget())).slice(0, 3); if (L.length === 3) { this.cand = L.map(g => g.id); this.contact = this.r.pick(L); } this.ruled = {}; this.sig = null; }
    who(k) { if (k === 'ident') { const s = this.spy, L = this.cand.map(i => this.g[i]).filter(g => this.isCand(g)), c = g => (this.inConv(g) ? 0 : 50) + hyp(g.x - s.x, g.z - s.z); return L.sort((a, b) => c(a) - c(b))[0] || this.contact; } return k === 'bug' ? this.g[0] : PEOPLE[k] ? this[PEOPLE[k]] : null; }
    // salė grąžinama į pradinę būseną, kad misiją būtų galima kartoti
    reset(k, done) {
      this.m[k] = { p: 0, done: !!done, t: 0 }; if (k === 'film') { this.film = -1; for (const g of this.g) g.film = 0; } if (k === 'swap') this.fake = this.newFake(); if (k === 'inspect') this.inspected = {}; if (k === 'bug') this.bugAt = null; if (k === 'list') this.list = 1; if (k === 'steal') this.stolen = null; if (k === 'ident') { if (this.mini || this.job && this.job.k !== k) this.ruled = {}; else this.newCand(); } if (G.MISSIONS[k].map) this.spec = null; delete this.redo[k];
    }
    tick(dt) {
      this.left = 600; super.tick(dt);
      for (const g of this.g) if (g.gone && this.t > g.deadT + 10) { // vietoj išnykusio kitoje salės vietoje atsiranda svečias, kad misiją būtų galima kartoti
        let q; for (let i = 0; i < 20; i++) { q = this.rndPoint(); if (hyp(q.x - g.x, q.z - g.z) > 3 && !this.g.some(o => o !== g && hyp(o.x - q.x, o.z - q.z) < 1.2)) break; }
        g.dead = g.gone = 0; g.x = q.x; g.z = q.z; g.act = A.IDLE; g.end = g.busy = this.t + 1; g.plan = [];
      }
      for (const k of this.missions) if (this.redo[k]) { if (this.t > this.redo[k]) this.reset(k, this.watch); } else if (!this.watch && this.m[k].done) this.redo[k] = this.t + (k === 'poison' ? 13 : k === 'cannon' ? G.FUSE + 3 : 4);
      if (this.watch && this.job) this.direct();
    }
    // ---------- snaiperio nurodyta misija ----------
    spots(k) { const w = this.who(k); return w ? [w] : k === 'list' ? [this.waiter] : this.map.places.filter(p => (G.MISSIONS[k].map ? G.isSpec(this.map, p, G.MISSIONS[k]) : p.t === (TABLE[k] ? 'statue' : k === 'poison' || k === 'phone' ? 'bar' : 'shelf')) && this.used(p).size < p.slots.length); }
    drop() { // šnipas vėl tampa paprastu svečiu
      const s = this.spy; this.quit(); if (this.offer && this.offer.to === s.id && this.job && this.job.k === 'list') this.endOffer(); this.after = []; this.wish = ''; if (this.tox) { this.tox = 0; s.drink = 0; } s.film = 0; s.spy = false; s.plan = s.hold ? [{ a: A.REACH, d: .8, fn: s.hold >= G.HOLD_STATUE ? ['put'] : ['hold', 0] }] : []; this.job = null;
    }
    want(k) {
      if (!this.watch || !this.missions.includes(k)) return -1; if (this.job) this.redo[this.job.k] = this.t; this.drop(); for (const q of this.missions) if (q === k || this.redo[q] || !this.m[q].done) this.reset(q, q !== k);
      const P = this.spots(k), D = g => (P.length ? Math.min(...P.map(p => hyp(p.x - g.x, p.z - g.z))) : 0) + (g.hold ? 5 : 0) + (g.drink ? .8 : 0), gv = this.gv ? this.gv.slice(0, 2) : [], w = this.who(k);
      const L = this.g.filter(g => g.id && !g.staff && !g.dead && g !== this.contact && g !== this.target && g !== this.prey && g !== w && !(k === 'ident' && this.cand.includes(g.id)) && !gv.includes(g.id) && g !== this.waiterTarget()).sort((a, b) => D(a) - D(b)), s = L[0]; if (!s) return -1;
      this.spy = s; s.spy = true; s.ord = null; s.plan = []; s.film = 0; s.alone = 0; if (s.path || !s.there) { s.path = null; this.leave(s); } this.missCd = this.flirtCd = 0; this.wish = k === 'list' ? k : ''; this.job = { k, t0: this.t + 2.6, w: 0 }; this.ev('spy', { g: s.id }); return s.id;
    }
    use(a) { if (a.test === 2 && this.spy.drink && this.spy.drink < 4 && !this.tox) return this.sip(this.spy); if (a.test > 1) return; if (a.test === 1) { if (this.begin(a.id)) { this.mini.q = 2; this.mini.ai = this.t + (G.MINI_T[a.id === 'spec' ? a.m : a.id] || 1.5) * .9; } } else this.do(a.id, 1); }
    direct() {
      const j = this.job, s = this.spy, k = j.k; if (this.t < j.t0 || this.sig || this.mini || this.t < s.busy || this.after.length || s.path) return; const L = this.actions(), has = id => L.find(a => a.id === id), p = this.pl(s);
      const empty = () => { const a = has('put') || has('bookput'); if (a) this.use(a); else if (s.hold < G.HOLD_STATUE) this.visit('shelf'); else s.hold = 0; };
      if (this.m[k].done) { if (!j.end) j.end = this.t + (k === 'poison' ? 6.5 : 1.8); if (s.hold && (has('put') || has('bookput'))) return empty(); if (this.t > j.end) { this.redo[k] = this.t + 3; this.drop(); } return; }
      if (this.t < this.missCd || k === 'flirt' && this.t < this.flirtCd) return; if (this.t - j.t0 > 75) { this.fails++; this.redo[k] = this.t; this.ev('giveup', { m: k }); return this.drop(); }
      if (s.hold && k !== 'film' && !(TABLE[k] && s.hold >= G.HOLD_STATUE)) return empty();
      if (k === 'film') return this.doFilm(has, p, s);
      if (k === 'list') { const a = has('list'), h = has('hail'); if (a) return this.use(a); if (h && !h.test && this.t > j.t0 + 1) { this.do('hail'); return; } if (!s.there) this.visit('conv'); return; }
      if (k === 'poison' && this.tox) { const a = has('give') || has('closeg'); if (a) return this.use(a); }
      const ids = { pass: ['pass', 'closep'], hand: ['hand', 'closeh'], ident: ['ear'], flirt: ['flirt', 'closer'], bug: ['bug', 'closea'], steal: ['steal'], poison: ['poison', 'order'], phone: ['phone', 'closeph'] }[k] || (TABLE[k] ? [k, 'pick'] : ['spec']); for (const id of ids) { const a = has(id); if (a && a.test === 5) this.fake = (this.fake + 1) % 6; else if (a) return this.use(a); }
      const w = k === 'poison' && this.tox ? this.prey : this.who(k); if (w) { if (w.path || this.t < j.w) return; j.w = this.t + 1.5; if (k === 'hand') return; const q = this.pl(w); if (q && q.t === 'conv' && s.place !== q.id) { this.goto(q.id); return; } for (let i = 0; i < 24; i++) { const r = i < 12 ? 1.3 : 2.4, a = i / 12 * Math.PI * 2, x = w.x + Math.sin(a) * r, z = w.z + Math.cos(a) * r; if (this.nav.free(x, z) && hyp(x - s.x, z - s.z) > .5) { this.gotoPoint(x, z); return; } } return; }
      this.visit(k);
    }
    visit(k, ok) { // artimiausia tinkama vieta su laisvu lizdu
      const s = this.spy, L = (k === 'shelf' || k === 'conv' ? this.map.places.filter(p => p.t === k && this.used(p).size < p.slots.length) : this.spots(k)).filter(p => p.id !== s.place && (!ok || ok(p))).sort((a, b) => hyp(a.x - s.x, a.z - s.z) - hyp(b.x - s.x, b.z - s.z)); for (const p of L) if (this.goto(p.id)) return true; return false;
    }
    doFilm(has, p, s) {
      if (!s.film) { const a = has('filmget') || has('book'); return a ? this.use(a) : this.visit('shelf'); }
      const a = has('filmput'); if (a) return this.use(a); if (s.hold && has('bookput')) return this.use(has('bookput')); if (!s.hold && p && p.t === 'shelf' && p.sh !== this.film && has('book')) return this.use(has('book')); this.visit('shelf', q => q.sh !== this.film);
    }
  };
})();
