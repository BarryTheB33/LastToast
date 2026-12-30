// Atnaujinimas: atsisiųstas failas pats parsisiunčia naujausią versiją iš žaidimo svetainės ir laiko ją naršyklėje.
// window.BUILD = { v: versijos numeris, url: svetainės aplankas, one: 1, jei tai vienas failas } įrašo tools/pakuoti.py; be jo mygtuko nėra.
(() => {
  const G = window.G = window.G || {}, B = window.BUILD, U = G.upd = { on: !!(B && B.url), v: B ? B.v : 0, next: 0, busy: 0 }; if (!U.on) return;
  const base = B.url.replace(/\/*$/, '/'), ls = (k, v) => { try { if (v === null) localStorage.removeItem(k); else if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } };
  // pasileido – paleidiklio bandymų skaitiklis išvalomas
  U.booted = () => { ls('tostas.ut', null); if (window.name === 'tostas:' + U.v) { window.name = ''; ls('tostas.uv', U.v); } };
  // jei localStorage žyma dingo, o saugykloje guli naujesnė (ir neatmesta) versija – persijungiama į ją
  if (B.one) try { const q = indexedDB.open('tostas', 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onerror = () => { }; q.onsuccess = () => { const d = q.result, r = d.transaction('f').objectStore('f').get('v'); r.onsuccess = () => { d.close(); const v = r.result || 0; if (v > U.v && v > (+ls('tostas.no') || 0) && !U.busy && window.name !== 'tostas:' + v) { window.name = 'tostas:' + v; ls('tostas.uv', v); location.reload(); } }; }; } catch (e) { }
  U.check = async () => { const c = new AbortController(), k = setTimeout(() => c.abort(), 12000); try { const r = await fetch(base + 'versija.json?t=' + Date.now(), { cache: 'no-store', signal: c.signal }); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { site: 1 }); const j = await r.json(); if (!(j.v > 0)) throw new Error('bloga versija'); U.info = j; U.next = j.v > U.v ? j.v : 0; return U.next; } finally { clearTimeout(k); } };
  const keep = (html, v) => new Promise((ok, no) => { const q = indexedDB.open('tostas', 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onerror = () => no(q.error); q.onsuccess = () => { const d = q.result, x = d.transaction('f', 'readwrite'); x.objectStore('f').put(html, 'html'); x.objectStore('f').put(v, 'v'); x.oncomplete = () => { d.close(); ls('tostas.ut', null); ls('tostas.no', null); ls('tostas.uv', v); String(v) === ls('tostas.uv') ? ok() : no(new Error('neišsaugota')); }; x.onabort = x.onerror = () => { d.close(); no(x.error); }; }; });
  // say(tekstas) rodo eigą; grąžina 'same' (jau naujausia), 'file' (naršyklė neleido išsaugoti – atsiųstas naujas failas) arba persikrauna
  U.run = async say => {
    if (U.busy) return 'busy'; U.busy = 1; try {
      say('Tikrinama…'); if (!await U.check()) return 'same'; const j = U.info; if (!B.one) { location.reload(); return 'load'; }
      const c = new AbortController(); let k; const wait = () => { clearTimeout(k); k = setTimeout(() => c.abort(), 25000); }; wait();
      const r = await fetch(base + 'Paskutinis-tostas.html?v=' + j.v, { cache: 'no-store', signal: c.signal }); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { site: 1 }); const rd = r.body.getReader(), dc = new TextDecoder(), P = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; wait(); P.push(dc.decode(value, { stream: true })); n += value.length; say(`Siunčiama ${Math.min(99, Math.floor(n / j.size * 100))} %`); } clearTimeout(k);
      const html = P.join('') + dc.decode(); if (n !== j.size || !html.slice(0, 2000).includes(`"v":${j.v},`) || !html.slice(-40).includes('</html>')) throw new Error('failas nepilnas');
      say('Paleidžiama…'); try { await keep(html, j.v); } catch (e) { console.warn(e); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'Paskutinis-tostas.html'; a.click(); return 'file'; } window.name = 'tostas:' + j.v; await new Promise(r => setTimeout(r, 900)); location.reload(); // window.name perkraunant išlieka, net jei naršyklė dar nespėjo užrašyti localStorage
      return 'load';
    } finally { U.busy = 0; }
  };
})();
