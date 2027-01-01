// Ryšys. Kiekvienas dalyvis skelbia vieną nuolat atnaujinamą objektą („presence“), kurį mato visi kambaryje.
// Kambario kūrėjas yra serveris: jo naršyklė skaičiuoja žaidimą. Perdavimo būdai:
//  1) claude.ai puslapio kambariai; 2) mūsų server.mjs per WebSocket; 3) atsisiųstas žaidimas: naršyklės susijungia tiesiogiai (PeerJS); 4) BroadcastChannel – tos pačios naršyklės langai.
(function () {
  const G = window.G, rid = () => Math.random().toString(36).slice(2, 12);
  const obj = v => v && typeof v === 'object' && !Array.isArray(v), wait = ms => new Promise(r => setTimeout(r, ms));
  const free = (m, has) => { const on = m.ph && m.ph !== 'lobby' ? 1 : 0; return { cfg: m.cfg || 0, on, ai: on && [m.spy, m.snp].some(id => /^(ai$|bot-)/.test(id || '')) ? 1 : 0, free: G.rolesOn(m.cfg).filter(k => !has(m[k]) && !(k === 'prv' && on && !m.cfg.pr)).slice(Array.isArray(m.rn) ? m.rn.length : 0) }; };
  const clean = (code, i) => ({ code, cfg: i.cfg, n: String(i.n || 'Svečias').slice(0, 18), c: +i.c | 0, max: +i.max | 0, lock: !!i.lock, on: !!i.on, ai: !!i.ai, free: G.ROLES.filter(k => Array.isArray(i.free) && i.free.includes(k)) });
  class Claude {
    static async make() { const c = window.claude; if (!c || !c.use) return null; const r = await Promise.race([c.use('room'), new Promise(s => setTimeout(() => s(null), 60000))]).catch(() => null); return r ? new Claude(r) : null; }
    constructor(r) { this.r = r; this.kind = 'claude'; }
    async join(code, cb, create) {
      await this.leave(); if (create) this.advert(code); this.room = await this.r.join('tostas-' + code.toLowerCase()); const on = () => { const ps = this.room.peers(); this.me = (ps.find(p => p.sameTab) || {}).peer; this.list = ps.filter(p => p.kind === 'viewer').map(p => ({ id: p.peer, me: p.sameTab, d: p.presence || {} })); cb(this.list); };
      this.off = [this.room.onPeers(on, e => this.onerr && this.onerr(e.code)), this.room.onConnection(v => this.oncon && this.oncon(v))]; on();
    }
    set(p) { if (this.room) this.room.presence(p).catch(e => { if (e && e.code === 'invalid_argument') console.warn(e.message); }); }
    // kambarių sąrašas: savininkai papildomai prisijungia prie bendro kambario ir jame paskelbia savo žaidimą
    advert(code) {
      const my = this.ad = {}, off = () => this.ad !== my; let was = '';
      (async () => { const d = await this.r.join('tostas-sarasas'); if (off()) return d.leave().catch(() => { }); my.d = d; const tell = () => { const D = (this.list || []).filter(p => p.me)[0], m = D && obj(D.d.m) ? D.d.m : null, x = m && { code, n: String(D.d.n || '').slice(0, 18), c: this.list.length, max: G.rolesOn(m.cfg).length + 2, ...free(m, id => this.list.some(p => p.id === id)) }, t = JSON.stringify(x); if (x && t !== was) { was = t; d.presence({ r: x }).catch(() => { was = ''; }); } }; my.t = setInterval(tell, 1000); tell(); })().catch(e => console.warn('sąrašas', e));
    }
    async rooms(found) {
      if (this.busy) await this.busy.catch(() => { });
      return this.busy = (async () => { const d = await this.r.join('tostas-sarasas'), got = new Map(); let bad = null; const off = d.onPeers(() => { for (const p of d.peers()) { const r = !p.sameTab && p.kind === 'viewer' && (p.presence || {}).r; if (obj(r) && /^[A-Z]{4}$/.test(r.code) && !got.has(r.code)) { got.set(r.code, clean(r.code, r)); found && found(got.get(r.code)); } } }, e => { bad = e || 1; }); await wait(4000); off && off(); await d.leave().catch(() => { }); if (bad && !got.size) throw bad; return [...got.values()]; })();
    }
    async leave() { const a = this.ad; this.ad = null; if (a) { clearInterval(a.t); if (a.d) a.d.leave().catch(() => { }); } if (this.room) { this.off.forEach(f => f()); const r = this.room; this.room = null; await r.leave().catch(() => { }); } }
  }
  class Local { // to paties kompiuterio langai
    constructor() { this.kind = 'local'; this.me = rid(); }
    async join(code, cb) {
      this.leave(); this.ps = new Map(); this.d = {}; this.ch = new BroadcastChannel('tostas-' + code); const emit = () => { this.list = [{ id: this.me, me: true, d: this.d }, ...[...this.ps].map(([id, v]) => ({ id, me: false, d: v.d }))]; cb(this.list); }; this.emit = emit;
      this.ch.onmessage = e => { const m = e.data; if (m.bye) this.ps.delete(m.id); else { const n = !this.ps.has(m.id); this.ps.set(m.id, { d: m.d, t: Date.now() }); if (n) this.send(); } emit(); };
      this.iv = setInterval(() => { this.send(); let c = 0; for (const [k, v] of this.ps) if (Date.now() - v.t > 6000) { this.ps.delete(k); c = 1; } if (c) emit(); }, 1000); this.bye = () => this.ch && this.ch.postMessage({ id: this.me, bye: 1 }); addEventListener('pagehide', this.bye); this.send(); emit();
    }
    send() { if (this.ch) this.ch.postMessage({ id: this.me, d: this.d }); }
    set(p) { for (const k in p) if (p[k] === null) delete this.d[k]; else this.d[k] = p[k]; if (!this.q) { this.q = 1; setTimeout(() => { this.q = 0; this.send(); }, 30); } }
    leave() { if (this.ch) { this.bye(); clearInterval(this.iv); this.ch.close(); this.ch = null; } }
  }
  class Ws {
    static make() { return new Promise(r => { if (!/^https?:$/.test(location.protocol)) return r(null); let w; try { w = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws'); } catch (e) { return r(null); } const t = setTimeout(() => { w.close(); r(null); }, 2500); w.onopen = () => { clearTimeout(t); r(new Ws(w)); }; w.onerror = () => { clearTimeout(t); r(null); }; }); }
    constructor(w) { this.kind = 'ws'; this.hook(w); }
    hook(w) { this.w = w; w.onmessage = e => { const m = JSON.parse(e.data); if (m.id) this.me = m.id; if (m.all) this.ps = new Map(m.all); if (m.p) this.ps.set(m.p[0], m.p[1]); if (m.bye) this.ps.delete(m.bye); this.fire(); }; w.onerror = null; w.onclose = () => { if (!this.cb) { tr = null; return; } this.oncon && this.oncon(false); this.retry(0); }; }
    retry(n) { // dingus ryšiui jungiamasi iš naujo į tą patį kambarį
      setTimeout(async () => { if (!this.cb) { tr = null; return; } const o = await Ws.make(); if (!this.cb) { tr = null; if (o) o.w.close(); return; } if (o) { this.hook(o.w); this.w.send(JSON.stringify({ join: this.code })); this.w.send(JSON.stringify({ d: this.d })); this.oncon && this.oncon(true); } else if (n < 9) this.retry(n + 1); else { tr = null; this.onerr && this.onerr('closed'); } }, n ? 1500 : 300);
    }
    fire() { if (!this.ps || !this.cb) return; this.list = [{ id: this.me, me: true, d: this.d }, ...[...this.ps].filter(([k]) => k !== this.me).map(([id, d]) => ({ id, me: false, d }))]; this.cb(this.list); }
    async join(code, cb) { this.d = {}; this.cb = cb; this.code = code; this.ps = new Map(); this.w.send(JSON.stringify({ join: code })); }
    set(p) { for (const k in p) if (p[k] === null) delete this.d[k]; else this.d[k] = p[k]; if (!this.q) { this.q = 1; setTimeout(() => { this.q = 0; if (this.w.readyState === 1) this.w.send(JSON.stringify({ d: this.d })); }, 30); } }
    leave() { this.cb = null; if (this.w.readyState === 1) this.w.send(JSON.stringify({ leave: 1 })); }
  }
  // Tiesioginis ryšys be savo serverio. PeerJS viešas serveris tik supažindina naršykles; žaidimo duomenys keliauja tarp žaidėjų.
  // Žvaigždė: kambario savininkas (hub) priima visus ir persiunčia jų būsenas. Kambario kodas – atskiros „durys“ (door), kurias turi savininkas.
  // Kas sekundę savininkas atiduoda raundo kopiją dviem kitiems. Jam dingus pirmas eilėje tampa savininku, perima duris, o kiti prisijungia prie jo.
  const ID = c => 'paskutinis-tostas-2-' + c, HALLS = ['VYNO', 'ROZE', 'TORT', 'VALS', 'ZVAK', 'PERL', 'TAUR', 'SMOK', 'KORT', 'DEGT', 'SPYN', 'LAPE', 'BARO', 'FRAK', 'GEMA', 'KINO', 'LIUT', 'MENE', 'NAKT', 'OPER', 'PLUN', 'RAKT', 'SALE', 'TANG', 'UPES', 'VILA', 'ZIED', 'AUKS', 'DEIM', 'ELIT'];
  const CH = 5000;
  // Savininko raktas: juo kambarį susigrąžina tas, kuriam žaidimas buvo pakibęs. Kitiems žaidėjams jis nerodomas, jį turi tik įpėdiniai.
  const own = { get(code) { try { const o = JSON.parse(localStorage.getItem('tostas.own')); return obj(o) && o.code === code ? String(o.key) : ''; } catch (e) { return ''; } }, put(code) { const key = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem('tostas.own', JSON.stringify({ code, key })); } catch (e) { } return key; } };
  class P2P {
    static make() { return window.Peer ? new P2P() : null; }
    constructor() { this.kind = 'p2p'; this.cap = 4; }
    peer(id) { return new Promise((ok, no) => { const o = { debug: 0, ...window.PEER_OPTS }, p = id ? new window.Peer(id, o) : new window.Peer(o), t = setTimeout(() => { p.destroy(); no(new Error('laikas')); }, 15000); p.once('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { if (!p.open && !p.ready) { clearTimeout(t); p.destroy(); no(e); } }); p.once('open', () => { p.ready = 1; }); }); }
    // jungtis pagal tikslų vardą; null – tokio nėra
    dial(p, id, meta, ms) { return new Promise(r => { const c = p.connect(id, { serialization: 'json', reliable: true, metadata: meta }); if (!c) return r(null); const end = v => { clearTimeout(t); p.off('error', bad); if (!v) c.close(); r(v); }, bad = e => { if (e.type === 'peer-unavailable' && String(e.message).endsWith(id)) end(null); }, t = setTimeout(() => { this.slow = 1; end(null); }, ms); this.slow = 0; p.on('error', bad); c.once('open', () => end(c)); }); }
    async rooms(found) { // found kviečiama radus kiekvieną kambarį
      if (this.busy) { await this.busy.catch(() => { }); } return this.busy = (async () => { const p = await this.peer(), add = r => { if (found) found(r); return r; }; try { return (await Promise.all(HALLS.map(async code => { const c = await this.dial(p, ID(code), { ask: 1 }, 7000); if (!c) return null; const m = await Promise.race([new Promise(r => c.once('data', r)), wait(4000)]); c.close(); return obj(m) && obj(m.info) ? add(clean(code, m.info)) : null; }))).filter(Boolean); } finally { p.destroy(); } })().finally(() => { this.busy = null; });
    }
    // slaptažodis keliauja tik tiesioginiu užšifruotu ryšiu, ne per supažindinimo serverį
    async enter(c) { const a = new Promise(r => c.once('data', r)); c.send({ hi: this.pw || '', own: this.own || '' }); const m = await Promise.race([a, wait(20000)]); if (obj(m) && m.in) { this.hubId = String(m.in); return; } c.close(); throw Object.assign(new Error('neįleido'), obj(m) && m.no ? { pw: 1 } : obj(m) && m.full ? { full: 1 } : obj(m) && m.wait ? { wait: 1 } : {}); }
    keep(p) { p.on('disconnected', () => { const go = () => { if (p.keep && p.disconnected && !p.destroyed) { p.reconnect(); setTimeout(go, 4000); } }; setTimeout(go, 1500); }); p.keep = 1; return p; } // ryšys su supažindinimo serveriu
    async join(code, cb, create, pw) {
      this.leave(); const run = this.run = {}, off = () => this.run !== run; this.d = {}; this.ps = new Map(); this.cs = new Map(); this.left = new Set(); this.ord = []; this.hub = !!create; this.pw = pw || ''; this.bk = null; this.term = 1; this.seeking = 0; this.own = create ? '' : own.get(code); this.chief = null; this.old = new Set();
      const p = await this.peer(); if (off()) return p.destroy();
      if (create) { let d = null; for (const c of [...HALLS].sort(() => Math.random() - .5).concat(code)) { try { d = await this.peer(ID(c)); code = c; break; } catch (e) { if (e.type !== 'unavailable-id') { p.destroy(); throw e; } } } if (!d) { p.destroy(); throw new Error('nėra vietos'); } if (off()) { d.destroy(); return p.destroy(); } this.open(d); }
      else { try { const c = await this.dial(p, ID(code), null, 20000); if (!c) throw Object.assign(new Error('nėra kambario'), this.slow ? { slow: 1 } : { none: 1 }); await this.enter(c); if (off()) return p.destroy(); this.up(c); } catch (e) { p.destroy(); throw e; } }
      this.p = this.keep(p); this.me = p.id; p.on('connection', c => this.guest(c)); this.code = code; this.cb = cb; if (create) { this.hubId = this.me; this.own = own.put(code); }
      this.iv = setInterval(() => this.beat(), 1000); this.heard = this.hvt = Date.now(); this.moved = 0; this.hv = setInterval(() => this.hang(), 500); this.bv = setInterval(() => this.backup(), 1000); this.bye = () => this.leave('gone'); addEventListener('pagehide', this.bye); this.fire();
    }
    open(d) { this.door = this.keep(d); d.on('connection', c => this.guest(c)); d.on('error', e => { if (e.type === 'unavailable-id' && this.door === d) { this.door = null; d.keep = 0; d.destroy(); this.claim(this.run, d.lost = (d.lost || 0) + 1); } }); }
    async claim(run, n) { // naujas savininkas perima kambario kodą, kai tik senasis jį atlaisvina
      for (let i = 0; i < 60 && this.run === run && this.hub && !this.door; i++) { try { const d = await this.peer(ID(this.code)); if (this.run !== run || !this.hub || this.door) { d.destroy(); return; } this.open(d); return; } catch (e) { await wait(3000); } }
    }
    put(c, o) { if (c.open && !(c.dataChannel && c.dataChannel.bufferedAmount > 131072)) { c.send(o); return true; } return false; }
    cast(o, but) { for (const [k, c] of this.cs) if (k !== but) this.put(c, o); }
    guest(c) { // savininko pusė: pirma žinutė – slaptažodis, tik tada įleidžiama
      c.on('error', () => { }); c.on('open', () => {
        if (obj(c.metadata) && c.metadata.boss) { c.send({ boss: this.hub ? this.term : 0 }); setTimeout(() => c.close(), 3000); return; } // „ar tu dabar savininkas?“
        const no = o => { c.send(o); setTimeout(() => c.close(), 1500); }; if (obj(c.metadata) && c.metadata.ask) { if (!this.hub) return c.close(); c.send({ info: { n: this.d.n, c: this.cs.size + 1, max: this.cap, lock: this.pw ? 1 : 0, ...this.seats() } }); setTimeout(() => c.close(), 4000); return; }
        const late = setTimeout(() => c.close(), 20000);
        c.once('data', async h => {
          clearTimeout(late); if (!this.run || !obj(h)) return c.close(); if (!this.hub || this.seeking && Date.now() - this.st0 < 15000 && !this.sids.includes(c.peer)) return no({ wait: 1 }); // ką tik atsigavęs: gal kambarys jau pas kitą, naujų kol kas neįsileidžia
          if (this.pw && String(h.hi) !== this.pw) { await wait(700); return no({ no: 1 }); } const id = c.peer, boss = !!this.own && h.own === this.own; if (!this.cs.has(id) && this.cs.size + 1 >= this.cap && !boss && !(this.old.has(id) && Date.now() - this.t0 < 60000)) return no({ full: 1 }); if (boss) this.chief = { id, t: Date.now() }; // tikrasis savininkas telpa visada
          const was = this.cs.get(id); c.t = Date.now(); this.cs.set(id, c); if (was) was.close(); this.left.delete(id); this.ps.set(id, {}); c.send({ in: this.me }); this.put(c, { p: [this.me, this.d] }); for (const [k, d] of this.ps) if (k !== id) this.put(c, { p: [k, d] }); this.cast({ p: [id, {}] }, id); this.line(); this.fire();
          const out = gone => { if (this.cs.get(id) !== c) return; if (this.chief && this.chief.id === id) this.chief = null; if (gone === true) this.left.add(id); else this.seek([...this.ord]); this.cs.delete(id); this.ps.delete(id); this.cast({ bye: id }); this.line(); this.fire(); }; c.out = out; c.on('close', () => out());
          c.on('data', m => { c.t = Date.now(); if (!obj(m) || this.cs.get(id) !== c) return; if (m.x) { out(true); c.close(); return; } if (obj(m.d) && JSON.stringify(m.d).length < 8192) { this.ps.set(id, m.d); this.cast({ p: [id, m.d] }, id); this.fire(); } });
        });
      });
    }
    seats() { const m = obj(this.d.m) ? this.d.m : {}, has = id => id === this.me || this.cs.has(id); return free(m, has); } // kas laisva: matoma kambarių sąraše
    line() { this.ord = [...this.cs.keys()]; this.cast({ ord: this.ord, term: this.term }); } // savininko įpėdinių eilė
    backup(to) { if (!this.hub || !this.cs.size || !this.snap) return; const o = this.snap(); if (!o) return; o.own = this.own; const t = JSON.stringify(o), n = Math.ceil(t.length / CH), k = this.bn = (this.bn || 0) + 1; for (const id of to ? [to] : this.ord.slice(0, 2)) { const c = this.cs.get(id); if (c) for (let i = 0; i < n; i++) if (!this.put(c, { b: [k, i, n, t.slice(i * CH, (i + 1) * CH)] })) break; } }
    up(c) { // svečio pusė
      this.c = c; c.t = this.heard = Date.now(); this.moved = 0; const parts = {}, lost = () => { if (this.c !== c) return; this.c = null; c.close(); this.oncon && this.oncon(false); this.redo(this.run); }; c.out = lost; c.on('error', () => { }); c.on('close', lost);
      c.on('data', m => {
        if (this.c !== c || !obj(m)) return; c.t = this.heard = Date.now(); if (Array.isArray(m.p) && typeof m.p[0] === 'string' && obj(m.p[1]) && m.p[0] !== this.me) this.ps.set(m.p[0], m.p[1]); if (m.bye) this.ps.delete(m.bye); if (Array.isArray(m.ord)) { this.ord = m.ord.map(String).slice(0, 8); this.term = +m.term || this.term; }
        if (Array.isArray(m.b)) { const [k, i, n, t] = m.b; if (parts.k !== k) { parts.k = k; parts.a = []; } parts.a[i] = String(t); if (n < 60 && i === n - 1 && parts.a.filter(x => x !== undefined).length === n) try { this.bk = JSON.parse(parts.a.join('')); } catch (e) { } }
        if (typeof m.hub === 'string') { this.c = null; this.moved = Date.now(); const old = this.hubId; this.prev = m.stay ? old : ''; this.hubId = m.hub; this.ps.delete(old); if (!m.stay) this.left.add(old); setTimeout(() => c.close(), 300); if (m.hub === this.me) this.promote(m.how); else { this.oncon && this.oncon(false); this.redo(this.run, true); } return; }
        if (m.p || m.bye) this.fire();
      });
    }
    // šis kompiuteris tampa serveriu; how: given – atiduota visam, back – susigrąžinta, kitaip – laikinai, kol grįš tikrasis savininkas
    promote(how) {
      if (how === 'given') this.own = own.put(this.code); else if (how !== 'back' && this.bk && this.bk.own) this.own = String(this.bk.own); this.chief = null; this.old = new Set(this.ord); if (this.prev) this.old.add(this.prev); // ir tas, kuris kambarį atidavė, turi kur grįžti
      this.hub = true; this.term++; this.c = null; this.hubId = this.me; this.cs = new Map(); this.ps = new Map(); this.t0 = Date.now(); this.claim(this.run); this.oncon && this.oncon(true); this.onhub && this.onhub(this.bk, how); this.fire();
    }
    // Dingus ryšiui: vienas bandymas grįžti prie to paties savininko, tada – prie kito eilėje; jei kitas esu aš, tampu savininku.
    async redo(run, sure) {
      let miss = 0; const T = Date.now(), off = () => this.run !== run || this.hub; for (let i = 0; Date.now() - T < 60000; i++) {
        await wait(i ? 700 : 200); if (off()) return; try { if (this.p.destroyed) { this.p = this.keep(await this.peer()); this.me = this.p.id; this.p.on('connection', c => this.guest(c)); } } catch (e) { continue; } if (off()) return; if (this.p.disconnected) { await wait(1500); continue; } // dingęs mano paties internetas – savininku netampama
        let c = null, e = null; try { c = await this.dial(this.p, this.hubId, null, i ? 8000 : 7000); if (c) await this.enter(c); } catch (x) { e = x; c = null; } if (off()) { if (c) c.close(); return; }
        if (c) { this.ps = new Map(); this.up(c); this.put(c, { d: this.d }); this.oncon && this.oncon(true); return; } if (e && e.wait) continue; if (e && (e.pw || e.full)) break; if (this.p.disconnected) continue;
        if (++miss >= (sure ? 3 : 1)) { miss = 0; const k = this.ord.indexOf(this.hubId), next = this.ord[k + 1]; this.left.add(this.hubId); if (next === undefined) break; this.hubId = next; if (next === this.me) { this.promote(); return; } sure = true; }
      }
      if (!off()) this.onerr && this.onerr('closed');
    }
    // savininko teisių perdavimas: buvęs savininkas lieka žaidėju
    hand(id, how = 'given') { if (!this.hub || !this.cs.has(id)) return false; this.backup(id); this.own = ''; this.cede(id, how); return true; }
    cede(id, how) { this.cast({ hub: id, stay: 1, how }); this.hub = false; this.moved = this.heard = Date.now(); if (this.door) { this.door.keep = 0; this.door.destroy(); this.door = null; } const L = [...this.cs.values()]; this.cs = new Map(); this.ord = [id, ...this.ord.filter(x => x !== id), this.me]; this.hubId = id; this.ps = new Map(); setTimeout(() => L.forEach(c => c.close()), 900); this.oncon && this.oncon(false); this.redo(this.run, true); }
    // Savininkas buvo pakibęs ar be interneto ir neteko žmonių: jie grįš pas jį arba jau išsirinko kitą savininką. Tada jis prisijungia prie naujojo.
    async seek(ids) {
      if (this.seeking || !this.hub) return; const run = this.run, off = () => this.run !== run || !this.hub; this.seeking = 1; this.sids = ids; this.st0 = Date.now(); await wait(300); // kol nutrūkę ryšiai pašalinami iš sąrašo
      for (let i = 0; i < 60 && !off(); i++) {
        const L = ids.filter(id => !this.cs.has(id) && !this.left.has(id)); if (!L.length) break;
        const A = await Promise.all(L.map(async id => { const c = this.p.disconnected ? null : await this.dial(this.p, id, { boss: 1 }, 5000); if (!c) return 0; const m = await Promise.race([new Promise(r => c.once('data', r)), wait(3000)]); c.close(); return obj(m) ? +m.boss || 0 : 0; })); if (off()) break;
        const k = A.findIndex(t => t > this.term); if (k >= 0) { this.seeking = 0; this.onlost && this.onlost(L[k]); this.cede(L[k]); return; } await wait(i < 10 ? 1500 : 5000);
      }
      if (this.run === run) this.seeking = 0;
    }
    kick(id) { const c = this.cs && this.cs.get(id); if (c) setTimeout(() => { if (c.out) c.out(true); c.close(); }, 900); }
    beat() { const now = Date.now(), gap = now - (this.bt || now); this.bt = now; if (gap > 4000 && this.cs) for (const c of this.cs.values()) c.t = now; /* buvo pakibęs šis langas, ne svečiai */ for (const c of this.hub ? [...this.cs.values()] : this.c ? [this.c] : []) { if (now - c.t > 10000) { c.out(); c.close(); } else this.put(c, { k: 1 }); } }
    // Savininkas nutilo: svečiai iškart sužino, kad pakibo ne jų žaidimas, ir mato, kada kambarį perims kitas (visa trukmė apie 18 s).
    hang() {
      const now = Date.now(), gap = now - this.hvt; this.hvt = now; if (gap > 1500) this.heard += gap; // buvo užstrigęs šis langas, ne savininkas
      const q = now - this.heard, on = !this.hub && now - this.moved > 12000 && q > (this.c ? 4000 : 1200); if (!on) { if (this.hung) { this.hung = 0; this.onhang && this.onhang(null); } return; }
      if (!this.hung) { this.hung = 1; const L = this.ord.filter(id => id !== this.hubId); this.heir = L[0] || ''; this.lostName = (this.ps.get(this.hubId) || {}).n; this.heirName = this.heir === this.me ? '' : (this.ps.get(this.heir) || {}).n; }
      this.onhang && this.onhang({ t: Math.max(0, Math.ceil((18000 - q) / 1000)), n: this.lostName, heir: this.heirName, me: this.heir === this.me, mine: navigator.onLine === false || !!(this.p && this.p.disconnected) });
    }
    fire() { if (this.cb) { this.list = [{ id: this.me, me: true, d: this.d }, ...[...this.ps].filter(([k]) => k !== this.me).map(([id, d]) => ({ id, me: false, d }))]; this.cb(this.list); } }
    set(p) { if (!this.d) return; for (const k in p) if (p[k] === null) delete this.d[k]; else this.d[k] = p[k]; if (!this.q) { this.q = 1; const go = () => { this.q = 0; if (!this.run) return; if (this.hub) this.cast({ p: [this.me, this.d] }); else if (this.c && !this.put(this.c, { d: this.d })) { this.q = 1; setTimeout(go, 60); } }; setTimeout(go, 30); } }
    leave(how = 'given') {
      const P = [this.p, this.door].filter(Boolean); if (this.run && this.hub && this.cs.size) { this.backup(); this.cast({ hub: this.ord[0], how }); } else if (this.run && this.c) this.put(this.c, { x: 1 });
      this.run = null; this.cb = null; this.snap = null; this.hub = false; clearInterval(this.iv); clearInterval(this.hv); this.hung = 0; clearInterval(this.bv); if (this.bye) removeEventListener('pagehide', this.bye); this.c = null; if (this.cs) this.cs = new Map(); for (const p of P) { p.keep = 0; } if (this.door) this.door.destroy(); this.p = this.door = null; this.code = null; setTimeout(() => P.forEach(p => p.destroy()), 500);
    }
  }
  let tr; G.net = { get() { return tr || (tr = (async () => { const c = await Claude.make(); if (c) return c; if (window.claude) { tr = null; throw Object.assign(new Error('nėra ryšio modulio'), { noroom: 1 }); } return P2P.make() || await Ws.make() || new Local(); })()); }, code() { const a = 'ABCDEFGHJKLMNPRSTUVZ'; let s = ''; for (let i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)]; return s; } };
})();
