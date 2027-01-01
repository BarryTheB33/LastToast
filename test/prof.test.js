// žaidėjo suvestinės skaičiavimas (js/stat.js, D.sum) su žinomu raundu
const assert = require('assert'); global.window = {}; window.G = {}; require('../js/stat.js'); const D = window.G.stat, spy = [], aim = [];
for (let t = 0; t <= 600; t += 10) { spy.push(t, 100 + t, 0, 0, 0); aim.push(t, 0, t >= 400 && t < 520 ? 100 + t : 900 + t, 0, 15, 0, 0); }
const r = (o = {}) => ({ d: 1, role: 'spy', ai: [0, 0], from: 0, cfg: { map: 2, need: 2 }, over: { win: 'sniper', how: 'shot', hit: 3, spy: 3, t: 60, m: [['bug', 1], ['swap', 0], ['film', 1]] }, log: [[10, 'film', 1], [41, 'swap', 0], [50, 'bug', 2]], ev: [[10, 'mission', { m: 'film' }], [50, 'mission', { m: 'bug' }], [41, 'fumble', {}]], marks: [[20, 5, 1], [45, 3, 1]], mins: [[8, 'film', 1.5, 1], [30, 'swap', 2, -1]], spy, aim, acts: [], ...o });
const P = D.sum({}, r()), B = P.by['spy|h'], k = B.k; const J = JSON.stringify;
assert.deepEqual([B.g, B.w, B.t, B.of, B.done, B.how.shot, B.first, B.walk], [1, undefined, 60, 3, 2, 1, 10, 6]);
assert.deepEqual([k.film.spot, k.film.seen, k.film.last, k.film.mt, k.film.doneT], [undefined, undefined, undefined, 1.5, 10], J(k.film)); // nepastebėtas
assert.deepEqual([k.swap.spot, k.swap.seen, k.swap.mark, k.swap.shot, k.swap.mx, k.swap.last], [1, 1, 1, undefined, 1, undefined], J(k.swap)); // žyma po 4 s, šūvis tik po 19 s
assert.deepEqual([k.bug.last, k.bug.shot, k.bug.seen, k.bug.q], [1, 1, 1, [0, 0, 1]], J(k.bug));
assert.deepEqual([B.mk.spy, B.mk.other, B.mk.spyT, P.maps[2].spy, P.run.spy], [1, 1, 45, [1, 0], [0, 0]]);
D.sum(P, r({ ai: [0, 3], over: { ...r().over, win: 'spy', how: 'innocent', hit: 7 }, acts: [100, 7, 4, 0, 0, 580, 7, 9, 0, 0, 599, 7, 1, 0, 0] })); const C = P.by['spy|3'];
assert.deepEqual([C.w, C.wrong, C.mk, C.k.bug.last, C.k.bug.spot, C.k.bug.markn, P.run.spy], [1, { 9: 1 }, undefined, undefined, undefined, undefined, [1, 1]], J(C));
const n = J(P).length; for (let i = 0; i < 500; i++) D.sum(P, r()); console.log('suvestinė gerai; dydis po 2 raundų', n, 'B, po 502', J(P).length, 'B');
