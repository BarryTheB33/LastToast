// Stebėtojo svečias ir šnipo trukdžių juosta: keturi žaidėjai. node test/p2p10.cjs <failas.html> [nuotraukų aplankas]
const { chromium } = require('playwright'), path = require('path');
const file = process.argv[2], shots = process.argv[3], T = 40000;
let step = 'pradžia', bad = 0;
const err = [];
const ok = (v, t, x = '') => { if (!v) bad++; console.log((v ? 'gerai: ' : 'BLOGAI: ') + t, v ? '' : x); };
const go = (p, a) => p.evaluate(a => { const e = document.querySelector(a); if (!e) throw new Error('nėra ' + a); e.click(); }, a);
const W = (p, f, a, t = T) => p.waitForFunction(f, a, { timeout: t, polling: 150 });
const popT = p => p.evaluate(() => (document.querySelector('#pop') || {}).textContent || '');
const popIs = (p, t, ms) => W(p, t => ((document.querySelector('#pop') || {}).textContent || '').includes(t), t, ms);
const roles = p => p.evaluate(() => [G.S.m.spy, G.S.m.snp].join());
const isR = (p, k, i) => W(p, ([k, i]) => G.S.m && G.S.m[k] === i, [k, i]);
const simT = p => p.evaluate(() => G.S.rec[G.S.rec.length - 1].t);
const people = (p, n) => W(p, n => document.querySelectorAll('.ppl li').length === n, n);
const join = async (p, code) => { await p.waitForSelector('#jcode', { timeout: T }); await p.fill('#jcode', code); await go(p, '#jf .btn'); };
const shot = async (p, n, w, h) => {
  if (!shots) return;
  const v = p.viewportSize();
  await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(shots, n + '.png') }); await p.setViewportSize(v);
};
const pick = (p, who, k) => p.evaluate(([w, k]) => {
  document.querySelector(`[data-role="${w}"][data-rv="${k}"]`).click();
}, [who, k]);

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = async n => {
    const c = await b.newContext({ viewport: { width: 420, height: 320 } });
    await c.addInitScript(n => {
      window.PEER_OPTS = { host: '127.0.0.1', port: 9000, path: '/', secure: false, config: { iceServers: [] } };
      localStorage.setItem('tostas.set', JSON.stringify({ q: 0, m: 0, f: 0, name: n }));
    }, n);
    const p = await c.newPage(); p.on('pageerror', e => err.push(n + ': ' + e.message));
    await p.goto('file://' + path.resolve(file)); await p.waitForSelector('#nick', { timeout: T });
    return p;
  };
  const [a, c, d, e] = await Promise.all(['Ona', 'Jonas', 'Rasa', 'Tomas'].map(page));

  step = 'jungimasis';
  await go(a, '[data-a=create]'); await go(a, '#cf .big'); await a.waitForSelector('.code', { timeout: T });
  const code = (await a.textContent('.code')).trim();
  for (const p of [c, d, e]) { await join(p, code); await p.waitForSelector('.code', { timeout: T }); }
  await Promise.all([a, c, d, e].map(p => people(p, 4)));
  const [ia, ic, ir, ie] = await Promise.all([a, c, d, e].map(p => p.evaluate(() => G.S.me)));
  ok([[ia, ic].join(), [ic, ia].join()].includes(await roles(a)), 'pirmi du žaidžia, kiti stebi');


  step = 'pradžia'; await pick(a, ia, 'spy'); await pick(a, ic, 'snp'); await isR(d, 'spy', ia); for (const p of [a, c, d, e]) await p.evaluate(() => { const q = document.querySelector('#pop button'); if (q) q.click(); });
  await go(a, '[data-a=start]'); await W(d, () => G.S.st === 'brief', null, 60000); await go(a, '[data-a=skip]'); await go(c, '[data-a=skip]'); await c.evaluate(() => { G.view.frame = () => { }; }); await W(d, () => G.S.st === 'play' && G.S.m.cw && !document.querySelector('#crew').hidden, null, 60000); await W(a, () => !document.querySelector('#veil').hidden);
  const cw = await d.evaluate(() => G.S.m.cw), sp = await a.evaluate(() => [G.S.p.id, G.S.p.c, G.S.p.t]); ok(cw[ir] && cw[ie] && cw[ir][0] !== cw[ie][0] && !cw[ia] && !cw[ic], 'abu stebėtojai turi po svečią', JSON.stringify(cw)); ok(!sp.includes(cw[ir][0]) && !sp.includes(cw[ie][0]), 'svečias ne šnipas');
  ok(await c.evaluate(() => document.querySelector('#crew').hidden && document.querySelector('#veil').hidden && !G.view.pillar.visible) , 'snaiperis nemato nei juostos, nei svečio valdymo'); ok(await d.evaluate(() => document.querySelector('#veil').hidden), 'stebėtojas nemato juostos'); ok(await d.evaluate(() => G.view.pillar.visible), 'po svečiu žiedas');
  console.log('   juosta:', await a.evaluate(() => document.querySelector('#veil').textContent)); await shot(a, 'veil', 1280, 720); await shot(d, 'crew', 1280, 720); await shot(e, 'crew-tel', 844, 390); await shot(a, 'veil-tel', 844, 390);
  step = 'veiksmas'; await d.evaluate(() => [...document.querySelectorAll('#crew .co button')].find(b => !b.disabled && b.dataset.o === 'look').click()); await W(d, i => G.S.m.cw[i][1] > G.view.cur.t + 8, ir); await shot(d, 'crew2', 1280, 720); const w0 = await d.evaluate(async i => { const t = G.view.cur.t; let n = 0; while (n < 200 && ![...document.querySelectorAll('#crew .co button')].every(b => b.disabled)) { n++; await new Promise(r => requestAnimationFrame(r)); } return [n, +(G.view.cur.t - t).toFixed(2), +(G.S.m.cw[i][1] - G.view.cur.t).toFixed(1)]; }, ir); console.log('   mygtukai užsirakino po kadrų, s; liko laukti', w0); ok(w0[0] < 5 && w0[2] > 0, 'po veiksmo mygtukai laukia');
  const at = await a.evaluate(i => new Promise(q => { const f = () => { const h = G.host().sim, g = h.g[i]; g.there && ['painting', 'window'].includes(h.map.places[g.place].t) ? q(1) : setTimeout(f, 200); }; f(); setTimeout(() => q(0), 25000); }), cw[ir][0]); ok(at, 'svečias nuėjo');
  step = 'grindys'; await W(e, i => G.S.m.cw[i][1] <= G.view.cur.t, ie); let hit = 0; for (const [x, y] of [[210, 200], [180, 195], [250, 205], [150, 200], [280, 198]]) { await e.mouse.click(x, y); await e.waitForTimeout(900); if (await e.evaluate(i => G.S.m.cw[i][1] > G.view.cur.t + 5, ie)) { hit = 1; break; } } ok(hit, 'spustelėjus grindis svečias siunčiamas');
  step = 'trukdis'; await Promise.all([c, d, e].map(p => p.evaluate(() => { G.view.frame = () => { }; }))); await a.evaluate(() => { const s = G.host().sim; s.passN = s.t + 2; }); await W(a, () => document.querySelector('#veil').className === 'soon'); await shot(a, 'veil-soon', 1280, 720); await W(a, () => document.querySelector('#veil').className === 'on'); ok(true, 'juosta: ' + await a.evaluate(() => document.querySelector('#veil').textContent)); await W(a, () => document.querySelector('#veil').className === ''); ok(true, 'po trukdžio vėl skaičiuoja');
  console.log(bad ? 'KLAIDŲ: ' + bad : 'VISKAS GERAI', err); await b.close(); process.exit(bad || err.length ? 1 : 0);
})().catch(e => { console.log('KRITO', step, e.message.slice(0, 400), err); process.exit(1); });
