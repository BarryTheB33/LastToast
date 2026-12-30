#!/bin/bash
# Visų lygių išdėstymai lygiagrečiai. bash tools/all.sh [id…]
cd "$(dirname "$0")/.."; T=$(mktemp -d); IDS=${*:-ambasada sodas laivas mados kalnai muziejus kazino traukinys rusys dangus pilis observatorija}
printf '%s\n' $IDS | xargs -P4 -I{} env PART=$T/{}.part node tools/layout.cjs {}
node -e "
const fs=require('fs');globalThis.G={};if(fs.existsSync('js/layouts.js'))require('./js/layouts.js');const o=globalThis.G.LAYOUTS||{};for(const f of fs.readdirSync('$T'))Object.assign(o,JSON.parse(fs.readFileSync('$T/'+f)));
fs.writeFileSync('js/layouts.js','// Sugeneravo tools/layout.cjs\n(function (r) { const G = r.G = r.G || {}; G.LAYOUTS = {\n'+Object.entries(o).filter(e=>e[1]).map(([k,v])=>'  '+k+': '+JSON.stringify(v)).join(',\n')+'\n}; })(typeof window !== \'undefined\' ? window : globalThis);\n')"
