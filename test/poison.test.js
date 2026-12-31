// node test/poison.test.js [nuo] [iki] – kompiuterio šnipas su apnuodyta taure niekur nesustingsta ir ją paduoda
for (const f of ['data', 'layouts', 'sim']) require('../js/' + f + '.js'); const G = globalThis.G, a = +process.argv[2] || 0, b = +process.argv[3] || 120;
let n = 0, pois = 0, late = 0, stuck = 0, win = 0; for (let k = a; k < b; k++) {
  const s = new G.Sim(k * 7919 + 9, { ...G.DEFAULT_CFG, map: k % 12, time: 240 }, { aiSpy: 1 + k % 3, priv: k * 31 + 7 }); if (!s.missions.includes('poison')) continue; n++; let step = null, t0 = 0, held = 0, fr = 0;
  while (!s.over && s.t < 400) { s.tick(1 / 30); if (s.tox) held += 1 / 30; const q = s.spy.plan[0]; if (q !== step) { step = q; t0 = s.t; } else if (q && q.ai && !s.mini && s.t - t0 > 12) fr = 1; }
  if (held) pois++; if (held > 60) late++; if (fr) { stuck++; console.log('sustingo: sala', s.map.id, 'k', k); } if (s.over && s.over.win === 'spy') win++;
}
console.log(`raundų ${n}, apnuodyta ${pois}, taurė nešta ilgiau nei 60 s: ${late}, sustingo ${stuck}, laimėjo šnipas ${win}`); process.exit(stuck || late > pois * .2 ? 1 : 0);
