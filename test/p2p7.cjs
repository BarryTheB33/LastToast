// Stebėtojas mato snaiperio kamerą; tikrai pakibęs savininkas grįžta laiku ir per vėlai. node test/p2p7.cjs <failas.html> [nuotraukų aplankas]
const { chromium } = require('playwright'), path = require('path');
const file = process.argv[2], shots = process.argv[3], T = 45000;
let step = 'pradžia', bad = 0;
const err = [];
const ok = (v, t, x = '') => { if (!v) bad++; console.log((v ? 'gerai: ' : 'BLOGAI: ') + t, v ? '' : x); };
const go = (p, a) => p.evaluate(a => { const e = document.querySelector(a); if (!e) throw new Error('nėra ' + a); e.click(); }, a);
const W = (p, f, a, t = T) => p.waitForFunction(f, a, { timeout: t, polling: 150 });
const popIs = (p, t, ms) => W(p, t => ((document.querySelector('#pop') || {}).textContent || '').includes(t), t, ms);
const simT = p => p.evaluate(() => G.S.rec[G.S.rec.length - 1].t);
const cam = p => p.evaluate(() => { const v = G.view.snp; return [v.u, v.yaw, v.pitch, v.zoom, v.zoom ? v.zfov : 0, v.wd || 0].map(x => +x.toFixed(2)); });
const near = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < .06);
const freeze = (p, ms) => p.evaluate(ms => { setTimeout(() => { const t = Date.now(); while (Date.now() - t < ms); }, 50); }, ms);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = async n => {
    const c = await b.newContext({ viewport: { width: 420, height: 320 } });
    await c.addInitScript(n => {
      window.PEER_OPTS = { host: '127.0.0.1', port: 9000, path: '/', secure: false, config: { iceServers: [] } };
      localStorage.setItem('tostas.set', JSON.stringify({ q: 0, m: 0, f: 0, name: n }));
      localStorage.setItem('tostas.cfg2', JSON.stringify({ map: 0, guests: 13, need: 3, of: 5, time: 600, hints: 0, lv: 1, blv: 1 }));
    }, n);
    const p = await c.newPage(); p.on('pageerror', e => err.push(n + ': ' + e.message));
    await p.goto('file://' + path.resolve(file)); await p.waitForSelector('#nick', { timeout: T });
    await p.evaluate(() => { window.F0 = G.view.frame; G.view.frame = () => { }; }); return p;
  };
  const [a, c, d] = await Promise.all(['Ona', 'Jonas', 'Rasa'].map(page));
  await go(a, '[data-a=create]'); await go(a, '#cf .big'); await a.waitForSelector('.code', { timeout: T }); const code = (await a.textContent('.code')).trim();
  for (const p of [c, d]) { await p.fill('#jcode', code); await go(p, '#jf .btn'); await p.waitForSelector('.code', { timeout: T }); } await W(a, () => document.querySelectorAll('.ppl li').length === 3);
  step = 'raundas'; await go(a, '[data-a=start]'); await Promise.all([a, c, d].map(p => W(p, () => G.S.st === 'brief')));
  for (const p of [a, c]) await go(p, '[data-a=skip]'); await Promise.all([a, c, d].map(p => W(p, () => G.S.m.ph === 'play' && G.S.rec.length > 20)));
  ok(await a.evaluate(() => G.S.role === 'spy') && await c.evaluate(() => G.S.role === 'sniper') && await d.evaluate(() => G.S.role === 'watch'), 'Ona – šnipas ir savininkė, Jonas – snaiperis, Rasa – stebėtoja');

  step = 'stebėtojo kamera';
  const own = p => p.evaluate(() => [G.view.mode, G.view.sc.id, G.S.m.cw && G.S.m.cw[G.S.me] && G.S.m.cw[G.S.me][0], G.S.role]); await W(d, () => G.view.mode === 'spy'); let g = await own(d); ok(g[1] > 0 && g[1] === g[2] && g[1] !== await a.evaluate(() => G.S.p.id), 'stebėtojas mato iš savo svečio pusės, svečias ne šnipas', g.join());
  ok(await d.evaluate(() => document.querySelector('#scope').hidden && document.querySelector('#cross').hidden && document.querySelector('#mymk').hidden), 'taikiklio nemato');
  if (shots) for (const [p, n] of [[c, 'kam-snaiperis'], [d, 'kam-stebetojas']]) { await p.setViewportSize({ width: 844, height: 390 }); await p.evaluate(() => { G.view.frame = window.F0; }); await p.waitForTimeout(4000); await p.screenshot({ path: path.join(shots, n + '.png') }); await p.evaluate(() => { G.view.frame = () => { }; }); await p.setViewportSize({ width: 420, height: 320 }); }
  let A = await cam(c); const y0 = await d.evaluate(() => [G.view.sc.yaw, G.view.sc.d]);
  await d.evaluate(() => { const v = document.querySelector('#cv'), o = (t, x) => v.dispatchEvent(new PointerEvent(t, { pointerId: 1, pointerType: 'touch', clientX: x, clientY: 150, bubbles: true })); o('pointerdown', 100); for (let i = 0; i < 20; i++) o('pointermove', 100 + i * 10); o('pointerup', 300); v.dispatchEvent(new WheelEvent('wheel', { deltaY: 300 })); for (const k of ['KeyA', 'KeyZ', 'KeyE', 'Space']) dispatchEvent(new KeyboardEvent('keydown', { code: k })); });
  await d.waitForTimeout(700); let B = await cam(c); const y1 = await d.evaluate(() => [G.view.sc.yaw, G.view.sc.d]); ok(near(A, B) && y0[0] !== y1[0] && y1[1] > y0[1], 'stebėtojas apsidairo ir atitolina tik savo vaizdą', JSON.stringify([y0, y1]));
  await c.evaluate(() => { document.querySelector('#doss button').click(); }); await W(d, () => document.querySelector('#doss .k1')); ok(true, 'snaiperio žymos matosi stebėtojui');
  ok(await d.evaluate(() => !document.querySelector('#tags button')), 'šnipas neišduodamas');

  step = 'savininkas pakimba trumpam'; await freeze(a, 8000); await popIs(d, 'žaidimas pakibo', 12000); await W(d, () => !document.querySelector('#pop'), 0, 20000);
  let t = await simT(d); await W(d, t => G.S.rec[G.S.rec.length - 1].t > t + 1.5, t); ok(await a.evaluate(() => !!G.host() && G.S.role === 'spy'), 'grįžęs laiku lieka savininku ir savo role');

  step = 'savininkas pakimba ilgam'; await freeze(a, 32000); await popIs(d, 'Jums siūloma šnipo rolė', 45000); ok(await d.evaluate(() => G.S.role === 'watch' && !document.querySelector('#tags button')), 'kol nesutiko, šnipo nemato'); await go(d, '#pop [data-y="1"]'); t = await simT(c); await W(c, t => G.S.rec[G.S.rec.length - 1].t > t + 1.5, t); ok(true, 'perima kitas, raundas tęsiasi');
  const st = p => p.evaluate(async () => { const n = await G.net.get(); return JSON.stringify({ hub: n.hub, me: n.me, hubId: n.hubId, term: n.term, ord: n.ord, cs: [...n.cs.keys()], seek: n.seeking, dis: n.p.disconnected, des: n.p.destroyed, own: !!n.own, st: G.S.st, role: G.S.role, pop: (document.querySelector('#pop') || {}).textContent }); });
  await W(a, () => !!G.host() && /Vėl esate/.test((document.querySelector('#pop') || {}).textContent), 0, 50000).catch(async e => { for (const p of [a, c, d]) console.log(await st(p)); throw e; }); ok(true, 'per vėlai atsigavęs susigrąžina kambarį'); console.log('   ', await a.evaluate(() => document.querySelector('#pop').textContent));
  await W(a, () => G.S.role === 'watch' && G.S.st === 'play'); ok(await d.evaluate(() => G.S.role === 'spy'), 'bet rolės neatima: šį raundą stebi'); await Promise.all([a, c, d].map(p => W(p, () => G.S.m.away === 0 && G.S.list !== 0)));
  t = await simT(c); await W(c, t => G.S.rec[G.S.rec.length - 1].t > t + 1.5, t); const H = await Promise.all([a, c, d].map(p => p.evaluate(() => !!G.host()))); ok(H.join() === 'true,false,false', 'savininkas tik vienas, raundas tęsiasi', H.join());
  await W(a, () => G.view.mode === 'spy'); g = await own(a); ok(g[1] === g[2] && g[1] !== await d.evaluate(() => G.S.p.id), 'grįžęs mato iš savo svečio pusės', g.join());
  console.log('klaidos', err); await b.close(); if (bad || err.length) process.exit(1); console.log('VISKAS GERAI');
})().catch(e => { console.log('KRITO', step, e.message.slice(0, 400), err); process.exit(1); });
