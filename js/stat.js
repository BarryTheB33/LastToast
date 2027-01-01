// Žaidimų duomenys: kiekvieno baigto raundo santrauka kaupiama tik šiame įrenginyje ir išeina iš jo tik žaidėjui išsaugojus failą.
// Vardų, pokalbių ir kambarių kodų čia nėra. Laukų paaiškinimai – D.INFO, jie įrašomi ir į patį failą.
(() => {
  const G = window.G = window.G || {}, D = G.stat = {}, H = v => Math.round(v * 100), T = v => Math.round(v * 10);
  D.INFO = {
    id: 'raundas (abiejų žaidėjų failuose tas pats)', p: 'atsitiktinis įrenginio ženklas', role: 'kas žaidė šiame įrenginyje: spy arba sniper', ai: 'kompiuterio lygis [šnipo, snaiperio]: 0 – žmogus, 1–3 – lygis, -1 – kompiuteris, lygis nežinomas',
    who: '[t, šnipas kompiuteris, snaiperis kompiuteris] – pradžia ir kiekvienas žaidėjo pasikeitimas', cfg: 'raundo taisyklės', ms: 'gautos misijos', over: 'baigtis: win, how, hit – nušautas svečias, t – trukmė s, m – misijų eiga, spy/contact/target – svečių numeriai',
    log: '[t s, veiksmas, kokybė 0 nepavyko, 1 gerai, 2 puikiai]', ev: '[t s, įvykis, duomenys]', marks: '[t s, svečias, 0 nuimta, 1 įtartinas, 2 atmestas] – žmogaus snaiperio žymos', mins: '[pradžios t s, veiksmas, trukmė s, baigtis: 0 nepavyko, 1 gerai, 2 puikiai, -1 nutraukta] – šnipo minižaidimai (tik šnipo įrenginyje)',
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
    return { id: [S.m.seed.toString(36), S.rid, o.t].join('-'), v: G.VER, d: Date.now(), role: S.role, from: +R[0].t.toFixed(1), ...kd, cfg: S.cfg, ms: S.party.missions, who: S.who, over: { win: o.win, how: o.how, hit: o.hit, t: o.t, m: o.m, spy: o.spy, contact: o.contact, target: o.target }, log: o.log, ev: S.evs, marks: S.mlog, mins: S.mins || [], spy, aim, acts };
  };
  // ---------- žaidėjo suvestinė ----------
  // Nuolatinė, tik bendri skaičiai, atnaujinami po kiekvieno raundo; netrinama kartu su raundų įrašais. D.sum – grynoji funkcija: iš to paties raundo įrašo suvestinę galima perskaičiuoti bet kada.
  D.PINFO = {
    by: 'raktas „rolė|varžovas“: h – žmogus, 1–3 – kompiuterio lygis, x – kompiuteris, lygis nežinomas',
    g: 'baigti raundai', w: 'laimėta', t: 'bendra trukmė s', how: 'baigtys: shot – šnipas nušautas, innocent – nušautas ne tas, missions – misijos įvykdytos, time – baigėsi laikas', of: 'gauta misijų', done: 'įvykdyta misijų', look: 'dalių suma, kiek laiko snaiperis žiūrėjo į šnipą, lookn – raundų skaičius', walk: 'šnipo nueitas kelias m',
    first: 'pirmo veiksmo laikų suma s, firstn – raundų skaičius', fast: 'greičiausia pergalė s', e: 'įvykių skaičiai', wrong: 'ką darė per klaidą nušautas svečias (veiksmo numeris)', mk: 'pažymėta įtartinais: spy – šnipas, other – kiti; spyT – pirmos šnipo žymos laikų suma, spyN – raundai su ja, n – raundai, kuriuose žymos žinomos',
    k: 'pagal veiksmą: get – gauta misija, done – įvykdyta, doneT – įvykdymo laikų suma, n – bandymai, q – [nepavyko, gerai, puikiai], seen – snaiperis tuo metu žiūrėjo, seenn – bandymai, kai žvilgsnis žinomas, shot – nušautas per 15 s, mark – pažymėtas įtartinu per 15 s, markn – bandymai, kai žymos žinomos, spot – pastebėtas (žyma arba šūvis per 15 s), last – buvo paskutinis veiksmas prieš šūvį į šnipą, mt – minižaidimo trukmių suma, mn – jų skaičius, mx – nutraukta',
    maps: 'salė: rolė: [raundai, pergalės]', run: 'pergalės iš eilės: [dabar, rekordas]', left: 'pradėti, bet nebaigti raundai pagal rolę', leftT: 'kiek s juose sužaista',
    old: 'pradžioje buvę bendri skaičiai (su mokymais), kai suvestinės dar nebuvo'
  };
  const SPOT = 15, inc = (o, k, v = 1) => { o[k] = (o[k] || 0) + v; };
  D.sum = (P, r) => {
    const o = r.over, lv = r.role === 'spy' ? r.ai[1] : r.ai[0], op = lv === 0 ? 'h' : lv > 0 ? String(lv) : 'x', B = ((P.by = P.by || {})[r.role + '|' + op] = P.by[r.role + '|' + op] || {}), sub = (q, k) => q[k] = q[k] || {}, won = o.win === r.role, K = k => sub(sub(B, 'k'), k);
    const log = r.log.filter(l => l[0] <= o.t + .05), done = o.m.filter(m => m[1] >= .999).length, sp = r.spy, A = r.aim, known = r.mins !== undefined || r.role === 'sniper', human = r.role === 'sniper' || op === 'h'; // senuose šnipo įrašuose žymų nėra
    inc(B, 'g'); if (won) { inc(B, 'w'); B.fast = Math.min(B.fast || 1e9, o.t); } inc(B, 't', Math.round(o.t)); inc(sub(B, 'how'), o.how); inc(B, 'of', o.m.length); inc(B, 'done', done);
    // ar snaiperis žiūrėjo į šnipą: kiekvienam žvilgsnio įrašui randama artimiausia ankstesnė šnipo vieta
    const eye = []; let j = 0; if (sp.length) for (let i = 0; i < A.length; i += 7) { while (j + 5 < sp.length && sp[j + 5] <= A[i]) j += 5; eye.push([A[i] / 10, Math.hypot(A[i + 2] - sp[j + 1], A[i + 3] - sp[j + 2]) < 50]); }
    if (eye.length > 20) { inc(B, 'look', +(eye.filter(q => q[1]).length / eye.length).toFixed(3)); inc(B, 'lookn'); }
    let walk = 0; for (let i = 5; i < sp.length; i += 5) walk += Math.hypot(sp[i + 1] - sp[i - 4], sp[i + 2] - sp[i - 3]) / 100; inc(B, 'walk', Math.round(walk));
    if (log.length && r.from < 3) { inc(B, 'first', Math.round(log[0][0])); inc(B, 'firstn'); }
    for (const [, k] of r.ev || []) inc(sub(B, 'e'), k);
    for (const [k, v] of o.m) { const q = K(k); inc(q, 'get'); if (v >= .999) { inc(q, 'done'); const e = (r.ev || []).find(e => e[1] === 'mission' && e[2] && e[2].m === k); if (e) { inc(q, 'doneT', Math.round(e[0])); inc(q, 'doneN'); } } }
    const mk = (r.marks || []).filter(m => m[2] === 1 && m[0] <= o.t), ms = mk.filter(m => m[1] === o.spy);
    if (known && human) { const M = sub(B, 'mk'); inc(M, 'n'); inc(M, 'spy', ms.length); inc(M, 'other', mk.length - ms.length); if (ms.length) { inc(M, 'spyN'); inc(M, 'spyT', Math.round(ms[0][0])); } }
    const shot = o.how === 'shot';
    for (const [t, k, q] of log) {
      const x = K(k); inc(x, 'n'); (x.q = x.q || [0, 0, 0])[q]++; const E = eye.filter(e => e[0] >= t - 2 && e[0] <= t + .5); if (E.length) { inc(x, 'seenn'); if (E.filter(e => e[1]).length * 3 >= E.length) inc(x, 'seen'); }
      const s = shot && o.t - t <= SPOT, m = ms.some(m => m[0] >= t - .5 && m[0] <= t + SPOT); if (s) inc(x, 'shot'); if (known && human) { inc(x, 'markn'); if (m) inc(x, 'mark'); } if (s || m) inc(x, 'spot');
    }
    const last = log[log.length - 1]; if (shot && last) inc(K(last[1]), 'last'); if (shot && !last) inc(B, 'shot0'); // nušautas dar nieko nepadaręs
    if (o.how === 'innocent') { let a = 0; for (let i = 0; i < r.acts.length; i += 5) if (r.acts[i + 1] === o.hit && r.acts[i] <= o.t * 10 - 2) a = r.acts[i + 2]; inc(sub(B, 'wrong'), a); }
    for (const [, k, d, q] of r.mins || []) { const x = K(k); inc(x, 'mt', +d.toFixed(1)); x.mt = +x.mt.toFixed(1); inc(x, 'mn'); if (q < 0) inc(x, 'mx'); }
    if (B.look) B.look = +B.look.toFixed(3);
    const mp = sub(sub(P, 'maps'), r.cfg.map), c = mp[r.role] = mp[r.role] || [0, 0]; c[0]++; if (won) c[1]++;
    const u = sub(P, 'run')[r.role] = P.run[r.role] || [0, 0]; u[0] = won ? u[0] + 1 : 0; u[1] = Math.max(u[1], u[0]);
    return P;
  };
  // kelių suvestinės dalių suma: skaičiai sudedami, greičiausia pergalė – mažiausia
  D.merge = L => { const add = (a, b) => { for (const k in b) if (Array.isArray(b[k])) a[k] = b[k].map((v, i) => v + ((a[k] || [])[i] || 0)); else if (b[k] && typeof b[k] === 'object') add(a[k] = a[k] || {}, b[k]); else a[k] = k === 'fast' ? Math.min(a[k] || 1e9, b[k]) : (a[k] || 0) + b[k]; return a; }; return L.reduce(add, {}); };
  const PK = 'tostas.prof', OK = 'tostas.open', rd = k => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }, wr = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) { console.warn(e); } };
  D.prof = () => rd(PK) || { v: 1 };
  D.count = r => { const P = D.prof(); D.sum(P, r); wr(PK, P); wr(OK, null); };
  // vykstantis raundas pažymimas atskirai: jei kitas prasideda šito nebaigus, jis įskaitomas kaip nebaigtas
  D.live = (rid, role, t) => { const o = rd(OK); if (o && o.rid !== rid) { const P = D.prof(); inc(P.left = P.left || {}, o.role); inc(P, 'leftT', Math.round(o.t || 0)); wr(PK, P); } wr(OK, { rid, role, t: Math.round(t) }); };
  // pirmą kartą į suvestinę įskaičiuojami jau sukaupti raundai
  D.init = async old => { if (D.prof().since) return; const N = { v: 1, since: Date.now(), old }; for (const s of await D.all()) try { const r = JSON.parse(s); D.sum(N, r); N.since = Math.min(N.since, r.d); } catch (e) { console.warn('senas raundas praleistas', e); } const P = D.prof(); if (P.since) return; if (P.left) { N.left = P.left; N.leftT = P.leftT; } wr(PK, N); };
  // ---------- saugykla (IndexedDB; jei neleidžiama – iki lango uždarymo) ----------
  // „r“ – raundai, „n“ – jų dydžiai baitais tais pačiais raktais, kad dydį būtų galima suskaičiuoti neįkeliant visų raundų
  let mem = [];
  const len = s => new Blob([s]).size + 2;
  const open = () => new Promise((ok, no) => { const q = indexedDB.open('tostas-duomenys', 1); q.onupgradeneeded = () => { q.result.createObjectStore('r'); q.result.createObjectStore('n', { autoIncrement: true }); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const tx = async (mode, f) => { const d = await open(); try { return await new Promise((ok, no) => { const x = d.transaction(['r', 'n'], mode), r = f(x.objectStore('r'), x.objectStore('n')); x.oncomplete = () => ok(r && r.result); x.onabort = () => no(x.error); }); } finally { d.close(); } };
  // kiek seniausių raundų netelpa į max baitų (naujausias lieka visada)
  D.extra = (sizes, max) => { let sum = 0, i = sizes.length - 1; for (; i >= 0; i--) { sum += sizes[i]; if (sum > max && i < sizes.length - 1) return i + 1; } return 0; };
  D.add = async (r, max) => {
    const s = JSON.stringify(r);
    const put = () => tx('readwrite', (R, N) => {
      const a = N.add(len(s)); a.onsuccess = () => {
        R.put(s, a.result); const k = N.getAllKeys(), v = N.getAll(); v.onsuccess = () => { for (const i of k.result.slice(0, D.extra(v.result, max))) { R.delete(i); N.delete(i); } };
      };
    });
    // naršyklei pritrūkus vietos pirma atskirai ištrinamas senasis ketvirtis: kartu su įrašymu atšaukiamas ir trynimas
    const trim = () => tx('readwrite', (R, N) => { const k = N.getAllKeys(); k.onsuccess = () => { for (const i of k.result.slice(0, Math.ceil(k.result.length / 4))) { R.delete(i); N.delete(i); } }; });
    try {
      try { await put(); } catch (e) { if (!e || e.name !== 'QuotaExceededError') throw e; await trim(); await put(); }
    } catch (e) { console.warn(e); mem.push(s); mem = mem.slice(D.extra(mem.map(len), max)); }
  };
  D.sizes = async () => { let l = []; try { l = await tx('readonly', (R, N) => N.getAll()) || []; } catch (e) { } return l.concat(mem.map(len)); };
  D.all = async () => { let l = []; try { l = await tx('readonly', R => R.getAll()) || []; } catch (e) { } return l.concat(mem); };
  D.clear = async () => { mem = []; try { await tx('readwrite', (R, N) => { R.clear(); N.clear(); }); } catch (e) { console.warn(e); } };
  // ---------- failas ----------
  D.blob = async () => new Blob([`{"game":"Paskutinis tostas","format":1,"info":${JSON.stringify(D.INFO)},"acts":${JSON.stringify(G.ACT)},"profileInfo":${JSON.stringify(D.PINFO)},"profile":${JSON.stringify(D.prof())},"rounds":[\n`, ...(await D.all()).flatMap((s, i) => i ? [',\n', s] : [s]), '\n]}'], { type: 'application/json' }); // dalimis, kad didelis failas netaptų viena milžiniška eilute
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
