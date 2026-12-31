// Žaidimų duomenys: kiekvieno baigto raundo santrauka kaupiama tik šiame įrenginyje ir išeina iš jo tik žaidėjui išsaugojus failą.
// Vardų, pokalbių ir kambarių kodų čia nėra. Laukų paaiškinimai – D.INFO, jie įrašomi ir į patį failą.
(() => {
  const G = window.G = window.G || {}, D = G.stat = {}, H = v => Math.round(v * 100), T = v => Math.round(v * 10);
  D.INFO = {
    id: 'raundas (abiejų žaidėjų failuose tas pats)', p: 'atsitiktinis įrenginio ženklas', role: 'kas žaidė šiame įrenginyje: spy arba sniper', ai: 'kompiuterio lygis [šnipo, snaiperio]: 0 – žmogus, 1–3 – lygis, -1 – kompiuteris, lygis nežinomas',
    who: '[t, šnipas kompiuteris, snaiperis kompiuteris] – pradžia ir kiekvienas žaidėjo pasikeitimas', cfg: 'raundo taisyklės', ms: 'gautos misijos', over: 'baigtis: win, how, hit – nušautas svečias, t – trukmė s, m – misijų eiga, spy/contact/target – svečių numeriai',
    log: '[t s, veiksmas, kokybė 0 nepavyko, 1 gerai, 2 puikiai]', ev: '[t s, įvykis, duomenys]', marks: '[t s, svečias, 0 nuimta, 1 įtartinas, 2 atmestas] – tik snaiperio įrenginyje',
    spy: 'eilutės po 5: t×10, x×100, z×100, kryptis×100, veiksmas', aim: 'eilutės po 7: t×10, snaiperio vieta x×100, žvilgsnio taškas x×100, z×100, taikiklio kampas (0 – be taikiklio), pasukimas×1000, polinkis×1000 (kompiuterio snaiperiui paskutiniai trys – 0)', acts: 'svečių veiksmų pradžios, eilutės po 5: t×10, svečias, veiksmas, x×100, z×100'
  };
  // S – kliento būsena raundo pabaigoje; kd – papildoma informacija
  D.make = (S, kd) => {
    const o = S.over, R = S.rec, spy = [], aim = [], acts = [], was = {}; let n = -1, N = -1;
    for (const s of R) {
      const t = T(s.t); if (s.t > o.t + .3) break;
      s.g.forEach((g, i) => { if (i === o.spy) return; const a = g[3] === 2 ? 0 : g[3]; if (was[i] === a) return; was[i] = a; acts.push(t, i, a, H(g[0]), H(g[1])); }); // šnekėjimas nuo stovėjimo neskiriamas
      const q = s.g[o.spy], a = s.aim; if (q && (t - n >= 3 || spy[spy.length - 1] !== q[3])) { n = t; spy.push(t, H(q[0]), H(q[1]), H(q[2]), q[3]); }
      if (a && t - N >= 3) { N = t; aim.push(t, H(a[0]), H(a[3]), H(a[5]), Math.round(a[9] || 0), Math.round((a[7] || 0) * 1e3), Math.round((a[8] || 0) * 1e3)); }
    }
    return { id: [S.m.seed.toString(36), S.rid, o.t].join('-'), v: G.VER, d: Date.now(), role: S.role, from: +R[0].t.toFixed(1), ...kd, cfg: S.cfg, ms: S.party.missions, who: S.who, over: { win: o.win, how: o.how, hit: o.hit, t: o.t, m: o.m, spy: o.spy, contact: o.contact, target: o.target }, log: o.log, ev: S.evs, marks: S.mlog, spy, aim, acts };
  };
  // ---------- saugykla (IndexedDB; jei neleidžiama – iki lango uždarymo) ----------
  // „r“ – raundai, „n“ – jų dydžiai baitais tais pačiais raktais, kad dydį būtų galima suskaičiuoti neįkeliant visų raundų
  let mem = [];
  const len = s => new Blob([s]).size + 2;
  const open = () => new Promise((ok, no) => { const q = indexedDB.open('tostas-duomenys', 1); q.onupgradeneeded = () => { q.result.createObjectStore('r'); q.result.createObjectStore('n', { autoIncrement: true }); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const tx = async (mode, f) => { const d = await open(); try { return await new Promise((ok, no) => { const x = d.transaction(['r', 'n'], mode), r = f(x.objectStore('r'), x.objectStore('n')); x.oncomplete = () => ok(r && r.result); x.onabort = x.onerror = () => no(x.error); }); } finally { d.close(); } };
  // kiek seniausių raundų netelpa į max baitų (naujausias lieka visada)
  D.extra = (sizes, max) => { let sum = 0, i = sizes.length - 1; for (; i >= 0; i--) { sum += sizes[i]; if (sum > max && i < sizes.length - 1) return i + 1; } return 0; };
  D.add = async (r, max) => {
    const s = JSON.stringify(r);
    try {
      await tx('readwrite', (R, N) => {
        const a = N.add(len(s)); a.onsuccess = () => {
          R.put(s, a.result); const k = N.getAllKeys(), v = N.getAll(); v.onsuccess = () => { for (const i of k.result.slice(0, D.extra(v.result, max))) { R.delete(i); N.delete(i); } };
        };
      });
    } catch (e) { console.warn(e); mem.push(s); mem = mem.slice(D.extra(mem.map(len), max)); }
  };
  D.sizes = async () => { let l = []; try { l = await tx('readonly', (R, N) => N.getAll()) || []; } catch (e) { } return l.concat(mem.map(len)); };
  D.all = async () => { let l = []; try { l = await tx('readonly', R => R.getAll()) || []; } catch (e) { } return l.concat(mem); };
  D.clear = async () => { mem = []; try { await tx('readwrite', (R, N) => { R.clear(); N.clear(); }); } catch (e) { console.warn(e); } };
  // ---------- failas ----------
  D.blob = async () => new Blob([`{"game":"Paskutinis tostas","format":1,"info":${JSON.stringify(D.INFO)},"acts":${JSON.stringify(G.ACT)},"rounds":[\n`, ...(await D.all()).flatMap((s, i) => i ? [',\n', s] : [s]), '\n]}'], { type: 'application/json' }); // dalimis, kad didelis failas netaptų viena milžiniška eilute
  let dl; const claudeDl = () => dl || (dl = Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 15000))]).catch(() => null).then(x => { if (!x) dl = null; return x; }));
  D.warm = () => { if (window.claude && window.claude.use) claudeDl(); };
  // grąžina 'ok' (išsaugota pasirinktoje vietoje), 'down' (failas atsiųstas į atsisiuntimų aplanką), 'no' (žaidėjas atšaukė) arba 'none' (čia neleidžiama)
  D.save = async () => {
    const d = new Date(), p = n => String(n).padStart(2, '0'), name = `tostas-duomenys-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
    if (window.claude && window.claude.use) { const c = await claudeDl(); if (!c) return 'none'; try { await c.save({ filename: name, data: await D.blob() }); return 'down'; } catch (e) { console.warn(e); return 'no'; } }
    if (window.showSaveFilePicker) {
      let h = null; try { h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Žaidimų duomenys', accept: { 'application/json': ['.json'] } }] }); } catch (e) { if (e.name === 'AbortError') return 'no'; }
      if (h) { const w = await h.createWritable(); await w.write(await D.blob()); await w.close(); return 'ok'; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(await D.blob()); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'down';
  };
})();
