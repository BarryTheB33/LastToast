// Paleidiklis (pirmas vieno failo scenarijus): jei naršyklėje išsaugota naujesnė versija, vietoj šio failo turinio paleidžia ją
(function () {
  var V = window.BUILD.v, L; try { L = localStorage; var s = Math.max(+L.getItem('tostas.uv') || 0, +(/^tostas:(\d+)$/.exec(window.name) || [])[1] || 0), n = +L.getItem('tostas.ut') || 0; if (!(s > V)) return; if (n >= 3) { window.name = ''; L.setItem('tostas.no', s); L.removeItem('tostas.uv'); L.removeItem('tostas.ut'); return; } L.setItem('tostas.ut', n + 1); } catch (e) { return; }
  var bad = function () { setTimeout(function () { location.reload(); }, 500); }; // dar kartą; po trijų nesėkmių lieka šio failo versija
  document.write('<body style="background:#170711"><plaintext style="display:none">');
  addEventListener('DOMContentLoaded', function () { try { var q = indexedDB.open('tostas', 1); q.onupgradeneeded = function () { q.transaction.abort(); }; q.onerror = bad; q.onsuccess = function () { try { var d = q.result, g = d.transaction('f').objectStore('f').get('html'); g.onerror = bad; g.onsuccess = function () { d.close(); if (typeof g.result !== 'string') return bad(); document.open(); document.write(g.result); document.close(); }; } catch (e) { bad(); } }; } catch (e) { bad(); } });
})();
