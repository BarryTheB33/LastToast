// Laisvas režimas: snaiperio nurodytą misiją svečias atlieka kiekvienoje salėje; šnipas misijas kartoja. node test/free.test.js
global.window = global; for (const f of ['data', 'layouts', 'sim', 'free']) require(`../js/${f}.js`); const G = window.G; let bad = 0, n = 0; const slow = [];
for (let m = 0; m < 12; m++) for (let rep = 0; rep < 2; rep++) {
  const cfg = { ...G.DEFAULT_CFG, map: m, guests: 15, need: 1, of: 1, time: 600 }, s = new G.FreeSim(77 + m + rep * 50, cfg, { watch: 1, priv: 5 + m * 3 + rep }); for (let i = 0; i < 300; i++) s.tick(1 / 30);
  for (const k of s.missions.filter(k => !process.argv[2] || k === process.argv[2])) { const id = s.want(k), t = s.t; let ok = false; while (s.job && s.t - t < 90) { s.tick(1 / 30); if (s.m[k].done && s.job) ok = true; } n++; if (!ok) { bad++; console.log('NEPAVYKO', G.MAPS[m].id, k, s.g[id].L.n); } else slow.push([s.t - t, G.MAPS[m].id, k]); for (let i = 0; i < 90; i++) s.tick(1 / 30); if (s.over) { bad++; console.log('BAIGĖSI', s.over); break; } if (s.g.some(g => g.spy)) { bad++; console.log('liko šnipas'); } }
}
slow.sort((a, b) => b[0] - a[0]); console.log('misijų', n, 'nepavyko', bad, 'vid.', (slow.reduce((a, b) => a + b[0], 0) / slow.length).toFixed(1) + ' s', 'ilgiausios', slow.slice(0, 5).map(q => q[0].toFixed(0) + ' ' + q[1] + ' ' + q[2]).join(', '));
process.exit(bad ? 1 : 0);
