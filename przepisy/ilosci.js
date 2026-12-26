/* Przeliczanie ilości w składnikach: "1 1/2 szklanki mąki" × 2 → "3 szklanki mąki".
   Osobny plik, żeby dało się go sprawdzić testem (narzedzia/test-ilosci.js). */
(function (root) {
  "use strict";
  const FR = { "½": 1 / 2, "¼": 1 / 4, "¾": 3 / 4, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 1 / 8, "⅜": 3 / 8, "⅝": 5 / 8, "⅞": 7 / 8 };
  const FCH = Object.keys(FR).join("");
  // 1 1/2 | 1/2 | 1½ | ½ | 1,5 | 1 000 | 12
  const NUM = `(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+\\s?[${FCH}]|[${FCH}]|\\d{1,2}[ \\u00a0]000(?!\\d)|\\d+(?:[.,]\\d+)?)`;
  const RE = new RegExp(`(${NUM})(?:(\\s*[-–—]\\s*)(${NUM}))?`, "g");
  // these numbers describe the product or the dish, they are not amounts
  const NOT_AFTER = /^\s*(%|proc|cm\b|mm\b|°|st\.|stopni|x\s*\d|×\s*\d)/i;
  const NOT_BEFORE = /(\btyp(u|em)?\.?\s*|\bpo\s+|\bnr\s*|[a-ząćęłńóśźż]|\d\s*[x×]\s*|[\d.,\/])$/i;

  function value(s) {
    s = s.trim();
    let m;
    if ((m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/))) return +m[1] + m[2] / m[3];
    if ((m = s.match(/^(\d+)\/(\d+)$/))) return m[1] / m[2];
    if ((m = s.match(new RegExp(`^(\\d*)\\s?([${FCH}])$`)))) return +(m[1] || 0) + FR[m[2]];
    return parseFloat(s.replace(/[ \u00a0]/g, "").replace(",", "."));
  }
  function show(v, metric) {
    if (metric) return String(v >= 20 ? Math.round(v) : Math.round(v * 10) / 10).replace(".", ",");
    const w = Math.floor(v + 0.03), f = v - w;
    if (Math.abs(f) <= 0.03 && w > 0) return String(w);
    for (const c of Object.keys(FR)) if (Math.abs(f - FR[c]) < 0.03) return (w || "") + c;
    return String(Math.round(v * 100) / 100 || v.toPrecision(1)).replace(".", ",");
  }
  /** @returns {{t: string, q: boolean}[]} pieces of the line; q = a number that was recalculated */
  function scaleLine(line, k) {
    if (k === 1) return [{ t: line, q: false }];
    const r = [];
    let last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(line))) {
      const before = line.slice(0, m.index), after = line.slice(m.index + m[0].length);
      const inPar = (before.match(/\(/g) || []).length > (before.match(/\)/g) || []).length;
      if (inPar || NOT_AFTER.test(after) || NOT_BEFORE.test(before)) continue;
      const a = value(m[1]);
      if (!isFinite(a) || a <= 0) continue;
      const metric = /^\s*(\[\?\]\s*)?(g|gr|gram\S*|dag|dkg|deka\S*|ml|kg|l|litr\S*|cl)(?![a-ząćęłńóśźż])/i.test(after);
      const small = /^\s*(\[\?\]\s*)?(kg|l|litr\S*)(?![a-ząćęłńóśźż])/i.test(after);
      const f = v => small ? String(Math.round(v * k * 1000) / 1000).replace(".", ",") : show(v * k, metric);
      if (m.index > last) r.push({ t: line.slice(last, m.index), q: false });
      r.push({ t: f(a) + (m[3] ? m[2] + f(value(m[3])) : ""), q: true });
      last = m.index + m[0].length;
    }
    if (last < line.length) r.push({ t: line.slice(last), q: false });
    return r;
  }
  /** "4 porcje" → 4; "4-6 porcji" → 4; "tortownica 24 cm" → 0 (nothing to count) */
  function portions(y) {
    const m = String(y || "").match(/(\d+)(?:\s*[-–]\s*\d+)?\s*(?:duż\S+ |mał\S+ )?(porc|osob|osób|sztuk|szt|słoik|bułe|bułk|pącz|kotlet|naleśnik|pierog|muffin|babecz|ciast(?:ek|ka|eczk))/i) || String(y || "").match(/^\s*(\d+)\s*$/);
    const n = m ? +m[1] : 0;
    return n > 0 && n <= 200 ? n : 0;
  }

  /* ---------- baking: temperature and time, so that they can stand out ---------- */
  const Q = "(?:\\s*\\[\\?\\])?";
  const TEMP = new RegExp(`(\\d{2,3})${Q}(?:\\s*[-–—]\\s*(\\d{2,3})${Q})?\\s*(?:°\\s*C?|º\\s*C?|stopni\\S*|st\\.|C(?![a-ząćęłńóśźż]))`, "gi");
  const TEMP2 = new RegExp(`temp[a-z]*\\.?\\s*(?:ok\\.?|około)?\\s*(\\d{3})${Q}`, "gi");
  const TIME = new RegExp(`(?:\\d+\\s*(?:h|godz\\S*)\\s*\\d+\\s*min[a-z]*|\\d+(?:[.,]\\d+)?${Q}(?:\\s*[-–—]\\s*\\d+(?:[.,]\\d+)?${Q})?\\s*(?:min(?:ut[a-zęą]*)?|godz[a-z]*|h)(?![a-ząćęłńóśźż]))`, "gi");
  const plain = s => s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const OVEN = /(?:^|[^a-z])(?:(?:u|pod|za|do|wy|przy)?pie(?:c(?!zar|zyw|en)|k(?!lo|ar[^n]))|grill)/;
  /** pieces of the line; hot = temperature or time worth marking */
  function hot(line) {
    const at = [];
    for (const re of [TEMP, TEMP2, TIME]) { re.lastIndex = 0; let m; while ((m = re.exec(line))) if (re === TIME || (+m[1] >= 50 && +m[1] <= 300)) at.push([m.index, m.index + m[0].length, re !== TIME]); }
    at.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const r = [];
    let last = 0;
    for (const [a, b, temp] of at) {
      if (a < last) continue;
      if (a > last) r.push({ t: line.slice(last, a) });
      r.push({ t: line.slice(a, b).replace(/\s+$/, ""), hot: true, temp });
      last = a + r[r.length - 1].t.length;
    }
    if (last < line.length) r.push({ t: line.slice(last) });
    return r;
  }
  // "60-70 minut … u mnie 70 minut" is one time, not two
  const within = (a, b) => { const n = s => s.replace(/,/g, ".").match(/[\d.]+/g).map(Number), x = n(a), y = n(b); return a === b || (y.length > 1 && !/\d\s*(h|godz)/.test(a + " " + b) && x.every(v => v >= Math.min(...y) && v <= Math.max(...y))); };
  /** what to set on the oven: {temp: "180 → 200°C", time: "20 min"}; empty when the recipe does not say */
  function baking(steps) {
    const temps = [], times = [];
    for (const l of String(steps || "").split("\n")) {
      const o = plain(l).replace(/do pieczeni[a-z]*/g, m => "_".repeat(m.length)).search(OVEN);
      if (o < 0) continue;
      let pos = 0;
      for (const p of hot(l)) {
        const from = pos;
        pos += p.t.length;
        if (!p.hot) continue;
        if (p.temp) { const v = p.t.replace(/^\D+/, "").replace(/\s*(°|º|st\.|stopni\S*|C(?![a-z])).*$/i, "").replace(/\s*[-–—]\s*/g, "–").trim(); if (!temps.includes(v)) temps.push(v); }
        else if (from >= o && !times.some(t => within(p.t, t))) times.push(p.t);
      }
    }
    return { temp: temps.length ? temps.slice(0, 3).join(" → ") + "°C" : "", time: times.slice(0, 3).join(" + ") };
  }

  /* ---------- shopping: "25 dkg miodu" → {qty: "25 dkg", name: "miodu"} ---------- */
  const UNIT = "(?:kg|dkg|dag|deka\\S*|gram\\S*|gr|g|ml|cl|litr\\S*|l|szklan\\S*|szkl\\.?|filiżan\\S*|łyżecz\\S*|łyż\\S*|szt\\.?|sztuk\\S*|opakowa\\S*|opak\\.?|op\\.|paczk\\S*|paczek|puszk\\S*|puszek|słoi\\S*|pęcz\\S*|ząb\\S*|kost\\S*|szczypt\\S*|garś\\S*|plast\\S*|główk\\S*|główek|butelk\\S*|kieliszk\\S*|kropl\\S*|kromk\\S*|listk\\S*|liśc\\S*|gałąz\\S*)";
  const AMOUNT = new RegExp(`^((?:ok\\.?\\s*|około\\s+)?${NUM}(?:\\s*[-–—]\\s*${NUM})?(?:\\s*(?:mał|duż|płask|czubat|średni)\\S*(?=\\s+${UNIT}(?:\\s|$)))?(?:\\s*${UNIT}(?=\\s|$))?|szczypt\\S*|garś\\S*|pół\\s+${UNIT}(?=\\s|$))\\s+(\\S.*)$`, "i");
  function shopLine(line) {
    const s = line.replace(/\s*\[\?\]/g, "").replace(/\s+/g, " ").trim();
    const m = s.match(AMOUNT);
    if (m) return { qty: m[1].trim(), name: m[2].trim() };
    const e = s.match(new RegExp(`^(\\D.*?)\\s*[-–—:]\\s*((?:ok\\.?\\s*)?${NUM}(?:\\s*[-–—]\\s*${NUM})?\\s*${UNIT})$`, "i"));
    if (e) return { qty: e[2], name: e[1] };
    // "mąka - 320 g / 2 szklanki": the first amount is enough
    const n = s.match(new RegExp(`^(\\D.*?) [-–—] ((?:ok\\.? |około )?${NUM}.*)$`, "i"));
    return n ? { qty: n[2].split(" / ")[0].trim(), name: n[1] } : { qty: "", name: s };
  }

  /* ---------- which department of the app Zakupy a product belongs to: the same words as in Zakupy ---------- */
  const DICT = {
    veg: "szalotk kolendr botwink kurki szczaw wloszczyzn porzecz zurawin =chrzan pomidor ogor ogórek marchew marchw ziemniak kartof cebul czosn salat kapust papryk brokul kalafior cukini baklazan dyni dynia burak seler pietrusz =por =pory rzodkiew szpinak rukol koper koperk szczypior pieczark grzyb kukurydz fasolk groszek awokado jabl grusz banan pomarancz mandaryn cytryn limonk grejpfrut winogron truskaw malin borowk jagod wisni czeresn sliwk brzoskwin morel nektaryn arbuz melon ananas =kiwi mango granat owoc warzyw imbir natk bazyli miet rabarbar jarmuz szparag ziol kielki kiełki salatk soczewic ciecierzyc pomelo figi daktyl",
    chem: "plyn proszek kapsul mydl szampon odzywk =zel zelu pasta szczoteczk papier recznik chusteczk domestos ludwik wybielacz odplamiacz plukan gabk gabek worki worek folia folie sciereczk scierk dezodorant antyperspir krem balsam golark maszynk podpask tampon pieluch pieluszk patyczk wacik srodek odswiezacz zmywar pran perfum lakier zmywacz serwetk serwetek nawilzacz chusteczki wkladk mopa =mop zarowk baterie bateri tabletk dentyst nic dentystyczn plastr =wc kostk_wc",
    dairy: "margaryn kremowk mlek mleko mleka =masla =ser =sera serek serki serow twarog twarozek jogurt kefir maslank smietan smietank =maslo masla =jaja =jajka jajek jajk mozzarel parmezan =feta fety gouda camembert brie skyr mascarpone ricott halloumi =maslanka",
    meat: "mies kurczak kurczk indyk wolow wieprz schab karkow boczek boczk szynk kielbas parowk paroweczk salam kabanos poledwic mielon filet =udka udek udko skrzydel golonk zeberk watrob watrobk pasztet wedlin baleron =ryba ryby rybn losos dorsz tunczyk sledz sledzi makrel krewetk pstrag mintaj kacz cielec cielecin jagniec =stek steki burger kotlet gulasz rostbef antrykot mortadel",
    other: "=make =maki chleb bulk bagiet rogal =sok soki soku =woda wody wode makaron =ryz ryzu kasz =maka maki cukier =sol soli kawa kawy herbat =olej oleju oliw ketchup majonez musztard piwo =wino wina czekolad ciast ciastk chips platki musli dzem miod orzech przypraw pieprz =ocet sos =kawe karma kakao napoj lody pizza paluszk krakers baton wafl budyn galaret drozdz"
  };
  const PHRASES = [
    ["mleczko do czyszcz", "chem", 4], ["papier toaletow", "chem", 4], ["recznik papier", "chem", 4],
    ["sol do zmywar", "chem", 4], ["plyn do", "chem", 4], ["pasta do zebow", "chem", 4],
    ["mleko kokos", "other", 3], ["mleko owsian", "other", 3], ["mleko roslin", "other", 3], ["mleko sojow", "other", 3],
    ["sok z", "other", 3], ["pianka do golen", "chem", 4], ["tabletki do", "chem", 4], ["chusteczki naw", "chem", 4],
    ["kostka do wc", "chem", 4], ["kostki do wc", "chem", 4], ["kremowk", "dairy", 4], ["maslo orzech", "other", 4], ["jogurt rosl", "other", 3]
  ];
  const RULES = [];
  for (const [cat, list] of Object.entries(DICT)) for (const w of plain(list).split(/\s+/)) RULES.push(w[0] === "=" ? { cat, exact: w.slice(1) } : { cat, stem: w });
  function shopCat(text) {
    const t = plain(text).trim(), score = { veg: 0, dairy: 0, meat: 0, other: 0, chem: 0 };
    for (const [p, cat, w] of PHRASES) if (t.includes(p)) score[cat] += w;
    t.split(/[^a-z0-9]+/).filter(Boolean).forEach((word, i) => {
      const r = RULES.find(r => r.exact ? word === r.exact : r.stem.length >= 3 && word.startsWith(r.stem));
      if (r) score[r.cat] += i ? 1 : 2;
    });
    const best = Object.keys(score).reduce((a, c) => score[c] > score[a] ? c : a);
    return score[best] ? best : "other";
  }

  const api = { scaleLine, portions, hot, baking, shopLine, shopCat };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Ilosci = api;
})(this);
