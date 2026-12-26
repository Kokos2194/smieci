/* Ze składnika robi zwykłą nazwę do kupienia: "1 1/2 szklanki (240 g) mąki pszennej" → "mąka pszenna".
   Test: narzedzia/test-ilosci.js. Nowe słowo: dopisz "nazwa: formy" w odpowiednim wierszu. */
(function (root) {
  "use strict";
  // name on the list: other forms met in recipes (Polish letters do not matter)
  const WORDS = `
mąka: mąki mąkę; cukier: cukru; cukier puder: cukru_pudru cukier_puder; cukier kryształ: kryształu kryształ cukru_kryształu; sól: soli; pieprz: pieprzu; masło: masła; margaryna: margaryny; smalec: smalcu; olej: oleju; oliwa: oliwy; mleko: mleka; woda: wody;
jajka: jajko jajek jaja jaj jajo żółtko żółtka żółtek białko białka białek; śmietana: śmietany śmietanę; śmietanka: śmietanki; kremówka: kremówki; jogurt: jogurtu; kefir: kefiru; maślanka: maślanki; twaróg: twarogu; ser: sera; ser: sery; serek: serka serki; mascarpone: mascarpone; ricotta: ricotty; feta: fety; mozzarella: mozzarelli; parmezan: parmezanu; gouda: goudy; camembert: camemberta;
drożdże: drożdży; proszek: proszku; soda: sody; budyń: budyniu; galaretka: galaretki galaretek; żelatyna: żelatyny; kakao: kakao; czekolada: czekolady; kawa: kawy; herbata: herbaty; miód: miodu; syrop: syropu; dżem: dżemu; marmolada: marmolady; powidła: powideł; konfitura: konfitury; nutella: nutelli; wafle: wafli; biszkopty: biszkoptów; herbatniki: herbatników; krówki: krówek; bezy: bez bezów; masa: masy;
kasza: kaszy; kasza manna: kaszy_manny kasza_manna; płatki: płatków; ryż: ryżu; makaron: makaronu; chleb: chleba; bułka: bułki bułek; bułka tarta: bułki_tartej bułka_tarta; tortilla: tortille tortilli; ciasto: ciasta; skrobia: skrobi; krochmal: krochmalu; otręby: otrębów; bulion: bulionu; kostka rosołowa: kostki_rosołowej kostki_rosołowe kostek_rosołowych kostka_rosołowa; rosół: rosołu; mak: maku; sezam: sezamu; słonecznik: słonecznika; wiórki: wiórków; aromat: aromatu; olejek: olejku;
cynamon: cynamonu; goździki: goździków goździk; imbir: imbiru; kardamon: kardamonu; wanilia: wanilii; laska wanilii: laski_wanilii laska_wanilii; gałka muszkatołowa: gałki_muszkatołowej gałki_muszkatołowe gałka_muszkatołowa; przyprawa: przyprawy; kurkuma: kurkumy; kminek: kminku; kmin: kminu; majeranek: majeranku; oregano: oregano; bazylia: bazylii; tymianek: tymianku; rozmaryn: rozmarynu; curry: curry; chili: chili; zioła: ziół; liść laurowy: liścia_laurowego liście_laurowe liści_laurowych listki_laurowe listek_laurowy liść_laurowy; ziele angielskie: ziela_angielskiego ziele_angielskie; gorczyca: gorczycy; ocet: octu; musztarda: musztardy; ketchup: ketchupu; majonez: majonezu; sos: sosu; przecier: przecieru; koncentrat: koncentratu; passata: passaty; kapary: kaparów; oliwki: oliwek oliwka; chrzan: chrzanu; kwasek: kwasku;
ziemniaki: ziemniak ziemniaków ziemniaka; marchewka: marchewki marchewek marchwi marchew; pietruszka: pietruszki pietruszek; natka pietruszki: natki_pietruszki natka_pietruszki pęczek_pietruszki; seler: selera selery; por: pora pory porów; cebula: cebuli cebule cebul cebulka cebulki; szalotka: szalotki szalotek; czosnek: czosnku; szczypiorek: szczypiorku; szczypior: szczypioru; koperek: koperku; koper: kopru; kolendra: kolendry; mięta: mięty; pomidory: pomidor pomidorów pomidora; pomidorki: pomidorków; ogórki: ogórek ogórków ogórka; papryka: papryki papryk paprykę; cukinia: cukinii cukinie; bakłażan: bakłażana bakłażany bakłażanów; dynia: dyni dynię; kapusta: kapusty; kalafior: kalafiora; brokuł: brokuła brokuły brokułów; buraki: burak buraków buraka; botwinka: botwinki; szpinak: szpinaku; sałata: sałaty; rukola: rukoli; rzodkiewki: rzodkiewka rzodkiewek; fasola: fasoli; fasolka: fasolki; groszek: groszku; groch: grochu; kukurydza: kukurydzy; ciecierzyca: ciecierzycy; soczewica: soczewicy; pieczarki: pieczarek pieczarka; grzyby: grzybów; kurki: kurek; szparagi: szparagów; awokado: awokado; szczaw: szczawiu; rabarbar: rabarbaru; włoszczyzna: włoszczyzny;
jabłka: jabłko jabłek jabłka; gruszki: gruszka gruszek; śliwki: śliwek śliwka; wiśnie: wiśni; czereśnie: czereśni; truskawki: truskawek; maliny: malin; jagody: jagód; borówki: borówek; porzeczki: porzeczek; cytryna: cytryny cytryn; limonka: limonki limonek; pomarańcza: pomarańczy pomarańcze; banany: banan banana bananów; ananas: ananasa; brzoskwinie: brzoskwiń brzoskwinia; morele: moreli; winogrona: winogron; żurawina: żurawiny; rodzynki: rodzynek; daktyle: daktyli; figi: fig; orzechy: orzechów; migdały: migdałów; skórka: skórki; sok: soku; owoce: owoców;
mięso: mięsa; kurczak: kurczaka; pierś: piersi; pierś z kurczaka: piersi_z_kurczaka pierś_z_kurczaka filet_z_kurczaka filetu_z_kurczaka; udka: udek udko; skrzydełka: skrzydełek; indyk: indyka; wołowina: wołowiny; wieprzowina: wieprzowiny; schab: schabu; karkówka: karkówki; łopatka: łopatki; żeberka: żeberek; boczek: boczku; szynka: szynki; kiełbasa: kiełbasy; parówki: parówek; kabanosy: kabanosów; wędlina: wędliny; łosoś: łososia; dorsz: dorsza; tuńczyk: tuńczyka; śledzie: śledzi; krewetki: krewetek krewetka; ryba: ryby; filet: filetu filety filetów;
wino: wina; piwo: piwa; wódka: wódki; spirytus: spirytusu; rum: rumu; likier: likieru; lody: lodów; bita śmietana: bitej_śmietany bita_śmietana`;
  const plain = s => s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const ONE = new Map(), MANY = new Map();
  for (const e of WORDS.split(";")) {
    const [name, forms] = e.split(":").map(x => x.trim());
    for (const f of [name.replace(/ /g, "_"), ...forms.split(/\s+/)]) (f.includes("_") ? MANY : ONE).set(plain(f).replace(/_/g, " "), name);
  }
  // amounts, containers and pieces: not what is bought
  const UNIT = /^(k?g|dk?g|dag|dek\w*|gram\w*|gr|ml|cl|l|litr\w*|szkl\w*|filizan\w*|kubk\w*|kubek|lyz\w*|szt\w*|op|opak\w*|paczk\w*|paczek|paczus\w*|torebk\w*|torebek|puszk\w*|puszek|sloi\w*|pecz\w*|zab(ek|ki|kow|ka)|kost(ka|ki|ek|ke)|szczypt\w*|garsc\w*|plast\w*|glow\w*|butel\w*|kielisz\w*|kropl\w*|kropel|krom\w*|list(ek|ki|kow)|galaz\w*|kawal\w*|lodyg\w*|korzen\w*|baldach\w*|ziaren\w*|ziarn\w*|tablicz\w*|troch\w*|odrobin\w*|ok|okolo|pol|poltora|kilka|kilku|niecal\w*|czubat\w*|czubk\w*|plask\w*|x|i|na|lub|ew|jedn\w+|dwa|dwie|dwoch|trzy|cztery|piec|szesc)$/;
  // how big or in what state: the shop sells the product itself
  const STATE = /^(sredni\w*|duz\w+|mal(y|e|a|ego|ej|ych)|wieksz\w+|mniejsz\w+|swiez\w+|zimn\w+|ciepl\w+|letni\w*|goracych|goracej|cal(e|y|a|ych|ego|ej)|surow\w+|dojrzal\w+|ladn\w+|(roz|s)topion\w+|miekk\w+|ugotowan\w+|(po|u)siekan\w+|(po|s)krojon\w+|star(ty|ta|te|tej|tego|tych)|(u)?tart(y|a|e|ej|ego|ych)|utart\w+|niepeln\w+|pokruszon\w+|zwykl\w+|obran\w+|zmielon\w+|przesian\w+|wyplukan\w+|drobno|grubo|swiezo|dobrze|najlepiej|okol\w*)$/;
  const ADJ = /(ej|iego|ego|ych|ich|y|i|a|ie|e)$/;
  /** adjective in the form that fits the name: "pszennej" + "mąka" → "pszenna" */
  function agree(w, name) {
    if (w.length < 5 || ONE.has(plain(w)) || !/^[\p{Ll}-]+$/u.test(w) || !ADJ.test(w)) return w;
    const st = w.replace(ADJ, "").replace(/([kg])i$/, "$1"), kg = /[kg]$/.test(st), first = name.split(" ")[0];
    if (/^(jajka|jabłka|udka|żeberka|skrzydełka|powidła|zioła|winogrona)$/.test(first) || /[yieo]$/.test(first)) return st + (kg ? "ie" : "e");
    return st + (/a$/.test(first) ? "a" : kg ? "i" : "y");
  }
  /** one product → {name, known} */
  function product(text) {
    let w = text.split(/\s+/).filter(Boolean);
    const skip = x => /^[\d½¼¾⅓⅔⅛.,/–—-]+$/.test(x) || /^\d+(k?g|dk?g|dag|ml|l)$/i.test(x) || UNIT.test(plain(x).replace(/\.$/, "")) || STATE.test(plain(x));
    const phrase = i => { for (const n of [3, 2]) { const k = plain(w.slice(i, i + n).join(" ")); if (i + n <= w.length && MANY.has(k)) return [MANY.get(k), n]; } const k = plain(w[i]); return ONE.has(k) ? [ONE.get(k), 1] : null; };
    while (w.length > 1 && skip(w[0]) && !phrase(0)) w.shift();
    let at = -1, hit = null;
    // the product is the first known word before "do", "z", "w"…
    for (let i = 0; i < w.length && !hit; i++) { if (i && /^(do|z|ze|w|we|bez|od|na|o)$/i.test(w[i])) break; hit = phrase(i); at = i; }
    if (!hit) return { name: w.join(" "), known: false };
    const [name, n] = hit, out = [];
    w.slice(0, at).filter(x => !skip(x)).forEach(x => out.push(agree(x, name)));
    out.push(name);
    let rest = false;
    for (const x of w.slice(at + n)) {
      if (/^(do|z|ze|w|we|bez|od|na|o|typ|typu)$/i.test(x)) rest = true;
      if (rest || !STATE.test(plain(x))) out.push(rest ? x : agree(x, name));
    }
    return { name: out.join(" "), known: true };
  }
  /** a line of ingredients → names to buy, usually one; "sól i pieprz" gives two */
  function names(line) {
    let s = line.replace(/\[\?\]/g, " ").replace(/\([^)]*\)?/g, " ").replace(/\s+/g, " ").trim();
    // "mąka - 320 g / 2 szklanki", "masło, zimne", "jabłka np. renety", "olej do smażenia"
    s = s.replace(/\s+[-–—]\s.*$/, "").replace(/:\s*\d.*$/, "").replace(/\s*\b(np\.|ew\.|ewentualnie|według|wedle|wg|plus).*$/i, "").replace(/\s+do (smaż|posyp|podsyp|dekor|posmar|wysmar|natłuszcz|podani|smak|formy|obtocz|panier)\S*.*$/i, "").replace(/\s+(na wierzch|na twardo|na miękko|do smaku|opcjonalnie)$/i, "").trim() || s;
    const parts = s.split(/\s*,\s*(?!\d)|\s+i\s+(?!\d)|\s+oraz\s+/).filter(Boolean), got = parts.map(product);
    if (parts.length > 1 && got.every(x => x.known)) return [...new Set(got.map(x => x.name))];
    s = s.split(/,\s+/)[0];
    const or = s.split(/\s+(?:lub|albo)\s+/).filter(Boolean).map(x => product(x).name);
    return [[...new Set(or)].join(" lub ") || line.trim()];
  }
  const api = { names };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Produkty = api;
})(this);
