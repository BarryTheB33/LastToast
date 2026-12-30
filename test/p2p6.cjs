// Žaidimas su kompiuteriu kambaryje: pauzė, prisijungimas vidury raundo, išėjusio pakeitimas kompiuteriu. node test/p2p6.cjs <failas.html> [nuotraukų aplankas]
const { chromium } = require('playwright'), path = require('path');
const file = process.argv[2], shots = process.argv[3], T = 45000;
let step = 'pradžia', bad = 0;
const err = [];
const ok = (v, t, x = '') => { if (!v) bad++; console.log((v ? 'gerai: ' : 'BLOGAI: ') + t, v ? '' : x); };
const go = (p, a) => p.evaluate(a => { const e = document.querySelector(a); if (!e) throw new Error('nėra ' + a); e.click(); }, a);
const W = (p, f, a, t = T) => p.waitForFunction(f, a, { timeout: t, polling: 150 });
const popIs = (p, t, ms) => W(p, t => ((document.querySelector('#pop') || {}).textContent || '').includes(t), t, ms);
const simT = p => p.evaluate(() => G.S.rec[G.S.rec.length - 1].t);
const runs = async (p, t) => { const a = await simT(p); await W(p, a => G.S.rec[G.S.rec.length - 1].t > a + 1.5, a); ok(true, t); };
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
      localStorage.setItem('tostas.cfg2', JSON.stringify({ map: 0, guests: 13, need: 3, of: 5, time: 600, hints: 0, lv: 1, blv: 1 }));
    }, n);
    const p = await c.newPage(); p.on('pageerror', e => err.push(n + ': ' + e.message));
    await p.goto('file://' + path.resolve(file)); await p.waitForSelector('#nick', { timeout: T });
    await p.evaluate(() => { G.view.frame = () => { }; }); return p;
  };
  const list = async p => { await go(p, '[data-a=browse]'); await p.waitForSelector('[data-room]', { timeout: T }); return p.evaluate(() => document.querySelector('#rooms li').textContent); };
  const enter = async p => { await go(p, '[data-room]'); await p.waitForSelector('#pf input', { timeout: T }); await p.fill('#pf input', 'tortas'); await go(p, '#pf .big'); };
  const [a, c, d] = await Promise.all(['Ona', 'Jonas', 'Rasa'].map(page));

  step = 'kambarys be žmonių';
  await go(a, '[data-a=create]'); await go(a, '[data-a=cprv]'); await a.fill('#cpw', 'tortas'); await go(a, '#cf .big'); await a.waitForSelector('.code', { timeout: T });
  const code = (await a.textContent('.code')).trim(); await shot(a, 'vienas', 1280, 720);
  let L = await list(c); ok(L.includes('Dar nepradėta') && L.includes('snaiperis'), 'sąraše: dar nepradėta, laisvas snaiperis', L);
  ok((await a.textContent('[data-a=start]')).includes('kompiuteriu'), 'vienas gali pradėti su kompiuteriu');
  await go(a, '[data-a=start]'); await W(a, () => G.S.st === 'brief'); await go(a, '[data-a=skip]'); await W(a, () => G.S.m.ph === 'play' && G.S.rec.length > 20);
  ok(await a.evaluate(() => G.S.role === 'spy' && G.S.m.snp === 'ai' && !!G.S.aim), 'priešininkas – kompiuteris');

  step = 'pauzė';
  await a.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))); await W(a, () => G.S.m.pz === 1);
  const t1 = await simT(a); await a.waitForTimeout(2500); ok(await simT(a) === t1, 'Esc sustabdo žaidimą');
  const P = await a.evaluate(() => document.querySelector('#screen').textContent); ok(P.includes(code) && P.includes('tortas') && P.includes('Pauzė'), 'pauzėje matosi kodas ir slaptažodis', P.slice(0, 200)); await shot(a, 'pauze-pc', 1280, 720); await shot(a, 'pauze-tel', 844, 390);

  step = 'prisijungimas vidury žaidimo';
  await go(c, '[data-a=menu]'); L = await list(c); ok(L.includes('Žaidžia su kompiuteriu') && L.includes('Laisva: snaiperis'), 'sąraše: žaidžia su kompiuteriu, laisvas snaiperis', L); await shot(c, 'sarasas-pc', 1280, 720); await shot(c, 'sarasas-tel', 844, 390);
  await enter(c); await popIs(c, 'Jums siūloma snaiperio rolė'); await popIs(a, 'Rolė siūloma: Jonas'); ok(await a.evaluate(() => !G.S.paused && !document.querySelector('#pop button')), 'savininkas mato pranešimą, pauzės meniu užsidaro'); await shot(c, 'vidury', 1280, 720);
  await go(c, '#pop [data-y="1"]'); await W(a, () => !document.querySelector('#pop')); await runs(c, 'patvirtinus tęsiasi su žmogumi'); ok(await c.evaluate(() => G.S.role === 'sniper' && G.S.m.snp === G.S.me && !G.S.m.ai), 'kompiuteris pasitraukė');
  L = await list(d); ok(L.includes('Jau žaidžia') && L.includes('tik stebėtojo'), 'sąraše: laisva tik stebėtojo vieta', L);

  step = 'žaidėjas išeina';
  await c.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await c.waitForTimeout(400); await c.context().close();
  await popIs(a, 'Jonas atsijungė'); await shot(a, 'pakeisti-pc', 1280, 720); await shot(a, 'pakeisti-tel', 844, 390); const t2 = await simT(a); await a.waitForTimeout(2000); ok(await simT(a) === t2, 'kol renkamasi, žaidimas stovi');
  await go(a, '#pop [data-l="2"]'); await W(a, () => G.S.m.snp === 'ai'); await runs(a, 'pasirinkus vidutinį toliau žaidžia kompiuteris');

  step = 'vėl prisijungia, savininkas nulūžta';
  await go(d, '[data-a=menu]'); await list(d); await enter(d); await popIs(d, 'Jums siūloma snaiperio rolė'); await go(d, '#pop [data-y="1"]'); await runs(d, 'antras prisijungęs irgi perima');
  await a.context().close(); await popIs(d, 'savininko žaidimas pakibo', 15000); await popIs(d, 'šnipu žaidžia kompiuteris', 60000); ok(true, 'nulūžus savininkui likęs renkasi kompiuterį'); await go(d, '#pop [data-l="3"]'); await runs(d, 'raundas tęsiasi prieš kompiuterio šnipą');
  ok(await d.evaluate(() => G.S.role === 'sniper' && G.S.m.spy === 'ai'), 'likęs – snaiperis, šnipas – kompiuteris');

  step = 'kitas raundas su kompiuteriu';
  await d.evaluate(() => { G.view.pick = () => ({ id: G.S.p.id, p: { x: 0, y: 1, z: 0 } }); for (let i = 0; i < 2; i++) dispatchEvent(new KeyboardEvent('keydown', { code: i ? 'Enter' : 'Space' })); });
  await W(d, () => G.S.m.ph === 'end'); await d.waitForSelector('[data-a=next]', { timeout: T }); ok((await d.textContent('.score')).includes('Kompiuteris'), 'rezultate įrašytas kompiuteris'); await go(d, '[data-a=next]'); await W(d, () => G.S.st === 'brief'); ok(await d.evaluate(() => G.S.role === 'spy' && G.S.m.snp === 'ai'), 'rolės susikeičia, kompiuteris lieka');
  console.log('klaidos', err); await b.close(); if (bad || err.length) process.exit(1); console.log('VISKAS GERAI');
})().catch(e => { console.log('KRITO', step, e.message.slice(0, 400), err); process.exit(1); });
