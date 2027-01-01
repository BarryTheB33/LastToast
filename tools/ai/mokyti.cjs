// AI treniruotė: node tools/ai/mokyti.cjs <žurnalas.json> <etapai, pvz. m,s6,n6,m,s4,n4> [raundų vienam žingsniui]
// m – kurios misijos naudingiausios ir pavojingiausios; sN – N žingsnių šnipui; nN – N žingsnių snaiperiui. Rezultatas perkeliamas į G.AI (js/sim.js)
const fs = require('fs'), { load, Pool, merge } = require('./arena.cjs'), G = load(), F = process.argv[2], N = +process.argv[4] || 4800, P = new Pool(+process.env.CPU || 4);
const st = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : { games: 0, off: 0, ai: {}, log: [] }; const A = merge(JSON.parse(JSON.stringify(G.AI)), st.ai), save = () => { st.ai = { snp: A.snp, spy: A.spy, cost: A.cost, risk: A.risk }; fs.writeFileSync(F, JSON.stringify(st, null, 1)); };
const say = x => { st.log.push(x); console.log(new Date().toISOString().slice(11, 19), x); save(); }, SP = [3, 2, 1, 3], SN = [3, 2, 3];
const solve = (M, b) => { const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let k = i; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j < n; j++) M[k][j] -= f * M[i][j]; b[k] -= f * b[i]; } } const x = Array(n); for (let i = n - 1; i >= 0; i--) { x[i] = b[i]; for (let j = i + 1; j < n; j++) x[i] -= M[i][j] * x[j]; x[i] /= M[i][i]; } return x; };
async function missions() { // šnipas renkasi atsitiktines misijas; regresija parodo, su kuriomis laimi dažniau
  const r = await P.play({ n: N, off: st.off, spy: 3, snp: SN, rows: 1, ai: { ...A, rnd: 1, spy: { ...A.spy, ex: 50 } } }); st.off += N; st.games += N;
  const K = Object.keys(A.cost).filter(k => k !== 'ident'), key = m => K.includes(m) ? m : 'spec', n = K.length, M = K.map(() => Array(n).fill(0)), b = Array(n).fill(0); let av = r.w / r.n;
  for (const [w, , , , want] of r.rows) { if (!want) continue; const v = Array(n).fill(0); for (const m of want) v[K.indexOf(key(m))]++; const c = want.length; for (let i = 0; i < n; i++) if (v[i]) { b[i] += v[i] * (w - av); for (let j = 0; j < n; j++) M[i][j] += v[i] * v[j]; } } for (let i = 0; i < n; i++) M[i][i] += 60;
  const x = solve(M, b), out = {}; const miss = {}; for (const m in r.miss) { const k = m === 'ident' ? m : key(m), q = miss[k] = miss[k] || [0, 0, 0]; r.miss[m].forEach((v, i) => q[i] += v); }
  K.forEach((k, i) => { A.cost[k] = +Math.min(1.2, Math.max(.05, .5 - x[i] * 2)).toFixed(2); }); for (const k in miss) A.risk[k] = +((miss[k][2] + 10) / (miss[k][1] + miss[k][2] * .3 + 20)).toFixed(2); for (const k of K) out[k] = [A.cost[k], A.risk[k]];
  say({ etapas: 'misijos', laimi: +av.toFixed(3), kaina_rizika: out, ident: A.risk.ident });
}
// Gradientas iš atsitiktinių nuokrypių: kiekviena pora žaidžia tuos pačius raundus su +z ir -z
async function steps(who, n) {
  const flat = o => Object.keys(o).flatMap(k => typeof o[k] === 'object' ? Object.keys(o[k]).map(q => [k, q]) : [[k]]), get = (o, k) => k.length > 1 ? o[k[0]][k[1]] : o[k[0]], set = (o, k, v) => { if (k.length > 1) (o[k[0]] = o[k[0]] || {})[k[1]] = v; else o[k[0]] = v; };
  const T = A[who], K = flat(T).filter(k => get(T, k) > 0 && k[0] !== 'spare'), S = .28, g = 10, pairs = Math.round(N / g / 2), mom = K.map(() => 0);
  for (let e = 0; e < n; e++) {
    const J = []; for (let p = 0; p < pairs; p++) { const z = K.map(() => { let v; do v = (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.73; while (Math.abs(v) > 2.2); return v; }); for (const s of [1, -1]) { const o = {}; K.forEach((k, i) => set(o, k, get(T, k) * Math.exp(S * s * z[i]))); J.push(P.one({ n: g, off: st.off + p * g, spy: who === 'spy' ? 3 : SP, snp: who === 'spy' ? SN : 3, ai: { ...A, [who]: o } }).then(r => [z, s, (who === 'spy' ? r.w : r.n - r.w) / r.n])); } }
    const R = await Promise.all(J); st.off += pairs * g; st.games += pairs * g * 2; const G1 = K.map(() => [0, 0]); let av = 0; for (let p = 0; p < pairs; p++) { const [z, , a] = R[p * 2], b = R[p * 2 + 1][2], d = (a - b) / 2; av += (a + b) / 2 / pairs; z.forEach((v, i) => { G1[i][0] += v * d; G1[i][1] += (v * d) ** 2; }); }
    const ch = []; K.forEach((k, i) => { const m = G1[i][0] / pairs, se = Math.sqrt(G1[i][1]) / pairs || 1, t = m / se; mom[i] = mom[i] * .5 + t; const q = Math.max(-1, Math.min(1, mom[i] / 3)); set(T, k, +(get(T, k) * Math.exp(S * q)).toPrecision(3)); if (Math.abs(t) > 1.8) ch.push(k.join('.') + (t > 0 ? '↑' : '↓') + get(T, k)); });
    say({ etapas: who === 'spy' ? 'šnipas' : 'snaiperis', z: e + 1, laimi: +av.toFixed(3), kas: ch.join(' '), viso: st.games });
  }
}
(async () => { for (const q of (process.argv[3] || 'm').split(',')) { if (q === 'm') await missions(); else await steps(q[0] === 's' ? 'spy' : 'snp', +q.slice(1)); } P.end(); })();
