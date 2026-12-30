# Paskutinis tostas

Šnipo ir snaiperio žaidimas naršyklėje: vienas slepiasi tarp vakarėlio svečių ir vykdo slaptas misijas, kitas stebi pro langą ir turi vieną šūvį.

**Žaisti:** atsisiųskite [`leidimas/Paskutinis-tostas.html`](leidimas/Paskutinis-tostas.html) ir atidarykite naršyklėje. Vėliau užtenka meniu paspausti „Atnaujinti“.

## Šakos
- `DEV` – kuriama
- `TEST` – bandoma
- `MAIN` – išleista versija; iš jos `leidimas/` aplanko žaidimas atsinaujina

## Naujas leidimas
1. `js/data.js` pakeiskite `G.VER`.
2. `python3 tools/pakuoti.py <aplankas>` surenka žaidimą. Adresas, iš kurio jis atsinaujina, yra `tools/adresas.txt`.
3. `Paskutinis-tostas.html` ir `versija.json` (ji yra svetainės ZIP faile) įkelkite į `leidimas/`.

Paleisti iš kodo: `node server.mjs 8099`, tada `http://localhost:8099/`.
