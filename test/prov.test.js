// Provokatorius: misijų parinkimas, jokio pėdsako, svečio keitimas, susitikimas, „Apsimesti“, kopija įpėdiniui.
require('../js/data.js'); require('../js/layouts.js'); require('../js/sim.js'); const G = globalThis.G, A = G.ACT; G.MAPS.forEach(m => G.prepareMap(m));
let bad = 0, n = 0; const ok = (c, t) => { n++; if (!c) { bad++; console.log('BLOGAI:', t); } };
const C = (o = {}) => ({ map: 0, guests: 18, need: 5, of: 5, time: 240, hints: 0, ms: 0, pr: 1, ...o }), run = (s, t) => { for (let i = 0; i < t * 30 && !s.over; i++) s.tick(1 / 30); };
for (let i = 1; i < 400; i++) { // parinkimas
  const of = 1 + i % 8, c = C({ of, map: i % G.MAPS.length }), p = G.makeParty(i, c), q = G.makeParty(i, { ...c, pr: 0 });
  ok(p.missions.join() === q.missions.join() && p.statues.join() === q.statues.join(), 'raundas nepasikeičia nuo provokatoriaus'); ok(p.pm.length === Math.ceil(of / 2), 'pusė misijų: ' + of + ' → ' + p.pm.length); ok(!p.pm.some(m => ['pass', 'hand', 'ident'].includes(m)), 'be ryšininko misijų');
  const have = p.missions.filter(m => m !== 'pass' && m !== 'hand').length, out = p.pm.filter(m => !p.missions.includes(m)).length; ok(out === Math.max(0, p.pm.length - have), 'pildoma tik trūkstant'); ok(p.xn === out && p.ex.length === p.missions.length + out && new Set(p.ex).size === p.ex.length, 'snaiperių sąrašas'); ok(!q.xn && !q.pm.length, 'išjungus – nieko');
}
const world = s => JSON.stringify([s.statues, s.spec, s.stolen || 0, s.bugAt || 0, s.list, s.film, s.tox, s.missions.map(m => s.m[m].p), s.evn - s.events.filter(e => e.k === 'note').length - s.events.filter(e => e.k !== 'note').length]);
const seenM = {}; let acts = 0;
for (let i = 1; i < 40; i++) { // botas vaidina provokatorių: eina prie daiktų ir daro, ką leidžia
  const s = new G.Sim(i, C({ of: 8, map: i % G.MAPS.length, time: 300 }), { aiSpy: 0, priv: i * 77 }), v = s.pv, r = G.rng(i), w0 = world(s); let atts = 0, cuffs = 0, was = -1, quitN = 0;
  const evBad = () => s.events.some(e => ['mission', 'fumble', 'who'].includes(e.k));
  for (let k = 0; k < 290 * 30 && !s.over; k++) {
    s.tick(1 / 30); const g = v.spy; if (g.act === A.CUFF && was !== g.an) { cuffs++; was = g.an; } if (g.act !== A.CUFF) was = -1; ok(g.act !== A.FUMBLE, 'rankos nedreba');
    if (v.mini && s.t - v.mini.t > 3) { const id = v.mini.id, m = v.mini.o.m, x = r(); atts++; if (x < .2 && quitN < 5) { quitN++; s.as(() => s.quit()); } else { const q = x < .5 ? 0 : x < .7 ? 1 : 2; s.as(() => s.do(id, q)); seenM[m + ':' + id] = 1; acts++; } continue; }
    if (k % 20 || v.mini || g.path) continue; const L = s.as(() => s.actions()), m = L.filter(a => a.m && !(a.test > 1)); ok(!L.some(a => a.id === 'call' || a.id === 'ear' || a.id === 'cuff'), 'provokatoriui nesiūloma šnipo pagalba');
    if (m.length) { const a = m[0]; if (a.test === 1) s.as(() => s.begin(a.id)); else s.as(() => s.do(a.id)); } else if (r() < .3 && L.length) s.as(() => s.do(r.pick(L).id)); else if (r() < .25) s.as(() => s.goto(r.int(s.map.places.length)));
  }
  ok(world(s) === w0, 'salėje niekas nepasikeitė ' + i + world(s) + w0); ok(!evBad(), 'pranešimų nėra'); ok(Math.abs(cuffs - atts) <= 1, `rankogalis po kiekvieno bandymo: ${atts}/${cuffs}`);
}
console.log('suvaidinta:', acts, Object.keys(seenM).length, Object.keys(seenM).join(' '));
for (let i = 1; i < 60; i++) { // keitimas ir susitikimas
  const s = new G.Sim(i, C({ of: 8, time: 120 }), { aiSpy: 0, priv: i * 31 }), v = s.pv, c0 = v.spy; ok(!s.m.ident || c0 === s.contact, 'provokatorius – ryšininkas'); ok(s.pvWhy === 'half' && !s.pvChange(), 'pirmoje pusėje negalima'); run(s, 61); if (s.over) continue;
  if (s.m.ident && i % 3 === 0) { s.cand.filter(x => x !== s.contact.id).forEach(x => { s.ruled[x] = 1; }); ok(s.pvWhy === 'block', 'užblokuota, kol šnipas neatpažins'); }
  if (s.m.ident && i % 3) { const met = i % 3 === 1; if (met) { s.m.ident.done = true; v.met = v.see = 1; } for (let k = 0; k < 300 && s.pvWhy; k++) s.tick(1 / 30); if (s.pvWhy) continue; ok(s.pvChange(), 'pakeista'); ok(s.cand.includes(v.spy.id) && v.spy !== c0, 'į kitą kandidatą'); ok(met ? s.contact === c0 : s.contact === v.spy, 'ryšininko rolė'); ok(!v.see, 'žymės dingsta'); ok(s.pvWhy === 'used' && !s.pvChange(), 'tik kartą'); ok(!s.human(c0) && s.human(v.spy), 'valdymas perėjo'); run(s, 20); ok(s.t < 70 || c0.place >= 0 || c0.path || c0.plan.length >= 0, 'senasis gyvena toliau'); }
  const d = JSON.parse(JSON.stringify(s.dump(true))), q = G.Sim.load(d); for (let k = 0; k < 200; k++) { s.tick(1 / 30); q.tick(1 / 30); } ok(JSON.stringify(s.snap().g) === JSON.stringify(q.snap().g), 'kopija tęsia taip pat'); ok(q.pv.spy.id === s.pv.spy.id, 'kopijoje tas pats svečias');
  s.setPv(0); const p0 = [v.spy.x, v.spy.z]; ok(!s.human(v.spy), 'išėjus valdo žaidimas'); run(s, 40); s.setPv(1); ok(s.over || s.human(v.spy), 'grįžus perima');
}
{ let done = 0; for (let i = 1; i < 200 && done < 20; i++) { // ženklas ryšininkui
  const s = new G.Sim(i, C({ of: 8 }), { aiSpy: 0, priv: i }); if (!s.m.ident) continue; const c = s.contact, p = s.pl(c); if (!p || p.t !== 'conv') continue; s.goto(p.id); for (let k = 0; k < 900 && !s.spy.there; k++) s.tick(1 / 30); if (!s.spy.there || s.spy.place !== c.place) continue; run(s, 1); if (!s.do('ear')) continue; run(s, 5); ok(s.pv.met && s.m.ident.done, 'susipažino'); done++; } ok(done >= 5, 'susitikimų ' + done); }
{ let u = 0; for (let i = 1; i < 120; i++) { // „Apsimesti“
  const s = new G.Sim(i, C({ of: 8 }), { aiSpy: 0, priv: i }), g = s.spy, p = s.map.places.find(p => p.t === 'bar'); if (!s.m.phone || !p) continue; s.goto(p.id, 1); run(s, 20); const has = () => s.actions().some(a => a.id === 'cuff'); ok(!has(), 'be minižaidimo mygtuko nėra'); if (!s.begin('phone')) continue; run(s, 1); if (i % 2) s.quit(); else s.do('phone', 0); ok(has(), 'mygtukas atsirado'); const d = G.Sim.load(JSON.parse(JSON.stringify(s.dump(true)))); run(d, 2.1); ok(!d.actions().some(a => a.id === 'cuff'), 'po 2 s dingsta'); s.do('cuff'); ok(!has(), 'paspaudus dingsta'); let saw = 0; for (let k = 0; k < 90; k++) { s.tick(1 / 30); if (g.act === A.CUFF) saw = 1; } ok(saw, 'judesys parodytas'); s.t += 8; if (s.begin('phone')) { s.quit(); ok(!has(), 'tik kartą per raundą'); } u++; } ok(u > 3, 'apsimesti patikrinta ' + u); }
{ const s = new G.Sim(3, { map: 0, guests: 18, of: 8, need: 3, time: 300, pr: 1 }); s.setPv(1); const v = s.pv; v.m.film = v.m.film || { p: 0, done: false }; v.film = 2; v.m.film.p = .5; s.setPv(0); s.setPv(1); ok(s.pv.spy.film === 1, 'perėmus rolę mikrofilmas lieka kišenėje'); }
console.log(bad ? `BLOGAI ${bad} iš ${n}` : `gerai, ${n} tikrinimų`); process.exit(bad ? 1 : 0);
