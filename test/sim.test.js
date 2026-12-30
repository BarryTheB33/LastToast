require('../js/data.js'); require('../js/layouts.js'); require('../js/sim.js');
const G = globalThis.G, N = +process.argv[2] || 60, LV = (process.argv[3] || '1,2,3').split(',').map(Number), MP = (process.argv[4] || '0,1,2,3,4,5,6,7,8,9,10,11').split(',').map(Number);
// 1) vietos pasiekiamos ir neuždengtos baldais
for (const m of G.MAPS) { G.prepareMap(m); const s = new G.Sim(1, { ...G.DEFAULT_CFG, map: G.MAPS.indexOf(m) }, { aiSpy: 2 });
  for (const p of m.places) p.slots.forEach((q, i) => { if (!s.nav.free(q.x, q.z, .15)) console.log('BLOGA VIETA', m.id, p.t, p.id, i, q.x.toFixed(2), q.z.toFixed(2)); }); 
  for (let i=0;i<m.places.length;i++) for(let j=0;j<i;j++) for(const a of m.places[i].slots) for(const b of m.places[j].slots) if(Math.hypot(a.x-b.x,a.z-b.z)<.5) console.log('SUSIKIRTIMAS',m.id,i,j); }
// 2) šnipas prieš snaiperį
for (const lv of LV) for (const map of MP) {
  const r = {}; let T = 0, bytes = 0, tele = 0, ov = 0, fr = 0; const ms = {};
  for (let k = 0; k < N; k++) {
    const s = new G.Sim(k * 77 + 5, { ...G.DEFAULT_CFG, map }, { aiSpy: 2, priv: k * 13 + 1 }), a = new G.AiSniper(s, lv); let pr = s.g.map(g => [g.x, g.z]);
    while (!s.over) { s.tick(1 / 30); const h = a.tick(1 / 30); if (h !== null) s.shoot(h);
      s.g.forEach((g, i) => { if (!isFinite(g.x + g.z + g.yaw)) throw Error('NaN'); if (Math.hypot(g.x - pr[i][0], g.z - pr[i][1]) > .12) tele++; pr[i] = [g.x, g.z]; }); fr++;
      if (fr % 30 === 0) { bytes = Math.max(bytes, JSON.stringify(s.snap()).length); for (let i = 0; i < s.g.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(s.g[i].x - s.g[j].x, s.g[i].z - s.g[j].z) < .35) ov++; } }
    r[s.over.how] = (r[s.over.how] || 0) + 1; T += s.t; for (const [m, v] of s.over.m) if (v >= 1) ms[m] = (ms[m] || 0) + 1;
  }
  console.log('lygis', lv, G.MAPS[map].id, JSON.stringify(r), 'vid.', (T / N).toFixed(0) + 's', 'baitai', bytes, 'šuoliai', tele, 'persidengimai/s', (ov / (fr / 30)).toFixed(2), JSON.stringify(ms));
}
