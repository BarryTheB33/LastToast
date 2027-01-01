// Kompiuterio žaidėjai papildomoms rolėms: G.Crew – žaidžiant prieš kompiuterį (antras snaiperis, spoteris, provokatorius).
// Rolių mokymai: tikras vietinis raundas, kuriame trūkstamas roles vaidina kompiuteris.
// G.LES – pamokos (žingsniai: t – ką rodyti, on – pradėjus, tick – kol vyksta, ok – kada baigta), G.Lesson – kas tuo metu valdo kitus žaidėjus. Kambaryje nenaudojama.
(window => {
  const G = window.G, A = G.ACT, hyp = Math.hypot, lc = t => t.charAt(0).toLowerCase() + t.slice(1), BOT = { snp: 'bot-snp', sn2: 'bot-sn2', prv: 'bot-prv', spt: 'bot-spt' };
  G.BOTS = BOT; G.botName = id => ({ 'bot-snp': 'Snaiperis', 'bot-sn2': '2 snaiperis', 'bot-prv': 'Provokatorius', 'bot-spt': 'Spoteris' }[id]);
  const MS = ['bug', 'pass', 'inspect', 'flirt', 'print', 'phone'].reduce((a, k) => a | 1 << G.MISSION_IDS.indexOf(k), 0);
  // spoterio ženklai snaiperio akimis
  const sign = (k, c, t) => ({ t: L => t.replace('%', L.nm(L.pick)), on(L) { L.pick = k === 'g' ? L.guest() : L.place(); L.p0 = L.s.t; }, tick(L) { if (!L.h.sp.s || L.h.sp.s[3] < L.s.t) { L.h.sp.at = -99; L.say('spt', 'sg', k === 'g' ? L.pick : L.pick.id, k, c); } }, ok: L => L.for(9) });
  G.LES = {
    sn2: {
      n: 'Du snaiperiai', role: 'sniper', R: { spy: 'ai', snp: 'me', sn2: BOT.sn2 }, cfg: { duo: 1 }, st: [
        { t: L => `Šūvis jums ir kitam snaiperiui yra vienas. Pažymėkite bet kurį svečią: nutaikykite ir spauskite ${L.kb('mark', '„Žymėti“')}. Kitas snaiperis jūsų žymą matys.`, ok: L => /[12]/.test(L.h.mk) },
        { t: L => `Kitas snaiperis pažymėjo du svečius. Įtariamas (geltona): ${L.nm(L.a)}. Atmestas (žalia): ${L.nm(L.b)}. Jo žymos yra prie portretų apačioje, su skaičiumi 2.`, on(L) { L.a = L.guest(); L.b = L.guest(L.a); L.mark(L.a, 1); L.mark(L.b, 2); L.see('sn2', L.a); }, ok: L => L.for(11) },
        { t: L => `Kitas snaiperis siūlo šauti į svečią ${L.nm(L.a)}. Atmeskite: ${L.kb('no', '„Ne“')}. Raunde turėtumėte 10 s, o neatsakius būtų šaunama. Čia palauksime.`, on(L) { if (L.a === undefined) { L.a = L.guest(); L.mark(L.a, 1); } L.see('sn2', L.a); }, tick(L) { const q = L.h.pp; if (!q && L.for(1)) L.say('sn2', 'shoot', L.a); if (q && q.k === 'sn2' && q.t < 4) q.t = 4; }, ok: L => !!L.h.nx && L.h.nx.sn2 !== undefined },
        { t: L => L.h.pp ? 'Jūsų pasiūlymas išsiųstas. Kitas snaiperis galvoja…' : `Atmestas snaiperis 5 s negali siūlyti. Dabar siūlykite jūs: nutaikykite į svečią ir du kartus spauskite ${L.kb('shoot', '„Šauti“')}.`, tick: L => L.vote(0), ok: L => !!L.h.nx && L.h.nx.snp !== undefined },
        { end: 1, t: L => L.h.pp ? 'Šį kartą kitas snaiperis sutiks.' : `Kitas snaiperis nesutiko, todėl jums 5 s pauzė. Po jos siūlykite dar kartą: dabar jis sutiks ir bus šaunama. Šnipas yra ${L.nm(L.s.spy.id)}.`, tick: L => L.vote(1) }] },
    spt: {
      n: 'Spoteris', role: 'sniper', R: { spy: 'ai', snp: BOT.snp, prv: BOT.prv, spt: 'me' }, cfg: { spot: 1, prov: 1 }, st: [
        { t: L => `Jūs – spoteris: nešaunate, bet matote visą salę. Apsidairykite: ${L.kb('prev', '') ? `judinkite pelę arba spauskite ${L.kb('prev next')}` : 'tempkite vaizdą'}.`, ok: L => L.for(2) && !!L.looked() },
        { t: L => `${L.kb('mark', '') ? `Nutaikykite tašką į svečią ir spauskite ${L.kb('mark')}, arba spustelėkite ir ratuke nuveskite pelę žemyn iki „Sekti“.` : 'Paspauskite svečią ir ratuke – „Sekti“, arba paspauskite jo portretą apačioje.'} Svečias bus apvestas geltonai. Snaiperiai nemato, ką sekate.`, ok: L => L.h.sp.f >= 0 },
        { t: 'Paspauskite svečią ir ratuke pasirinkite ženklą. Šnipo ikona geltona – gal šnipas, raudona – tikrai šnipas. Kita ikona – provokatorius, taip pat gal arba tikrai.', ok: L => L.h.sp.at > L.t0 && !!L.h.sp.s && L.h.sp.s[0] === 'g' },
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
        { end: 1, t: 'Tiek ženklų ir yra. Raunde jie matomi 5 s, po to spoteriui 10 s pauzė. Ką spoteris seka, jūs nematote.', tick(L) { if (L.s.t > L.h.sp.at + 16) { const g = L.s.r() < .7; L.say('spt', 'sg', g ? L.guest() : L.place().id, g ? 'g' : 'p', g ? ['ys', 'rs', 'yp', 'rp'][Math.floor(Math.random() * 4)] : Math.random() < .5 ? 'y' : 'r'); } } }] },
  };
  // kurias misijas galima patikrinti: V – iškart matyti, kad daiktas pasikeitė, L – tik iš atliktų misijų sąrašo (jei kambaryje jis rodomas)
  const V = { swap: 'swap', steal: 'steal', list: 'list', take: 'spec' }, L1 = { bug: 'bug', pass: 'pass', print: 'print', phone: 'phone', hand: 'hand' };
  const pick = W => { let r = Math.random() * W.reduce((a, b) => a + b, 0), i = 0; while (i < W.length - 1 && (r -= W[i]) > 0) i++; return i; }; // indeksas pagal svorius
  const bot = id => !id || id === 'ai' || /^bot-/.test(id), SIDE = k => k === 'spy' || k === 'prv'; G.allyLv = (r, k, lv) => lv === 1 && G.ROLES.some(q => SIDE(q) === SIDE(k) && !bot(r[q])) && !G.ROLES.some(q => SIDE(q) !== SIDE(k) && !bot(r[q])) ? 2 : lv;
  G.missionShow = m => { const w = G.AI.snp.w; return w[m] || (m === 'ident' ? w.ear : 20); }; // kiek misijos judesys krenta į akis
  G.Crew = class {
    constructor(h, lv) { this.h = h; this.lv = lv || 1; this.on = null; }
    // naujas raundas – nauji „protai“; vieno snaiperio rolę 'ai' toliau valdo G.AiSniper iš Host
    reset() {
      const C = G.AI.crew, h = this.h, s = this.on = h.sim, r = h.roles; this.s = s; this.last = {}; this.br = {}; this.cl = {}; this.was = {}; this.nextP = 6 + Math.random() * 8; this.chg = s.cfg.time * (C.prv.c0 + Math.random() * C.prv.c1); this.pw = 0; this.sa = -99; this.mkT = 0; this.ppk = ''; this.nextS = 14 + Math.random() * 10; this.ckT = s.cfg.time * C.spt.ck * (.7 + Math.random() * .6); this.near = 0;
      this.sync();
    }
    // rolę raundo metu gali perimti žmogus arba, jam išėjus, kompiuteris
    sync() {
      const C = G.AI.crew, r = this.h.roles; for (const k of ['snp', 'sn2', 'spt']) if (r[k] !== BOT[k]) delete this.br[k]; else if (!this.br[k]) { const b = this.br[k] = new G.AiSniper(this.s, this.lvOf(k)); b.k = { ...b.k, see: b.k.see * (k === 'spt' ? C.spt.see : r.snp === BOT.snp && r.sn2 === BOT.sn2 ? this.L.team : 1), ...(k !== 'spt' && r.sn2 ? { sure: b.k.sure * C.duo.sure } : {}) }; if (k === 'spt') b.all = 1 + (C.spt.all - 1) * this.lk(k).wit; } // keliese kiekvienas pastebi mažiau, kad šnipas turėtų progą
    }
    // žmogaus komandos draugas net lengvame lygyje žaidžia bent vidutiniškai: lengvas turi būti priešininkas, o ne pagalba
    lvOf(k) { return G.allyLv(this.h.roles, k, (this.h.lvs || {})[k] || this.lv); }
    get L() { return G.AI.crewLv[this.lv] || G.AI.crewLv[2]; }
    lk(k) { return G.AI.crewLv[this.lvOf(k)] || G.AI.crewLv[2]; }
    get minds() { const L = ['snp', 'sn2'].filter(k => this.br[k]).map(k => this.br[k]); return this.h.bot ? [...L, this.h.bot] : L; }
    say(k, ...c) { this.h.cmd(BOT[k], [0, ...c]); }
    tick(dt) {
      const h = this.h, s = h.sim; if (!s || h.ph !== 'play' || s.over) return; if (this.on !== s) this.reset(); this.sync(); const r = h.roles, gz = s.gz;
      // rankogalio gestas: kas jį pastebėjo, tą svečią laiko provokatoriumi – todėl apsimesti gali ir šnipas
      if (s.cfg.pr) for (const g of s.g) { const on = g.act === A.CUFF; if (on && !this.was[g.id]) for (const b of [...this.minds, this.br.spt].filter(Boolean)) if (Math.random() < b.k.see * (b === this.br.spt || hyp(g.x - b.ax, g.z - b.az) < 2.5 ? 1.2 : .4)) { if (b.sus[g.id] > 0) b.sus[g.id] *= G.AI.crew.hint.cuf; b.cuf = b.cuf || {}; b.cuf[g.id] = (b.cuf[g.id] || 0) + 1; } this.was[g.id] = on; }
      if (s.cfg.pr) for (const b of this.minds) this.judge(b); if (this.br.spt) this.judge(this.br.spt); if (h.sp.at !== this.sa) { this.sa = h.sp.at; if (h.sp.s) for (const b of this.minds) this.hint(b, h.sp.s); }
      for (const k of ['snp', 'sn2']) { const b = this.br[k]; if (!b) continue; const o = k === 'snp' ? h.aim2 : h.aim; b.mate = r.sn2 && o ? [o[3], o[5]] : null; const id = b.tick(dt); h.see(BOT[k], b.aim()); if (id !== null && !h.pp) this.say(k, 'shoot', id); if (s.over) return; }
      this.votes(); this.marks(); if (this.br.spt) this.spotter(dt); s.gz = gz; this.prov();
    }
    // Ar pastebėta misija tikra: provokatorius (ir nekaltas svečias) nieko nepakeičia. Kas nieko nepakeitė – mažiau įtartinas, kas pakeitė – labiau
    judge(b) {
      const s = this.s, H = G.AI.crew.hint, n = this.need(b), lag = s.cfg.hints < 0 ? 0 : s.cfg.hints > 1 ? s.cfg.hints : G.HINT_LAG; if (!b.acts || !b.acts.length) return;
      b.acts = b.acts.filter(q => { if (q.ok) return s.t < q[2] + 60; const [id, kd, t] = q, m = V[kd] ? kd === 'take' ? s.spec && s.missions.find(k => G.MISSIONS[k].map) : V[kd] : s.cfg.hints && L1[kd]; if (!m || b.sus[id] < -50) { q.ok = 1; return true; } if (s.t < t + (V[kd] ? 4 : lag + 4)) return true;
        q.ok = 1; if (Math.random() > b.k.plan) return true; const x = s.m[m], yes = !!x && x.done && x.t > t - 2 && x.t < t + 4; if (yes) b.add(id, n * H.real); else { if (b.sus[id] > 0) b.sus[id] *= H.mime; (b.fk = b.fk || {})[id] = (b.fk[id] || 0) + 1; } q.ok = yes ? 2 : 3; return true; });
    }
    need(b) { return b.P.need * b.k.sure; }
    // spoterio ženklas nukreipia žvilgsnį ir pakeičia įtarimą, bet pats savaime šūvio nelemia
    hint(b, [k, id, c]) {
      const n = this.need(b), s = this.s, H = G.AI.crew.hint, push = g => { b.focus = g; b.next = s.t + H.hold; }; if (k === 'g') { if (c[1] === 's') { b.add(id, n * (c === 'rs' ? H.rs : H.ys)); push(id); } else if (b.sus[id] > 0) b.sus[id] *= c === 'rp' ? H.rp : H.yp; return; }
      const L = s.g.filter(g => g.place === id && b.sus[g.id] > -50); for (const g of L) b.add(g.id, n * (c === 'r' ? H.r : H.y) / Math.sqrt(L.length)); if (L.length) push(L[Math.floor(Math.random() * L.length)].id);
    }
    // kito snaiperio siūlymas: sutinka, jei ir pats įtaria. Kiekvienas siūlymas šiek tiek įtikina
    votes() {
      const h = this.h, s = this.s, q = h.pp, D = G.AI.crew.duo; if (!q) { if (this.ppk && h.wait(this.ppk[0]) > 0 && this.br[this.ppk[0]]) { const b = this.br[this.ppk[0]]; if (b.sus[this.ppk[1]] > 0) b.sus[this.ppk[1]] *= D.no; } this.ppk = ''; return; }
      const k = q.k === 'snp' ? 'sn2' : 'snp', b = this.br[k]; if (!this.ppk) { this.ppk = [q.k, q.g]; this.vt = s.t + (h.rest < 10 ? 1 : 2.5 + Math.random() * 2); if (b) { b.add(q.g, this.need(b) * D.ask); b.focus = q.g; b.next = s.t + 6; } } if (!b || s.t < this.vt) return;
      const v = b.sus[q.g], top = b.sus.filter(x => x > v).length; const hu = bot(h.roles[q.k]) ? 1 : .5, ok = v > this.need(b) * (h.rest < 20 ? D.late : D.yes) * hu || v > this.need(b) * D.top * hu && !top; /* žmogumi pasitiki labiau */ this.say(k, 'vt', ok !== Math.random() < this.lk(k).err * .6 ? 1 : 0, q.g);
    }
    // abiejų snaiperių žymos: kompiuteris savo įtariamuosius pažymi, o į žmogaus žymas atsižvelgia
    marks() {
      const h = this.h, s = this.s, D = G.AI.crew.duo; if (s.t < this.mkT) return; this.mkT = s.t + 1.5; for (const [k, f, o] of [['snp', 'mk', 'mk2'], ['sn2', 'mk2', 'mk']]) {
        const b = this.br[k]; if (!b || !h.roles[k === 'snp' ? 'sn2' : 'snp']) continue; const n = this.need(b), t = s.g.map(g => b.sus[g.id] < -50 ? 0 : b.sus[g.id] > n * D.mk ? 1 : b.cuf && b.cuf[g.id] ? 2 : 0).join(''); if (h[f] !== t) h.marks(BOT[k], t);
        const now = h[o] || '', p = this['o' + k] || ''; if (now !== p) { this['o' + k] = now; for (let i = 1; i < now.length; i++) if (now[i] !== (p[i] || '0') && b.sus[i] > -50) { if (now[i] === '1') b.add(i, n * D.m1); if (now[i] === '2' && b.sus[i] > 0) b.sus[i] *= D.m2; } }
      }
    }
    spotter(dt) {
      const h = this.h, s = this.s, b = this.br.spt, q = h.sp, n = this.need(b), P = G.AI.crew.spt, W = this.lk('spt'), any = L => L[Math.floor(Math.random() * L.length)], use = p => p.t !== 'conv' && b.chance({ place: p.id, there: 1 }) > 0; b.tick(dt);
      let a = 1, a2 = 0; for (const g of s.g) { if (b.sus[g.id] > b.sus[a]) { a2 = b.sus[a]; a = g.id; } else if (g.id !== a && b.sus[g.id] > a2) a2 = b.sus[g.id]; const p = s.pl(g); if (p && use(p) && b.sus[g.id] > 0) this.last[g.id] = p.id; }
      const v = b.sus[a] / n, lead = (b.sus[a] - a2) / n; if (v > P.fo && q.f !== a && s.t > (this.foT || 0)) { this.foT = s.t + 5; this.say('spt', 'fo', a); }
      // vieną kartą patikrina vietą, kur matė įtariamiausią svečią; jei ten kas pasikeitė, įtarimas pasitvirtina
      if (!q.ck && s.t > this.ckT) { const l = this.last[a], L = s.map.places.filter(use), p = v > P.fo && l !== undefined ? l : any(L.length ? L : s.map.places).id; this.say('spt', 'ck', p); if (q.ck && q.ck[1]) { this.tell = p; for (const g of s.g) if (this.last[g.id] === p) b.add(g.id, n * P.ckv); } }
      if (s.t < q.at + 15.2 || s.t < this.nextS) return; const go = (...c) => { this.say('spt', 'sg', ...c); this.nextS = s.t + (15 + Math.random() * P.gap * 2) * W.slow; };
      const plain = () => any(s.g.filter(g => g.id !== a && b.sus[g.id] > 0 && !(b.cuf && b.cuf[g.id]))), slip = k => { const o = Math.random() < k && plain(); return o ? o.id : a; }; // žioplai parodo ne tą arba tik spėja apie eilinį svečią
      if (v > P.rs && lead > P.lead && (!h.cfg.pr || (b.acts || []).some(x => x[0] === a && x.ok === 2))) /* kai yra provokatorius, raudonam ženklui reikia įrodymo, kad misija tikra */ return go(slip(W.err * .6), 'g', 'rs'); if (this.tell !== undefined) { const t = this.tell; this.tell = undefined; return go(Math.random() < W.err * .5 ? any(s.map.places).id : t, 'p', 'r'); }
      // provokatorius: rankogalis arba misija, po kurios niekas nepasikeitė. Apsimesti šnipas gali tik kartą, todėl du požymiai – tikrai provokatorius
      const pf = i => (b.cuf && b.cuf[i] || 0) + (b.cuf && b.cuf[i] && b.fk && b.fk[i] || 0), c = h.cfg.pr && b.cuf && Object.keys(b.cuf).find(i => pf(i) > (this.cl[i] || 0) && !s.g[i].dead); if (c) { this.cl[c] = pf(c); const o = pf(c) < 2 && Math.random() < W.guess && plain(); return go(o ? o.id : +c, 'g', pf(c) > 1 ? 'rp' : 'yp'); }
      if (v > P.ys) return go(slip(W.guess), 'g', 'ys');
      if (s.t > Math.max(q.at, 0) + P.idle) { const w = (b.acts || []).filter(x => x[3] >= 0 && x.ok !== 3 && s.t < x[2] + 30).pop(); if (w) { w.ok = 3; go(Math.random() < W.err ? any(s.map.places).id : w[3], 'p', 'y'); } else if (s.t > Math.max(q.at, 0) + 40 * W.slow) { const o = plain(); if (v > .08 && Math.random() > W.guess) go(a, 'g', 'ys'); else if (o) go(o.id, 'g', h.cfg.pr && Math.random() < .35 ? 'yp' : 'ys'); } /* nuojauta: įtartiniausias arba šiaip eilinis svečias */ } // matė misijos judesį, bet nėra tikras, kieno: parodo vietą
    }
    // provokatorius: nueina prie misijos vietos, suvaidina, atsikvepia. Kiekvieną misiją – kartą; antroje raundo pusėje kartą keičia svečią
    prov() {
      const s = this.s, v = s.pv, les = !!this.d, W0 = this.lk('prv'), K0 = G.AI.crew.prv, K = { ...K0, g0: K0.g0 * W0.slow, g1: K0.g1 * W0.slow, wait: K0.wait * W0.wit, eye: K0.eye * W0.wit, show: K0.show * W0.wit, phys: K0.phys * W0.wit, off: K0.off * W0.wit }, Z = s.gz || [], eye = (x, z) => { let d = 99; for (let i = 0; i + 1 < Z.length; i += 2) d = Math.min(d, hyp(Z[i] - x, Z[i + 1] - z)); return d; }; if (this.h.roles.prv !== BOT.prv || !v || !v.on) return; if (v.mini) { if (s.t > v.mini.t + (les ? 4.5 : this.mi = this.mi || 3.5 + Math.random() * 3)) { s.as(() => s.do(v.mini.id, 1)); this.mi = 0; this.nextP = s.t + (les ? 6 : K.g0 + Math.random() * K.g1); } return; }
      const g = v.spy; if (les && this.step.still || s.sig || s.t < this.nextP || s.t < g.busy || g.path || v.move || v.cuff || v.after.length) return; this.nextP = s.t + .4;
      if (!les) { if (!v.used && s.t > this.chg) { if (!s.pvWhy) { this.say('prv', 'chg'); this.nextP = s.t + 3; return; } if (s.t > this.chg + 20) this.chg = 1e9; } if (!v.see && !s.aiSpy && hyp(s.spy.x - g.x, s.spy.z - g.z) < 1.8 && (this.near += .4) < 6) return; } // prie jo priėjusio žmogaus šnipo trumpam palaukia, kad spėtų atpažinti
      if (s.pm.every(m => v.m[m].done)) { if (!les) { s.as(() => s.goto(Math.floor(Math.random() * s.map.places.length))); this.nextP = s.t + 10 + Math.random() * 12; return; } for (const m of s.pm) v.m[m] = { p: 0, done: false, t: 0 }; } if (les && v.m.inspect && !v.m.inspect.done) v.inspected = {};
      const todo = s.pm.filter(m => !v.m[m].done); s.as(() => {
        const L = s.actions(), a = L.find(a => a.m && todo.includes(a.m) && !(a.test > 1)); if (a) { if (!les && s.t < (this.pw = this.pw || s.t + (Math.random() < W0.err ? 0 : K.wait) * (.5 + Math.random())) && (s.blind || Z.length && eye(g.x, g.z) > 3)) return; this.pw = 0; /* palaukia, kol snaiperis pažiūrės jo pusėn: vaidinti verta matomam */ if (a.test === 1) { if (s.begin(a.id)) return; } else { s.do(a.id); this.nextP = s.t + 1; return; } }
        const has = id => L.some(q => q.id === id); if (g.drink && has('sip')) { s.do('sip'); this.nextP = s.t + 2; return; } if (todo.some(m => ['swap', 'inspect', 'print'].includes(m)) && has('pick')) { s.do('pick'); return; } if (todo.includes('film') && has('book')) { s.do('book'); return; } if (g.hold >= 20 && has('put')) { s.do('put'); return; } if (g.hold && has('bookput')) { s.do('bookput'); return; } if (s.offer && s.offer.to === g.id) { s.do('refuse'); return; }
        const near = L.find(q => /^close/.test(q.id) && !(q.test > 1)); if (near && Math.random() < .6) { s.do(near.id); this.nextP = s.t + 1.5; return; }
        const W = todo.map(m => (les ? 1 : G.missionShow(m) ** K.show * Math.exp(V[m] || G.MISSIONS[m].map ? -K.phys : 0))), m = todo[pick(W)], T = { bug: s.g[0], flirt: s.target }[m], sp = s.spec && G.MISSIONS[m].map ? [s.map.places[s.spec[0]]] : null, t = { steal: 'shelf', film: 'shelf', phone: 'bar', list: 'bar', poison: 'bar', watch: 'conv', call: 'window', hand: 'shelf' }[m] || 'statue', P = sp || (T ? [s.pl(T)].filter(Boolean) : s.map.places.filter(p => p.t === t && s.used(p).size < p.slots.length)); const O = v.see && !s.aiSpy ? s.acting.spy : null; /* arčiau snaiperio žvilgsnio, toliau nuo atpažinto šnipo */ s.goto(P.length ? P[les ? Math.floor(Math.random() * P.length) : pick(P.map(p => { const q = p.slots[0]; return Math.exp(-K.eye * Math.min(8, eye(q.x, q.z)) / 3 - (O && hyp(O.x - q.x, O.z - q.z) < 3 ? K.off : 0)); }))].id : Math.floor(Math.random() * s.map.places.length)); this.nextP = s.t + (les ? 3 : 4 + Math.random() * 5);
      });
    }
  };
  G.Lesson = class extends G.Crew {
    // ui: kb(veiksmas, mygtukas) – kaip vadinti klavišą; looked() – ar žaidėjas jau apsidairė; show(id) – svečias sumirksi
    constructor(h, key, step, ui) { super(h, 2); Object.assign(this, { h, key, d: G.LES[key], i: (q => q && q.from !== undefined ? q.from : step || 0)(G.LES[key].st[step || 0]), t0: -1, cf: {}, eye: {}, nextP: 2, nextE: 0, mk: null }, ui); this.s = h.sim; this.s.need = 99; this.s.slow = true; this.s.sigCd = 0; if (this.d.R.prv) this.s.cuffed = this.d.R.spy === 'ai' ? 1 : 0; }
    static cfg(key, map) { return { map, guests: 15, of: 6, need: 6, time: 60, hints: 0, ms: MS, blur: 30, ...G.LES[key].cfg }; }
    get step() { return this.d.st[this.i]; } get text() { const t = this.step.t; return typeof t === 'function' ? t(this) : t; }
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
