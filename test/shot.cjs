// node test/shot.cjs <aplankas> – ekrano nuotraukos ir klaidų patikra
const { chromium } = require('playwright'); const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const run = async (name, fn, vp = { width: 1280, height: 760 }, o = {}) => { const c = await b.newContext({ viewport: vp, ...o }); const p = await c.newPage(); p.on('pageerror', e => console.log(name, 'KLAIDA', e.message, (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && console.log(name, 'console', m.text().slice(0, 300))); await p.goto('http://localhost:8099/'); await p.waitForSelector('[data-a=solo]', { timeout: 60000 }); try { await fn(p, k => p.screenshot({ path: `${out}/${name}-${k}.png` })); } catch (e) { console.log(name, 'NEPAVYKO', e.message.split('\n')[0]); await p.screenshot({ path: `${out}/${name}-err.png` }).catch(() => { }); } await c.close(); };
  const speed = (p, s) => p.evaluate(s => { const h = G.host(); for (let i = 0; i < s * 30; i++) h.sim.tick(1 / 30); }, s);
  await Promise.all([
    run('menu', async (p, s) => { await p.waitForTimeout(1500); await s(1); }),
    run('spy', async (p, s) => { await p.click('[data-a=solo]'); await p.waitForTimeout(500); await s('cfg'); await p.click('[data-a=sspy]'); await p.waitForTimeout(3500); await s('brief'); await p.waitForFunction(() => { const b = document.querySelector('[data-a=skip]:not([disabled]), #repk:not([disabled])'); if (G.S.st !== 'play' && b) b.click(); return G.S.st === 'play'; }, null, { timeout: 60000 }); await p.waitForTimeout(3000); await s('play'); }),
    run('snp', async (p, s) => { await p.click('[data-a=solo]'); await p.click('[data-a=ssnp]'); await p.waitForFunction(() => { const b = document.querySelector('[data-a=skip]:not([disabled]), #repk:not([disabled])'); if (G.S.st !== 'play' && b) b.click(); return G.S.st === 'play'; }, null, { timeout: 90000 }); await p.waitForTimeout(2500); await s('play'); await p.keyboard.press('z'); await p.evaluate(() => { const g = G.view.people[3].root.position; G.view.lookAtPoint(g.x, 1.3, g.z); }); await p.waitForTimeout(3000); await s('scope'); }),
  ]);
  await b.close();
})();
