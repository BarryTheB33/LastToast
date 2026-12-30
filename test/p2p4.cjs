// Keturi žaidėjai: rolės, užraktas, keitimasis, išmetimas, savininko dingimas raundo metu.
// node test/p2p4.cjs <failas.html> [nuotraukų aplankas]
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
    await p.evaluate(() => { G.view.frame = () => { }; }); return p;
  };
  const [a, c, d, e] = await Promise.all(['Ona', 'Jonas', 'Rasa', 'Tomas'].map(page));

  step = 'jungimasis';
  await go(a, '[data-a=create]'); await go(a, '#cf .big'); await a.waitForSelector('.code', { timeout: T });
  const code = (await a.textContent('.code')).trim();
  for (const p of [c, d, e]) { await join(p, code); await p.waitForSelector('.code', { timeout: T }); }
  await Promise.all([a, c, d, e].map(p => people(p, 4)));
  const [ia, ic, ir, ie] = await Promise.all([a, c, d, e].map(p => p.evaluate(() => G.S.me)));
  ok([[ia, ic].join(), [ic, ia].join()].includes(await roles(a)), 'pirmi du žaidžia, kiti stebi');

  step = 'pilnas kambarys';
  const f = await page('Petras'); await join(f, code); await f.waitForTimeout(4000);
  ok(!(await f.$('.code')), 'penktas neįleidžiamas'); console.log('   ', await f.evaluate(() => document.querySelector('#screen').textContent.trim().slice(0, 140)));
  await f.context().close();

  step = 'savininkas keičia roles';
  await pick(a, ia, 'snp'); await pick(a, ir, 'spy'); await isR(c, 'spy', ir); await isR(c, 'snp', ia);
  await popIs(d, 'Dabar jūs šnipas'); ok(true, 'paskirtam šnipui iššoka pranešimas');
  ok((await popT(c)).includes('stebėtojas'), 'nustumtam – kad stebi', await popT(c)); await shot(d, 'role', 1280, 720);
  for (const p of [c, d, e]) await p.evaluate(() => { const q = document.querySelector('#pop button'); if (q) q.click(); });

  step = 'užraktas';
  await go(a, `[data-who="${ia}"][data-do=lock]`); await W(e, () => (G.S.m.lk || []).length === 1);
  ok(!(await e.$(`[data-who="${ia}"][data-do=ask]`)), 'užrakintam keistis nesiūloma');
  await pick(e, ie, 'snp'); await e.waitForTimeout(1200); ok((await roles(a)) === [ir, ia].join(), 'užrakintos rolės neperima');

  step = 'keitimasis';
  await go(d, `[data-who="${ie}"][data-do=ask]`); await e.waitForSelector('.ask', { timeout: T });
  await shot(e, 'siulymas', 844, 390); await shot(a, 'savininkas', 1280, 720); await shot(a, 'savininkas-tel', 844, 390);
  await go(e, '.ask [data-do=yes]'); await isR(a, 'spy', ie); ok((await roles(a)) === [ie, ia].join(), 'sutikus apsikeičiama');

  step = 'išmetimas';
  await go(a, `[data-who="${ic}"][data-do=kick]`); await a.waitForTimeout(300); ok((await a.$$('.ppl li')).length === 4, 'pirmas paspaudimas tik perklausia');
  await go(a, `[data-who="${ic}"][data-do=kick]`); await popIs(c, 'pašalino'); await people(d, 3); ok(true, 'išmestas žaidėjas gauna pranešimą');
  await go(c, '#pop button'); await join(c, code); await c.waitForTimeout(5000); ok((await a.$$('.ppl li')).length === 3 && !(await c.$('.ppl li:nth-child(2)')), 'išmestas nebegrįžta');

  step = 'raundo pradžia';
  await go(a, '[data-a=start]'); await Promise.all([a, d, e].map(p => W(p, () => G.S.m.ph === 'brief' && G.S.st === 'brief')));
  for (const p of [a, e]) { await p.waitForSelector('[data-a=skip]', { timeout: T }); await go(p, '[data-a=skip]'); }
  await Promise.all([a, d, e].map(p => W(p, () => G.S.m.ph === 'play'))); await W(e, () => G.S.rec.length && G.S.rec[G.S.rec.length - 1].t > 5);
  const t0 = await simT(e), seed = await e.evaluate(() => G.S.m.seed);

  step = 'savininkas dingsta';
  let at = Date.now(); await a.context().close();
  await Promise.all([d, e].map(p => popIs(p, 'savininko žaidimas pakibo', 15000))); console.log('    langas po', ((Date.now() - at) / 1000).toFixed(1), 's:', await popT(d)); ok((await popT(e)).includes('Liko apie'), 'abiem parodoma, kad pakibo savininkas, ir likęs laikas');
  await shot(e, 'pakibo-tel', 844, 390); await shot(d, 'pakibo-pc', 1280, 720); await popIs(d, 'Jums siūloma snaiperio rolė', 60000);
  console.log('    perėmimas po', ((Date.now() - at) / 1000).toFixed(1), 's'); await popIs(e, 'Rolė siūloma');
  ok(!(await e.$('#pop button')) && !!(await d.$('#pop button')), 'sutikti gali tik tas, kam siūloma');
  await shot(d, 'perima', 1280, 720); await shot(e, 'laukia', 844, 390);
  const t1 = await simT(e); await e.waitForTimeout(2500); const t2 = await simT(e);
  ok(t2 - t1 < .3 && t1 >= t0 - 2, `laikas stovi (${t0} → ${t1} → ${t2})`);
  await go(d, '#pop [data-y="1"]'); await W(e, t => !document.querySelector('#pop') && G.S.rec[G.S.rec.length - 1].t > t + 2, t2);
  ok(await d.evaluate(s => G.S.m.seed === s && G.S.role === 'sniper' && !document.querySelector('#hud').hidden, seed), 'patvirtinus tas pats raundas tęsiasi');

  step = 'naujas stebėtojas tuo pačiu kodu';
  const g = await page('Lina');
  for (let i = 0; i < 6; i++) {
    await join(g, code);
    try { await W(g, () => G.S.party && G.S.role === 'watch', 0, 9000); break; } catch (x) { await g.evaluate(() => { const q = document.querySelector('[data-a=quit]'); if (q) q.click(); }); }
  }
  ok(await g.evaluate(() => G.S.role === 'watch'), 'prie naujo savininko prisijungiama tuo pačiu kodu');

  step = 'šnipas išeina pats';
  at = Date.now(); await e.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await e.waitForTimeout(400); await e.context().close();
  await popIs(g, 'Jums siūloma šnipo rolė', 60000); console.log('    perėmimas po', ((Date.now() - at) / 1000).toFixed(1), 's'); await popIs(d, 'Rolė siūloma: Lina');
  at = Date.now(); await d.waitForSelector('#pop [data-l]', { timeout: 45000 });
  ok(Date.now() - at > 20000, `neatsakius likusiam siūlomas kompiuteris po ${Math.round((Date.now() - at) / 1000)} s`);
  ok(await g.evaluate(() => G.S.role === 'watch'), 'neatsakęs lieka stebėtoju'); await go(g, '#pop [data-gt]'); await W(g, () => G.S.p && G.S.role === 'spy' && G.S.st === 'play'); ok(true, 'naujas šnipas mato savo užduotis');
  console.log('klaidos', err); await b.close();
  if (bad || err.length) process.exit(1); console.log('VISKAS GERAI');
})().catch(e => { console.log('KRITO', step, e.message.slice(0, 400), err); process.exit(1); });
