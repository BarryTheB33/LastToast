// Svečio apžiūros veiksmai: maža vieno svečio scena su tikromis raundo taisyklėmis (Sim), todėl judesiai lygiai tokie patys kaip žaidime.
// Scenarijus: { n – pavadinimas, pl – prie ko stovi, q – kas dar dalyvauja, run – žingsniai [pauzė prieš, ką daryti] }
(() => {
  const G = (typeof window !== 'undefined' ? window : globalThis).G, A = G.ACT, H = 2.7; // H – pusė kambarėlio
  const on = (k, x) => ({ k, ...x }), CONV = on('conv');
  const wall = { shelf: .3, bar: 1.5, window: 0, painting: .15 }; // kiek daiktas atitrauktas nuo galinės sienos
  // vieno daikto kambarėlis: svečias visada stovi prie jo „s“ vietos
  const scene = (k, pl) => {
    const M = G.prepareMap(G.MAPS[k]), m = { ...M, w: H * 2, d: H * 2, h: Math.min(M.h, 3.9), pillars: [], plants: [], decor: [], center: null, skins: null, bare: 1, variant: 1, ready: false }; let p = { t: pl.k, x: 0, z: 0, yaw: 0 };
    if (pl.k === 'spec') { const o = G.specPlace(M, pl.id); p = { t: o.t, x: 0, z: 0, yaw: 0, ...(o.skin ? { skin: o.skin } : {}) }; }
    if (p.t in wall) p.z = wall[p.t] - H; if (p.t === 'prop') { const q = G.PROPS[p.skin]; p.x = q.s; p.z = -q.d; if (q.src === 'piano') m.places = [{ t: 'piano', x: p.x, z: p.z, yaw: Math.PI }, p]; else if (q.src) { const o = M.places.find(o => o.skin === p.skin), d = (M.decor || []).filter(d => d.k === q.src).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]; if (d) m.decor = [{ ...d, x: p.x, z: p.z }]; } }
    if (p.t === 'statue') p.z = -.72; if (q0(m, M)) m.places = [p]; return G.prepareMap(m);
  }, q0 = (m, M) => m.places === M.places;

  // ---------- veiksmų sąrašas ----------
  const S = (s, a, d) => s.setAct(s.me, a, d), mis = id => G.MISSIONS[id].n;
  const begin = (id, q) => s => { s.q = q; if (!s.begin(id)) s.do(id, q); else if (s.acting) { s.mini.q = q; s.mini.ai = s.t + s.len(id); } else { s.mini.q = q; s.mini.ai = s.t + s.len(id); } };
  const at = { bug: CONV, pass: CONV, flirt: CONV, list: CONV, swap: on('statue'), inspect: on('statue'), print: on('statue'), film: on('shelf'), steal: on('shelf'), poison: on('bar'), phone: on('bar'), hand: on('shelf') };
  const act = { film: 'filmget' }, pick = s => { s.me.st = 1; s.me.hold = G.HOLD_STATUE + s.statues[1]; };
  // misija: q – 2 pavyko, 0 nepavyko
  const mission = (id, q, prv) => {
    const sp = G.MISSIONS[id].map, pl = sp ? on('spec', { id }) : at[id], k = sp ? 'spec' : act[id] || id, tb = pl.k === 'statue', run = [[.7, begin(k, q)]];
    if (tb) run.unshift([.5, s => s.do('pick')]); if (tb) run.push([.8, s => s.do('put')]); if (id === 'film') { run.unshift([.5, s => s.do('book')]); run.push([.8, s => s.do('bookput')]); }
    if (id === 'poison' && q && !prv) run.push([.9, s => s.as0(() => s.do('give'))]);
    return { n: mis(id), m: id, pl, q: { bug: 'amb', pass: 'by', flirt: 'by', hand: 'by', poison: q && !prv ? 'by' : '', list: 'tray' }[id], dk: id === 'poison', run };
  };
  const guest = (map, me) => {
    const L = [
      { n: 'Kalbėtis', pl: CONV, q: 'opp', run: [[.3, s => S(s, A.TALK, 4.5)]] },
      { n: 'Nusijuokti', pl: CONV, q: 'opp', run: [[.5, s => S(s, A.LAUGH, 1.6)]] },
      { n: 'Patapšnoti per petį', pl: CONV, q: 'by', run: [[.5, s => S(s, A.PAT, 1.1)]] },
      { n: 'Vaikščioti', pl: on('none'), walk: 1, run: [[.3, s => s.walk(1.5, .9)], [.1, s => s.walk(-1.5, .9)], [.1, s => s.walk(-1.2, -1.2)], [.1, s => s.walk(0, 0)]] },
      { n: 'Paimti gėrimą nuo padėklo', pl: CONV, q: 'tray', run: [[1.2, s => s.take(s.me)], [1.6, s => s.sip(s.me)]] },
      { n: 'Atsisakyti gėrimo', pl: CONV, q: 'tray', run: [[1.2, s => { S(s, A.REFUSE, .9); s.endOffer(); }]] },
      { n: 'Gurkštelėti', pl: CONV, q: 'opp', dk: 1, run: [[.5, s => s.sip(s.me)], [1, s => s.sip(s.me)]] },
      { n: 'Perimti taurę į kitą ranką', pl: CONV, q: 'opp', dk: 1, run: [[.8, s => { s.me.rh = 1; s.me.rht = s.t + 2.5; }], [3.4, () => { }]] },
      { n: 'Paduoti taurę kitam', pl: CONV, q: 'by', dk: 1, run: [[.6, s => s.give(s.me, s.pal, 0)]] },
      { n: 'Užsisakyti bare', pl: on('bar'), run: [[.6, s => S(s, A.ORDER, 1.3)], [1.2, s => { S(s, A.TRAY, .8); s.todo = ['drink']; }], [1, s => s.sip(s.me)]] },
      { n: 'Pavartyti statulėlę', pl: on('statue'), run: [[.5, s => { S(s, A.REACH, .8); s.todo = ['pick', 1]; }], [1, s => S(s, A.INSPECT, 1.5)], [.8, s => { S(s, A.REACH, .8); s.todo = ['put']; }]] },
      { n: 'Skaityti knygą', pl: on('shelf'), run: [[.5, s => { S(s, A.REACH, .9); s.todo = ['hold', 1]; }], [1, s => S(s, A.READ, 1.15)], [.8, s => S(s, A.READ, 1.15)], [1, s => { S(s, A.REACH, .9); s.todo = ['hold', 0]; }]] },
      { n: 'Pažiūrėti į laikrodį prie lango', pl: on('window'), run: [[.6, s => s.lookWatch(s.me)]] }
    ];
    for (const q of G.specsOf(map.id)) { const slots = q.skin === 'slots', pull = q.t === 'prop' || slots; L.push({ n: ({ orchid: 'Apžiūrėti gėles prie lango', signal: 'Pasižvalgyti prie lango', jackpot: 'Žaisti automatu', tune: 'Paskambinti pianinu' })[q.id] || 'Užsiimti daiktu: ' + q.n, key: 'g' + q.id, pl: on('spec', { id: q.id }), run: [[.6, pull ? s => s.pull(s.me, s.map.places[s.me.place]) : s => S(s, A.SPEC, 1.3)]] }); }
    L.push({ n: 'Linktelėti į šnipo signalą (ryšininkas)', pl: CONV, q: 'by', run: [[.5, s => s.setAct(s.pal, A.EAR, 1.3)], [1.1, s => S(s, A.NOD, .95)]] },
      { n: 'Atsigerti nuodų ir susmukti', pl: CONV, q: 'by', dk: 0, pd: 1, run: [[.6, s => s.give(s.pal, s.me, 1)], [0, () => { }]] },
      { n: 'Išsigąsti šūvio', pl: CONV, q: 'opp', run: [[.5, s => { S(s, A.PANIC, 3); s.setAct(s.pal, A.PANIC, 3); }]] });
    return L;
  };
  const two = (id, prv) => prv ? { ...mission(id, 2, 1), key: id } : { key: id, n: mis(id), ok: mission(id, 2), no: mission(id, 0) };
  const spy = map => {
    const L = G.MISSION_IDS.flatMap(id => id !== 'film' ? [two(id)] : [{ ...two(id), n: 'Mikrofilmas: išimti' }, { key: 'film2', n: 'Mikrofilmas: paslėpti', ok: put(2), no: put(0) }]);
    for (const q of G.specsOf(map.id)) L.push(two(q.id));
    const ear = yes => ({ m: 'ident', yes, pl: CONV, q: 'by', run: [[.6, s => { S(s, A.EAR, 1.3); s.sig = { t: s.t, x: s.contact.x, z: s.contact.z, ids: [s.pal.id] }; }], [1.8, () => { }]] }), look = q => ({ m: 'watch', pl: on('window'), run: [[.6, s => s.do('watch', q)]] });
    L.push({ key: 'ear', n: 'Pasikrapštyti ausį: kas ryšininkas', ok: ear(1), no: ear(0) }, { key: 'watch', n: 'Laikrodis prie lango (+laiko)', ok: look(2), no: look(0) },
      { n: 'Pakviesti padavėją', pl: CONV, q: 'come', m: 'list', run: [[.5, s => { s.do('hail'); s.hail.t = s.t + 1.8; }], [0, s => s.offer ? s.take(s.me) : 1]] },
      { n: 'Iškviesti užstojimą', pl: CONV, run: [[.5, s => s.lookWatch(s.me, A.RADIO, 2)]] },
      { n: 'Apsimesti provokatoriumi', pl: CONV, run: [[.5, s => S(s, A.CUFF, 1.3)]] },
      { n: 'Finalas: nušauti snaiperį', pl: on('none'), fin: 1, run: [[.3, s => { s.over = {}; s.fin = 1; s.finT = +s.t.toFixed(2); s.overT = 0; s.eye = [0, 2.2, 9]; }]] },
      { n: 'Finalas: būti nušautam', pl: on('none'), run: [[.8, s => s.shot()]] });
    return L;
  };
  const put = q => ({ m: 'film', pl: on('shelf'), film: 1, run: [[.5, s => s.do('book')], [.7, begin('filmput', q)], [.8, s => s.do('bookput')]] });
  const prov = map => [...G.MISSION_IDS.filter(id => id !== 'pass' && id !== 'hand'), ...G.specsOf(map.id).map(q => q.id)].flatMap(id => id !== 'film' ? [two(id, 1)] : [{ ...two(id, 1), n: 'Mikrofilmas: išimti' }, { ...put(2), key: 'film2', n: 'Mikrofilmas: paslėpti' }]).concat(
    { key: 'cuff', n: 'Pasitaisyti rankogalį', pl: CONV, run: [[.5, s => S(s, A.CUFF, 1.3)]] }, { key: 'nod', n: 'Linktelėti šnipui (kai yra ryšininkas)', pl: CONV, q: 'by', run: [[.5, s => s.setAct(s.pal, A.EAR, 1.3)], [1.1, s => S(s, A.NOD, .95)]] });
  G.showList = (role, k) => ({ gst: guest, spy, prv: prov })[role](G.prepareMap(G.MAPS[k])).map(a => ({ ...a, key: a.key || a.n }));
  // a – sąrašo įrašas, v – 'no' rodo nepavykusį variantą
  G.showPick = (role, k, key, v) => { const a = G.showList(role, k).find(a => a.key === key); return a && (a.ok ? a[v === 'no' ? 'no' : 'ok'] : a); };
  // iš kur žiūrima: kad nei daiktas, nei kitas žmogus neužstotų rankų
  G.showYaw = (a, m) => a.q === 'by' && a.pl.k === 'conv' || a.q === 'amb' ? 3.7 : a.q === 'by' && a.pl.k !== 'bar' ? .35 : a.pl.k === 'none' ? .5 : a.q === 'by' ? 1 : a.pl.k === 'conv' && !a.q ? 2.7 : a.pl.k === 'shelf' && a.m !== 'steal' ? -1.15 : { conv: 2.2, statue: 2.5, prop: -2.1, bar: 1.5 }[m.places[m.places.length - 1].t] || 1.35;
  G.showScene = (k, a) => scene(k, a.pl); G.showKey = (k, a) => k + a.pl.k + (a.pl.id || '') + G.showYaw(a, { places: [{}] });

  // ---------- pati scena ----------
  G.Show = class extends G.Sim {
    constructor(L, k, role, a, map) {
      super(7, { map: k, guests: 6, need: 1, of: 5, time: 900, hints: 0 }, { only: 'show' }); const N = this.nav.constructor; this.map = map; this.nav = new N(map); this.a = a; this.role = role;
      this.conv = map.places.map(() => ({ sp: -1, next: 1e9 })); this.statues = Array.from({ length: map.nStatues }, (_, i) => (i * 2 + 1) % 6); this.fake = 0;
      const all = [...G.GUESTS], i = all.indexOf(L), other = n => all[(Math.max(0, i) + n) % all.length]; this.g = [L === G.AMBASSADOR ? other(9) : G.AMBASSADOR, L, other(7), this.waiter.L].map((L, id) => ({ ...this.g[id], id, L, x: 90 + id, z: 90, yaw: 0, act: 0, an: 0, end: 0, hold: 0, drink: 0, dk: 0, rh: 0, film: 0, place: -1, slot: -1, there: false, path: null, plan: [], busy: 0, look: -1, spy: false, staff: id === 3, tn: null, st: -1 }));
      const [amb, me, pal, w] = this.g; this.me = me; this.pal = a.q === 'amb' ? amb : pal; this.waiter = w; w.st = 'pick'; w.wait = 1e9; this.contact = this.target = this.prey = pal; this.cand = [2]; this.ruled = {}; this.film = a.film ? 7 : -1; me.film = a.film ? 1 : 0; this.seen = [1];
      const no = { ...me, id: -5, L: { n: '' }, x: -90, z: -90, plan: [] }, m = a.m ? { [a.m]: { p: 0, done: false, t: 0 } } : {}; this.spy = role === 'spy' ? me : no; this.missions = role === 'spy' && a.m ? [a.m] : []; this.m = role === 'spy' ? m : {}; this.passN = 1e6;
      if (role === 'prv') this.pv = { spy: me, missions: [], m, mini: null, move: null, after: [], missCd: 0, inspected: {}, flirtCd: 0, film: this.film, tox: 0, fake: 0, aiSpy: 0, watchCd: 1e9, target: pal, contact: pal, prey: pal, specAt: 0, sigCd: 0, on: 1, cuff: 0, used: 0, met: 0, see: 0 };
      if (a.q === 'by' && a.m === 'ident' && !a.yes) this.contact = no;
      const P = map.places.findIndex(p => p.t !== 'conv' && !(p.t === 'piano' && map.places.length > 1)), p = map.places[P < 0 ? 0 : P], put = (g, i) => { const s = p.slots[i]; g.place = p.id; g.slot = i; g.there = true; g.x = s.x; g.z = s.z; g.yaw = s.yaw; this.seen.includes(g.id) || this.seen.push(g.id); };
      if (a.pl.k === 'none') { me.x = me.z = 0; this.free0 = 1; } else put(me, p.t === 'statue' || p.t === 'bar' ? 1 : 0); if (a.q === 'by' || a.q === 'amb') put(this.pal, p.t === 'bar' ? 0 : 1); if (a.q === 'opp') put(pal, 3);
      if (a.q === 'tray') { w.x = me.x - .28; w.z = me.z - .84; w.yaw = Math.atan2(me.x - w.x, me.z - w.z); this.seen.push(3); w.st = 'offer'; this.offer = { to: 1, until: 99, dec: 1e9 }; w.look = 1; this.setAct(w, A.OFFER, 99); } if (a.q === 'come') { w.x = -1.9; w.z = -1.9; this.seen.push(3); w.wait = 1e9; }
      if (a.dk) { me.drink = 1; me.dk = 1; } if (a.pd) { pal.drink = 1; pal.dk = 1; } this.i = 0; this.at = .3 + a.run[0][0]; this.end = 0; this.todo = null;
    }
    len(id) { return Math.min(2.6, (G.MINI_T[id] || 2) * .9); } // kiek trunka minižaidimas
    as0(fn) { return this.role === 'prv' ? this.as(fn) : fn(); }
    walk(x, z) { this.go(this.me, x, z); }
    shot() { const g = this.me; g.act = A.DEAD; g.an = (g.an + 1) % 10; g.end = g.busy = 1e9; this.done = this.t + 3; }
    checkDone() { }
    get canCall() { return false; }
    brain() { } convs() { }
    tick(dt) {
      this.t += dt; const g = this.me, a = this.a; if (this.over) { this.overT += dt; if (this.overT < 3.6) this.finale(dt); if (this.overT > 4.6) this.end = 1; return; }
      this.miniTick(); this.jamTick(); this.giveTick(); if (!(this.sig && !a.yes)) this.sigTick(); this.runAfter(dt); this.pvTick(dt); if (a.q === 'come' || this.offer) this.waiterTick(dt);
      { const x = this.spec; if (x && !x[4] && this.t >= g.busy && !this.mini) x[4] = +(this.t + .2).toFixed(2); } // pėdsakas lieka matomas
      this.moveAll(dt); if (this.todo && this.t >= g.busy) { this.run(g, this.todo); this.todo = null; }
      if (g.dead && !this.done) this.done = this.t + 3; if (this.done ? this.t < this.done : this.t < g.busy || this.mini || this.after.length || this.todo || this.gv || g.path || this.pv && (this.pv.mini || this.pv.after.length || this.pv.cuff)) { this.at = Math.max(this.at, this.t + (this.i < a.run.length ? a.run[this.i][0] : 1.4)); return; }
      if (this.done) { this.end = 1; return; } if (this.t < this.at) return; const r = a.run[this.i]; if (!r) { this.end = 1; return; } // pabaiga – scena pradedama iš naujo
      const v = this.as0(() => r[1](this)); if (v === 1 && this.t < 14) return; this.i++; this.at = this.t + (a.run[this.i] ? a.run[this.i][0] : 1.4);
    }
  };
})();
