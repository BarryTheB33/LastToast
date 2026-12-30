// Rolės raunde ir tarp raundų: visi atsisako, kompiuteris, laisvos rolės perėmimas, apsikeitimas, eilė. node test/p2p9.cjs <failas.html> [nuotraukų aplankas]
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
  const shot = async (p, n) => { if (!shots) return; await p.setViewportSize({ width: 844, height: 390 }); await p.evaluate(() => { G.view.frame = window.F0; }); await p.waitForTimeout(3000); await p.screenshot({ path: path.join(shots, n + '.png') }); await p.evaluate(() => { G.view.frame = () => { }; }); await p.setViewportSize({ width: 420, height: 320 }); };
  step = 'snaiperis išeina'; await c.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await c.waitForTimeout(400); await c.context().close();
  await popIs(a, 'Kas perims rolę', 30000); ok(!(await a.$('#pop [data-c=me]')), 'žaidžiančiam savininkui pačiam rolė nesiūloma'); await go(a, '#pop [data-c=""]');
  await popIs(d, 'Jums siūloma'); await popIs(e, 'Rolė siūloma: Rasa'); await shot(d, 'siuloma'); ok(true, 'pirma siūloma ilgiausiai esančiai Rasai'); await popIs(e, 'Jums siūloma', 45000); ok(true, 'neatsakius per 30 s siūloma kitam'); await go(e, '#pop [data-y="0"]');
  await popIs(a, 'žaidžia kompiuteris', 10000); await popIs(d, 'renkasi, ar tęsti'); ok(await d.$('#pop [data-gt]'), 'visiems atsisakius likęs žaidėjas renkasi kompiuterį'); await go(a, '#pop [data-l="2"]'); await W(d, () => G.S.m.snp === 'ai' && !document.querySelector('#pop'));
  let t = await simT(d); await W(d, t => G.S.rec[G.S.rec.length - 1].t > t + 1.5, t); await shot(d, 'laisva-role'); await go(d, '#grab'); await isRole(d, 'sniper'); await W(d, () => !document.querySelector('#pop')); ok(await e.evaluate(() => document.querySelector('#grab').hidden), 'stebėtoja vėliau perima laisvą rolę mygtuku');
  step = 'apsikeitimas'; await d.waitForTimeout(500); await go(d, '#bmenu'); await d.waitForSelector('[data-sw]'); await shot(d, 'uzleisti'); await go(d, '[data-sw]'); await popIs(e, 'siūlo apsikeisti'); await shot(e, 'apsikeisti'); await go(e, '#pop [data-y="0"]'); await d.waitForTimeout(800); ok(await role(d) === 'sniper', 'nesutikus rolė lieka');
  await go(d, '#bmenu'); await d.waitForSelector('[data-sw]'); await go(d, '[data-sw]'); await popIs(e, 'siūlo apsikeisti'); await go(e, '#pop [data-y="1"]'); await isRole(e, 'sniper'); await isRole(d, 'watch'); ok(true, 'sutikus apsikeičia neišeidami'); await W(e, () => !document.querySelector('#pop')); t = await simT(e); await W(e, t => G.S.rec[G.S.rec.length - 1].t > t + 1, t);
  step = 'kitas raundas'; const id = await a.evaluate(() => G.S.p.id); await e.evaluate(id => { G.view.pick = () => ({ id, p: { x: 0, y: 1, z: 0 } }); for (let i = 0; i < 2; i++) dispatchEvent(new KeyboardEvent('keydown', { code: i ? 'Enter' : 'Space' })); }, id);
  await Promise.all([a, e].map(p => W(p, () => { const q = document.querySelector('#repk:not([disabled])'); if (q) q.click(); return G.S.m.ph === 'end'; }))); await go(a, '[data-a=tolobby]'); await a.waitForSelector('#lob', { timeout: T });
  const R = await a.evaluate(async () => { const n = await G.net.get(), N = x => ((n.list || []).find(p => p.id === x) || { d: {} }).d.n; return [N(G.S.m.spy), N(G.S.m.snp)].sort().join(); }); console.log('    kitą raundą:', R, await a.evaluate(() => JSON.stringify(G.S.m.wt))); ok(/Ona/.test(R), 'savininkas turi rolę pirmas', R);
  console.log('klaidos', err); await b.close(); if (bad || err.length) process.exit(1); console.log('VISKAS GERAI');
})().catch(async e => { console.log('KRITO', step, e.message.slice(0, 200), err); for (const p of all) console.log(await Promise.race([st(p), new Promise(r => setTimeout(() => r('neatsako'), 3000))])); process.exit(1); });
