/* Przepis jako PDF (A4): prawdziwy tekst z polskimi literami, rysunek albo zdjęcie potrawy, szkice z kartki.
   Biblioteka jsPDF (MIT) i czcionka wczytują się dopiero przy pierwszym użyciu. */
"use strict";
(function (root) {
  const INK = "#26302b", MUTED = "#69695f", BRICK = "#b04e2c", GREEN = "#3f5a4c", LINE = "#e4e1d9", PALE = "#dde6dc", SOFT = "#f9e6db";
  const W = 210, H = 297, M = 18, BOT = H - 20, PT = 0.3528; // mm; PT: one point in mm
  const FR = { "⅓": "1/3", "⅔": "2/3", "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5", "⅙": "1/6", "⅚": "5/6", "≈": "ok. ", "‑": "-", "‐": "-", "‒": "–", "―": "—", "\u00a0": " ", "\u202f": " ", "\u2009": " ", "º": "°" };
  // characters that the font does not have (emoji and the like) would print as empty boxes
  const clean = s => String(s || "").normalize("NFC").replace(/ ?\[\?\]/g, " (?)").replace(/(\d)([⅓⅔⅕⅖⅗⅘⅙⅚])/g, "$1 $2").replace(/[⅓⅔⅕⅖⅗⅘⅙⅚≈‑‐‒―\u00a0\u202f\u2009º]/g, c => FR[c])
    .replace(/[^\u0020-\u007e\u00a1-\u00ac\u00ae-\u0113\u0116-\u0127\u012a\u012b\u012e-\u0137\u0139-\u013e\u0141-\u0148\u014a-\u014d\u0150-\u0161\u0164\u0165\u0168-\u017e\u0218-\u021b\u2013\u2014\u2018-\u201a\u201c-\u201e\u2020-\u2022\u2026\u2044\u20ac\u2122\u215b-\u215e\u2190-\u2193\u2212\u2264\u2265]/g, "").replace(/ {2,}/g, " ").trim();
  let lib = null;
  const load = () => lib || (lib = (async () => {
    if (!root.jspdf) await new Promise((ok, bad) => { const s = document.createElement("script"); s.src = "vendor/jspdf.js"; s.onload = ok; s.onerror = () => { s.remove(); bad(new Error("Nie udało się wczytać programu do PDF. Sprawdź połączenie.")); }; document.head.append(s); });
    const font = async f => {
      const r = await fetch("vendor/" + f);
      if (!r.ok) throw new Error("Nie udało się wczytać czcionki do PDF.");
      let s = ""; const b = new Uint8Array(await r.arrayBuffer());
      for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
      return btoa(s);
    };
    const [n, b] = await Promise.all([font("figtree-pdf.ttf"), font("figtree-pdf-bold.ttf")]);
    return { jsPDF: root.jspdf.jsPDF, n, b };
  })().catch(e => { lib = null; throw e; }));

  const image = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  /** Part of a picture (percent) on a coloured ground with round corners, as JPEG. */
  function cut(img, part, ratio, px, ground, pad) {
    const iw = img.naturalWidth || 512, ih = img.naturalHeight || 512;
    let x = part.x / 100 * iw, y = part.y / 100 * ih, w = part.w / 100 * iw, h = part.h / 100 * ih;
    if (ratio) { if (w / h > ratio) { x += (w - h * ratio) / 2; w = h * ratio; } else { y += (h - w / ratio) / 2; h = w / ratio; } }
    const c = document.createElement("canvas"), k = Math.min(1, px / Math.max(w, h)), g = c.getContext("2d");
    c.width = Math.max(1, Math.round((pad ? px : w * k))); c.height = Math.max(1, Math.round(pad ? px : h * k));
    const r = Math.min(c.width, c.height) * 0.07;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.beginPath(); g.moveTo(r, 0); g.arcTo(c.width, 0, c.width, c.height, r); g.arcTo(c.width, c.height, 0, c.height, r); g.arcTo(0, c.height, 0, 0, r); g.arcTo(0, 0, c.width, 0, r); g.closePath(); g.clip();
    g.fillStyle = ground || "#fff"; g.fillRect(0, 0, c.width, c.height);
    const p = (pad || 0) * px;
    g.drawImage(img, x, y, w, h, p, p, c.width - 2 * p, c.height - 2 * p);
    return { data: c.toDataURL("image/jpeg", 0.85), ratio: c.width / c.height };
  }

  /**
   * d: { title, meta: [], bake: [[label, value]], ing: [{h, t}], ingNote, steps: [{h, t, art: [{src, x, y, w, h}]}], top: [art], note, src, dish: address | "", svg, ground }
   * @returns {Promise<{blob: Blob, pages: number}>}
   */
  async function make(d) {
    const full = await draw(d, 1);
    // smaller sketches when that saves the second sheet
    if (full.pages !== 2 || !((d.top || []).length || d.steps.some(s => (s.art || []).length))) return full;
    const small = await draw(d, 0.66);
    return small.pages === 1 ? small : full;
  }
  async function draw(d, scale) {
    const L = await load(), doc = new L.jsPDF({ unit: "mm", format: "a4", compress: true });
    doc.addFileToVFS("n.ttf", L.n); doc.addFont("n.ttf", "F", "normal"); doc.addFileToVFS("b.ttf", L.b); doc.addFont("b.ttf", "F", "bold");
    doc.setProperties({ title: clean(d.title), creator: "Przepisy" });
    doc.setLanguage("pl");
    const cache = {}, pic = src => cache[src] || (cache[src] = image(src));
    const set = (size, bold, color) => { doc.setFont("F", bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(color || INK); };
    const wrap = (t, w) => doc.splitTextToSize(clean(t), w);
    let y = M;
    const page = () => { doc.addPage(); y = M; };
    const room = h => { if (y + h > BOT && y > M) page(); };
    /** Lines of text from y down, over pages; keep = height that must fit together with the first line. */
    const text = (t, x, w, size, bold, color, lead) => {
      set(size, bold, color);
      const lh = size * PT * (lead || 1.4), ls = wrap(t, w);
      ls.forEach((l, i) => { if (y + lh > BOT) { page(); set(size, bold, color); } doc.text(l, x, y + size * PT); y += lh; });
    };
    const height = (t, w, size, bold, lead) => { set(size, bold); return wrap(t, w).length * size * PT * (lead || 1.4); };
    const heading = (t, need) => { y += 5; room(9 + (need || 8)); text(t, M, W - 2 * M, 14, true, INK, 1.3); y += 2; };
    const art = async (list, x) => {
      for (const a of list || []) {
        const i = await pic(a.src);
        if (!i) continue;
        const c = cut(i, a, 0, 900), h = Math.min(45, 75 / c.ratio) * scale, w = h * c.ratio;
        room(h + 4); doc.addImage(c.data, "JPEG", x, y + 1, w, h); y += h + 5;
      }
    };

    // title on the left, the dish on the right
    const S = 42, all = { x: 0, y: 0, w: 100, h: 100 }, dish = d.dish && await pic(d.dish);
    const photo = dish ? cut(dish, all, 1, 700) : null;
    let side = photo;
    if (!side && d.svg) { const i = await image("data:image/svg+xml;charset=utf-8," + encodeURIComponent(d.svg)); if (i) side = cut(i, all, 0, 500, d.ground, 0.16); }
    if (side) doc.addImage(side.data, "JPEG", W - M - S, M, S, S);
    const tw = W - 2 * M - (side ? S + 8 : 0);
    text(d.title, M, tw, 24, true, INK, 1.15); y += 1.5;
    if (d.meta.length) text(d.meta.join("  ·  "), M, tw, 11, false, MUTED);
    if (d.bake.length) {
      y += 3;
      const bw = Math.min(58, (tw - 4 * (d.bake.length - 1)) / d.bake.length);
      const hs = d.bake.map(b => height(b[1], bw - 8, 12, true, 1.25)), bh = 9.5 + Math.max(...hs);
      d.bake.forEach(([l, v], i) => {
        const x = M + i * (bw + 4), top = y;
        doc.setFillColor(SOFT); doc.roundedRect(x, y, bw, bh, 2.5, 2.5, "F");
        set(8.5, false, BRICK); doc.text(clean(l), x + 4, y + 5.2);
        y += 6.3; text(v, x + 4, bw - 8, 12, true, INK, 1.25); y = top;
      });
      y += bh;
    }
    if (side) y = Math.max(y, M + S);
    y += 2;
    await art(d.top, M);

    if (d.ing.length) {
      heading("Składniki");
      if (d.ingNote) { text(d.ingNote, M, W - 2 * M, 9.5, false, MUTED); y += 1; }
      const gap = 10;
      let two = d.ing.length > 7, cw = two ? (W - 2 * M - gap) / 2 : W - 2 * M;
      const size = x => height(x.t, cw - (x.h ? 0 : 5), 11, x.h, 1.35) + (x.h ? 4.2 : 1.6);
      let hs = d.ing.map(size);
      const sum = hs.reduce((a, b) => a + b, 0);
      // too long for one page: whole width instead of columns
      if (two && sum / 2 + 12 >= BOT - M) { two = false; cw = W - 2 * M; hs = d.ing.map(size); }
      const item = (x, left, first) => {
        if (x.h) { if (!first) y += 2.2; text(x.t, left, cw, 11, true, BRICK, 1.35); y += 2; return; }
        doc.setFillColor(BRICK); doc.circle(left + 1.2, y + 2.7, 0.75, "F");
        text(x.t, left + 5, cw - 5, 11, false, INK, 1.35); y += 1.6;
      };
      if (two) {
        // the break nearest to the half, never right after a heading
        let best = 1, run = 0, diff = Infinity;
        hs.forEach((h, i) => { run += h; if (i < hs.length - 1 && !d.ing[i].h && Math.abs(run - sum / 2) < diff) { diff = Math.abs(run - sum / 2); best = i + 1; } });
        const a = hs.slice(0, best).reduce((p, q) => p + q, 0);
        room(Math.max(a, sum - a) + 2);
        const top = y; let end = y;
        d.ing.slice(0, best).forEach((x, i) => item(x, M, !i)); end = y; y = top;
        d.ing.slice(best).forEach((x, i) => item(x, M + cw + gap, !i)); y = Math.max(end, y);
      } else d.ing.forEach((x, i) => { room(hs[i] + (x.h ? 8 : 0)); item(x, M); });
    }

    if (d.steps.length) {
      heading("Przygotowanie", 14);
      let n = 0;
      for (const s of d.steps) {
        if (s.h) { y += 1.5; room(16); text(s.t, M, W - 2 * M, 11.5, true, BRICK); y += 1.5; }
        else {
          // a short step stays in one piece, a long one may go over to the next page
          room(Math.min(height(s.t, W - 2 * M - 10, 11.5), 24));
          doc.setFillColor(PALE); doc.circle(M + 3, y + 3, 3, "F");
          set(9.5, true, GREEN); doc.text(String(++n), M + 3, y + 3, { align: "center", baseline: "middle" });
          text(s.t, M + 10, W - 2 * M - 10, 11.5); y += 2.6;
        }
        await art(s.art, M + 10);
      }
    }
    if (d.note) { heading("Notatki"); for (const l of d.note.split("\n")) text(l, M, W - 2 * M, 11.5); }
    if (d.src) {
      heading("Skąd");
      const link = /^https?:\/\//i.test(d.src), top = y, p = doc.getNumberOfPages();
      text(link ? d.src.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "") : d.src, M, W - 2 * M, 10.5, false, link ? "#2f6aa3" : INK);
      if (link && p === doc.getNumberOfPages()) doc.link(M, top, W - 2 * M, y - top, { url: d.src });
    }
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i); doc.setDrawColor(LINE); doc.setLineWidth(0.2); doc.line(M, H - 15, W - M, H - 15);
      set(8.5, false, MUTED); doc.text(pages > 1 ? clean(d.title).slice(0, 80) : "Przepisy", M, H - 10.5);
      if (pages > 1) doc.text(`${i} / ${pages}`, W - M, H - 10.5, { align: "right" });
    }
    return { blob: doc.output("blob"), pages };
  }
  root.Pdf = { make, clean };
})(this);
