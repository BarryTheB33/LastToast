// Savininko perdavimas, savininko išėjimas raundo metu, likęs vienas žaidėjas. node test/p2p5.cjs <failas.html> [nuotraukų aplankas]
const { chromium } = require('playwright'), path = require('path');
const file = process.argv[2], shots = process.argv[3], T = 40000;
let step = 'pradžia', bad = 0;
const err = [];
const ok = (v, t, x = '') => { if (!v) bad++; console.log((v ? 'gerai: ' : 'BLOGAI: ') + t, v ? '' : x); };
const go = (p, a) => p.evaluate(a => { const e = document.querySelector(a); if (!e) throw new Error('nėra ' + a); e.click(); }, a);
const W = (p, f, a, t = T) => p.waitForFunction(f, a, { timeout: t, polling: 150 });
const popIs = (p, t, ms) => W(p, t => ((document.querySelector('#pop') || {}).textContent || '').includes(t), t, ms);
const people = (p, n) => W(p, n => document.querySelectorAll('.ppl li').length === n, n);
const shot = async (p, n, w, h) => {
  if (!shots) return;
  const v = p.viewportSize(); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(shots, n + '.png') }); await p.setViewportSize(v);
};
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
    await p.evaluate(() => { G.view.frame = () => { }; }); return p;
  };
  const [a, c, d] = await Promise.all(['Ona', 'Jonas', 'Rasa'].map(page));
  step = 'privatus kambarys';
  await go(a, '[data-a=create]'); await go(a, '[data-a=cprv]'); await a.fill('#cpw', 'tortas'); await go(a, '#cf .big'); await a.waitForSelector('.code', { timeout: T });
  const code = (await a.textContent('.code')).trim();
  for (const p of [c, d]) { await p.fill('#jcode', code); await go(p, '#jf .btn'); await p.waitForSelector('#pf input', { timeout: T }); await p.fill('#pf input', 'tortas'); await go(p, '#pf .big'); await p.waitForSelector('.code', { timeout: T }); }
  await Promise.all([a, c, d].map(p => people(p, 3)));
  const ic = await c.evaluate(() => G.S.me), ir = await d.evaluate(() => G.S.me);

  step = 'rolės pranešimo langas'; await d.waitForTimeout(2000);
  await a.evaluate(i => { document.querySelector(`[data-role="${i}"][data-rv="spy"]`).click(); }, ir);
  await popIs(d, 'Dabar jūs šnipas'); await shot(d, 'langas-pc', 1280, 720); await shot(d, 'langas-tel', 844, 390); await go(d, '#pop .px'); ok(!(await d.$('#pop')), 'iksiukas uždaro langą');

  step = 'perdavimas';
  await go(a, `[data-who="${ic}"][data-do=hand]`); await a.waitForTimeout(200); await go(a, `[data-who="${ic}"][data-do=hand]`);
  await popIs(c, 'kambario savininkas'); await go(c, '#pop button');
  await Promise.all([a, c, d].map(p => people(p, 3)));
  ok(await c.evaluate(() => !!document.querySelector('[data-a=start]')) && !(await a.$('[data-a=start]')), 'pradėti gali tik naujas savininkas');
  ok((await c.evaluate(() => document.querySelector('#lob').textContent)).includes('tortas'), 'naujas savininkas mato slaptažodį');
  ok(await d.evaluate(i => G.S.m.spy === i, ir), 'rolės po perdavimo nepasikeitė');
  await shot(a, 'po-perdavimo-tel', 844, 390);

  step = 'raundas pas naują savininką';
  await go(c, '[data-a=start]'); await Promise.all([a, c, d].map(p => W(p, () => G.S.m.ph === 'brief' && G.S.st === 'brief')));
  for (const p of [a, c, d]) await p.evaluate(() => { const q = document.querySelector('[data-a=skip]'); if (q) q.click(); });
  await Promise.all([a, c, d].map(p => W(p, () => G.S.m.ph === 'play' && G.S.rec.length > 20)));
  const rl = await c.evaluate(() => G.S.role), w = await a.evaluate(() => G.S.role); console.log('    vaidmenys: Jonas (savininkas)', rl + ', Ona', w);

  step = 'savininkas išeina per meniu';
  let at = Date.now(); await c.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await c.waitForTimeout(500); await c.context().close();
  const x = w === 'watch' ? a : null;
  if (x) { await popIs(a, 'Jums siūloma', 60000); console.log('    perėmimas po', ((Date.now() - at) / 1000).toFixed(1), 's'); await shot(a, 'tesiam-tel', 844, 390); await shot(a, 'tesiam-pc', 1280, 720); await go(a, '#pop [data-y="1"]'); await W(d, () => !document.querySelector('#pop')); }
  const t = await d.evaluate(() => G.S.rec[G.S.rec.length - 1].t); await W(d, t => G.S.rec[G.S.rec.length - 1].t > t + 2, t); ok(true, 'raundas tęsiasi');

  step = 'lieka vienas';
  at = Date.now(); await a.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await a.waitForTimeout(500); await a.context().close();
  await d.waitForSelector('#pop [data-l="0"]', { timeout: 60000 }); await go(d, '#pop [data-l="0"]');
  await W(d, () => G.S.st === 'lobby' && document.querySelector('[data-a=start]'), 0, 60000); ok(true, `pasirinkus „Baigti raundą“ grįžtama į laukiamąjį po ${((Date.now() - at) / 1000).toFixed(0)} s, likęs žaidėjas – savininkas`);
  const e = await page('Tomas'); let inn = false;
  for (let i = 0; i < 5 && !inn; i++) { try { await e.fill('#jcode', code); await go(e, '#jf .btn'); await e.waitForSelector('#pf input', { timeout: 12000 }); await e.fill('#pf input', 'tortas'); await go(e, '#pf .big'); await e.waitForSelector('.ppl li:nth-child(2)', { timeout: 9000 }); inn = true; } catch (q) { await e.evaluate(() => { const q = document.querySelector('[data-a=quit]') || document.querySelector('[data-a=menu]'); if (q) q.click(); }); await e.waitForTimeout(500); } }
  ok(inn, 'naujas žaidėjas prisijungia tuo pačiu kodu ir slaptažodžiu');
  console.log('klaidos', err); await b.close(); if (bad || err.length) process.exit(1); console.log('VISKAS GERAI');
})().catch(e => { console.log('KRITO', step, e.message.slice(0, 400), err); process.exit(1); });
