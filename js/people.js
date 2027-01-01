// Veikėjų modeliai: įkelia nudažytus kūnus iš js/people/*.js ir sudeda geometriją su medžiaga.
(function () {
  const G = window.G, T = THREE, all = [...G.GUESTS, G.AMBASSADOR, G.WAITER, G.BARTENDER, G.PIANIST], recs = all.map(() => ({ wait: [] })), rec = L => recs[all.indexOf(L)];
  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  G.PEOPLE_IN = (i, m, geo, img) => {
    const L = all[i], u = bytes(geo).buffer, n = m.n, g = new T.BufferGeometry(); let o = 0; const A = (C, k, c) => { const a = new C(u, o, c * k); o += c * k * C.BYTES_PER_ELEMENT; return a; };
    const p = A(Uint16Array, 3, n), P = new Float32Array(n * 3); for (let k = 0; k < n * 3; k++) P[k] = m.lo[k % 3] + p[k] / 65535 * (m.hi[k % 3] - m.lo[k % 3]);
    const uv = A(Uint16Array, 2, n), nn = A(Int8Array, 3, n); o = Math.ceil(o / 4) * 4; const N = new Int8Array(n * 4); for (let k = 0; k < n; k++) { N[k * 4] = nn[k * 3]; N[k * 4 + 1] = nn[k * 3 + 1]; N[k * 4 + 2] = nn[k * 3 + 2]; }
    const si = A(Uint8Array, 4, n), sw = A(Uint8Array, 4, n), mt = A(Uint8Array, 4, n), ix = new Uint16Array(u, o, m.t * 3), at = (k, a, s, z) => g.setAttribute(k, new T.BufferAttribute(a, s, z));
    at('position', P, 3, false); { const q = new T.InterleavedBuffer(N, 4); g.setAttribute('normal', new T.InterleavedBufferAttribute(q, 3, 0, true)); } at('uv', uv, 2, true); at('skinIndex', new Uint16Array(si), 4, false); at('skinWeight', sw, 4, true); at('mt', mt, 4, true); g.setIndex(new T.BufferAttribute(ix, 1));
    const r = recs[i], old = [r.geo, r.tex], done = () => { r.geo = g; r.tex = t; r.J = m.J; r.ok = true; r.wait.splice(0).forEach(f => f()); if (old[0]) { G.person.swap(L); old.forEach(x => x && x.dispose()); } };
    const t = new T.Texture(); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.generateMipmaps = false; t.minFilter = T.LinearMipmapLinearFilter;
    const im = new Image(); im.onload = () => {
      // tik du sumažinti lygiai: dar mažesniuose gretimos tekstūros dalys susiliedavo ir iš toli ant drabužių atsirasdavo spalvotų taškelių
      const half = (q, k) => { const c = document.createElement('canvas'); c.width = im.width >> k; c.height = im.height >> k; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(q, 0, 0, c.width, c.height); return c; }, h1 = half(im, 1); t.mipmaps = [im, h1, half(h1, 2)]; t.image = im; t.needsUpdate = true; done(); }; im.onerror = done; im.src = 'data:image/jpeg;base64,' + img;
  };
  G.person = {
    // silpnam įrenginiui: visi modeliai po vieną pakeičiami lengvesniais
    lite() { if (G.person.low || G.pack) return false; G.person.low = true; const Q = recs.filter(r => r.asked); const go = () => { const r = Q.shift(); if (!r) return; if (!r.ok) return go(); G.person.fetch(r); setTimeout(go, 250); }; go(); return true; },
    swap() { },
    rec, low: false, id: L => all.indexOf(L), missing: Ls => Ls.reduce((n, L) => n + (rec(L).ok ? 0 : 1), 0), all, load(L, f) { const r = rec(L); if (r.ok) return f && f(); if (f) r.wait.push(f); if (r.asked) return; r.asked = 1; G.person.fetch(r); },
    fetch(r) { const own = G.pack && G.pack(recs.indexOf(r), G.person.low); if (own) { setTimeout(() => { const s = document.createElement('script'); s.textContent = own; document.head.append(s); s.remove(); }); return; } const go = n => { const s = document.createElement('script'); s.src = 'js/people/' + (G.person.low || n > 2 ? 'm' : '') + recs.indexOf(r) + '.js'; s.onload = () => s.remove(); s.onerror = () => { s.remove(); if (n < 6) setTimeout(() => go(n + 1), 600 * n); else r.asked = 0; }; document.head.append(s); }; go(1); },
    ready: Ls => Promise.all(Ls.map(L => new Promise(f => G.person.load(L, f)))),
    // medžiaga: visai matinė, be blizgesio; metalui lieka švelnus atspindys
    mat(tex) {
      const m = new T.MeshStandardMaterial({ map: tex,  roughness: 1, metalness: 0 });
      m.onBeforeCompile = q => { G.roomDark(q);
        q.vertexShader = 'attribute vec4 mt; varying vec4 vMt;\n' + q.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvMt = mt;');
        q.fragmentShader = 'varying vec4 vMt;\n' + q.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(1., .5, vMt.y);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= vMt.y * .5; reflectedLight.indirectSpecular *= vMt.y;');
      };
      m.customProgramCacheKey = () => 'person'; return m;
    }
  };
})();
