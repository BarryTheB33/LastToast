// Valdymas klaviatūra ir pele: atskiri klavišai šnipui ir snaiperiui, kiekvienam veiksmui po dvi vietas.
// Kodai: KeyboardEvent.code, Mouse0–Mouse4, WheelUp, WheelDown. Išsaugomi tik pakeisti veiksmai.
(function () {
  'use strict';
  const G = window.G, nine = (p, n) => Array.from({ length: 9 }, (_, i) => [p + (i + 1), n(i + 1), ['Digit' + (i + 1)]]);
  // [veiksmas, pavadinimas, numatyti klavišai, laikomas nuspaustas]
  const DEF = {
    spy: [['fwd', 'Eiti pirmyn', ['KeyW', 'ArrowUp'], 1], ['back', 'Eiti atgal', ['KeyS', 'ArrowDown'], 1], ['left', 'Eiti kairėn', ['KeyA', 'ArrowLeft'], 1], ['right', 'Eiti dešinėn', ['KeyD', 'ArrowRight'], 1],
      ['rotL', 'Sukti vaizdą kairėn', ['KeyQ'], 1], ['rotR', 'Sukti vaizdą dešinėn', ['KeyR'], 1], ['in', 'Priartinti', ['WheelUp', 'Equal']], ['out', 'Atitolinti', ['WheelDown', 'Minus']], ['stop', 'Sustabdyti laikrodžio žymeklį', ['Space']], ...nine('a', i => i + ' veiksmo mygtukas')],
    sniper: [['shoot', 'Šauti ir patvirtinti', ['Space', 'Mouse0']], ['mark', 'Žymėti svečią', ['KeyE', 'Mouse1']], ['scope', 'Taikiklis', ['Mouse2', 'KeyZ']], ['list', 'Misijų sąrašas', ['KeyM']], ['yes', 'Sutikti su kito snaiperio šūviu', ['KeyY']], ['no', 'Nesutikti arba atšaukti siūlymą', ['KeyN']], ['in', 'Priartinti', ['WheelUp', 'Equal']], ['out', 'Atitolinti', ['WheelDown', 'Minus']],
      ['prev', 'Svečias kairėje', ['ArrowLeft']], ['next', 'Svečias dešinėje', ['ArrowRight']], ['far', 'Tolimesnis svečias', ['ArrowUp']], ['near', 'Artimesnis svečias', ['ArrowDown']], ['left', 'Judėti kairėn', ['KeyA'], 1], ['right', 'Judėti dešinėn', ['KeyD'], 1], ...nine('t', i => i + ' misija sąraše')],
  };
  // provokatorius valdomas kaip šnipas, bet turi savo klavišus; spoteris ženklus rodo tam, į ką nutaikytas taškas
  DEF.prv = [...DEF.spy.slice(0, -9), ['swg', 'Pakeisti svečią', ['KeyC']], ...DEF.spy.slice(-9)];
  DEF.spy.splice(-9, 0, ['call', 'Iškviesti užstojimą', ['KeyC']]);
  DEF.spt = [['mark', 'Sekti svečią', ['KeyE', 'Mouse1']], ['s1', 'Ženklas: tikrai šnipas, vietai – „!“', ['Digit1']], ['s2', 'Ženklas: gal šnipas, vietai – „?“', ['Digit2']], ['s3', 'Ženklas: gal provokatorius', ['Digit3']], ['s4', 'Ženklas: tikrai provokatorius', ['Digit4']], ['chk', 'Patikrinti vietą', ['KeyC']], ['list', 'Misijų sąrašas', ['KeyM']], ['in', 'Priartinti', ['WheelUp', 'Equal']], ['out', 'Atitolinti', ['WheelDown', 'Minus']],
    ['prev', 'Svečias kairėje', ['ArrowLeft']], ['next', 'Svečias dešinėje', ['ArrowRight']], ['far', 'Tolimesnis svečias', ['ArrowUp']], ['near', 'Artimesnis svečias', ['ArrowDown']], ['left', 'Judėti kairėn', ['KeyA'], 1], ['right', 'Judėti dešinėn', ['KeyD'], 1]];
  const NAME = { Space: 'Tarpas', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Equal: '+', Minus: '−', Mouse0: 'Kairys pelės', Mouse1: 'Vidurinis pelės', Mouse2: 'Dešinys pelės', Mouse3: '4 pelės', Mouse4: '5 pelės', WheelUp: 'Ratukas ↑', WheelDown: 'Ratukas ↓', ShiftLeft: 'Shift', ShiftRight: 'Dešinys Shift', Backspace: 'Backspace', CapsLock: 'Caps Lock', PageUp: 'Page Up', PageDown: 'Page Down', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', IntlBackslash: '<', Backquote: '`', NumpadAdd: 'Skaičių +', NumpadSubtract: 'Skaičių −', NumpadMultiply: 'Skaičių *', NumpadDivide: 'Skaičių /', NumpadDecimal: 'Skaičių ,', NumpadEnter: 'Skaičių Enter' };
  const ALIAS = { NumpadAdd: 'Equal', NumpadSubtract: 'Minus' }; // kol nepriskirti niekam, veikia kaip + ir −
  const own = { spy: {}, sniper: {}, prv: {}, spt: {} }, row = (r, a) => DEF[r].find(q => q[0] === a), ok = (r, a, c) => !(c === 'Mouse0' && a !== 'shoot' || /^Wheel/.test(c) && row(r, a)[3]);
  let memo = {}; const get = (r, a) => own[r][a] || row(r, a)[2];
  try { const o = JSON.parse(localStorage.getItem('tostas.keys') || '{}'); if (o.spy && !o.prv) o.prv = o.spy; /* iki tol provokatorius žaidė šnipo klavišais */ for (const r in DEF) for (const [a] of DEF[r]) { const v = o[r] && o[r][a]; if (Array.isArray(v)) own[r][a] = [0, 1].map(i => typeof v[i] === 'string' && ok(r, a, v[i]) ? v[i] : ''); } } catch (e) { }
  const save = () => { memo = {}; try { localStorage.setItem('tostas.keys', JSON.stringify(own)); } catch (e) { } };
  const name = c => NAME[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Skaičių ');
  const find = (r, c) => { if (!c) return null; for (const [a] of DEF[r]) { const i = get(r, a).indexOf(c); if (i >= 0) return [a, i]; } return null; };
  // klavišų grupė tekstui: „W A S D“, „1–9“, „Ratukas“; antra vieta rodoma tik kai ją turi visi grupės veiksmai
  const join = L => L.join() === 'WheelUp,WheelDown' ? 'Ratukas' : L.join() === '1,2,3,4,5,6,7,8,9'.replace(/\d/g, 'Digit$&') ? '1–9' : L.map(c => c ? name(c) : '–').join(' ');
  const groups = (r, ids) => { const k = r + ids; return memo[k] = memo[k] || (() => { const L = ids.split(' ').map(a => get(r, a)), a = L.map(q => q[0] || q[1] || ''), o = [a.some(Boolean) ? join(a) : 'nepriskirta']; if (L.every(q => q[0] && q[1])) o.push(join(L.map(q => q[1]))); return o; })(); };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  G.keys = {
    DEF, get, name, esc, act: (r, c) => { const f = find(r, c) || ALIAS[c] && find(r, ALIAS[c]); return f ? f[0] : ''; }, hold: (r, a) => !!row(r, a)[3],
    txt: (r, ids) => groups(r, ids)[0], html: (r, ids) => groups(r, ids).map(t => `<kbd>${esc(t)}</kbd>`).join(' arba '), label: (r, a) => row(r, a)[1],
    changed: r => Object.keys(own[r]).length > 0, reset(r) { own[r] = {}; save(); },
    // priskiria klavišą; jei jis jau naudojamas, abu veiksmai apsikeičia klavišais. Grąžina klaidos tekstą arba kito veiksmo pavadinimą
    set(r, a, i, c) {
      if (c === 'Mouse0' && a !== 'shoot') return { bad: 'Kairysis pelės mygtukas skirtas žymoms, svečiams ir vaizdui' }; if (c && !ok(r, a, c)) return { bad: 'Šį veiksmą reikia laikyti nuspaustą, todėl ratukas netinka' }; if (/^(Control|Alt|Meta|OS)/.test(c)) return { bad: 'Ctrl, Alt ir Windows klavišai netinka: juos naudoja naršyklė' };
      const old = get(r, a)[i] || '', f = c && find(r, c), put = (b, j, v) => { const q = [...get(r, b)]; q[j] = v; own[r][b] = [q[0] || '', q[1] || '']; }; if (f && f[0] === a && f[1] === i) return {}; let o = {};
      if (f) { const v = old && ok(r, f[0], old) ? old : ''; put(f[0], f[1], v); if (f[0] !== a) o = { with: row(r, f[0])[1], got: v }; } put(a, i, c); save(); return o;
    },
  };
})();
