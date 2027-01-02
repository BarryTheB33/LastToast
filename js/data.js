// Bendri duomenys: svečiai, misijos, žemėlapiai. Veikia ir naršyklėje, ir Node (testams).
(function (root) {
  const G = root.G = root.G || {};

  G.rng = function (seed) { // mulberry32
    let a = seed >>> 0;
    const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.state = v => { if (v !== undefined) a = v | 0; return a; }; // raundo perkėlimui į kitą kompiuterį
    f.range = (a, b) => a + f() * (b - a);
    f.int = n => Math.floor(f() * n);
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    f.shuffle = arr => { const r = arr.slice(); for (let i = r.length - 1; i > 0; i--) { const j = f.int(i + 1);[r[i], r[j]] = [r[j], r[i]]; } return r; };
    return f;
  };

  // Veiksmų kodai (siunčiami tinklu)
  G.ACT = { IDLE: 0, WALK: 1, TALK: 2, LAUGH: 3, SIP: 4, WATCH: 5, REACH: 6, INSPECT: 7, ORDER: 9, TRAY: 10, REFUSE: 11, BUG: 12, PRINT: 13, FILM: 14, FUMBLE: 15, FLIRT: 16, DEAD: 17, OFFER: 18, PAT: 19, SPEC: 20, PANIC: 21, WAVE: 22, LOUPE: 23, TAKE: 24, SWAP: 25, LIST: 26, WHISPER: 27, POCKET: 28, READ: 29, STEAL: 30, POISON: 31, GIVE: 32, CALL: 33, HAND: 34, GUN: 35, EAR: 36, NOD: 37, RADIO: 38, CUFF: 39, HAIL: 40, SIG: 41 }; G.SIG_T = 1.5; // SIG – režimo „Verus“ signalas savo snaiperiui: prisiliečia prie ausies (trukmė SIG_T)
  // Raundo finalas (sekundės po pabaigos). 1 – šnipas nušauna snaiperį: atsisuka, taikosi, šūvis, pabaiga; 2 – snaiperis sužino šnipą: šūvis, pabaiga
  G.FIN = { turn: 1, draw: 1.35, aim: 1.95, laser: 2.3, shot: 3.7, end: 5.6, shot2: 2.4, end2: 4.8 };
  // slaptų judesių trukmė sekundėmis; puikiai pataikius judesys greitesnis
  G.img = p => window.IMG && window.IMG[p] || p; // vieno failo versijoje paveikslėliai įdėti į patį failą
  G.FAST = .75; G.TAKE_DUR = { safe: 2.5, orchid: 2.4, sketch: 1.7, letter: 1.8, amber: 2.8, jackpot: 1.5, blind: 1.6, chalk: 2.6, aimed: 1.6, crest: 1.7, clock: 1.7, visa: 2.2, fishkey: 2.4, buoy: 1.9, seam: 1.9, topstar: 2.2, rib: 2.3, card: 2, suitcase: 2.3, sample: 2.2, tune: 1.5, visor: 2.1, lens: 2.2, cannon: 2 };
  // Minižaidimai. WORK: [visa judesio trukmė, nuo, iki] – kol šnipas dirba, judesys sukasi tarp „nuo“ ir „iki“, pavykus tęsiamas nuo „iki“
  G.WORK = { [G.ACT.FLIRT]: [1.7, .55, 1.15], [G.ACT.BUG]: [1.95, .5, 1.4], [G.ACT.PRINT]: [2.3, .78, 1.32], [G.ACT.SWAP]: [2.3, 1, 1.3], [G.ACT.LOUPE]: [2.5, .5, 1.95], [G.ACT.LIST]: [2.1, .34, .4], [G.ACT.FILM]: [1.6, .45, .8], [G.ACT.WAVE]: [1.7, .4, 1.25], [G.ACT.WHISPER]: [2.6, .55, 1.7], [G.ACT.STEAL]: [2, .42, .52], [G.ACT.POISON]: [1.8, .6, .95], [G.ACT.CALL]: [2.6, .95, 1.75], [G.ACT.HAND]: [2, .55, 1.05] };
  G.idol = c => ((c >> 1) + (c & 1) * 3) % 6; G.idolX = c => (c & 1 ? .45 : -.5) + ((c * 7) % 5 - 2) * .05; // lentynos statulėlės forma ir vieta: c = vieta * 2 + pusė
  G.WORK_TAKE = { safe: [.38, .44], orchid: [.44, .52], sketch: [.42, .5], letter: [.48, .58], amber: [.05, .1], jackpot: [.37, .44], blind: [.42, .5], chalk: [.6, .69], aimed: [.42, .5], crest: [.42, .5], clock: [.42, .5], visa: [.5, 1.1], fishkey: [.5, 1.1], buoy: [.5, 1.1], seam: [.5, 1.1], topstar: [.5, .9], rib: [.5, 1], card: [.5, 1], suitcase: [.5, 1.1], sample: [.5, 1.1], tune: [.4, 1], visor: [.5, .9], cannon: [.6, 1], lens: [.5, 1.1] };
  G.work = (act, sp) => act === G.ACT.TAKE ? [G.TAKE_DUR[sp], ...G.WORK_TAKE[sp]] : G.WORK[act];
  // Rolės. Šnipas ir snaiperis būtini, kitos įjungiamos kambario nustatymuose ir gali likti tuščios: antras snaiperis, provokatorius (padeda šnipui), spoteris (padeda snaiperiui)
  G.ROLES = ['spy', 'snp', 'sn2', 'prv', 'spt']; G.OPT = ['sn2', 'prv', 'spt']; G.rolesOn = c => ['spy', 'snp', ...(c && c.duo ? ['sn2'] : []), ...(c && c.prov ? ['prv'] : []), ...(c && c.spot ? ['spt'] : [])];
  // Vidutinis minižaidimo laikas sekundėmis (kompiuterio šnipui) ir riba žaidėjui
  G.VER = 'v0.5.1'; // rodoma meniu; keliant leidimą įrašomas jo numeris (čia ir G.NEWS viršuje)
  // Kas naujo: naujausia versija viršuje. add – pridėta, chg – pakeista, fix – pataisyta; kiekviename – temos [pavadinimas, eilutės].
  // Temų tvarka visur ta pati: Misijos, Naujos salių misijos, Raundas, Šnipas, Snaiperis, Svečiai, Salės, Mokymai, Kambariai ir nustatymai, Meniu, Easter eggai. Rodoma po atnaujinimo ir paspaudus versijos numerį
  G.NEWS = [
    {
      v: 'v0.5.1', add: [],
      chg: [
        ['Šnipas', ['Veiksmų mygtukai nebešokinėja: naujas veiksmas atsiranda eilės gale, o kiti lieka savo vietose.', 'Užstojimas kviečiamas apvaliu mygtuku viršuje dešinėje.']],
        ['Snaiperis', ['Spoteris dairosi kaip snaiperis: vaizdas sukasi judinant pelę, viduryje yra taškas, o rodyklės eina per apatinę svečių juostą.', 'Svečio, į kurį taikosi snaiperis ar spoteris, portretas apatinėje juostoje lieka pakeltas, net kai svečią kas nors užstoja.']],
      ], fix: [],
    },
    {
      v: 'v0.5',
      add: [
        ['Raundas', ['Po raundo rodoma taškų lentelė: kiek kas surinko kiekvienoje rolėje ir iš viso. Ją galima atversti ir per peržiūrą, mygtuku „Taškai“.', 'Raundo pradžioje dalis stovinčių svečių iškart eina kitur, o dalis iškart imasi statulėlių, knygų ar gėrimų.', 'Kambaryje gali žaisti iki penkių: be šnipo ir snaiperio, nustatymuose įjungiami antras snaiperis, spoteris ir provokatorius. Neužimtą papildomą rolę žaidžia kompiuteris arba ji lieka tuščia – pasirenkama kambaryje.', 'Raundo metu prisijungęs žmogus gali perimti kompiuterio rolę, o išėjusį papildomos rolės žaidėją pakeičia kompiuteris.']],
        ['Šnipas', ['<b>Pakviesti padavėją</b>: kol reikia svečių sąrašo, šnipas gali aukštai iškelti ranką, ir po kelių sekundžių padavėjas ateina su padėklu. Be šnipo, taip daro tik provokatorius.', 'Nauja rolė <b>Provokatorius</b>: padeda šnipui, vaidina jo misijas ir klaidina snaiperius.', 'Kai yra provokatorius, šnipas kartą per raundą gali „Apsimesti“: pasitaisyti rankogalį kaip jis.']],
        ['Snaiperis', ['Nauja rolė <b>Spoteris</b>: rodo snaiperiams svečius ir vietas, pats seka vieną svečią ir kartą patikrina vietą.', 'Du snaiperiai mato, kurį svečią kuris pažymėjo, o šūviui turi pritarti abu.']],
        ['Mokymai', ['Lange „Kaip žaisti“ yra „Svečiai“: kiekvieną svečią galima apžiūrėti iš arti ir iš visų pusių, pasirinkus salę.', '<b>Veiksmų peržiūra</b>: svečio apžiūroje mygtukas „Veiksmai“ parodo kiekvieną svečio, šnipo ir provokatoriaus judesį su tikrais daiktais, o šnipo misijas – ir pavykusias, ir nepavykusias.', 'Žaidžiant prieš kompiuterį galima rinktis ir provokatorių ar spoterį, o kitas papildomas roles, taip pat antrą snaiperį, vaidina kompiuteris.', 'Lange „Kaip žaisti“ galima išbandyti naujas roles: antrą snaiperį, spoterį ir provokatorių. Kitus žaidėjus vaidina kompiuteris.', 'Ten pat galima pasižiūrėti, kaip provokatorių ir spoterio ženklus mato snaiperis.']],
        ['Meniu', ['Naujas langas „Statistika“: pergalės, misijos, taiklumas ir kurie veiksmai jus išduoda. Galima žiūrėti atskirai šnipo ir snaiperio skaičius, prieš žmones ir prieš kompiuterį.']],
        ['Žaidimų duomenys', ['Kaupiama nuolatinė žaidėjo suvestinė: raundai, pergalės, misijos, minižaidimų trukmė ir kurių veiksmų snaiperis nepastebi. Ištrynus raundų įrašus ji lieka.']],
      ],
      chg: [
        ['Misijos', ['<b>Kas ryšininkas?</b> Pasikrapštyti ausį galima ne tik pokalbyje: prieikite prie kandidato bet kurioje salės vietoje, kad ir iš nugaros.']],
        ['Raundas', ['Kompiuteris papildomose rolėse treniravosi ir žaidžia gudriau: provokatorius vaidina ten, kur žiūri snaiperis, spoteris rodo tik tai, ką tikrai matė, du snaiperiai pasidalina salę, o netikras misijas atpažįsta iš to, kad niekas nepasikeitė.', 'Kompiuterio snaiperiui dabar irgi galioja bluras: už taikiklio jis mato tik tiek, kiek leidžia kambario nustatymas. Lygaus lygio priešininkai laimi maždaug po lygiai.', 'Visos išmoktos gudrybės veikia tik sunkiame lygyje. Vidutiniame ir ypač lengvame priešininkai lėtesni ir dažniau žioplai suklysta: užsižiopso, parodo ne tą svečią ar nepasisaugo. Labai retai apsižioplina ir sunkus. Komandos draugai padeda bent vidutiniškai.', 'Dviese šaudantys snaiperiai visada žiūri pro taikiklį.']],
        ['Šnipas', ['Nebėra mygtukų „Prieiti“: paspauskite pokalbį, barą ar kitą vietą, ir šnipas pats atsistos prie misijos žmogaus. Jei jau esate toje vietoje, bet ne greta, rodoma „Atsistoti šalia“.', 'Salės vietos žymimos mažomis ikonomis, pavadinimas pasirodo užvedus pelę.', 'Kompiuterio šnipas išmoko žaisti gudriau: žiūri, kur nukreiptas snaiperio taikiklis, renkasi saugesnes misijas ir taupo laiką. Sunkus dar laukia vaizdo trukdžių arba pats juos iškviečia.', 'Lengvas, vidutinis ir sunkus šnipai dabar aiškiai skiriasi.']],
        ['Snaiperis', ['Žiūrint pro taikiklį viskas aplink visiškai juoda.', 'Rodyklės eina per svečius portretų tvarka: nuo sekamo arba paskutinio taikyto.', 'Kompiuterio snaiperis mato tik tai, ką matytų žmogus: iš toli gali supainioti greta stovinčius svečius. Stebi vietas, kur dar galima atlikti misijas, ir prisimena, kas ten stovėjo.', 'Kompiuterio lygiai suderinti pagal daugiau nei 100 000 kompiuterio raundų: vienodo lygio šnipo ir snaiperio jėgos panašesnės.']],
        ['Svečiai', ['Svečiai atrodo natūraliau: rankos linksta vientisai, drabužiai klostosi ir matyti jų sluoksniai – marškiniai, liemenė, švarkas.', 'Visi daiktai tikrai suimami: pirštai ir nykštys apgniaužia taurę, statulėlę, telefoną, kaulą ar pistoletą ir nebelenda kiaurai. Knyga laikoma ant delnų, o apžiūrima statulėlė – ant ištiesto delno.', 'Lupos rėmelis daug plonesnis.', 'Apsiaustas ir frako skvernai einant lieka už kojų, geriant gėrimo paviršius lieka gulsčias.', 'Geriant taurės kraštas liečia lūpas, galva truputį atlošiama, o sulenkta alkūnė nebesudaro dantytos raukšlės.', 'Uniformų atlapų kraštai lygūs, suknelių nugaros kraštas lenktas, vėriniai eina aplink visą kaklą.', 'Pakreipus taurę gėrimas lieka gulsčias, o apelsinų kokteilis geriamas pro šiaudelį.', 'Apnuodytas svečias kiek pagulėjęs išnyksta ir dingsta iš snaiperio svečių juostos, todėl jo nebegalima supainioti su gyvu.']],
        ['Valdymas', ['Provokatorius ir spoteris turi savo klavišus, juos galima pakeisti nustatymuose.']],
        ['Meniu', ['Telefone užduoties lange „Pradėti“ visada matomas, tekstai vienodo dydžio, mygtukai telpa ekrane.', 'Per ilgas vardas taškų lentelėje pamažu išblunka, o ne laužo eilutę.', 'Pagrindinis meniu sutvarkytas: atskirai „Su draugais“ ir „Vienam“, „Sukurti kambarį“ ir „Rasti kambarį“ greta, pagalbiniai mygtukai vienoje eilėje, „Atnaujinti“ perpus žemesnis, versijos numeris – lentelės apačioje.', 'Langų antraštės be atskiro fono: slenkant žemyn jos pasislepia, slenkant aukštyn grįžta.']],
      ],
      fix: [
        ['Misijos', ['Nunuodytam svečiui nukritus prie baro ar salės daikto, telefono ir salės misijas vis tiek galima atlikti.']],
        ['Raundas', ['Misijos svečias raundo pradžioje nebenueina iš pokalbio, kai prie jo jau ateina šnipas.']],
        ['Svečiai', ['Iš toli ant raštuotų drabužių nebemirga spalvoti taškeliai.']],
        ['Mokymai', ['Laisvame vaikščiojime, vykstant vaizdo trukdžiui, sąrašo mygtukai visada sureaguoja į paspaudimą.', 'Laisvame vaikščiojime pilies patranka tikrai iššauna.', 'Pamoka „Užstojimo iškvietimas“ nebesako „Iškviesta“, kai ranka dar užimta.', 'Mažame telefone veiksmų mygtukai nebeuždengia mygtuko „Baigti“.']],
        ['Kambariai ir nustatymai', ['Kai žaidžia du snaiperiai, „Kitas raundas“ nebegrąžina į kambarį.', 'Kompiuterio šnipo ir snaiperio taškai skaičiuojami atskirai, o išėjus žaidėjui išlieka pasirinktas kompiuterio lygis.', 'Keičiant klavišą prasidėjęs raundas nebenutraukiamas valdymo langu.', 'Ctrl ir kiti naršyklės klavišų deriniai vėl veikia.', 'Laikant „+“ ar „−“ vaizdas vėl artinamas tolygiai.', 'Pakeitus klavišus per pauzę, mygtukuose iškart rodomi nauji.']],
        ['Žaidimų duomenys', ['Naršyklei pritrūkus vietos, nauji raundai toliau išsaugomi: ištrinami seniausi.', 'Pasikeitus rolėms raundo viduryje, išsaugomi visi raundo įvykiai.']],
      ],
    },
    {
      v: 'v0.4',
      add: [['Šnipas', ['Kviesdamas užstojimą šnipas pakelia laikrodį prie burnos ir į jį kalba: snaiperis tai gali pastebėti.']], ['Mokymai', ['Lange „Kaip žaisti“ matyti, kurias misijas jau išbandėte šnipu ir kurias peržiūrėjote snaiperio akimis. Tas pats rodoma ir misijų sąraše, kai mokymuose pereinate iš vienos misijos į kitą.', 'Naujos ir pakeistos misijos pažymėtos ženklais „Nauja“ ir „Atnaujinta“, kol jas išbandote abiem pusėmis.', 'Misijas galima filtruoti: visos, nebandytos arba naujos.', 'Nauja pamoka „Laikrodis prie lango“: kaip laimėti laiko ir kaip tai atrodo snaiperiui.', '„Kas ryšininkas?“ ir „Laikrodis prie lango“ rodomi pradžioje, atskirai nuo misijų.', 'Nauja pamoka „Užstojimo iškvietimas“, šnipui ir snaiperio akimis.', 'Laisvame vaikščiojime galima paleisti visus salės vaizdo trukdžius. Pažymėta, kurie yra tik toje salėje, o kurie bendri.', 'Iš misijos bandymo grįžus į „Kaip žaisti“, langas lieka ten, kur buvote nuslinkę.']], ['Kambariai ir nustatymai', ['Nustatymuose atsirado „Valdymas“: visus klavišus, pelės mygtukus ir ratuką galima keisti, atskirai šnipui ir snaiperiui. Kiekvienam veiksmui galima priskirti du klavišus.']]], chg: [],
      fix: [['Svečiai', ['Žiūrint į laikrodį delnas atsuktas žemyn, o ant riešo matosi pats laikrodis. Jei toje rankoje taurė, ji pirma perimama į kitą ranką.']], ['Salės', ['Greta esantys pokalbių kilimai nebeužlipa vienas ant kito.']], ['Mokymai', ['Lange „Kaip žaisti“ aprašyti dabartiniai mini žaidimai, o ne senoji rodyklė.', 'Patikslinti misijų aprašymai: slaptažodis, statulėlės sukeitimas, mikrofilmas, simpatija, slaptas skambutis, sugadintas automatas ir žvaigždžių laikrodis.']]],
    },
    {
      v: 'v0.3',
      add: [
        ['Misijos', ['<b>Pinigų kuokštas</b>: atsistokite greta ryšininko prie lentynos, paveikslo ar baro ir slapta paduokite pinigus.', '<b>Kas ryšininkas?</b> Tai pasiruošimas slaptažodžiui ir pinigams, atskira misija nesiskaito. Ryšininkas yra vienas iš trijų kandidatų: pokalbyje pasikrapštykite ausį ir žiūrėkite, kas linktelės. Išaiškintas pažymimas žaliai.']],
        ['Naujos salių misijos', ['<b>Ambasados salė</b>: suklastota viza.', '<b>Žiemos sodas</b>: raktas tvenkinyje.', '<b>Garlaivis „Aušrinė“</b>: gelbėjimosi ratas.', '<b>Mados namai „Siluetas“</b>: įsiūta žinutė.', '<b>Kalnų viešbutis „Viršūnė“</b>: eglutės žvaigždė.', '<b>Gamtos muziejus</b>: dinozauro šonkaulis.', '<b>Kazino „Kauliukas“</b>: pažymėta korta.', '<b>Naktinis ekspresas</b>: svetimas lagaminas.', '<b>Vyno rūsys</b>: vyno mėginys.', '<b>Dangoraižio terasa</b>: slapta melodija.', '<b>Pilies menė</b>: raštelis šarvuose ir patrankos salvė. Uždegus dagtį, patranka po 5 sekundžių iššauna, o tai mato ir girdi abu žaidėjai.', '<b>Observatorija</b>: teleskopo lęšis.', 'Tais pačiais salių daiktais naudojasi ir svečiai.']],
        ['Raundo pabaiga', ['Laimėjęs šnipas atsisuka į langą, išsitraukia pistoletą su duslintuvu ir nušauna snaiperį.', 'Pasibaigus laikui snaiperis sužino, kas šnipas, ir nušauna jį.']],
        ['Mokymai', ['Misiją galima pakeisti iš sąrašo „Kita misija“, neišeinant iš žaidimo.']],
        ['Žaidimų duomenys', ['Baigti raundai kaupiami jūsų įrenginyje. Pagal juos bus tobulinami kompiuterio žaidėjai.', 'Nustatymuose raundus galima eksportuoti į failą ir pasirinkti, kiek daugiausia vietos jie užims. Viršijus ribą trinami seniausi.']],
        ['Easter eggai', ['Paslėpta daugiau nei 160 easter eggų iš filmų, žaidimų ir knygų. Jie reti: kartais raunde nebus nė vieno, kartais pasitaikys keli.', 'Meniu yra jų albumas. Neatrasti lieka juodi, o pamatyti raunde atsirakina su paveikslėliu, pavadinimu ir aprašymu.', 'Meniu veikia keli slapti kodai. Kokie, nesakysime.']],
      ],
      chg: [
        ['Misijos', ['<b>Apnuodytas gėrimas</b>: taikinys parenkamas raundo pradžioje, šnipas jį mato prieš raundą ir salėje.', '<b>Mikrofilmas</b>: slepiamas puslapiuose iškirptoje skylėje. Ji matoma tik atvertus tinkamą puslapį, taip pat ir snaiperiui.']],
        ['Snaiperis', ['Šnipui laimėjus laiko, prie laikmačio parodoma, kiek sekundžių pridėta. Į laikrodį prie lango žiūri ir kiti svečiai, bet laikas nuo to nepailgėja.']],
        ['Salės', ['Sugedus šviesoms, mirksi pačios salės lempos: patamsėja tik kambarys, ne visas vaizdas.', 'Ambasados vėliava nebe ta pati. Šlovė Arstotzkai!']],
        ['Mokymai', ['Žiūrėdami snaiperio akimis kamerą valdote patys. Šnipas pradžioje sumirksi raudonai.']],
        ['Kambariai ir nustatymai', ['Kambarių paieškoje galima pažymėti kelias sales ir kelis variantus, o svečių, misijų, laiko, misijų rodymo ir snaiperio bluro ribos nustatomos slankikliais.', 'Slankikliu pasirenkama, kada snaiperiui parodomos atliktos misijos: iškart, po 5–60 sekundžių arba niekada.', 'Galimos misijos pasirenkamos atskirame lange.']],
        ['Meniu', ['Grįžimo mygtukas visuose languose vienodas: viršuje kairėje, matomas ir slenkant žemyn.', 'Dienos iššūkis pirma parodo sąlygas, iš jų galima grįžti nepanaudojus dienos bandymo.']],
      ],
      fix: [
        ['Judėjimas', ['Svečiai ir šnipas nebeeina kiaurai stalų ir kitų daiktų, nebeužstringa į juos atsitrenkę ir apeina stovinčius žmones.', 'Padavėjas nebeatsistoja kitame svečyje.', 'Dirbantis prie salės daikto nebešokinėja į šoną.']],
        ['Vaizdas', ['Žmonės ir suliejimo pakraštys nebesidvejina.']],
      ],
    },
    {
      v: 'v0.2',
      add: [
        ['Misijos', ['<b>Lentynos statulėlė</b>: suraskite ją lentynoje ir įsidėkite į kišenę.', '<b>Apnuodytas gėrimas</b>: įlašinkite nuodų ir paduokite taurę svečiui. Po 5 sekundžių jis susmunka.', '<b>Slaptas skambutis</b>: telefonu ant baro surinkite numerį iš suglamžyto lapelio.']],
        ['Šnipas', ['Prieš raundą parodomi slaptažodžio ženklai, klastotės statulėlė ir sutartas laikrodžio laikas, kad juos įsimintumėte.', 'Paspaudus ant pilno pokalbio, vienas svečias užleidžia jums vietą.', 'Misijos žmogus neišeina iš pokalbio, kol stovite kartu ir misija nebaigta.', 'Mini žaidimo langą galima nustumti į šoną.']],
        ['Svečiai', ['Svečiai varto knygas. Tik šnipo knygoje matosi mikrofilmas.']],
        ['Salės', ['Naujas trukdis visose salėse: mirguliuoja šviesos, ir snaiperis kelias sekundes nieko nemato.']],
        ['Mokymai', ['Laisvas pasivaikščiojimas lange „Kaip žaisti“: be laiko, misijas kartokite kiek norite, o žiūrėdami snaiperiu patys parenkate, ką darys šnipas.', 'Mokymai iš snaiperio pusės: kompiuteris atlieka užduotį, o jūs žiūrite, kaip ji atrodo.', 'Mokymų langą galima suskleisti.']],
        ['Kambariai ir nustatymai', ['Galima pažymėti, kurios misijos gali pasitaikyti.']],
        ['Meniu', ['Šis pakeitimų sąrašas.']],
      ],
      chg: [
        ['Misijos', ['Misijos trumpesnės: nesuklydus ir skubant užtenka iki 2 sekundžių.', '<b>Sugadintas automatas</b>: tinka bet kuris iš dviejų automatų, jų ženklai sukasi, o šnipui sustoja trys septynetai.', '<b>Sudegintas laiškas</b>: ištraukiamas iš galinės kišenės, ugnis nebeblyksteli.', '<b>Gintaro vagystė, pažymėta statinė ir slaptas eskizas</b>: vitrina ir ženklas mažesni, eskizai vienos spalvos.']],
        ['Raundas', ['Paskutinės 10 sekundžių žalios, jei artėja jūsų pergalė, ir raudonos, jei pralaimėjimas.']],
        ['Šnipas', ['Jei misijai trukdo gėrimas, šnipas perima jį į kitą ranką.']],
        ['Snaiperis', ['Šūvis patvirtinamas antru tarpo paspaudimu. Nepatvirtintas per 5 sekundes atšaukiamas.', 'Paspaudus ant svečio, taikiklis jį seka, kol nepajudinama pelė.', 'Įtariamas svečias apvedamas ryškiai geltonu kontūru, kuris prigęsta, kai į jį taikote ar jį sekate.']],
        ['Salės', ['Statulėlių stalai kas raundą stovi kitur ir kartais pasukti šonu.', 'Atsitiktinės salės nesikartoja, kol nesužaistos visos 12.']],
      ],
      fix: [
        ['Šnipas', ['Padavėjas nebeprieina, kol šnipas žaidžia mini žaidimą, todėl jo neišduoda.', 'Žema taurė rankoje geriau matoma.']],
        ['Salės', ['Pilies šarvai stovi prie sienos abipus herbo.']],
        ['Mokymai', ['Mokymų langas nebeuždengia šnipo.']],
        ['Meniu', ['Aiškesnis pranešimas, kai nepavyksta atnaujinti.']],
      ],
    },
    {
      v: 'v0.1',
      add: [
        ['Pirmoji versija', ['12 salių ir 20 misijų.', 'Žaidimas su draugais per internetą, kambarių sąrašas ir pokalbis.', 'Rolės rotuojamos ratu, kai žaidžia trys.', 'Mygtukas „Atnaujinti“.']],
      ], chg: [], fix: [],
    },
  ];
  // Naujos (n) ir pakeistos (u) misijos: [leidimo eilės numeris, rūšis]. Lange „Kaip žaisti“ jos pažymėtos, kol išbandomos abiem pusėmis.
  // Keliant leidimą, kuriame misija pridėta arba pakeista, jai įrašomas naujas (didesnis už visus esamus) numeris
  G.MREV = { film: [3, 'u'], poison: [3, 'u'] }; for (const k of ['ident', 'hand', 'visa', 'fishkey', 'buoy', 'seam', 'topstar', 'rib', 'card', 'suitcase', 'sample', 'tune', 'visor', 'cannon', 'lens']) G.MREV[k] = [3, 'n']; G.MREV.watch = G.MREV.call = [4, 'n']; G.MREV.list = [5, 'u'];
  G.MINI_T = { bug: 2.2, pass: 3, swap: 2.6, inspect: 2.8, filmget: 2.8, filmput: 2, flirt: 2.3, list: 2.3, print: 4.2, spec: 2.8, steal: 2, poison: 2.4, phone: 2.6, hand: 2.2 }; G.MINI_MAX = 7;
  // Judantys užstojimai: k – kas praslenka, d – kiek sekundžių, n – pranešimas žaidėjams
  // šviesų gedimas: kiek tamsu (0–1) s sekundžių nuo gedimo pradžios, partijos laikas t. Tą patį skaičiuoja vaizdas, šnipo juosta ir kompiuterio žaidėjai
  G.lampDark = (s, t) => { const f = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; return f(.1, .3, s) * f(5.4, 5.2, s) * f(.2, .42, .5 + .5 * Math.sin(t * 6 + .9 * Math.sin(t * 2.7))); };
  G.PASS_WARN = 3.5; G.PASS_TAIL = 3.5; /* atkeliavimas ir nukeliavimas */ G.passCover = k => ({ flag: [.05, 1], silk: [.05, 1], train: [.15, .85], smoke: [.2, .8], steam: [.2, .8], lamps: [.06, .94] })[k] || [.25, .75]; /* praskridimo dalis, kai daiktas tikrai dengia langą (išmatuota) */ G.PASS_ALT = { crate: 1, platform: 1 }; { const LAMPS = { k: 'lamps', d: 5.4, n: 'Mirguliuoja šviesos' }; G.PASS = {
    ambasada: [{ k: 'flag', d: 5, n: 'Vėjas išskleidžia vėliavą' }, { k: 'pigeons', d: 7.4, n: 'Praskrenda balandžiai' }, { k: 'balloons', d: 7.4, n: 'Atskrenda šventiniai balionai' }, LAMPS],
    sodas: [{ k: 'butterflies', d: 7.4, n: 'Pakyla drugelių spiečius' }, { k: 'parrots', d: 7.4, n: 'Praskrenda papūgos' }, { k: 'petals', d: 7.4, n: 'Vėjas neša žiedlapius' }, LAMPS],
    laivas: [{ k: 'gulls', d: 7.4, n: 'Praskrenda žuvėdros' }, { k: 'steam', d: 7.4, n: 'Garlaivis paleidžia garą' }, { k: 'sail', d: 6.8, n: 'Praplaukia burlaivis' }, LAMPS],
    mados: [{ k: 'bus', d: 6.8, n: 'Pravažiuoja autobusas' }, { k: 'pigeons', d: 7.4, n: 'Praskrenda balandžiai' }, { k: 'silk', d: 5, n: 'Vėjas išskleidžia šilko audinius' }, LAMPS],
    kalnai: [{ k: 'gondola', d: 6.8, n: 'Pravažiuoja keltuvas' }, { k: 'crows', d: 7.4, n: 'Praskrenda varnos' }, { k: 'snow', d: 7.4, n: 'Užeina sniego gūsis' }, LAMPS],
    muziejus: [{ k: 'crate', d: 7, n: 'Keliama eksponato dėžė' }, { k: 'pigeons', d: 7.4, n: 'Praskrenda balandžiai' }, { k: 'tour', d: 6.8, n: 'Pravažiuoja ekskursijos autobusas' }, LAMPS],
    kazino: [{ k: 'blimp', d: 7, n: 'Praplaukia reklaminis balionas' }, { k: 'pigeons', d: 7.4, n: 'Praskrenda balandžiai' }, { k: 'cards', d: 7.4, n: 'Kazino iškaba išberia kortas' }, LAMPS],
    traukinys: [{ k: 'train', d: 6.6, n: 'Pralekia kitas traukinys' }, { k: 'crows', d: 7.4, n: 'Praskrenda varnos' }, { k: 'smoke', d: 7.4, n: 'Garvežys paleidžia dūmus' }, LAMPS],
    rusys: [{ k: 'truck', d: 6.8, n: 'Pravažiuoja statinių sunkvežimis' }, { k: 'sparrows', d: 7.4, n: 'Praskrenda žvirbliai' }, { k: 'leaves', d: 7.4, n: 'Vėjas neša vynuogių lapus' }, LAMPS],
    dangus: [{ k: 'pigeons', d: 7.4, n: 'Praskrenda paukščių būrys' }, { k: 'platform', d: 7, n: 'Pro langą slenka langų valytojai' }, { k: 'cloud', d: 7.4, n: 'Praslenka žemas debesis' }, LAMPS],
    pilis: [{ k: 'crows', d: 7.4, n: 'Praskrenda varnų pulkas' }, { k: 'fog', d: 7.4, n: 'Užslenka rūkas' }, { k: 'leaves', d: 7.4, n: 'Vėjas neša rudeninius lapus' }, LAMPS],
    observatorija: [{ k: 'cloud', d: 7.4, n: 'Praslenka debesis' }, { k: 'owl', d: 6, n: 'Praskrenda pelėda' }, { k: 'snow', d: 7.4, n: 'Užeina sniego gūsis' }, LAMPS],
  }; }
  // Bendras trukdis pasitaiko keliose salėse, kiti – tik vienoje
  { const n = {}; for (const m in G.PASS) for (const p of G.PASS[m]) n[p.k] = (n[p.k] || 0) + 1; for (const m in G.PASS) for (const p of G.PASS[m]) p.all = n[p.k] > 1; }
  // Ką stebėtojas gali liepti savo svečiui: t – kur svečias eina, n – mygtuko tekstas; po kiekvieno veiksmo – pauzė
  G.CREW_WAIT = 15; G.ORDERS = { conv: { t: ['conv'], n: 'Kalbėtis' }, bar: { t: ['bar'], n: 'Atsigerti' }, statue: { t: ['statue'], n: 'Imti statulėlę' }, shelf: { t: ['shelf'], n: 'Prie knygų' }, look: { t: ['painting', 'window', 'prop'], n: 'Apžiūrėti salės daiktą' } };
  // Ką laiko dešinėje rankoje: 0 nieko, 1..9 knyga (lentynos nr.), 20+ statulėlės forma
  G.HOLD_BOOK = 1; G.HOLD_STATUE = 20;

  // Išvaizda: s – oda, h – plaukai, c1/c2/c3 – drabužių spalvos
  G.GUESTS = [
    { n: 'Generolas', f: 0, s: '#d9a27c', h: '#6b6259', hair: 'short', hat: 'cap', stache: 1, medals: 1, epaul: 1, c1: '#4d5a3c', c2: '#d8c27a', c3: '#39422d', b: 1.12, H: 1.02 },
    { n: 'Operos diva', f: 1, s: '#7a4a33', h: '#1d1412', hair: 'updo', feather: '#e8b64c', neck: 1, c1: '#9c1838', c2: '#e8b64c', c3: '#6d0f27', b: 1.28, H: 1.0, dress: 'gown' },
    { n: 'Aviatorė', f: 1, s: '#eab896', h: '#7a4322', hair: 'bob', goggles: 1, scarf: '#f1ead8', c1: '#7b4a2a', c2: '#cbb38a', c3: '#b59a6e', b: .94, H: .99, trousers: 1 },
    { n: 'Bankininkas', f: 0, s: '#efc0a4', h: '#3a2c25', hair: 'short', hat: 'top', stache: 1, monocle: 1, c1: '#2b2d38', c2: '#f3efe6', c3: '#232530', tie: '#a8322a', b: 1.34, H: .97, pin: 1 },
    { n: 'Daktarė', f: 1, s: '#c98d66', h: '#17120f', hair: 'bun', glasses: 1, c1: '#e9ecea', c2: '#1f7a78', c3: '#1f7a78', b: .96, H: 1.0, dress: 'mid' },
    { n: 'Poetas', f: 0, s: '#f0c7a8', h: '#a5562a', hair: 'long', hat: 'beret', hatc: '#5b2a63', scarf: '#d3893b', c1: '#6d4a86', c2: '#e6dcc6', c3: '#40354d', b: .88, H: 1.03 },
    { n: 'Baronienė', f: 1, s: '#f3cfb6', h: '#e4e2df', hair: 'updo', neck: 1, fan: 1, c1: '#55386f', c2: '#cfc6dd', c3: '#432b59', b: 1.12, H: .93, dress: 'gown' },
    { n: 'Boksininkas', f: 0, s: '#8a5a3c', h: '#1b1411', hair: 'bald', c1: '#c08a2b', c2: '#f3efe6', c3: '#8a611b', tie: '#20242c', b: 1.36, H: 1.07 },
    { n: 'Šokėja', f: 1, s: '#f2c9ab', h: '#161214', hair: 'bob', band: '#e7c86a', c1: '#dba93a', c2: '#fff0c0', c3: '#b98522', b: .86, H: .98, dress: 'short', neck: 1 },
    { n: 'Profesorius', f: 0, s: '#e2ab88', h: '#b9b2a8', hair: 'fringe', beard: 'long', glasses: 1, c1: '#80684a', c2: '#d9d0b8', c3: '#594932', tie: '#3f6b4a', b: 1.02, H: .98 },
    { n: 'Kapitonas', f: 0, s: '#cf9068', h: '#efeeea', hair: 'short', hat: 'captain', beard: 'full', gold: 1, c1: '#1d2f55', c2: '#f3efe6', c3: '#16233f', b: 1.16, H: 1.0 },
    { n: 'Žurnalistė', f: 1, s: '#f6d3bd', h: '#b8431f', hair: 'wavy', hat: 'fedora', hatc: '#8d7350', c1: '#b79b6c', c2: '#7a2b2b', c3: '#a3885a', b: .93, H: 1.0, dress: 'mid', belt: 1 },
    { n: 'Dirigentas', f: 0, s: '#f0c8ae', h: '#f4f2ee', hair: 'wild', c1: '#f0ede4', c2: '#ffffff', c3: '#23232a', bow: '#23232a', tails: 1, b: .92, H: 1.02 },
    { n: 'Iliuzionistė', f: 1, s: '#a8714c', h: '#241a2b', hair: 'pixie', c1: '#20202a', c2: '#f3efe6', c3: '#1a1a22', bow: '#b3202f', cape: '#b3202f', trousers: 1, b: .94, H: 1.01 },
    { n: 'Šachmatininkas', f: 0, s: '#5f3b29', h: '#120e0c', hair: 'afro', glasses: 1, c1: '#3d7f86', c2: '#f3efe6', c3: '#22313a', tie: '#e0b64a', b: .84, H: 1.09 },
    { n: 'Fabrikantė', f: 1, s: '#d7a07a', h: '#3b2418', hair: 'bob', hat: 'cloche', hatc: '#2f7d55', c1: '#2f7d55', c2: '#e6d9b8', c3: '#245f41', b: 1.08, H: .97, dress: 'mid', neck: 1 },
    { n: 'Detektyvas', f: 0, s: '#e8b795', h: '#4a3222', hair: 'short', hat: 'fedora', hatc: '#5a5e66', c1: '#6b7078', c2: '#e6e2d8', c3: '#4a4e55', tie: '#7a2b2b', b: 1.0, H: 1.01, stubble: 1 },
    { n: 'Gėlininkė', f: 1, s: '#f4cdb4', h: '#dba75a', hair: 'wavy', flower: '#e4557a', c1: '#e58aa0', c2: '#fbe9ea', c3: '#c96b84', b: 1.0, H: .95, dress: 'mid' },
    { n: 'Jūreivis', f: 0, s: '#edbb97', h: '#c08a45', hair: 'short', c1: '#e9edf2', c2: '#27508a', c3: '#e9edf2', scarf: '#27508a', b: 1.1, H: 1.03 },
    { n: 'Teisėja', f: 1, s: '#6a4230', h: '#5a5560', hair: 'updo', glasses: 1, c1: '#26262e', c2: '#d9b25f', c3: '#8a1f2d', b: 1.18, H: 1.01, dress: 'gown' },
    { n: 'Dailininkas', f: 0, s: '#d79f79', h: '#2b1a12', hair: 'long', stache: 1, scarf: '#e4c23c', c1: '#3b67a6', c2: '#f3efe6', c3: '#6a5a46', b: 1.0, H: .97 },
    { n: 'Lakūnas', f: 0, s: '#a56f4b', h: '#1c1410', hair: 'slick', goggles: 1, scarf: '#f3efe6', c1: '#5b3a22', c2: '#d9cdb0', c3: '#39404a', b: 1.06, H: 1.05 },
    { n: 'Smuikininkė', f: 1, s: '#f6d6c2', h: '#8f2f1b', hair: 'long', c1: '#1d6b6f', c2: '#e8dcc0', c3: '#134c50', b: .86, H: 1.03, dress: 'gown' },
    { n: 'Kepėjas', f: 0, s: '#f1c3a5', h: '#c9763a', hair: 'fringe', stache: 1, c1: '#d8d2c4', c2: '#a8322a', c3: '#5b6472', tie: '#a8322a', b: 1.4, H: .94 },
    { n: 'Tenisininkė', f: 1, s: '#c88a60', h: '#2a1a12', hair: 'pixie', band: '#f4f1ea', c1: '#f2f2ee', c2: '#3a8f6a', c3: '#dfe5de', b: .92, H: 1.04, dress: 'short' },
    { n: 'Antikvaras', f: 0, s: '#ddae8c', h: '#8f8a80', hair: 'bald', beard: 'full', monocle: 1, c1: '#7a3b4a', c2: '#efe6d0', c3: '#3c2a33', bow: '#d9b25f', b: 1.1, H: .95 },
  ];
  G.AMBASSADOR = { n: 'Ambasadorius', f: 0, s: '#c78c66', h: '#8d8a86', hair: 'short', stache: 1, sash: '#c8202e', medals: 1, c1: '#17171d', c2: '#ffffff', c3: '#17171d', bow: '#ffffff', b: 1.08, H: 1.02 };
  G.WAITER = { n: 'Padavėjas', f: 0, s: '#ecc0a2', h: '#2a1c14', hair: 'slick', c1: '#f4f1ea', c2: '#f4f1ea', c3: '#17171d', bow: '#17171d', vest: '#17171d', b: .92, H: .99 };
  G.BARTENDER = { n: 'Barmenas', f: 0, s: '#b97f58', h: '#17110d', hair: 'slick', stache: 1, c1: '#f4f1ea', c2: '#f4f1ea', c3: '#17171d', bow: '#8a1f2d', vest: '#8a1f2d', b: 1.08, H: 1.0 };
  G.PIANIST = { n: 'Pianistė', f: 1, s: '#8c5a3f', h: '#1a1210', hair: 'bun', c1: '#1f5f6e', c2: '#d9b45a', c3: '#17474f', b: .95, H: .98, dress: 'gown', neck: 1 };

  G.MISSIONS = {
    bug: { n: 'Pasiklausymo blakė', d: 'Atsistokite šalia ambasadoriaus, patapšnokite jam per nugarą ir prisekite blakę.', tell: 'Svečias patapšnoja ambasadoriui per nugarą, ant jos lieka gelsva blakė.' },
    pass: { n: 'Slaptažodis', d: 'Išsiaiškinę, kas ryšininkas, atsistokite šalia ir pašnibždėkite jam į ausį slaptažodį: tris ženklus.', tell: 'Svečias pasilenkia greta stovinčiam prie ausies ir prisidengia burną ranka.' },
    swap: { n: 'Statulėlės sukeitimas', d: 'Paimkite statulėlę, paslėpkite ją užantyje ir vietoj jos padėkite raundo pradžioje parodytą klastotę.', tell: 'Svečias iš užančio išsitraukia kitą statulėlę. Ant stalo lieka kitokia forma.' },
    inspect: { n: 'Statulėlių apžiūra', d: 'Atidžiai apžiūrėkite vieną statulėlę pro lupą.', tell: 'Svečias apžiūri statulėlę pro lupą. Kiti svečiai lupos neturi.' },
    film: { n: 'Mikrofilmas', d: 'Raskite mikrofilmą knygoje iškirptoje skylėje, įsidėkite jį į kišenę ir paslėpkite kitos lentynos knygoje.', tell: 'Knygas varto ir kiti svečiai, bet tik šnipo knygoje matosi iškirpta skylė mikrofilmui. Jį paėmęs šnipas įsideda į kišenę.' },
    flirt: { n: 'Simpatija', d: 'Uždėkite simpatijai ranką ant peties ir pataikykite į jos širdies ritmą. Reikia dviejų arba trijų kartų.', tell: 'Svečias uždeda ranką šalia stovinčiam ant peties. Kiti svečiai to nedaro.' },
    list: { n: 'Svečių sąrašas', d: 'Imdami gėrimą nugvelbkite sąrašą nuo padavėjo padėklo.', tell: 'Svečias prieš imdamas taurę įsideda į kišenę baltą lapą, jis dingsta nuo padėklo.' },
    print: { n: 'Pirštų atspaudai', d: 'Laikydami statulėlę šepetuku nupudruokite ant jos 3 pirštų atspaudus.', tell: 'Svečias kelis kartus perbraukia statulėlę mažu šepetuku, paskui jį įsideda į kišenę.' },
    steal: { n: 'Lentynos statulėlė', d: 'Pavokite vieną iš mažų statulėlių, stovinčių knygų lentynose.', tell: 'Svečias paima nuo lentynos mažą statulėlę ir įsideda į kišenę. Tarp knygų lieka tuščia vieta.' },
    poison: { n: 'Apnuodytas gėrimas', d: 'Bare užsisakykite gėrimą, įlašinkite nuodų ir paduokite taurę taikiniui, kurį sužinote raundo pradžioje.', tell: 'Prie baro svečias iš mažo buteliuko įlašina į taurę, o paskui ją atiduoda kitam. Po kelių sekundžių tas susmunka.' },
    phone: { n: 'Slaptas skambutis', d: 'Prie baro telefonu surinkite raundo pradžioje parodytą trijų skaitmenų numerį.', tell: 'Svečias pasiima nuo baro didelį senovinį telefoną ir laiko jį prie ausies. Kiti svečiai juo neskambina.' },
    hand: { n: 'Pinigų kuokštas', d: 'Atsistokite greta ryšininko prie lentynos, paveikslo, baro ar kito daikto ir slapta paduokite jam pinigus.', tell: 'Du svečiai stovi greta ir žiūri į tą patį daiktą, o tarp jų iš rankos į ranką pereina žalias pinigų kuokštas.' },
    ident: { n: 'Kas ryšininkas?', d: 'Ryšininku gali būti vienas iš trijų svečių. Prieikite prie kandidato ir pasikrapštykite ausį: tikrasis linktelės.', tell: 'Svečias nežymiai pasikrapšto ausį, o kitas po akimirkos vieną kartą linkteli galva.' },
  };
  G.MISSION_IDS = Object.keys(G.MISSIONS).filter(k => k !== 'ident'); G.needsWho = M => M.includes('pass') || M.includes('hand'); // „Kas ryšininkas?“ – ne misija, o pasiruošimas: atsiranda, kai raunde yra slaptažodis ar laiškas, ir į atliktų skaičių neįeina
  // ne misija, o pamoka mokymuose: kaip prie lango laimėti laiko ir kaip tai atrodo snaiperiui
  G.MISSIONS.watch = { n: 'Laikrodis prie lango', d: 'Atsistokite prie lango, pažiūrėkite į laikrodį ir sustabdykite žymeklį žalioje zonoje: raundas pailgės.', tell: 'Svečias prie lango pakelia ranką ir pažiūri į laikrodį. Taip daro ir kiti svečiai, bet tik po šnipo žvilgsnio prie laikmačio pasirodo „+12 s“ arba „+25 s“.' };
  // Kiekvienos salės ypatinga misija: t ir skin nurodo vietą, act – veiksmo pavadinimas, tell – pėdsakas salėje
  G.SPECIALS = {
    ambasada: { id: 'safe', t: 'painting', n: 'Dokumentai už paveikslo', act: 'Paimti dokumentus', d: 'Ištraukite dokumentą, kyšantį iš po paveikslo.', tell: 'Svečias ištraukia dokumentą ir įsideda į kišenę. Po paveikslu nebekyšo popierius.' },
    sodas: { id: 'orchid', t: 'window', n: 'Reta orchidėja', act: 'Nuskinti orchidėją', d: 'Prie lango nuskinkite retą orchidėją.', tell: 'Svečias įsideda gėlę į kišenę, ant palangės lieka tuščias vazonas.' },
    laivas: { id: 'signal', t: 'window', n: 'Ženklas krantui', act: 'Pamojuoti krantui', d: 'Prie lango pamojuokite krantui.', tell: 'Svečias prie lango pamojuoja ranka.' },
    mados: { id: 'sketch', t: 'painting', skin: 'sketch', n: 'Slaptas eskizas', act: 'Sukeisti eskizus', d: 'Sukeiskite vietomis du naujos kolekcijos eskizus.', tell: 'Du iš trijų eskizų lieka sukeisti vietomis. Visi jie vienos spalvos, skiriasi tik suknelių kirpimas.' },
    kalnai: { id: 'letter', t: 'painting', skin: 'fire', n: 'Sudegintas laiškas', act: 'Sudeginti laišką', d: 'Prie židinio ištraukite laišką iš galinės kišenės ir įmeskite į ugnį.', tell: 'Svečias ištraukia laišką iš galinės kišenės ir įmeta į ugnį.' },
    muziejus: { id: 'amber', t: 'painting', skin: 'case', n: 'Gintaro vagystė', act: 'Išimti gintarą', d: 'Iš vitrinos išimkite gintarą su vabzdžiu.', tell: 'Mažos vitrinos dangtis šiek tiek kilsteli, svečias įsideda gintarą į kišenę. Vitrina lieka tuščia.' },
    kazino: { id: 'jackpot', t: 'painting', skin: 'slots', n: 'Sugadintas automatas', act: 'Sugadinti automatą', d: 'Prie bet kurio iš dviejų automatų suklastokite didįjį laimėjimą: tris septynetus.', tell: 'Abiem automatais žaidžia ir kiti svečiai, bet jiems sustoja skirtingi ženklai. Tik po šnipo viename automate lieka trys septynetai, o jo svirtis – nuleista.' },
    traukinys: { id: 'blind', t: 'painting', skin: 'view', n: 'Ženklas užuolaida', act: 'Nuleisti užuolaidą', d: 'Nuleiskite vagono lango užuolaidą: tai ženklas stočiai.', tell: 'Vagono langas lieka uždengtas.' },
    rusys: { id: 'chalk', t: 'painting', skin: 'casks', n: 'Pažymėta statinė', act: 'Pažymėti statinę', d: 'Kreida pažymėkite statinę su kontrabanda.', tell: 'Svečias išsitraukia kreidą, ant statinės lieka mažas blankus ženklas: X, apskritimas, kvadratas, trikampis arba sūkurys.' },
    dangus: { id: 'aimed', t: 'painting', skin: 'scope', n: 'Žiūronų taikinys', act: 'Nukreipti žiūronus', d: 'Nukreipkite žiūronus į sutartą dangoraižį.', tell: 'Žiūronai lieka pakelti į dangų.' },
    pilis: { id: 'crest', t: 'painting', skin: 'crest', n: 'Pasuktas herbas', act: 'Pasukti herbą', d: 'Pasukite herbą sutartu kampu: tai ženklas sąmokslininkams.', tell: 'Herbas ant sienos lieka pasuktas: ant šono, kampu arba aukštyn kojomis.' },
    observatorija: { id: 'clock', t: 'painting', skin: 'clock', n: 'Žvaigždžių laikrodis', act: 'Persukti laikrodį', d: 'Persukite žvaigždžių laikrodį į raundo pradžioje parodytą laiką.', tell: 'Laikrodžio rodyklės persisuka į visai kitą valandą.' },
  };
  // Kitos salių ypatingos misijos. Raundui iš visų salės ypatingų misijų parenkama viena (makeParty), o prie jos daikto (vieta t: 'prop', skin – misijos raktas) tais pačiais judesiais užsiima ir svečiai
  const sp2 = (id, n, act, d, tell) => ({ id, t: 'prop', skin: id, n, act, d, tell });
  G.SPECIALS2 = {
    ambasada: sp2('visa', 'Suklastota viza', 'Antspauduoti pasą', 'Prie registracijos stalelio tikru antspaudu patvirtinkite suklastotą vizą.', 'Antspaudus prie stalelio kilnoja ir kiti svečiai. Tik po šnipo ant paso lieka raudonas ženklas, o antspaudas – kitoje stalelio pusėje.'),
    sodas: sp2('fishkey', 'Raktas tvenkinyje', 'Išžvejoti raktą', 'Semteliu iš žuvų tvenkinio ištraukite paslėptą raktą.', 'Svečiai semteliu maišo vandenį, bet į kišenę ką nors įsideda tik šnipas. Po jo semtelis lieka gulėti skersai tvenkinio.'),
    laivas: sp2('buoy', 'Gelbėjimosi ratas', 'Prapjauti ratą', 'Prapjaukite gelbėjimosi ratą ir ištraukite jame paslėptą paketėlį.', 'Ratą čiupinėja ir kiti svečiai. Tik po šnipo jo šone lieka siauras įpjovimas.'),
    mados: sp2('seam', 'Įsiūta žinutė', 'Įsiūti žinutę', 'Įsiūkite žinutę į manekeno suknelę.', 'Suknelės audinį čiupinėja ir kiti svečiai. Tik po šnipo ant jos lieka raudonu siūlu prisiūtas popieriaus lapelis.'),
    kalnai: sp2('topstar', 'Eglutės žvaigždė', 'Nukabinti žvaigždę', 'Nukabinkite žvaigždę nuo eglutės viršūnės ir paslėpkite kišenėje.', 'Eglutės papuošalus liečia ir kiti svečiai. Tik po šnipo viršūnė lieka be žvaigždės.'),
    muziejus: sp2('rib', 'Dinozauro šonkaulis', 'Ištraukti šonkaulį', 'Išklibinkite dinozauro šonkaulį ir paslėpkite jį po švarku.', 'Griaučius čiupinėja ir kiti svečiai. Tik po šnipo tarp šonkaulių lieka tarpas.'),
    kazino: sp2('card', 'Pažymėta korta', 'Paimti kortą', 'Prie kortų stalo sekite maišomas kortas ir pasiimkite pažymėtąją.', 'Kortas varto ir kiti svečiai. Tik po šnipo ant stalo lieka dvi kortos, viena jų atversta.'),
    traukinys: sp2('suitcase', 'Svetimas lagaminas', 'Atrakinti lagaminą', 'Visrakčiu atrakinkite lagaminą ir paimkite voką.', 'Prie lagaminų knisasi ir kiti svečiai. Tik po šnipo viršutinio lagamino dangtis lieka praviras.'),
    rusys: sp2('sample', 'Vyno mėginys', 'Paimti mėginį', 'Į butelį po statinės čiaupu įpilkite vyno iki žymos ir pasislėpkite jį.', 'Čiaupą sukinėja ir kiti svečiai. Tik po šnipo dingsta po čiaupu stovėjęs butelis.'),
    dangus: sp2('tune', 'Slapta melodija', 'Paskambinti melodiją', 'Pianinu paskambinkite sutartą trijų natų melodiją.', 'Skambina ir kiti svečiai, todėl klausykitės: slapta melodija – trys natos, o paskutinės dvi visada vienodos. Kitų svečių melodijose dvi vienodos iš eilės neskamba.'),
    pilis: sp2('visor', 'Raštelis šarvuose', 'Įmesti raštelį', 'Pakelkite šarvų antveidį ir įmeskite į šalmą raštelį.', 'Šarvus čiupinėja ir kiti svečiai. Tik po šnipo antveidis lieka pakeltas.'),
    observatorija: sp2('lens', 'Teleskopo lęšis', 'Išsukti lęšį', 'Išsukite teleskopo okuliarą ir paslėpkite kišenėje.', 'Pro teleskopą žiūri ir jį sukinėja ir kiti svečiai. Tik po šnipo apatinis galas lieka be žalvarinio okuliaro.'),
  };
  G.SPECIALS3 = { pilis: sp2('cannon', 'Patrankos salvė', 'Uždegti dagtį', 'Degtuku uždekite senos patrankos dagtį ir ramiai nueikite: po 5 sekundžių ji iššaus.', 'Patranką apžiūrinėja ir kiti svečiai. Šnipui ją uždegus, dagtis 5 sekundes kibirkščiuoja, tada patranka iššauna. Įsidėmėkite, kas prie jos ką tik stovėjo.') }; G.FUSE = 5;
  // src – prie kokio salės baldo; d – kiek nuo daikto centro stovima, s – pusė tarpo tarp dviejų vietų, f – daikto priekio kraštas, box – savas plotas, y – žymos aukštis, yaw – leistinos kryptys
  G.PROPS = {
    visa: { box: [1.2, .5], d: .68, s: .34, f: -.25, y: 1.5 }, fishkey: { box: [1.2, 1.2], d: .98, s: .4, f: -.6, y: 1.2 }, buoy: { box: [.8, .3], d: .62, s: .36, f: -.15, y: 1.9 }, card: { box: [1.2, .7], d: .76, s: .36, f: -.35, y: 1.4 },
    cannon: { box: [1.5, .7], d: .78, s: .36, f: -.35, y: 1.5 },
    seam: { src: 'mannequin', d: .66, s: .38, f: .25, y: 1.8, yaw: [0, 1, -1, 2] }, topstar: { src: 'tree', d: .93, s: .36, f: .6, y: 2.2, yaw: [0, 1, -1, 2] }, rib: { src: 'dino', d: .82, s: .36, f: .4, y: 1.9, yaw: [0, 2] }, suitcase: { src: 'luggage', d: .68, s: .36, f: .25, y: 1.4, yaw: [0] },
    sample: { src: 'barrels', d: .86, s: .36, f: .35, y: 1.6, yaw: [0] }, tune: { src: 'piano', d: 1.36, s: .42, f: .95, y: 1.5, yaw: [0] }, visor: { src: 'armor', d: .72, s: .36, f: .3, y: 2.1, yaw: [0] }, lens: { src: 'telescope', d: 1.06, s: .36, f: .7, y: 1.7, yaw: [0] },
  };
  G.PLAYON = { tune: 1, visa: 1, card: 1, sample: 1 }; // šiais daiktais svečiai naudojasi ir po misijos
  G.specsOf = id => [G.SPECIALS[id], G.SPECIALS2[id], G.SPECIALS3[id]].filter(Boolean);
  G.MISSIONS.call = { n: 'Užstojimo iškvietimas', d: 'Vieną kartą per raundą pakalbėkite į laikrodį: po 10 sekundžių snaiperiui bus užstotas vaizdas.', tell: 'Svečias pakelia laikrodį prie burnos ir į jį pakalba. Po 10 sekundžių langą kas nors užstoja.' };
  for (const k in G.SPECIALS) for (const s of G.specsOf(k)) G.MISSIONS[s.id] = { ...s, map: k };
  // Paaiškinimai paspaudus ant užduoties: žingsniai šnipui ir patarimas snaiperiui
  const LATE = 'Kuo greičiau baigsite, tuo trumpiau snaiperis matys judesį. Dvi klaidos ar pasibaigęs laikas baigiasi nevykusiu judesiu, o „Mesti“ jį nutraukia.';
  const HOWTO = {
    call: [['Atsistokite vietoje ir viršuje dešinėje spauskite apvalų mygtuką su debesėliu. Tai galima padaryti vieną kartą per raundą.', 'Jei rankoje taurė, ji pati persikels į kitą ranką. Su taure ir knyga kartu iškviesti negalima.', 'Po 10 sekundžių vaizdas bus užstotas. Juosta rodo, kiek laiko liko.', 'Kol užstota, atlikite pastebimiausią misiją.'], ['Ieškokite svečio, kuris laiko laikrodį prie burnos: taip daro tik šnipas.', 'Jei langas užstojamas netikėtai, prisiminkite, kas prieš 10 sekundžių kalbėjo į laikrodį.']],
    watch: [['Paspauskite bet kurio lango žymą ir nueikite prie jo.', 'Spauskite „Laikrodis (+laiko)“. Rankoje neturi būti statulėlės.', 'Sustabdykite žymeklį žalioje zonoje: laimėsite 12 sekundžių, o pataikę į patį vidurį – 25.', 'Laiko galima pridėti ne dažniau kaip kas 30 sekundžių, bet žiūrėti į laikrodį – kiek norite.'], ['Žiūrėkite į laikmatį: kai prie jo pasirodo „+12 s“ arba „+25 s“, šnipas ką tik stovėjo prie lango.', 'Prisiminkite, kas tuo metu buvo prie langų ir žiūrėjo į laikrodį.']],
    ident: [['Raundo pradžioje matote tris kandidatus. Salėje jie pažymėti užrašu „Kandidatas“.', 'Prieikite prie stovinčio kandidato bet kurioje salės vietoje: pokalbyje, prie baro, lentynos ar paveikslo, tinka ir iš nugaros. Iš pokalbio, kuriame stovite kartu, jis neišeis.', 'Bent viena ranka turi būti laisva. Spauskite „Pasikrapštyti ausį“: signalas duodamas pats, jokio minižaidimo nėra.', 'Tikrasis ryšininkas vieną kartą linktelės. Jei niekas nelinktelėjo, eikite pas kitą kandidatą.', 'Tai ne misija, todėl į atliktų skaičių neįeina. Tačiau tik sužinoję, kas ryšininkas, galėsite pašnibždėti jam slaptažodį ar paduoti pinigus.'], 'Judesys labai mažas ir galimas bet kurioje salės vietoje. Ieškokite rankos prie ausies ir to, kas iškart po to linkteli.'],
    hand: [['Raskite ryšininką: raundo pradžioje jis yra vienas iš trijų kandidatų. Kai į jūsų signalą linkteli, salėje jį rodo žyma „Ryšininkas“.', 'Pokalbio rate pinigų paduoti negalima. Palaukite, kol ryšininkas atsistos prie lentynos, paveikslo, lango, baro ar statulėlių, ir paspauskite tą vietą: atsistosite greta. Kol būsite ten, jis nenueis.', 'Bent viena ranka turi būti laisva. Stovėdami greta spauskite „Paduoti pinigus“: abu žiūrėsite prieš save.', 'Ryšininko ranka vis juda. Suimkite savo ranką su pinigais, nubraukite ant jo delno ir ten paleiskite.', LATE], 'Žiūrėkite ne tik į pokalbius: stebėkite rankas tų, kurie po du stovi prie lentynų, paveikslų, baro ir statulėlių.'],
    phone: [['Eikite į barą. Ant jo guli senovinis telefonas su antena.', 'Reikia laisvos rankos. Spauskite „Paskambinti“; jei stovite baro krašte, pirma „Atsistoti prie telefono“.', 'Numerį matote dar prieš raundą. Įsiminę rinkite iš karto, o pamiršę palaukite, kol išsitiesins suglamžytas lapelis. Kompiuteryje tinka ir skaičių klavišai.', LATE], 'Žiūrėkite į barą: telefonas dingsta nuo stalo ir atsiduria svečiui prie ausies. Jokio garso negirdėsite.'],
    poison: [['Eikite į barą ir spauskite „Užsisakyti gėrimą“. Tinka ir taurė, kurią jau turite.', 'Prie baro spauskite „Įlašinti nuodų“ ir virš taurės palaikykite buteliuką, kol įkris trys lašai.', 'Prieikite prie svečio su užrašu „Nuodų taikinys“ ir spauskite „Paduoti gėrimą“. Jis visada paima, net jei jau turi taurę.', 'Užduotis atlikta, kai svečias paima taurę. Po 5 sekundžių jis susmunka, todėl iki tol pasitraukite. Gulintis svečias netrukus išnyksta.'], 'Svečiai kartais vienas kitam paduoda taurę, bet nuodų neturi. Kam nors susmukus prisiminkite, kas jam davė gėrimą.'],
    steal: [['Eikite prie bet kurios knygų lentynos. Tarp knygų stovi mažos statulėlės.', 'Knygos rankoje neturėkite. Spauskite „Pavogti statulėlę“.', 'Raskite statulėlę lentynoje ir nutempkite ją į kišenę.', LATE], 'Prie lentynų svečiai ima ir varto knygas, bet statulėlių neliečia. Dingus statulėlei, prisiminkite, kas ten stovėjo.'],
    bug: [['Atsistokite šalia ambasadoriaus. Salėje jis pažymėtas raudonai.', 'Artimesnė ranka turi būti laisva. Apačioje spauskite „Prisegti blakę“.', 'Užtempkite blakę ant žymos nugaroje ir trumpai palaikykite.', LATE], 'Stebėkite svečius šalia ambasadoriaus ir vis žvilgtelėkite į jo nugarą.'],
    pass: [['Raskite ryšininką: raundo pradžioje jis yra vienas iš trijų kandidatų. Kai į jūsų signalą linkteli, salėje jį rodo žyma „Ryšininkas“.', 'Atsistokite šalia: pokalbio rate arba bet kur salėje. Paspaudę jo pokalbį ar daiktą, prie kurio jis stovi, atsistosite greta.', 'Spauskite „Pašnibždėti slaptažodį“: pasilenksite jam prie ausies.', 'Tris slaptažodžio ženklus matote dar prieš raundą. Įsiminę paspauskite juos iš karto, o pamiršę žiūrėkite, kokia tvarka jie rodomi.', LATE], 'Ieškokite, kas pasilenkęs šnibžda kitam į ausį. Kiti svečiai to nedaro, o jokio garso ar pranešimo nebus.'],
    swap: [['Eikite prie statulėlių stalo ir spauskite „Paimti statulėlę“.', 'Kita ranka turi būti laisva, todėl gėrimą pirma išgerkite. Spauskite „Sukeisti su klastote“.', 'Reikiamos formos statulėlę matote dar prieš raundą. Užtempkite ją ant klaustuko.', LATE], 'Partijos pradžioje įsidėmėkite statulėlių formas. Formai pasikeitus, įtarkite tuos, kurie ką tik buvo prie stalo.'],
    inspect: [['Eikite prie statulėlių stalo ir spauskite „Paimti statulėlę“.', 'Lupai reikia laisvos rankos, todėl gėrimą pirma išgerkite. Spauskite „Apžiūrėti pro lupą“.', 'Suimkite lupą už rankenos ir vedžiokite, kol rasite raudoną ženklą su žvaigžde. Sustokite ant jo ir paleiskite.', LATE], 'Lupa – įtartinas ženklas: paprasti svečiai jos neturi. Stebėkite statulėlių stalus.'],
    film: [['Prie bet kurios lentynos spauskite „Paimti knygą“.', 'Viena ranka laiko knygą, kita ima mikrofilmą, todėl gėrimą pirma išgerkite. Spauskite „Išimti mikrofilmą“.', 'Braukdami verskite puslapius kol rasite iškirptą skylę, ir paspauskite joje gulintį mikrofilmą.', 'Šnipas įsideda mikrofilmą į kišenę. Grąžinkite knygą: ranka laisva, o antrą dalį galite atlikti bet kada vėliau.', 'Eikite prie kitos spalvos lentynos, paimkite knygą ir spauskite „Įdėti mikrofilmą į knygą“. Užtempkite jį į skylę ir užverskite knygą.'], 'Stebėkite, ar padirbėjęs su knyga svečias neįkiša rankos į kišenę. Vėliau to mikrofilmo nebematysite, tik judesį prie kitos lentynos.'],
    flirt: [['Raskite simpatiją. Jos portretą matote prieš partiją, o salėje ji pažymėta.', 'Atsistokite šalia: pokalbio rate arba bet kur salėje. Paspaudę pokalbį ar daiktą, prie kurio stovi simpatija, atsistosite greta. Bent viena ranka turi būti laisva, o rate – artimesnė.', 'Spauskite „Sužavėti“: uždėsite ranką simpatijai ant peties.', 'Plonas žiedas juda širdies ritmu. Tris kartus paspauskite, kai jis kerta žalią žiedą; praleidus palaukite kito dūžio.', 'Truputį palaukite ir kartokite, kol užduoties juosta prisipildys.'], 'Paprasti svečiai šio judesio nedaro, ir jis kartojamas du ar tris kartus. Stebėkite pokalbius.'],
    list: [['Jei turite gėrimą, išgerkite jį. Atsistokite vietoje ir spauskite „Pakviesti padavėją“: pakelsite ranką, ir po kelių sekundžių jis ateis su padėklu. Galite ir palaukti, kol jis prieis pats.', 'Vietoj „Paimti gėrimą“ spauskite „Nugvelbti svečių sąrašą“.', 'Ištraukite lapą nepalietę taurių.', LATE], 'Stebėkite padavėjo padėklą. Lapui dingus, įtarkite svečią, kuriam ką tik siūlytas gėrimas. Aukštai iškelta ranka – kažkas kviečia padavėją: paprasti svečiai taip nedaro.'],
    print: [['Eikite prie statulėlių stalo ir spauskite „Paimti statulėlę“.', 'Kita ranka turi būti laisva, todėl gėrimą pirma išgerkite. Spauskite „Nupudruoti atspaudus“.', 'Suimkite šepetuką už rankenos ir braukykite juo per kiekvieną iš trijų atspaudų, kol apskritimas užsipildys.', LATE], 'Prie stalo svečiai stovi veidu į jus. Ieškokite šepetuko rankoje.'],
  };
  const DOIT = { safe: 'Suimkite iš po paveikslo kyšantį dokumentą ir ištraukite jį žemyn. Paveikslas nejuda.', orchid: 'Tarp gėlių raskite orchidėją ir perbraukite per jos stiebą.', signal: 'Mojuokite ranka į šonus rodyklių tvarka.', sketch: 'Užtempkite vieną pažymėtą eskizą ant kito, tada bakstelėję abu ištiesinkite.', letter: 'Sviskite laišką į ugnį.', amber: 'Lėtai pakelkite dangtį, kad nesuveiktų signalizacija, ir paimkite gintarą.', jackpot: 'Spustelėję sustabdykite tris būgnus ties septynetu.', blind: 'Patraukite užuolaidą iki žalios žymos ir paleiskite.', chalk: 'Paimkite kreidą, apytiksliai apveskite punktyrinę figūrą ir pakelkite kreidą. Figūra ir jos vieta kaskart kita.', aimed: 'Sukiokite žiūronus, kol taikiklyje bus kampe parodytas pastatas.', crest: 'Pasukite herbą į bet kurią pusę, kad sutaptų su neryškiu kontūru, ir paleiskite.', visa: 'Paimkite tą antspaudą, kurio spalva ir ženklas nupiešti pase, ir nuleiskite jį į rėmelį.', fishkey: 'Pakiškite semtelį po raktu ir palaukite, kol jis pakils. Nepalieskite žuvų.', buoy: 'Suimkite peiliuką už rankenos ir pjaukite pirmyn ir atgal per brūkšnius, kol ratas atsivers, tada ištraukite paketėlį.', seam: 'Veskite adatą per dygsnių taškus iš eilės.', topstar: 'Nukelkite žvaigždę ir ištraukite ją pro šakas, nepaliesdami žaisliukų.', rib: 'Klibinkite šonkaulį į abi puses, kol jis atsilaisvins, tada ištraukite. Per staigiai trūktelėjus subarškės visi griaučiai.', card: 'Įsiminkite, kur pažymėtoji korta, sekite ją maišant ir atverskite.', suitcase: 'Kiekvieną spynos kaištį pakelkite į žalią juostą ir paleiskite.', sample: 'Laikykite čiaupą atsuktą ir paleiskite, kai vynas pasieks žymą.', tune: 'Paskambinkite tris parodytas natas iš eilės. Paskutinės dvi visada vienodos.', visor: 'Pakelkite antveidį iki viršaus, tada įtempkite raštelį į šalmą.', cannon: 'Brūkštelėkite degtuką per dėžutės šoną, tada palaikykite liepsną prie dagčio galo, kol jis užsidegs.', lens: 'Sukite okuliarą ratu prieš laikrodžio rodyklę. Per greitai sukant pirštai nuslysta.', clock: 'Pastatykite abi rodykles ant neryškių: trumpą ant trumpos, ilgą ant ilgos. Sukti galima į abi puses, o pataikius paleiskite.' };
  G.howTo = (k, map) => { if (HOWTO[k]) return HOWTO[k]; const s = G.MISSIONS[k], p = G.specPlace(map, k), n = p ? G.placeName(p) : ''; return [[`Eikite prie vietos „${n}“. Salėje ji pažymėta geltonai.`, `Bent viena ranka turi būti laisva. Spauskite „${s.act}“.`, DOIT[k], LATE], k === 'signal' ? 'Langas nepasikeičia, todėl stebėkite prie jo stovinčių svečių rankas.' : `Stebėkite, kas artinasi prie vietos „${n}“, ir vis patikrinkite, ar ji nepasikeitė.`]; };
  G.specOf = (m, p) => p ? G.specsOf(m.id).find(s => G.isSpec(m, p, s)) || null : null; G.specPlace = (m, k) => m.places.find(p => G.isSpec(m, p, G.MISSIONS[k])); // vietos ypatinga misija ir misijos vieta
  G.isSpec = (m, p, s = G.SPECIALS[m.id]) => { return !!s && p.t === s.t && !p.front && !p.far && (!s.skin || p.skin === s.skin); };

  // Vietos: conv – pokalbių ratas, statue – statulėlių stalas, shelf – lentyna, bar, window, painting, piano.
  // yaw: kryptis, į kurią „žiūri“ baldas (0 = į stiklinę sieną, z+).
  const PI = Math.PI;
  G.MAPS = [
    {
      id: 'ambasada', n: 'Ambasados salė', sign: 'AMBASADA', w: 11, d: 7, h: 3.7, d2: 'Klasikinė rungtis: atvira salė, viskas po ranka.',
      pal: { wall: '#7c2434', wall2: '#5a1826', trim: '#d9b25f', floor: ['#8a5a34', '#74482a', '#9c6a3f'], rug: '#1d4a55', facade: '#cfc3ae', facade2: '#a99c86', light: '#ffd9a0', sky: ['#101a33', '#35406b'], cloth: '#1d4a55', wk: 'fans', fk: 'herring', out: 'city' },
      want: { conv: 4, statue: 1, shelf: 3, bar: 1, window: 1, painting: 2, piano: 0 }, free: { pillar: 1 }, places: [], pillars: [], plants: [], decor: [],
    },
    {
      id: 'sodas', n: 'Žiemos sodas', sign: 'ŽIEMOS SODAS', w: 11.8, d: 7.2, h: 4, d2: 'Šiltnamis: palmės dengia vaizdą, statulėlės dviejose vietose.',
      pal: { wall: '#2f6257', wall2: '#1f463f', trim: '#e9dfc3', floor: ['#d8cbb0', '#4c6f66', '#cbbd9f'], rug: '#b8553a', facade: '#e4ddca', facade2: '#88a08f', light: '#ffe6b8', sky: ['#1c1538', '#6a4470'], cloth: '#b8553a', wk: 'fans', fk: 'check', out: 'city' },
      want: { conv: 4, statue: 2, shelf: 3, bar: 1, window: 1, painting: 1, piano: 0 }, free: { plant: 4 }, places: [], pillars: [], plants: [], decor: [],
    },
    {
      id: 'laivas', n: 'Garlaivis „Aušrinė“', sign: 'AUŠRINĖ', w: 13.4, d: 5.9, h: 3.5, d2: 'Ilgas siauras salonas: snaiperiui tenka nuolat judėti.',
      pal: { wall: '#e9e2d0', wall2: '#23406b', trim: '#c9963e', floor: ['#b98350', '#a8733f', '#c79362'], rug: '#23406b', facade: '#f1ece0', facade2: '#23406b', light: '#ffe0ad', sky: ['#07182e', '#1d5a72'], cloth: '#8f2430', ship: 1, wk: 'stripe', fk: 'plank', out: 'sea', port: 1 },
      want: { conv: 4, statue: 1, shelf: 3, bar: 1, window: 2, painting: 2, piano: 0 }, free: { pillar: 1 }, places: [], pillars: [], plants: [], decor: [],
    },
  ];
  // Kiti lygiai: aprašas čia, o baldų vietas parenka ir patikrina tools/layout.cjs (rezultatas – js/layouts.js)
  const lv = (id, n, sign, w, d, h, d2, pal, want, x = {}) => G.MAPS.push({ id, n, sign, w, d, h, d2, pal, want, places: [], pillars: [], plants: [], decor: [], ...x });
  lv('mados', 'Mados namai „Siluetas“', 'SILUETAS', 11.8, 7.4, 3.9, 'Podiumas dalija salę pusiau, manekenai painiojasi su svečiais.', { wall: '#f3dfe2', wall2: '#2a2230', trim: '#e0527a', floor: ['#f7f1ee', '#e9dfdc', '#f2e9e6'], rug: '#e0527a', facade: '#e9c9cf', facade2: '#7d4a63', light: '#fff0ea', sky: ['#24123c', '#7a3a78'], cloth: '#2a2230', wk: 'stripe', fk: 'gloss', out: 'city', lamp: 'ring' }, { conv: 4, statue: 1, shelf: 3, bar: 1, window: 2, painting: 2, piano: 0 }, { skins: { painting: ['sketch', 'picture'] }, decor: [{ k: 'runway', x: 0, z: 1.2, w: 1.1, d: 3 }], free: { mannequin: 2 } });
  lv('kalnai', 'Kalnų viešbutis „Viršūnė“', 'VIRŠŪNĖ', 11.2, 7.1, 3.8, 'Jauki trobelė: eglė ir židinys užstoja dalį svečių.', { wall: '#a9683c', wall2: '#7c4726', trim: '#d9472f', floor: ['#c08a55', '#b27c49', '#cc9862'], rug: '#b3312b', facade: '#8a5a3a', facade2: '#5b3a26', light: '#ffd08a', sky: ['#13234a', '#5b7fb5'], cloth: '#2f6b4f', wk: 'log', fk: 'plank', out: 'mountain', lamp: 'antler' }, { conv: 4, statue: 1, shelf: 2, bar: 1, window: 1, painting: 2, piano: 0 }, { skins: { painting: ['fire', 'picture'] }, free: { tree: 1 } });
  lv('muziejus', 'Gamtos muziejus', 'MUZIEJUS', 12.6, 7.8, 4.3, 'Trys statulėlių stalai, o viduryje stovi dinozauro griaučiai.', { wall: '#3f6f7d', wall2: '#2b4c57', trim: '#e8d9b0', floor: ['#e6dcc6', '#c9b996', '#ddd0b4'], rug: '#a34a2c', facade: '#d9d2c0', facade2: '#9a937f', light: '#fff1d0', sky: ['#0f1c3a', '#3c5a88'], cloth: '#a34a2c', wk: 'panel', fk: 'check', out: 'city', lamp: 'ring' }, { conv: 3, statue: 3, shelf: 2, bar: 1, window: 0, painting: 2, piano: 0 }, { skins: { painting: ['case', 'picture'] }, decor: [{ k: 'dino', x: 0, z: -.3, w: 3, d: .8 }], free: {} });
  lv('kazino', 'Kazino „Kauliukas“', 'KAULIUKAS', 11.6, 7.2, 3.7, 'Ankšta ir triukšminga: penki stalai, beveik vien pokalbiai.', { wall: '#4a1f63', wall2: '#2d1240', trim: '#ffcf4a', floor: ['#8c1f3f', '#7a1836', '#992647'], rug: '#157a5a', facade: '#6d3a8a', facade2: '#3c1d52', light: '#ffd6f2', sky: ['#1a0b33', '#7a2a6e'], cloth: '#157a5a', wk: 'diamond', fk: 'carpet', out: 'city', lamp: 'neon' }, { conv: 5, statue: 1, shelf: 2, bar: 1, window: 0, painting: 1, piano: 0 }, { center: 'roulette', skins: { painting: ['slots', 'slots'] }, free: { pillar: 1 } });
  lv('traukinys', 'Naktinis ekspresas', 'ŠIAURĖS EKSPRESAS', 14.6, 4.7, 3, 'Siauras vagonas: visi eina tuo pačiu taku, prasilenkti sunku.', { wall: '#1f5a4a', wall2: '#6b3a22', trim: '#e6b84e', floor: ['#7c2a34', '#6c222c', '#8a323c'], rug: '#e6b84e', facade: '#2a6b58', facade2: '#8a2f2f', light: '#ffdf9e', sky: ['#0d1836', '#4a5f96'], cloth: '#8a2f2f', wk: 'train', fk: 'carpet', out: 'rails', lamp: 'lantern' }, { conv: 4, statue: 1, shelf: 2, bar: 1, window: 0, painting: 2, piano: 0 }, { skins: { painting: ['view', 'view'] }, free: { luggage: 1 } });
  lv('rusys', 'Vyno rūsys', 'VYNINĖ', 11, 7, 3.4, 'Pritemdyta: statinės ir arkos sukuria daug aklų kampų.', { wall: '#a8583f', wall2: '#7d3d2c', trim: '#d8a24a', floor: ['#8f8577', '#7e7568', '#9b9183'], rug: '#6b1f3a', facade: '#b08a68', facade2: '#6e4f3a', light: '#ffc06a', sky: ['#1a1a40', '#6a4a7a'], cloth: '#6b1f3a', wk: 'brick', fk: 'stone', out: 'vines', lamp: 'lantern', dim: .82 }, { conv: 4, statue: 1, shelf: 3, bar: 1, window: 1, painting: 2, piano: 0 }, { center: 'barrel', skins: { painting: ['casks', 'casks'] }, free: { barrels: 1, pillar: 1 } });
  lv('dangus', 'Dangoraižio terasa', '47 AUKŠTAS', 12.2, 7, 4, 'Stiklinė galinė siena: siluetai miesto šviesų fone.', { wall: '#28406e', wall2: '#182848', trim: '#58e0d0', floor: ['#dfe6ee', '#cdd6e2', '#d6dee9'], rug: '#ff8a5c', facade: '#5a78a8', facade2: '#2b3e66', light: '#eaf4ff', sky: ['#180f3c', '#c65a86'], cloth: '#ff8a5c', wk: 'glass', fk: 'gloss', out: 'towers', lamp: 'ring' }, { conv: 4, statue: 1, shelf: 2, bar: 1, window: 0, painting: 2, piano: 1 }, { center: 'cocktail', skins: { painting: ['scope', 'scope'] }, free: { plant: 2 } });
  lv('pilis', 'Pilies menė', 'PILIES MENĖ', 12.4, 7.6, 4.3, 'Šarvai, vėliavos ir ilgas puotos stalas viduryje.', { wall: '#8d92a0', wall2: '#6d7282', trim: '#d9b04a', floor: ['#a8a39a', '#98938a', '#b4afa6'], rug: '#2f4f9a', facade: '#a4a6ac', facade2: '#6f727c', light: '#ffc98a', sky: ['#141a3c', '#4c5a94'], cloth: '#b02a35', wk: 'stone', fk: 'stone', out: 'mountain', lamp: 'antler' }, { conv: 4, statue: 1, shelf: 3, bar: 1, window: 2, painting: 2, piano: 0 }, { decor: [{ k: 'banquet', x: 0, z: .3, w: 2.6, d: .8 }], skins: { painting: ['fire', 'crest'] }, free: { armor: 2 } });
  lv('observatorija', 'Observatorija', 'OBSERVATORIJA', 11.8, 7.6, 4.4, 'Apvalus teleskopas centre verčia vaikščioti ratu.', { wall: '#243a78', wall2: '#1a2a5a', trim: '#f0c75a', floor: ['#38508f', '#2f4680', '#41599c'], rug: '#f0c75a', facade: '#c9cfe0', facade2: '#6f7aa8', light: '#fff0c4', sky: ['#070b26', '#2a3f86'], cloth: '#7a2a5a', wk: 'stars', fk: 'gloss', out: 'mountain', lamp: 'planets' }, { conv: 3, statue: 2, shelf: 3, bar: 1, window: 1, painting: 2, piano: 0 }, { skins: { painting: ['clock', 'picture'] }, decor: [{ k: 'telescope', x: 0, z: .3, w: 1.4, d: 1.4 }], free: { plant: 1 } });
  G.levels = () => G.MAPS.map((m, i) => i).filter(i => !G.MAPS[i].soon || G.LEVELS_READY);
  G.PLACE_NAMES = { conv: 'Pokalbis', statue: 'Statulėlės', shelf: 'Knygų lentyna', bar: 'Baras', window: 'Langas', painting: 'Paveikslas', piano: 'Pianinas' };
  G.SKIN_NAMES = { fire: 'Židinys', slots: 'Automatai', view: 'Vagono langas', casks: 'Statinės', scope: 'Žiūronai', case: 'Vitrina', crest: 'Herbas', clock: 'Žvaigždžių laikrodis', sketch: 'Eskizai', visa: 'Registracija', fishkey: 'Žuvų tvenkinys', buoy: 'Gelbėjimosi ratas', seam: 'Manekenas', topstar: 'Eglutė', rib: 'Dinozauras', card: 'Kortų stalas', suitcase: 'Lagaminai', sample: 'Vyno čiaupas', tune: 'Pianino klavišai', visor: 'Šarvai', cannon: 'Patranka', lens: 'Teleskopas' };
  G.SKIN_Z = { case: .74, fire: .78, slots: .84, casks: .8, scope: .74 }; // atstumas nuo sienos, kai daiktas išsikišęs
  G.isWin = p => !!p && (p.t === 'window' || p.skin === 'view'); // vietos, kur žiūrima pro langą
  G.placeName = p => p.front ? 'Priekinis langas' : G.SKIN_NAMES[p.skin] || G.PLACE_NAMES[p.t];
  G.SHELF_COLORS = ['#c0392b', '#2e86c1', '#e0b040'];
  G.SHELF_NAMES = ['raudona', 'mėlyna', 'geltona'];

  // Paruošia vietas: vietų numeriai, stovėjimo taškai, kliūtys
  G.prepareMap = function (m) {
    if (m.ready) return m;
    if (!m.variant && G.LAYOUTS && G.LAYOUTS[m.id]) Object.assign(m, G.LAYOUTS[m.id]); { const c = {}; for (const p of m.places) { c[p.t] = (c[p.t] || 0) + 1; if (m.skins && m.skins[p.t]) p.skin = m.skins[p.t][(c[p.t] - 1) % m.skins[p.t].length]; } }
    m.obst = []; m.nStatues = 0; let sh = 0;
    const rot = (p, lx, lz) => { const s = Math.sin(p.yaw || 0), c = Math.cos(p.yaw || 0); return { x: p.x + lx * c + lz * s, z: p.z - lx * s + lz * c }; };
    m.rot = rot;
    const box = (p, w, d, oz = 0) => { const side = Math.abs(Math.sin(p.yaw || 0)) > .5; const c = rot(p, 0, oz); m.obst.push({ x: c.x, z: c.z, w: side ? d : w, d: side ? w : d }); };
    m.places.forEach((p, i) => {
      p.id = i; p.slots = []; p.yaw = p.yaw || 0;
      const add = (lx, lz) => { const q = rot(p, lx, lz); q.yaw = p.yaw + Math.PI; p.slots.push(q); };
      if (p.t === 'conv') for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2 + i * .7; p.slots.push({ x: p.x + Math.sin(a) * .86, z: p.z + Math.cos(a) * .86, yaw: a + PI }); }
      if (p.t === 'statue') { p.s0 = m.nStatues; m.nStatues += 3; box(p, 2.2, .7); add(-.75, .72); add(0, .72); add(.75, .72); }
      if (p.t === 'shelf') { p.sh = sh++; box(p, 1.9, .5); add(-.5, .72); add(.45, .72); }
      if (p.t === 'bar') { box(p, 3, .75); box(p, 3, 1.2, -.9); add(-1.05, .8); add(-.35, .8); add(.35, .8); add(1.05, .8); p.keeper = rot(p, 0, -.75); }
      if (p.t === 'window') { const e = p.front ? .42 : .7; add(-.45, e); add(.45, e); }
      if (p.t === 'painting') { const e = G.SKIN_Z[p.skin] || .5, s2 = p.skin === 'slots'; add(s2 ? -.6 : -.4, e); add(s2 ? .32 : .4, e); p.slots.forEach((q, k) => { q.yaw += (k && !s2 ? 1 : -1) * .3; }); } // pakankamai arti, kad ranka siektų daiktą
      if (p.t === 'piano') { box(p, 2.0, 1.5); add(-.95, 1.35); add(0, 1.45); add(.95, 1.35); }
      if (p.t === 'prop') { const q = G.PROPS[p.skin]; if (q.box) box(p, ...q.box); add(-q.s, q.d); add(q.s, q.d); }
    });
    if (m.center) m.places.forEach(p => { if (p.t === 'conv') m.obst.push({ x: p.x, z: p.z, w: .5, d: .5 }); });
    (m.decor || []).forEach(p => m.obst.push({ x: p.x, z: p.z, w: p.w, d: p.d }));
    (m.pillars || []).forEach(p => m.obst.push({ x: p.x, z: p.z, w: .6, d: .6 }));
    (m.plants || []).forEach(p => m.obst.push({ x: p.x, z: p.z, w: .8, d: .8 }));
    { // jei prie sienos dvi ypatingos misijos vietos, lieka tik ta, kurios svečiai neužstoja snaiperiui
      const L = m.places.filter(p => p.t === 'painting' && G.isSpec(m, p)), cz = m.d / 2 + Math.max(6, m.w * .6);
      if (L.length > 1) { const n = L.map(p => m.places.reduce((n, o) => n + (o === p || o.t === 'window' ? 0 : o.slots.filter(q => { const k = (cz - q.z) / (cz - p.z); return q.z > p.z + .8 && Math.abs(p.x * k - q.x) < .75 && 2.6 - 1.3 * k < 1.7; }).length), 0)), b = Math.min(...n); L.forEach((p, i) => { if (n[i] > b + 1) p.far = 1; }); } }
    m.ready = true;
    return m;
  };

  G.HINT_LAG = 20; // po kiek sekundžių snaiperiui pažymima atlikta misija
  G.DEFAULT_CFG = { map: 0, guests: 18, need: 3, of: 5, time: 210, hints: 0, series: 0 };

  // Kas ypatingose misijose kaskart kitaip: pusė (dir), keičiami eskizai (pair), laikrodžio pradinis ir sutartas laikas. Tas pats minižaidime ir salėje
  G.hands = ([h, m]) => [(h + m / 60) / 6 * Math.PI, m / 30 * Math.PI];
  // Kreidos ženklai: brūkšniai vienetiniame kvadrate (y žemyn). Tą patį piešia šnipas ir tas pats lieka ant statinės
  G.CHALK = ['x', 'ring', 'square', 'tri', 'swirl']; G.CHALK_N = { x: 'X', ring: 'apskritimą', square: 'kvadratą', tri: 'trikampį', swirl: 'sūkurį' };
  G.chalk = k => {
    const arc = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n)), ring = arc(-Math.PI / 2, Math.PI * 1.5, 40, t => [Math.cos(t) * .93, Math.sin(t) * .93]);
    return { x: [[[-.85, -.85], [.85, .85]], [[.85, -.85], [-.85, .85]]], ring: [ring], square: [[[-.78, -.78], [.78, -.78], [.78, .78], [-.78, .78], [-.78, -.78]]], tri: [[[0, -.92], [.92, .68], [-.92, .68], [0, -.92]]], swirl: [arc(0, Math.PI * 3.5, 48, t => { const r = .05 + .92 * t / (Math.PI * 3.5); return [Math.cos(t) * r, Math.sin(t) * r]; })] }[k];
  };
  // natos 0–6; slapta melodija – trys natos, dvi paskutinės vienodos; svečių melodijose dvi vienodos iš eilės niekada neskamba
  const tune = r => { const L = r.shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, 3); return [L[0], L[1], L[1]]; };
  G.jam = r => { const L = []; for (let i = 0, n = 4 + r.int(3); i < n; i++) { let v; do v = r.int(7); while (v === L[i - 1]); L.push(v); } return L; };
  G.vary = seed => {
    const r = G.rng((seed ^ 0x5bd1e995) >>> 0), P2 = Math.PI * 2, gap = (a, b) => { const d = Math.abs(a - b) % P2; return Math.min(d, P2 - d); }, time = () => { let t, a; do { t = [r.int(12), r.int(12) * 5]; a = G.hands(t); } while (gap(a[0], a[1]) < .6); return t; }, far = (a, b) => G.hands(a).every((v, i) => gap(v, G.hands(b)[i]) > .9);
    const from = time(); let to = time(); while (!far(from, to)) to = time(); return { dir: r.int(2) ? 1 : -1, crest: r.pick([45, 90, 90, 135, 180]) * (r.int(2) ? 1 : -1), pair: r.pick([[0, 1], [1, 2], [0, 2]]), from, to, chalk: r.pick(G.CHALK), tune: tune(r) };
  };

  // Kiekvieną raundą statulėlių stalai stovi kitur ir kartais pasukti šonu; užimtoje vietoje buvę pokalbiai persikelia. Vietos iš raundo sėklos, todėl visiems vienodos
  const VAR = new Map();
  G.variant = function (m0, seed) {
    const key = m0.id + seed; if (VAR.has(key)) return VAR.get(key); const base = G.prepareMap(m0), r = G.rng((seed ^ 0x2f6e2b1) >>> 0), X = base.w / 2, Z = base.d / 2, r2 = v => Math.round(v * 20) / 20; let out = base;
    const side = p => Math.abs(Math.sin(p.yaw || 0)) > .5, rect = p => {
      if (p.t === 'prop') { const q = G.PROPS[p.skin], c = base.rot(p, 0, (q.f + q.d + .3) / 2), a = q.s + .32, b = (q.d + .3 - q.f) / 2; return side(p) ? [c.x, c.z, b, a] : [c.x, c.z, a, b]; }
      if (p.t === 'conv') return [p.x, p.z, 1.12, 1.12]; if (p.t === 'piano') return [p.x, p.z, 1.35, 1.6]; if (p.front) return [p.x, Z - .3, .85, .3];
      if (p.t === 'statue') { const c = base.rot(p, 0, .25); return side(p) ? [c.x, c.z, .8, 1.2] : [c.x, c.z, 1.2, .8]; }
      const [w, d] = { bar: [3.1, 2.55], shelf: [2, 1.2], window: [1.9, 1.05], painting: [1.8, 1.7] }[p.t]; return side(p) ? [Math.sign(p.x) * (X - d / 2), p.z, d / 2, w / 2] : [p.x, -Z + d / 2, w / 2, d / 2];
    }, hit = (a, b) => Math.abs(a[0] - b[0]) < a[2] + b[2] - .001 && Math.abs(a[1] - b[1]) < a[3] + b[3] - .001;
    const fix = [...base.places.filter(p => p.t !== 'conv' && p.t !== 'statue').map(rect), ...(base.decor || []).map(d => [d.x, d.z, d.w / 2 + .35, d.d / 2 + .35]), ...[...(base.pillars || []), ...(base.plants || [])].map(p => [p.x, p.z, .4, .4])];
    const block = m => m.places.filter(p => p.t === 'painting' && !p.far && G.isSpec(m, p)).reduce((b, p) => { const cz = Z + Math.max(6, m.w * .6); return Math.min(b, m.places.reduce((n, o) => n + (o === p || o.t === 'window' ? 0 : o.slots.filter(q => { const k = (cz - q.z) / (cz - p.z); return q.z > p.z + .8 && Math.abs(p.x * k - q.x) < .75 && 2.6 - 1.3 * k < 1.7; }).length), 0)); }, 99), b0 = block(base);
    const want = r() < .55; // pusė raundų – su šonu pasuktu stalu
    for (let a = 0; a < 2600 && out === base; a++) {
      const P = base.places.map(({ slots, far, ...p }) => ({ ...p })), T = P.filter(p => p.t === 'statue'), C = P.filter(p => p.t === 'conv'), R = fix.slice(); let ok = true;
      for (const p of T) { let f = 0; for (let k = 0; k < 40 && !f; k++) { p.yaw = a < 1900 ? want ? r.pick([PI / 2, -PI / 2]) : PI : r.pick([PI, PI / 2, -PI / 2]); const s = side(p); p.x = r2(r.range(-X + (s ? .8 : 1.3), X - (s ? .8 : 1.3))); p.z = r2(r.range(-Z + (s ? 1.3 : 1.3), Z - (s ? 1.4 : 1))); const q = rect(p); if (!R.some(o => hit(q, o))) { R.push(q); f = 1; } } if (!f) { ok = false; break; } }
      if (!ok) continue; const mv = []; for (const p of C) { const q = rect(p); if (a % 3 && r() < .5 || R.some(o => hit(q, o))) mv.push(p); else R.push(q); }
      for (const p of mv) { let f = 0; for (let k = 0; k < 30 && !f; k++) { p.x = r2(r.range(-X + 1.2, X - 1.2)); p.z = r2(r.range(-Z + 1.2, Z - 1.2)); const q = rect(p); if (!R.some(o => hit(q, o))) { R.push(q); f = 1; } } if (!f) { ok = false; break; } }
      if (!ok) continue; const m = G.prepareMap({ ...base, places: P, variant: 1, ready: false }), S = m.places.flatMap(p => p.slots.map(q => [q.x, q.z, p.id])); if (block(m) > b0) continue;
      if (S.some((q, i) => S.some((o, j) => j < i && o[2] !== q[2] && Math.hypot(o[0] - q[0], o[1] - q[1]) < .55))) continue;
      const free = (x, z, d) => Math.abs(x) <= X - d && Math.abs(z) <= Z - d && !m.obst.some(o => Math.abs(x - o.x) < o.w / 2 + d && Math.abs(z - o.z) < o.d / 2 + d); if (S.some(q => !free(q[0], q[1], .28))) continue;
      const E = .2, nx = Math.round(m.w / E), nz = Math.round(m.d / E), see = new Uint8Array(nx * nz), fr = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && free((i + .5) * E - X, (j + .5) * E - Z, .3), st = []; for (let i = 0; i < nx * nz && !st.length; i++) if (fr(i % nx, Math.floor(i / nx)) && Math.hypot((i % nx + .5) * E - X - S[0][0], (Math.floor(i / nx) + .5) * E - Z - S[0][1]) < .4) { st.push(i); see[i] = 1; }
      while (st.length) { const c = st.pop(), i = c % nx, j = (c - i) / nx; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (j + v) * nx + i + u; if (fr(i + u, j + v) && !see[n]) { see[n] = 1; st.push(n); } } }
      if (S.some(q => { const i = Math.floor((q[0] + X) / E), j = Math.floor((q[1] + Z) / E); for (let u = -2; u < 3; u++) for (let v = -2; v < 3; v++) if (i + u >= 0 && i + u < nx && j + v >= 0 && j + v < nz && see[(j + v) * nx + i + u]) return false; return true; })) continue;
      out = m;
    }
    VAR.set(key, out); if (VAR.size > 8) VAR.delete(VAR.keys().next().value); return out;
  };

  // Viešai žinoma vakarėlio sudėtis: iš bendros sėklos ją atkuria abu žaidėjai
  G.makeParty = function (seed, cfg) {
    const r = G.rng(seed);
    const ids = r.shuffle(G.GUESTS.map((_, i) => i)).slice(0, cfg.guests);
    const map = G.variant(G.MAPS[cfg.map] || G.MAPS[0], seed);
    const looks = [G.AMBASSADOR, ...ids.map(i => G.GUESTS[i]), G.WAITER];
    const sps = G.specsOf(map.id), sp = sps[G.rng((seed ^ 0x3c6ef372) >>> 0).int(sps.length)], all = sp ? [...G.MISSION_IDS, sp.id] : G.MISSION_IDS, pool = cfg.ms ? all.filter((_, i) => cfg.ms >> i & 1) : all, missions = r.shuffle(pool).slice(0, cfg.of); // cfg.ms – savininko pažymėtos misijos (bitai G.MISSION_IDS tvarka, paskutinis – salės ypatinga); 0 – visos vienodai galimos
    const ord = (a, b) => all.indexOf(a) - all.indexOf(b); missions.sort(ord);
    // provokatoriaus misijos: pusė šnipo sąrašo (apvalinama į viršų), be ryšininko misijų; jei šnipo sąraše jų trūksta, papildoma iš viso sąrašo. ex – ką mato snaiperiai, xn – kiek iš jų ne šnipo
    let pm = [], ex = missions, xn = 0; if (cfg.pr) {
      const q = G.rng((seed ^ 0x5bd1e995) >>> 0), ok = m => m !== 'pass' && m !== 'hand', n = Math.ceil(missions.length / 2); pm = q.shuffle(missions.filter(ok)).slice(0, n);
      for (const L of [pool, all]) if (pm.length < n) pm.push(...q.shuffle(L.filter(m => ok(m) && !pm.includes(m))).slice(0, n - pm.length)); pm.sort(ord); ex = [...missions, ...pm.filter(m => !missions.includes(m))].sort(ord); xn = ex.length - missions.length;
    }
    const statues = []; for (let i = 0; i < map.nStatues; i++) statues.push(i % 3 === 0 ? r.int(6) : (statues[i - 1] + 1 + r.int(2)) % 6);
    return { seed, map, looks, missions, pm, ex, xn, pre: G.needsWho(missions) ? 1 : 0, statues, v: G.vary(seed) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
