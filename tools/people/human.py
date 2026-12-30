# Kūnas iš MakeHuman CC0 duomenų (base.obj, *.target, default.mhskel, default_weights.mhw). MakeHuman programos kodas nenaudojamas.
import os, json, functools, numpy as np
D = os.environ.get('MH', 'makehuman/data')
TD = D + '/targets/'

@functools.lru_cache(None)
def base():
    v, vt, F, FT, grp, G, g = [], [], [], [], [], {}, None
    for l in open(D + '/3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = G.setdefault(p[1], len(G))
        elif p[0] == 'f':
            q = [x.split('/') for x in p[1:]]; a = [int(x[0]) - 1 for x in q]; b = [int(x[1]) - 1 for x in q]
            if len(a) == 3: a.append(a[2]); b.append(b[2])
            F.append(a); FT.append(b); grp.append(g)
    return np.array(v), np.array(vt), np.array(F), np.array(FT), np.array(grp), G

@functools.lru_cache(None)
def target(name):
    p = TD + name + '.target'
    if not os.path.exists(p): raise SystemExit('nėra tikslo ' + name)
    I, X = [], []
    for l in open(p):
        if l[0] == '#' or not l.strip(): continue
        q = l.split(); I.append(int(q[0])); X.append([float(x) for x in q[1:4]])
    return np.array(I, int), np.array(X, float).reshape(-1, 3)

@functools.lru_cache(None)
def rig():
    s = json.load(open(D + '/rigs/default.mhskel')); w = json.load(open(D + '/rigs/default_weights.mhw'))['weights']; return s, w

SIDES = {'eyes', 'cheek', 'ears'}
def face(name):  # 'nose/scale-vert-incr' -> visi atitinkami failai
    d, n = name.split('/', 1); pre = {'eyes': 'eye-', 'cheek': 'cheek-', 'ears': 'ear-'}.get(d, d + '-')
    if d in SIDES: return [f'{d}/{s}-{pre}{n}' for s in 'lr']
    if d == 'x':
        p = 'expression/units/caucasian/'; return [p + n.replace('*', s) for s in ('left', 'right')] if '*' in n else [p + n]
    return [f'{d}/{pre}{n}']

def human(sex='female', age=30, muscle=.5, weight=.5, height=.5, prop=.7, race=None, mods=None):
    """grąžina viršūnes metrais (y aukštyn, z į priekį), pėdos ties y=0"""
    v = base()[0].copy()
    def add(n, k):
        if abs(k) > 1e-4: i, x = target(n); v[i] += x * k
    old = min(1, max(0, (age - 25) / 65)); A = {'young': 1 - old, 'old': old}
    tri = lambda x, u: {'min' + u: max(0, 1 - 2 * x), 'average' + u: 1 - abs(2 * x - 1), 'max' + u: max(0, 2 * x - 1)}
    M, W = tri(muscle, 'muscle'), tri(weight, 'weight')
    for an, ak in A.items():
        for r, rk in (race or {'caucasian': 1}).items(): add(f'macrodetails/{r}-{sex}-{an}', ak * rk)
        for mn, mk in M.items():
            for wn, wk in W.items():
                k = ak * mk * wk
                if k < 1e-4: continue
                add(f'macrodetails/universal-{sex}-{an}-{mn}-{wn}', k)
                add(f'macrodetails/height/{sex}-{an}-{mn}-{wn}-{"max" if height > .5 else "min"}height', k * abs(2 * height - 1))
                add(f'macrodetails/proportions/{sex}-{an}-{mn}-{wn}-{"ideal" if prop > .5 else "uncommon"}proportions', k * abs(2 * prop - 1))
    for n, k in (mods or {}).items():
        for t in face(n): add(t, k)
    v *= .1; body = np.unique(base()[2][base()[4] == base()[5]['body']]); v[:, 1] -= v[body, 1].min(); return v

def joint(v, name): return v[rig()[0]['joints'][name]].mean(0)
def head_of(v, b): return joint(v, rig()[0]['bones'][b]['head'])
def tail_of(v, b): return joint(v, rig()[0]['bones'][b]['tail'])
