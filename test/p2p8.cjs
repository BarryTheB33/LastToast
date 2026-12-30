// Pilnas kambarys: grįžęs savininkas telpa penktas, pirmas gauna atsilaisvinusią rolę, po raundo vienas stebėtojas iškrenta. node test/p2p8.cjs <failas.html> [nuotraukų aplankas]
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
let all = [];
const st = p => p.evaluate(async () => { const n = await G.net.get(), m = G.S.m || {}; return JSON.stringify({ n: document.title && n.d && n.d.n, hub: n.hub, me: (n.me || '').slice(0, 4), hubId: (n.hubId || '').slice(0, 4), term: n.term, ord: (n.ord || []).map(x => x.slice(0, 4)), list: (n.list || []).map(q => q.id.slice(0, 4) + ':' + q.d.n), seek: n.seeking, own: !!n.own, st: G.S.st, role: G.S.role, ph: m.ph, spy: (m.spy || '').slice(0, 4), snp: (m.snp || '').slice(0, 4), away: m.away, tk: m.tk, pop: (document.querySelector('#pop') || {}).textContent, link: document.querySelector('#link').textContent }); }).catch(e => 'uždarytas');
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
  const [a, c, d, e, f] = await Promise.all(['Ona', 'Jonas', 'Rasa', 'Tomas', 'Lina'].map(page)), role = p => p.evaluate(() => G.S.role), isRole0 = 0, isRole = (p, r) => W(p, r => G.S.role === r && G.S.st === 'play', r);
  all = [a, c, d, e, f]; await go(a, '[data-a=create]'); await go(a, '#cf .big'); await a.waitForSelector('.code', { timeout: T }); const code = (await a.textContent('.code')).trim();
  const join = async p => { for (let i = 0; i < 6; i++) { await p.waitForSelector('#jcode', { timeout: T }); await p.fill('#jcode', code); await go(p, '#jf .btn'); try { await W(p, () => ['lobby', 'play', 'brief'].includes(G.S.st), 0, 9000); return; } catch (x) { await p.evaluate(() => { const q = document.querySelector('[data-a=quit]'); if (q) q.click(); }); } } throw new Error('neprisijungė'); };
  for (const p of [c, d, e]) await join(p); await W(a, () => document.querySelectorAll('.ppl li').length === 4);
  step = 'raundas'; await go(a, '[data-a=start]'); await Promise.all([a, c, d, e].map(p => W(p, () => G.S.st === 'brief'))); for (const p of [a, c]) await go(p, '[data-a=skip]'); await Promise.all([a, c, d, e].map(p => W(p, () => G.S.m.ph === 'play' && G.S.rec.length > 20)));
  step = 'pakimba'; await freeze(a, 70000); await popIs(c, 'Kas perims rolę', 45000); await popIs(d, 'savininkas renkasi'); if (shots) { await c.setViewportSize({ width: 844, height: 390 }); await c.screenshot({ path: path.join(shots, 'kas-perims.png') }); await c.setViewportSize({ width: 420, height: 320 }); }
  await c.evaluate(() => [...document.querySelectorAll('#pop [data-c]')].find(b => b.textContent === 'Tomas').click()); await popIs(e, 'Jums siūloma'); ok(true, 'savininko parinktas stebėtojas turi sutikti'); await go(e, '#pop [data-y="0"]'); await popIs(d, 'Jums siūloma'); ok(true, 'atsisakius siūloma kitam'); await go(d, '#pop [data-y="1"]'); await isRole(d, 'spy');
  step = 'vieta užimama'; await join(f); await isRole(f, 'watch'); ok(true, 'dingusio vietą užima naujas stebėtojas: kambarys pilnas');
  step = 'savininkas grįžta'; await W(a, () => !!G.host() && /Vėl esate/.test((document.querySelector('#pop') || {}).textContent), 0, 90000); await go(a, '#pop button'); await W(a, () => G.S.st === 'play' && G.S.role === 'watch');
  await W(a, async () => (await G.net.get()).list.length === 5); ok(true, 'grįžęs savininkas telpa penktas ir vėl valdo kambarį'); await Promise.all([a, c, d, e, f].map(p => W(p, () => G.S.st === 'play' && !document.querySelector('#pop'))));
  let t = await simT(f); await W(f, t => G.S.rec[G.S.rec.length - 1].t > t + 1.5, t); ok((await Promise.all([a, c, d, e, f].map(role))).join() === 'watch,sniper,spy,watch,watch', 'rolės nepasikeitė, raundas tęsiasi', (await Promise.all([a, c, d, e, f].map(role))).join());
  if (process.argv[4] === 'galas') {
    step = 'raundo pabaiga su penkiais'; const id = await d.evaluate(() => G.S.p.id); await c.evaluate(id => { G.view.pick = () => ({ id, p: { x: 0, y: 1, z: 0 } }); for (let i = 0; i < 2; i++) dispatchEvent(new KeyboardEvent('keydown', { code: i ? 'Enter' : 'Space' })); }, id);
    await Promise.all([c, d].map(p => W(p, () => { const q = document.querySelector('#repk:not([disabled])'); if (q) q.click(); return G.S.m.ph === 'end' || !!(q && 0); })));
    await popIs(f, 'Kambarys pilnas'); await W(a, async () => (await G.net.get()).list.length === 4); ok(true, 'po raundo iškrenta vėliausiai atėjęs stebėtojas, lieka keturi'); ok(await e.evaluate(() => G.S.st === 'end'), 'ilgiau buvęs stebėtojas lieka');
    await go(a, '[data-a=tolobby]'); await a.waitForSelector('#lob', { timeout: T }); await W(d, () => G.S.st === 'lobby' && /stebėtojas/.test((document.querySelector('#pop') || {}).textContent)); ok(await a.evaluate(() => G.S.m.spy === G.S.me), 'savininkas vėl turi rolę, jos netekusi gauna pranešimą');
    const N = await a.evaluate(async () => { const n = await G.net.get(); return [G.S.m.spy, G.S.m.snp].map(x => ((n.list || []).find(p => p.id === x) || { d: {} }).d.n).sort().join(); }); console.log('    rolės laukiamajame:', N); ok(N === 'Ona,Tomas', 'kitą raundą žaidžia savininkas ir ilgiausiai stebėjęs', N);
    console.log('klaidos', err); await b.close(); if (bad || err.length) process.exit(1); console.log('VISKAS GERAI'); return;
  }
  step = 'pirmumas'; await d.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await d.waitForTimeout(400); await d.context().close(); await popIs(a, 'Kas perims rolę', 40000); await go(a, '#pop [data-c=me]'); await isRole(a, 'spy'); ok(await role(e) === 'watch', 'atsilaisvinusią rolę pirmas gauna savininkas, ne ilgiau stebintis');
  step = 'vėl pilna'; const g = await page('Petras'); await join(g).catch(() => { }); const n = await a.evaluate(async () => (await G.net.get()).list.length); console.log('    žmonių', n);
  step = 'raundo pabaiga'; await c.evaluate(() => { const id = G.S.m && G.S.rec.length ? 0 : 0; void id; }); const spy = await a.evaluate(() => G.S.p.id); await c.evaluate(id => { G.view.pick = () => ({ id, p: { x: 0, y: 1, z: 0 } }); for (let i = 0; i < 2; i++) dispatchEvent(new KeyboardEvent('keydown', { code: i ? 'Enter' : 'Space' })); }, spy);
  await W(a, () => ['rep', 'end'].includes(G.S.m.ph)); ok(true, 'raundas baigtas');
  console.log('klaidos', err); await b.close(); if (bad || err.length) process.exit(1); console.log('VISKAS GERAI');
})().catch(async e => { console.log('KRITO', step, e.message.slice(0, 200), err); for (const p of all) console.log(await Promise.race([st(p), new Promise(r => setTimeout(() => r('neatsako'), 3000))])); process.exit(1); });
