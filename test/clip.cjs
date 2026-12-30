// Ar rankos nelenda į kūną ar drabužius: node test/clip.cjs <nr-nr> [aplankas su people failais]
const { chromium } = require('playwright'), fs = require('fs'); (async () => {
  const [a, z] = (process.argv[2] || '0-29').split('-').map(Number), dir = process.argv[3], b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  if (dir) await p.route('**/js/people/*.js', r => { const f = dir + '/' + r.request().url().split('/').pop(); fs.existsSync(f) ? r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(f, 'utf8') }) : r.abort(); });
  await p.goto('http://localhost:8099/'); await p.waitForFunction(() => window.G && G.view, null, { timeout: 60000 });
  const res = await p.evaluate(async ([a, z]) => {
    G.view.frame = () => {}; const A = G.ACT, out = [], P = [['stovi', {}, 40], ['eina', { dist: .03 }, 20], ['eina2', { dist: .03 }, 31], ['taurė', { drink: 1 }, 30], ['mikrofilmas', { film: 1 }, 30], ['mikrofilmas eina', { film: 1, dist: .03 }, 25], ['mikrofilmas+knyga', { film: 1, hold: 1 }, 30], ['deda', { film: 1, hold: 1, act: A.FILM }, 20], ['geria', { act: A.SIP, drink: 1 }, 24], ['knyga', { hold: 1 }, 30], ['kalba', { act: A.TALK }, 30], ['kalba2', { act: A.TALK, drink: 1 }, 55], ['laikrodis', { act: A.WATCH }, 22], ['siekia', { act: A.REACH }, 13], ['juokiasi', { act: A.LAUGH }, 24], ['lupa', { act: A.LOUPE, hold: 21 }, 40], ['varto', { act: A.INSPECT, hold: 21 }, 20], ['siūlo', { act: A.OFFER }, 20], ['mojuoja', { act: A.WAVE }, 24], ['filmuoja', { act: A.FILM }, 40]];
    const L = []; for (let i = a; i <= z; i++) L.push(i); await G.person.ready(L.map(i => G.person.all[i]));
    for (const id of L) for (const [nm, o, n] of P) {
      if (id === 27 && nm !== 'stovi' && !nm.startsWith('eina')) continue;
      const q = new G.Person(G.person.all[id], 0), S = { act: 0, an: 0, hold: 0, drink: 0, dist: 0, gaze: 0, t: 0, ...o }; for (let t = 0; t < 30; t++) q.pose(1 / 30, { ...S, act: 0, t: 0 }); for (let t = 0; t < n; t++) q.pose(1 / 30, { ...S, an: 1, t: t / 30 }); q.root.updateMatrixWorld(true);
      const m = q.mesh, g = m.geometry, N = g.attributes.position.count, V = new Float32Array(N * 3), v = new THREE.Vector3(), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, dom = new Uint8Array(N);
      for (let i = 0; i < N; i++) { m.getVertexPosition(i, v); V[i * 3] = v.x; V[i * 3 + 1] = v.y; V[i * 3 + 2] = v.z; let w = -1; for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x > w) w = x, dom[i] = si.getComponent(i, k); } }
      const T = [], ix = g.index.array, body = d => d < 2 || d === 9 || d === 12; for (let t = 0; t < ix.length; t += 3) if (body(dom[ix[t]]) && body(dom[ix[t + 1]]) && body(dom[ix[t + 2]])) T.push(ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3);
      for (const [side, bs] of [['K', [5, 15, 16, 17]], ['D', [8, 18, 19, 20]]]) {
        const H = []; for (let i = 0; i < N; i++) if (bs.includes(dom[i])) H.push(i); let inn = 0, tot = 0; const st = Math.max(1, H.length / 45 | 0);
        for (let h = 0; h < H.length; h += st) { const x = V[H[h] * 3], y = V[H[h] * 3 + 1], zz = V[H[h] * 3 + 2]; let w = 0; tot++;
          for (let t = 0; t < T.length; t += 3) { const a0 = V[T[t]] - x, a1 = V[T[t] + 1] - y, a2 = V[T[t] + 2] - zz, b0 = V[T[t + 1]] - x, b1 = V[T[t + 1] + 1] - y, b2 = V[T[t + 1] + 2] - zz, c0 = V[T[t + 2]] - x, c1 = V[T[t + 2] + 1] - y, c2 = V[T[t + 2] + 2] - zz, la = Math.sqrt(a0 * a0 + a1 * a1 + a2 * a2), lb = Math.sqrt(b0 * b0 + b1 * b1 + b2 * b2), lc = Math.sqrt(c0 * c0 + c1 * c1 + c2 * c2); w += Math.atan2(a0 * (b1 * c2 - b2 * c1) - a1 * (b0 * c2 - b2 * c0) + a2 * (b0 * c1 - b1 * c0), la * lb * lc + (a0 * b0 + a1 * b1 + a2 * b2) * lc + (b0 * c0 + b1 * c1 + b2 * c2) * la + (c0 * a0 + c1 * a1 + c2 * a2) * lb); }
          if (Math.abs(w) > Math.PI) inn++; }
        if (inn) out.push([id, nm, side, +(inn / tot).toFixed(2)]);
      }
    } return out;
  }, [a, z]); console.log(JSON.stringify(res)); await b.close();
})();
