// Rolių mokymai: tikras vietinis raundas, kuriame trūkstamas roles vaidina kompiuteris.
// G.LES – pamokos (žingsniai: t – ką rodyti, on – pradėjus, tick – kol vyksta, ok – kada baigta), G.Lesson – kas tuo metu valdo kitus žaidėjus. Kambaryje nenaudojama.
(window => {
  const G = window.G, A = G.ACT, hyp = Math.hypot, lc = t => t.charAt(0).toLowerCase() + t.slice(1), BOT = { snp: 'bot-snp', sn2: 'bot-sn2', prv: 'bot-prv', spt: 'bot-spt' };
  const MS = ['bug', 'pass', 'inspect', 'flirt', 'print', 'phone'].reduce((a, k) => a | 1 << G.MISSION_IDS.indexOf(k), 0);
  // spoterio ženklai snaiperio akimis
  const sign = (k, c, t) => ({ t: L => t.replace('%', L.nm(L.pick)), on(L) { L.pick = k === 'g' ? L.guest() : L.place(); L.p0 = L.s.t; }, tick(L) { if (!L.h.sp.s || L.h.sp.s[3] < L.s.t) { L.h.sp.at = -99; L.say('spt', 'sg', k === 'g' ? L.pick : L.pick.id, k, c); } }, ok: L => L.for(9) });
  G.LES = {
    sn2: {
      n: 'Du snaiperiai', role: 'sniper', R: { spy: 'ai', snp: 'me', sn2: BOT.sn2 }, cfg: { duo: 1 }, st: [
        { t: L => `Šūvis jums ir kitam snaiperiui yra vienas. Pažymėkite bet kurį svečią: nutaikykite ir spauskite ${L.kb('mark', '„Žymėti“')}. Kitas snaiperis jūsų žymą matys.`, ok: L => /[12]/.test(L.h.mk) },
        { t: L => `Kitas snaiperis pažymėjo du svečius. Įtariamas (geltona): ${L.nm(L.a)}. Atmestas (žalia): ${L.nm(L.b)}. Jo žymos yra prie portretų apačioje, su skaičiumi 2.`, on(L) { L.a = L.guest(); L.b = L.guest(L.a); L.mark(L.a, 1); L.mark(L.b, 2); L.see('sn2', L.a); }, ok: L => L.for(11) },
        { t: L => `Kitas snaiperis siūlo šauti į svečią ${L.nm(L.a)}. Atmeskite: ${L.kb('no', '„Ne“')}. Raunde turėtumėte 10 s, o neatsakius būtų šaunama. Čia palauksime.`, on(L) { if (L.a === undefined) { L.a = L.guest(); L.mark(L.a, 1); } L.see('sn2', L.a); }, tick(L) { const q = L.h.pp; if (!q && L.for(1)) L.say('sn2', 'shoot', L.a); if (q && q.k === 'sn2' && q.t < 4) q.t = 4; }, ok: L => !!L.h.nx && L.h.nx.k === 'sn2' },
        { t: L => L.h.pp ? 'Jūsų pasiūlymas išsiųstas. Kitas snaiperis galvoja…' : `Atmestas snaiperis 5 s negali siūlyti. Dabar siūlykite jūs: nutaikykite į svečią ir du kartus spauskite ${L.kb('shoot', '„Šauti“')}.`, tick: L => L.vote(0), ok: L => !!L.h.nx && L.h.nx.k === 'snp' },
        { end: 1, t: L => L.h.pp ? 'Šį kartą kitas snaiperis sutiks.' : `Kitas snaiperis nesutiko, todėl jums 5 s pauzė. Po jos siūlykite dar kartą: dabar jis sutiks ir bus šaunama. Šnipas yra ${L.nm(L.s.spy.id)}.`, tick: L => L.vote(1) }] },
    spt: {
      n: 'Spoteris', role: 'sniper', R: { spy: 'ai', snp: BOT.snp, prv: BOT.prv, spt: 'me' }, cfg: { spot: 1, prov: 1 }, st: [
        { t: 'Jūs – spoteris: nešaunate, bet aiškiai matote visą salę. Apsidairykite: tempkite vaizdą.', ok: L => L.for(2) && !!L.looked() },
        { t: 'Paspauskite svečią ir ratuke – „Sekti“. Snaiperis nuolat matys, kur tas svečias yra.', ok: L => L.h.sp.f >= 0 },
        { t: 'Paspauskite svečią ir pasirinkite ženklą. Šnipo ikona geltona – gal šnipas, raudona – tikrai šnipas. Kita ikona – provokatorius, taip pat gal arba tikrai.', ok: L => L.h.sp.at > L.t0 && !!L.h.sp.s && L.h.sp.s[0] === 'g' },
        { t: L => `Ženklas matomas 5 s, o jam dingus prasideda 10 s pauzė. Snaiperis jau žiūri į jūsų parodytą svečią. ${L.s.t < L.h.sp.at + 15 ? 'Palaukite pauzės pabaigos.' : 'Dabar parodykite vietą: paspauskite baltą tašką ir pasirinkite „?“ arba „!“.'}`, ok: L => L.h.sp.at > L.t0 && !!L.h.sp.s && L.h.sp.s[0] === 'p' },
        { t: 'Kartą per raundą galite patikrinti vietą: paspauskite baltą tašką ir „Patikrinti“. Sužinosite, ar ten kas nors pasikeitė.', ok: L => !!L.h.sp.ck },
        { end: 1, t: L => `Pabaiga: šnipas yra ${L.nm(L.s.spy.id)}. Sekite jį ir parodykite raudoną šnipo ženklą – snaiperis patikės ir šaus. Už pergalę gausite 1 tašką, o jei tuo metu šnipą sekėte – 2.`, tick(L) { const q = L.h.sp, s = q.s; if (L.shootAt) { if (L.s.t > L.shootAt[1]) L.say('snp', 'shoot', L.shootAt[0]); } else if (s && s[0] === 'g' && s[2] === 'rs' && q.at > L.t0) L.shootAt = [s[1], L.s.t + 4]; } }] },
    prv: {
      n: 'Provokatorius', role: 'spy', R: { spy: 'ai', snp: BOT.snp, prv: 'me' }, cfg: { prov: 1 }, st: [
        { t: 'Jūs – provokatorius. Kairėje yra šnipo misijos, kurias suvaidinsite: pėdsakų neliks. Nueikite prie geltonos žymos ir atlikite vieną.', tick: L => L.calm(), ok: L => Object.values(L.s.pv.m).some(m => m.p > 0) },
        { t: 'Po kiekvienos vaidintos misijos jūsų svečias pats pasitaiso rankogalį. Tai provokatoriaus ženklas, jį gali pastebėti ir snaiperis.', tick: L => L.calm(), ok: L => L.cuffed(L.s.pv.spy.id) || L.for(15) },
        { t: 'Dabar susitiksite su šnipu. Stovėkite vietoje: šnipas prieis ir pasikrapštys ausį. Jūsų svečias atsakys pats – linktelės.', on(L) { L.s.setAi(0); }, tick: L => L.meet(), ok: L => !!L.s.pv.see },
        { from: 2, t: L => `Jūs ir šnipas atpažinote vienas kitą: virš jo yra žyma „Šnipas“. Antroje raundo pusėje kartą galite pakeisti svečią: spauskite ${L.kb('swg', '„Pakeisti svečią“')}.`, on(L) { L.s.setAi(2); L.meetDone(); }, ok: L => !!L.s.pv.used },
        { from: 2, end: 1, t: L => `${L.s.pv.used ? 'Dabar jūs – kitas svečias, o šnipas jūsų vėl nepažįsta. ' : ''}Toliau vaidinkite misijas laisvai. Nušautas provokatorius gauna 2 taškus, suvaidinęs visas misijas – dar 1.` }] },
    prvS: {
      n: 'Šnipas ir provokatorius', role: 'spy', R: { spy: 'me', snp: BOT.snp, prv: BOT.prv }, cfg: { prov: 1 }, st: [
        { still: 1, t: L => `Jūs – šnipas. Raundo pradžioje provokatorius yra jūsų ryšininkas. Prieikite prie svečio su žyma „Kandidatas“ ir spauskite „Pasikrapštyti ausį“.${Object.keys(L.s.ruled).length ? ' Šis nelinktelėjo – eikite prie kito.' : ''}`, ok: L => !!L.s.pv.see },
        { from: 0, t: L => L.s.t < L.s.cuffT ? 'Dabar! Apačioje spauskite „Apsimesti“.' : 'Atpažinote provokatorių: virš jo yra žyma. Dabar atlikite bet kurią misiją. Mini žaidimui pasibaigus, 2 s galėsite spausti „Apsimesti“.', on: L => L.meetDone(), ok: L => !!L.s.cuffed },
        { end: 1, t: 'Pasitaisėte rankogalį kaip provokatorius, todėl snaiperis gali jus atmesti. Per raundą tai galima padaryti tik kartą. Toliau žaiskite laisvai.' }] },
    prvL: {
      n: 'Kaip matosi provokatorius', role: 'sniper', R: { spy: 'ai', snp: 'me', prv: BOT.prv }, cfg: { prov: 1 }, st: [
        { t(L) { const v = L.s.pv, g = v.spy; return g.act === A.CUFF ? 'Žiūrėkite dabar: pasitaiso rankogalį. Taip provokatorius atskiriamas nuo šnipo.' : v.mini ? `Žiūrėkite dabar, vaidina misiją: ${lc(G.MISSIONS[v.mini.o.m].tell)}` : L.cf[g.id] ? 'Ženklas parodytas. Jo gestas trumpas, todėl stebėkite svečią ir po misijos.' : `Provokatorius yra ${L.nm(g.id)}: sumirksėjo raudonai. Stebėkite jį, tuoj suvaidins misiją.`; }, on: L => L.show(L.s.pv.spy.id), tick: L => L.calm(), ok: L => L.cuffed(L.s.pv.spy.id, 5) },
        { t(L) { const g = L.s.spy; return g.act === A.CUFF ? 'Žiūrėkite dabar: tikras šnipas pasitaiso rankogalį!' : L.s.mini ? `Žiūrėkite dabar, tikra misija: ${lc(G.MISSIONS[L.s.mini.o.m] ? G.MISSIONS[L.s.mini.o.m].tell : '')}` : L.cf[g.id] > L.t0 ? 'Šnipas apsimetė. Todėl vien rankogalio neužtenka.' : `Kartą per raundą taip apsimesti gali ir tikras šnipas. Šnipas yra ${L.nm(g.id)}: sumirksėjo raudonai. Stebėkite jį.`; }, on(L) { L.show(L.s.spy.id); L.s.cuffed = 0; L.s.nextAi = Math.min(L.s.nextAi, L.s.t + 2); }, tick(L) { const m = !!L.s.mini; if (L.wasMini && !m && !L.s.cuffed) { L.s.cuffed = L.s.cuffQ = 1; L.s.cuffT = 0; } L.wasMini = m; }, ok: L => L.cuffed(L.s.spy.id, 5) },
        { end: 1, t: L => `Kairėje yra ir tokių misijų, kurių šnipas neturi. Atskirkite: provokatorius pėdsakų nepalieka. Provokatorius – ${L.nm(L.s.pv.spy.id)}, šnipas – ${L.nm(L.s.spy.id)}. Nušovę provokatorių pralaimėtumėte.` }] },
    sptL: {
      n: 'Spoterio ženklai', role: 'sniper', R: { spy: 'ai', snp: 'me', prv: BOT.prv, spt: BOT.spt }, cfg: { spot: 1, prov: 1 }, st: [
        sign('g', 'ys', 'Geltona šnipo ikona: gal šnipas. Spoteris rodo svečią %. Jei jo nematyti, prie krašto yra rodyklė.'), sign('g', 'rs', 'Raudona šnipo ikona: spoteris įsitikinęs, kad % yra šnipas.'),
        sign('g', 'yp', 'Geltona provokatoriaus ikona: gal % yra provokatorius.'), sign('g', 'rp', 'Raudona provokatoriaus ikona: % tikrai provokatorius, į jį nešaukite.'),
        sign('p', 'y', 'Geltonas klaustukas: patikrinkite vietą „%“.'), sign('p', 'r', 'Raudonas šauktukas: čia kažkas pasikeitė („%“).'),
        { end: 1, t: L => `Spoteris seka svečią ${L.nm(L.h.sp.f)}: akis nedingsta. Kiti ženklai raunde matomi 5 s, po jų – 10 s pauzė.`, on(L) { if (L.h.sp.f < 0) L.say('spt', 'fo', L.guest()); }, tick(L) { if (L.s.t > L.h.sp.at + 16) { const g = L.s.r() < .7; L.say('spt', 'sg', g ? L.guest() : L.place().id, g ? 'g' : 'p', g ? ['ys', 'rs', 'yp', 'rp'][Math.floor(Math.random() * 4)] : Math.random() < .5 ? 'y' : 'r'); } } }] },
  };
  G.Lesson = class {
    // ui: kb(veiksmas, mygtukas) – kaip vadinti klavišą; looked() – ar žaidėjas jau apsidairė; show(id) – svečias sumirksi
    constructor(h, key, step, ui) { Object.assign(this, { h, key, d: G.LES[key], i: (q => q && q.from !== undefined ? q.from : step || 0)(G.LES[key].st[step || 0]), t0: -1, cf: {}, eye: {}, nextP: 2, nextE: 0, mk: null }, ui); this.s = h.sim; this.s.need = 99; this.s.slow = true; this.s.sigCd = 0; if (this.d.R.prv) this.s.cuffed = this.d.R.spy === 'ai' ? 1 : 0; }
    static cfg(key, map) { return { map, guests: 15, of: 6, need: 6, time: 60, hints: 0, ms: MS, blur: 30, ...G.LES[key].cfg }; }
    get step() { return this.d.st[this.i]; } get text() { const t = this.step.t; return typeof t === 'function' ? t(this) : t; }
    say(k, ...c) { this.h.cmd(BOT[k], [0, ...c]); }
    for(n) { return this.t0 >= 0 && this.s.t > this.t0 + n; }
    nm(x) { return x && x.slots ? G.placeName(x) : x >= 0 ? this.s.looks[x].n : ''; }
    guest(no) { const s = this.s, L = s.g.filter(g => g.id && !g.staff && !g.dead && g.id !== no && g !== s.spy && !(s.pv && g === s.pv.spy)); return L[Math.floor(Math.random() * L.length)].id; }
    place() { const L = this.s.map.places.filter(p => p.t !== 'conv'); return L[Math.floor(Math.random() * L.length)]; }
    mark(g, v) { const m = this.mk || (this.mk = this.s.g.map(() => 0)); m[g] = v; this.h.marks(BOT.sn2, m.join('')); }
    cuffed(id, d = 3) { return this.cf[id] > this.t0 && this.s.t > this.cf[id] + d; }
    calm() { this.s.sigCd = this.s.t + 3; } // kol žingsnis nebaigtas, šnipas ryšininko netikrina
    meetDone() { const v = this.s.pv; if (!v.see) v.met = v.see = 1; } // pažintis praleista mygtuku
    next() { if (this.i < this.d.st.length - 1) { this.i++; this.t0 = -1; } }
    vote(v) { const q = this.h.pp; if (!q || q.k !== 'snp') { this.vt = 0; return; } this.see('sn2', q.g); this.vt = this.vt || this.s.t + 3; if (this.s.t > this.vt) { this.vt = 0; this.say('sn2', 'vt', v, q.g); } }
    see(k, g) { const e = this.eye[k] = this.eye[k] || {}; e.g = g; e.to = this.s.t + 9; }
    // snaiperių žvilgsnis: į nurodytą svečią, o nenurodžius – klaidžioja
    eyes(dt) {
      const s = this.s, M = s.map, q = this.h.sp.s; for (const k of ['snp', 'sn2']) if (this.d.R[k] === BOT[k]) {
        const e = this.eye[k] = this.eye[k] || {}; if (q && q[3] > s.t && k === 'snp') { e.g = q[0] === 'g' ? q[1] : undefined; e.p = q[0] === 'p' ? M.places[q[1]] : null; e.to = s.t + 4; } else if (!(s.t < e.to)) { e.g = this.guest(); e.p = null; e.to = s.t + 3 + Math.random() * 4; }
        const o = e.p || s.g[e.g] || { x: 0, z: 0 }, f = 1 - Math.exp(-dt * 2.5); e.x = (e.x || 0) + (o.x - (e.x || 0)) * f; e.z = (e.z || 0) + (o.z - (e.z || 0)) * f; this.h.see(BOT[k], [0, 3.6, M.d / 2 + Math.max(6, M.w * .6), e.x, 1.2, e.z]);
      }
    }
    // provokatorius: nueina prie misijos vietos, suvaidina ir trumpam atsikvepia
    prov() {
      const s = this.s, v = s.pv; if (this.d.R.prv !== BOT.prv || !v || !v.on) return; if (v.mini) { if (s.t > v.mini.t + 4.5) { s.as(() => s.do(v.mini.id, 1)); this.nextP = s.t + 6; } return; }
      const g = v.spy; if (this.step.still || s.sig || s.t < this.nextP || s.t < g.busy || g.path || v.move || v.cuff || v.after.length) return; this.nextP = s.t + .4; if (s.pm.every(m => v.m[m].done)) for (const m of s.pm) v.m[m] = { p: 0, done: false, t: 0 }; if (v.m.inspect && !v.m.inspect.done) v.inspected = {};
      const todo = s.pm.filter(m => !v.m[m].done); s.as(() => {
        const L = s.actions(), a = L.find(a => a.m && todo.includes(a.m) && !(a.test > 1)); if (a) { if (a.test === 1) { if (s.begin(a.id)) return; } else { s.do(a.id); this.nextP = s.t + 1; return; } }
        const has = id => L.some(q => q.id === id); if (g.drink && has('sip')) { s.do('sip'); this.nextP = s.t + 2; return; } if (todo.some(m => ['swap', 'inspect', 'print'].includes(m)) && has('pick')) { s.do('pick'); return; } if (g.hold >= 20 && has('put')) { s.do('put'); return; } if (g.hold && has('bookput')) { s.do('bookput'); return; } if (s.offer && s.offer.to === g.id) { s.do('refuse'); return; }
        const m = todo[Math.floor(Math.random() * todo.length)], T = { bug: s.g[0], flirt: s.target }[m], t = { steal: 'shelf', phone: 'bar' }[m] || 'statue', P = T ? [s.pl(T)].filter(Boolean) : s.map.places.filter(p => p.t === t && s.used(p).size < p.slots.length); if (P.length) s.goto(P[Math.floor(Math.random() * P.length)].id); this.nextP = s.t + 3;
      });
    }
    // šnipas prieina prie provokatoriaus ir duoda ženklą
    meet() {
      const s = this.s, g = s.spy, c = s.pv.spy; if (s.pv.see || s.sig || s.mini || s.t < (this.nextM || 0) || s.t < g.busy || g.path) return; this.nextM = s.t + .5; s.sigCd = 0; if (s.contact !== c || !s.m.ident) { s.pv.met = s.pv.see = 1; return; }
      const a = s.actions().find(a => a.id === 'ear'); if (hyp(g.x - c.x, g.z - c.z) < 1.5 || g.there && g.place === c.place && s.inConv(g)) { if (a && a.test > 1) { g.drink = 0; g.hold = 0; } else if (a) s.do('ear', 1); return; } if (c.path || s.pv.move) return;
      for (let i = 0; i < 12; i++) { const q = i / 12 * Math.PI * 2, x = c.x + Math.sin(q) * 1.15, z = c.z + Math.cos(q) * 1.15; if (s.nav.free(x, z)) { s.gotoPoint(x, z); return; } } if (c.place >= 0) s.goto(c.place);
    }
    tick(dt) {
      const s = this.s, h = this.h; if (h.ph !== 'play' || s.over) return; s.left = 600; if (this.d.R.spy === 'ai' && s.missions.every(m => s.m[m].done)) { for (const m of s.missions) s.m[m] = { p: 0, done: false, t: 0 }; s.inspected = {}; s.stolen = null; s.want = null; }
      for (const g of s.g) if (g.act === A.CUFF) this.cf[g.id] = s.t; this.eyes(dt); this.prov(); const q = this.step; if (this.t0 < 0) { this.t0 = s.t; if (q.on) q.on(this); } if (q.tick) q.tick(this); if (q.end) this.fin = true; else if (q.ok(this)) this.next();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
