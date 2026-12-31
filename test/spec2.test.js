// Antrosios salių misijos: kiekviena įvykdoma, pėdsakas lieka tik šnipui nuėjus, tais pačiais daiktais naudojasi ir svečiai. node test/spec2.test.js
require('../js/data.js'); require('../js/layouts.js'); require('../js/sim.js'); const G = globalThis.G; globalThis.window = globalThis; require('../js/free.js'); const A = G.ACT, bad = [], ok = (c, t) => { if (!c) bad.push(t); };
const run = (s, n, f) => { for (let t = 0; t < n; t += 1 / 30) { s.tick(1 / 30); if (f()) return true; } return false; };
const only = process.argv.slice(2);
G.MAPS.flatMap((m, i) => G.specsOf(m.id).slice(1).map(q => [m, i, q.id])).forEach(([m, i, k]) => { if (only.length && !only.includes(k)) return;
  const cfg = { ...G.DEFAULT_CFG, map: i, guests: 18, time: 600 }; let done = 0;
  for (let q = 0; q < 6; q++) { // žaidėjas: nueina, pradeda, pavyksta
    const s = new G.Sim(900 + q * 31 + i, cfg, { priv: 50 + q }); s.missions = [k]; s.m = { [k]: { p: 0, done: false, t: 0 } }; s.need = 9; const p = G.specPlace(s.map, k); let gt = 0; if (!run(s, 60, () => { if (s.spy.place !== p.id && s.t > gt) { gt = s.t + 2; s.goto(p.id); } return s.pl(s.spy) === p && s.t > s.spy.busy; })) { bad.push(k + ': nenuėjo'); continue; }
    s.spy.hold = s.spy.drink = 0; const a = s.actions().find(a => a.id === 'spec'); ok(a && a.m === k && a.test === 1, k + ': nėra veiksmo'); ok(s.begin('spec'), k + ': neprasidėjo'); if (k === 'tune') s.note(3); run(s, 1.5, () => 0); ok(s.snap().g[s.spy.id][10] === 1 && s.snap().g[s.spy.id][8] === s.spI(k), k + ': judesys'); ok(s.do('spec', 2), k + ': do'); ok(s.m[k].done, k + ': neatlikta'); done++;
    run(s, 2.5, () => 0); ok(s.spec && !s.spec[4], k + ': pėdsakas per anksti'); s.goto(s.map.places.find(o => o.t === 'conv').id); run(s, 3, () => 0); ok(s.spec[4], k + ': pėdsako nėra'); const d = G.Sim.load(JSON.parse(JSON.stringify(s.dump(1)))); ok(d.spec[4] === s.spec[4], k + ': perkėlimas');
  }
  // svečiai ir kompiuterio šnipas
  let plays = 0, ai = 0, notes = 0, bothHands = 0; for (let q = 0; q < 6; q++) { const s = new G.Sim(300 + q * 17 + i, cfg, { priv: 70 + q, aiSpy: 2 }); s.missions = [k, 'bug']; s.m = { [k]: { p: 0, done: false, t: 0 }, bug: { p: 0, done: true, t: 0 } }; s.need = 9; const an = {}; run(s, 200, () => { for (const g of s.g) if (g.act === A.TAKE && g.pb && s.pl(g) && s.pl(g).t === 'prop' && an[g.id] !== g.an) { an[g.id] = g.an; plays++; if (g.hold && g.drink) bothHands++; } return 0; }); notes += s.evn; if (s.m[k].done) ai++; }
  const F = new G.FreeSim(77 + i, { ...cfg, time: 600 }, { priv: 5, watch: 1 }); F.want(k); const fr = run(F, 75, () => F.m[k].done); ok(fr, k + ': laisvas režimas'); ok(plays > 6, k + ': svečiai nenaudoja'); ok(!bothHands, k + ': rankos'); ok(ai >= 2, k + ': kompiuteris ' + ai);
  console.log(k.padEnd(10), 'žaidėjas ' + done + '/6', 'kompiuteris ' + ai + '/6', 'svečiai per 20 min: ' + plays, 'laisvas ' + (fr ? '+' : '-'));
});
{ const n = [0, 0]; for (let s = 0; s < 4000; s++) { const p = G.makeParty(s, { ...G.DEFAULT_CFG, map: 5, of: 8 }); for (const k of p.missions) if (k === 'rib') n[1]++; else if (k === 'amber') n[0]++; ok(!(p.missions.includes('rib') && p.missions.includes('amber')), 'abi kartu'); } console.log('parinkimas', n); ok(Math.abs(n[0] - n[1]) < 200, 'parinkimas nelygus'); }
for (let s = 0; s < 3000; s++) { const t = G.vary(s).tune, j = G.jam(G.rng(s)), e = L => L[L.length - 1] === L[L.length - 2]; ok(e(t) && t.length === 3 && !e(j), 'melodija'); }
console.log(bad.length ? 'KLAIDOS ' + [...new Set(bad)].join('; ') : 'VISKAS GERAI'); process.exit(bad.length ? 1 : 0);
