// Kompiuteris papildomose rolėse: raundai be naršyklės. node test/crew.test.js [raundų vienam deriniui] [derinių numeriai: 0,1,…]
require('../js/data.js'); require('../js/layouts.js'); require('../js/sim.js'); require('../js/bots.js'); const G = globalThis.G, src = require('fs').readFileSync(__dirname + '/../js/game.js', 'utf8'); G.MAPS.forEach(m => G.prepareMap(m));
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), S = { me: 'me', solo: {} }, store = { get: (k, d) => d, set() { } }; G.levels = G.levels || (() => G.MAPS.map((m, i) => i));
const Host = new Function('G', 'S', 'store', 'cl', cut('  const int =', '  if (cfg.ms &&') + cut('  const cleanCfg', '\n\n  // ================= SERVERIS') + cut('  const RL =', '  // ================= KLIENTAS') + 'return Host;')(G, S, store, G.clamp), B = G.BOTS;
let bad = 0; const ok = (v, t) => { if (!v) { bad++; if (bad < 20) console.log('BLOGAI', t); } }, N = +process.argv[2] || 24;
// [pavadinimas, rolės, nustatymai, kompiuterio lygiai]; „me“ nieko nedaro
const V = (x, lv) => ({ spy: lv, snp: lv, ...x }), M = {
  'vienas snaiperis': [{ spy: 'ai', snp: 'ai' }, {}, 1], 'du snaiperiai': [{ spy: 'ai', snp: B.snp, sn2: B.sn2 }, { duo: 1 }, 0], 'su provokatoriumi': [{ spy: 'ai', snp: 'ai', prv: B.prv }, { prov: 1 }, 1], 'su spoteriu': [{ spy: 'ai', snp: 'ai', spt: B.spt }, { spot: 1 }, 1], 'visi': [{ spy: 'ai', snp: B.snp, sn2: B.sn2, prv: B.prv, spt: B.spt }, { duo: 1, prov: 1, spot: 1 }, 0],
  'žmogus provokatorius': [{ spy: 'ai', snp: 'ai', prv: 'me' }, { prov: 1 }, 1], 'žmogus spoteris, du': [{ spy: 'ai', snp: B.snp, sn2: B.sn2, spt: 'me' }, { duo: 1, spot: 1 }, 0], 'žmogus snaiperis': [{ spy: 'ai', snp: 'me', sn2: B.sn2, prv: B.prv, spt: B.spt }, { duo: 1, prov: 1, spot: 1 }, 0], 'žmogus šnipas': [{ spy: 'me', snp: B.snp, sn2: B.sn2, prv: B.prv, spt: B.spt }, { duo: 1, prov: 1, spot: 1 }, 0] };
const part = process.argv[3] ? process.argv[3].split(',').map(Number) : null; let ix = 0;
for (const name in M) {
  if (part && !part.includes(ix++)) continue;
  const [R, C, one] = M[name], T = { spy: 0, t: 0, inno: 0, act: 0, full: 0, chg: 0, sg: 0, ck: 0, fo: 0, pp: 0, no: 0, mk: 0 };
  for (let n = 0; n < N; n++) {
    const h = new Host(() => { }), lv = 1 + n % 3; h.roles = { ...R }; h.start({ map: n % G.MAPS.length, guests: 15, of: 5, need: 4, time: 240, hints: 20, ...C }, { solo: 1, quick: 1, ...(R.spy === 'ai' ? { spy: lv } : {}), ...(one ? { snp: lv } : {}) }, 1000 + n); const c = new G.Crew(h, lv), s = h.sim; let at = -99, pp = null, nx = null;
    const ot = h.vote.bind(h); h.vote = (id, v, g) => { if (v === 0) T.no++; ot(id, v, g); };
    for (let k = 0; k < 30 * 400 && !s.over; k++) { c.tick(1 / 30); h.tick(1 / 30); if (h.sp.at !== at) { at = h.sp.at; T.sg++; } if (h.pp && h.pp !== pp) T.pp++; pp = h.pp; }
    ok(s.over, name + ' raundas nesibaigė'); if (!s.over) continue; T.t += s.t; T.spy += s.over.win === 'spy'; T.inno += s.over.how === 'innocent'; if (s.pv && R.prv) { const d = s.pm.filter(m => s.pv.m[m].p > 0).length; T.act += d / s.pm.length; T.chg += s.pv.used; } T.ck += !!h.sp.ck; T.fo += h.sp.f >= 0; T.mk += /[12]/.test(h.mk2); ok(!R.sn2 || R.snp === 'me' || h.mk.length, 'žymos');
  }
  console.log(name.padEnd(22), `šnipas laimi ${(T.spy / N * 100).toFixed(0)} %, nušauti nekalti ${(T.inno / N * 100).toFixed(0)} %, raundas ${(T.t / N).toFixed(0)} s` + (R.prv ? `, suvaidinta ${(T.act / N * 100).toFixed(0)} %, keitė svečią ${T.chg}` : '') + (R.spt ? `, ženklų ${(T.sg / N).toFixed(1)}, tikrino ${T.ck}, sekė ${T.fo}` : '') + (R.sn2 ? `, siūlymų ${(T.pp / N).toFixed(1)}, atmesta ${(T.no / N).toFixed(1)}, žymėjo ${T.mk}` : ''));
  if (R.prv === B.prv) ok(T.act / N > .5, name + ': provokatorius per mažai vaidina'); if (R.spt === B.spt) ok(T.sg / N > 1, name + ': spoteris nerodo ženklų');
}
console.log(bad ? 'BLOGAI ' + bad : 'gerai'); process.exit(bad ? 1 : 0);
