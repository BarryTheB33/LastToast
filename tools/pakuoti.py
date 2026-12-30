# Atsisiunčiamos versijos: python3 tools/pakuoti.py <aplankas>
#  tools/adresas.txt – svetainės aplankas, iš kurio žaidimas pats atsinaujina (be jo nebus mygtuko „Atnaujinti“)
#  1) vienas HTML failas (atidaromas dukart spustelėjus); 2) ZIP svetainei (itch.io ar kitur, tinka ir telefonams)
import base64, glob, json, os, re, sys, time, zipfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = sys.argv[1]; os.makedirs(out, exist_ok=True); rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
def js(t): return re.sub(r'</(?=script)', r'<\\/', re.sub(r'\n//# sourceMappingURL=.*', '', t), flags=re.I)
V = int(os.environ.get('VERSIJA') or time.time()); A = os.environ.get('ADRESAS') or (rd('tools/adresas.txt').strip() if os.path.exists(R + '/tools/adresas.txt') else ''); assert not A or re.match(r'https?://', A)
def bld(one): return '<script>window.BUILD={"v":%d,"url":%s,"one":%d}</script>' % (V, json.dumps(A if one else './'), one) if A else ''
html = rd('index.html'); a = '<script src="js/net.js"></script>'; assert html.count(a) == 1
web = html.replace(a, '<script src="vendor/peerjs.min.js"></script>\n' + a)
one = web.replace('<link rel="stylesheet" href="css/style.css">', '<style>' + rd('css/style.css') + '</style>')
imgs = {'img/' + os.path.basename(f): 'data:image/jpeg;base64,' + base64.b64encode(open(f, 'rb').read()).decode() for f in sorted(glob.glob(R + '/img/*.jpg'))}
first = '<script>window.IMG={' + ','.join(f'"{k}":"{v}"' for k, v in imgs.items()) + '}</script>\n'
n = len([f for f in os.listdir(R + '/js/people') if re.match(r'\d+\.js$', f)]); people = ''.join(f'<script type="text/plain" id="zm{i}">{js(rd(f"js/people/{i}.js"))}</script>\n' for i in range(n))
def inl(m):
    p = m.group(1); t = js(rd(p)); x = '\n<script>G.pack = i => { const e = document.getElementById("zm" + i); return e && e.textContent; };</script>' if p == 'js/data.js' else ''
    return '<script>' + t + '</script>' + x
one = re.sub(r'<script src="([^"]+)"></script>', inl, one); k = one.index('<script>\n// Jei kuris failas'); one = one[:k] + first + people + one[k:]
assert 'src="js/' not in one and 'img/ambasada.jpg)' not in one
h = '<meta charset="utf-8">\n'; assert web.count(h) == 1
if A: one = one.replace(h, h + bld(1) + '\n<script>' + rd('tools/paleidiklis.js') + '</script>\n', 1); web = web.replace(h, h + bld(0) + '\n')
f1 = os.path.join(out, 'Paskutinis-tostas.html'); open(f1, 'w', encoding='utf-8').write(one)
with zipfile.ZipFile(os.path.join(out, 'Paskutinis-tostas-draugui.zip'), 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z: z.write(f1, 'Paskutinis-tostas.html')
with zipfile.ZipFile(os.path.join(out, 'Paskutinis-tostas-svetainei.zip'), 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    z.writestr('index.html', web)
    if A: z.write(f1, 'Paskutinis-tostas.html'); z.writestr('versija.json', json.dumps({'v': V, 'name': re.search(r"G\.VER = '([^']+)'", rd('js/data.js')).group(1), 'size': os.path.getsize(f1)})); z.writestr('_headers', '/*\n  Access-Control-Allow-Origin: *\n')
    for d in ('css', 'img', 'js', 'vendor'):
        for r, _, F in os.walk(os.path.join(R, d)):
            for f in sorted(F): p = os.path.join(r, f); z.write(p, os.path.relpath(p, R))
for f in sorted(os.listdir(out)): print(f, round(os.path.getsize(os.path.join(out, f)) / 1e6, 1), 'MB')
