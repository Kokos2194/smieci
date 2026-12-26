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
  const api = { scaleLine, portions };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Ilosci = api;
})(this);
