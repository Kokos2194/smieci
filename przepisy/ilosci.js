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
        else if (from >= o && !times.includes(p.t)) times.push(p.t);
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
    return e ? { qty: e[2], name: e[1] } : { qty: "", name: s };
  }

  const api = { scaleLine, portions, hot, baking, shopLine };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Ilosci = api;
})(this);
