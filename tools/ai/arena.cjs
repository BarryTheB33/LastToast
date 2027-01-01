// AI raundų arena: paleidžia daug raundų keliuose procesuose ir surenka statistiką. Naudoja mokyti.cjs ir ataskaita.cjs
const cp = require('child_process'), path = require('path'), J = process.env.JS || path.join(__dirname, '../../js') + '/';
function load(dir = J) { require(dir + 'data.js'); require(dir + 'layouts.js'); require(dir + 'sim.js'); const G = globalThis.G; G.MAPS.forEach(m => G.prepareMap(m)); return G; }
const merge = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k]) merge(a[k], b[k]); else a[k] = b[k]; return a; };
// job: { n, off, spy: lygis, snp: lygis, ai: pakeisti nustatymai, dt, cfg, rows: ar grąžinti kiekvieną raundą }
function run(G, job) {
  const base = JSON.stringify(G.AI); if (job.ai) merge(G.AI, job.ai); const R = { n: 0, w: 0, how: {}, t: 0, kt: 0, done: 0, miss: {}, by: {}, act: {}, wrong: {}, rows: [] }, inc = (o, k, v = 1) => { o[k] = (o[k] || 0) + v; }, N = {}; for (const k in G.ACT) N[G.ACT[k]] = k;
  for (let k = 0; k < job.n; k++) {
    const i = k + (job.off || 0), spy = Array.isArray(job.spy) ? job.spy[i % job.spy.length] : job.spy, snp = Array.isArray(job.snp) ? job.snp[i % job.snp.length] : job.snp, dt = job.dt || 1 / 15;
    const s = new G.Sim(i * 77 + 5, { ...G.DEFAULT_CFG, map: i % 12, ...job.cfg }, { aiSpy: spy, priv: i * 13 + 1 }), a = new G.AiSniper(s, snp); let last = '', lt = 0, want = null; const lastAct = {};
    while (!s.over) {
      s.tick(dt); if (!want && s.want && s.want.n === 0) want = s.want.l; if (s.mini) { last = s.mini.o.m || s.mini.id; lt = s.t; } const h = a.tick(dt);
      if (job.acts) for (const g of s.g) if (!g.staff && g.id && lastAct[g.id] !== g.an * 100 + g.act) { lastAct[g.id] = g.an * 100 + g.act; inc(R.act, (g.spy ? 's:' : 'n:') + N[g.act]); }
      if (h !== null && h !== undefined) { if (!s.g[h].spy) inc(R.wrong, N[s.g[h].act]); s.shoot(h); }
    }
    const o = s.over, w = o.win === 'spy' ? 1 : 0; R.n++; R.w += w; inc(R.how, o.how); R.t += s.t; if (o.how === 'shot') { R.kt += s.t; inc(R.by, s.t - lt < 25 ? last : 'senas'); }
    R.done += o.m.filter(q => q[1] >= 1).length; for (const m in s.m) { const q = R.miss[m] = R.miss[m] || [0, 0, 0]; q[0]++; if (s.m[m].done) q[1]++; if (o.how === 'shot' && last === m && s.t - lt < 25) q[2]++; }
    if (job.rows) R.rows.push([w, s.missions.map(m => [m, s.m[m].done ? 1 : 0]), last, o.how, want]);
  }
  for (const k in G.AI) delete G.AI[k]; Object.assign(G.AI, JSON.parse(base)); return R;
}
const sum = L => { const o = JSON.parse(JSON.stringify(L[0])), f = (a, b) => { for (const k in b) if (Array.isArray(b[k]) && k === 'rows') a[k] = a[k].concat(b[k]); else if (Array.isArray(b[k])) a[k] = a[k] ? a[k].map((v, i) => v + b[k][i]) : b[k]; else if (typeof b[k] === 'object') f(a[k] = a[k] || {}, b[k]); else a[k] = (a[k] || 0) + b[k]; }; for (const r of L.slice(1)) f(o, r); return o; };
class Pool {
  constructor(n = 4) { this.q = []; this.free = []; this.w = []; for (let i = 0; i < n; i++) { const c = cp.fork(__filename, ['worker'], { env: { ...process.env, JS: J } }); this.w.push(c); this.free.push(c); c.on('message', r => { const f = c.cb; this.free.push(c); this.next(); f(r); }); } }
  next() { while (this.free.length && this.q.length) { const c = this.free.pop(), [j, f] = this.q.shift(); c.cb = f; c.send(j); } }
  one(j) { return new Promise(f => { this.q.push([j, f]); this.next(); }); }
  async play(j, part = 30) { const L = []; for (let k = 0; k < j.n; k += part) L.push(this.one({ ...j, n: Math.min(part, j.n - k), off: (j.off || 0) + k })); return sum(await Promise.all(L)); }
  end() { for (const c of this.w) c.kill(); }
}
if (process.argv[2] === 'worker') { const G = load(); process.on('message', j => process.send(j.komanda ? require('./komanda.cjs').run(G, j) : run(G, j))); }
module.exports = { load, run, Pool, merge, sum };
