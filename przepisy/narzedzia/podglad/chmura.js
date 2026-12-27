/* Podgląd na claude.ai: zamiast api.php przepisy trzyma baza strony, zdjęcia pliki strony, a czyta je Claude osoby, która ogląda stronę.
   Składa to zbuduj.js. Na NAS ten plik nie jest potrzebny. */
"use strict";
window.PRZ_CLOUD = (() => {
  const CATS = ["zupy", "obiady", "salatki", "przekaski", "sniadania", "ciasta", "desery", "pieczywo", "przetwory", "napoje", "inne"];
  const TRASH = 60 * 864e5, STALE = 30 * 6e4, LEASE = 6e4;
  const err = (m, code, data) => Object.assign(new Error(m), { code: code || 0, data: data || {} });
  const line = (s, n) => String(s == null ? "" : s).replace(/[\s\u200b-\u200f\u2028-\u202e\ufeff]+/g, " ").trim().slice(0, n);
  const many = (s, n) => String(s == null ? "" : s).split(/\r\n|\r|\n/).map(l => line(l, 3000)).filter(Boolean).join("\n").slice(0, n);
  const clean = r => ({ title: line(r.title, 160), cat: CATS.includes(r.cat) ? r.cat : "inne", yield: line(r.yield, 80), time: line(r.time, 60),
    ing: many(r.ing, 12000), steps: many(r.steps, 30000), note: many(r.note, 5000), src: line(r.src, 1000) });
  const PH = /^[\w-]{8,64}\.[\w-]{8,64}$/; // id of the photo and of its small copy
  const photos = l => (Array.isArray(l) ? l : []).filter(p => p && PH.test(p.id)).slice(0, 8).map(p => ({ id: p.id, k: p.k === "dish" ? "dish" : "card" }));
  const pct = (v, m) => Math.max(0, Math.min(m == null ? 100 : m, Math.round((+v || 0) * 10) / 10));
  const art = (l, ph) => (Array.isArray(l) ? l : []).filter(a => a && ph.some(p => p.id === a.p)).map(a => { const x = pct(a.x), y = pct(a.y); return { p: a.p, x, y, w: pct(a.w, 100 - x), h: pct(a.h, 100 - y), s: Math.max(0, Math.min(300, a.s | 0)) }; }).filter(a => a.w >= 2 && a.h >= 2).slice(0, 6);
  const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, "0")).join("");
  const dev = (() => { try { const k = "prz-dev", v = localStorage.getItem(k) || newId(); localStorage.setItem(k, v); return v; } catch (e) { return newId(); } })();
  const tab = newId();

  let db, assets, sample, img = null, rev = 0, changed = () => {};
  const shop = new Map(), shopCol = () => db.collection("shop");
  const map = new Map(), blobs = new Map();
  const col = () => db.collection("recipes");
  const dbErr = e => err({ quota_exceeded: "Skończyło się miejsce w podglądzie.", invalid_argument: "Masz tu tylko prawo do oglądania. Właściciel może dać Ci prawo edycji.",
    revoked: "Podgląd stracił połączenie. Odśwież stronę.", not_granted: "Podgląd stracił połączenie. Odśwież stronę." }[e && e.code] || "Nie udało się zapisać. Spróbuj jeszcze raz.");
  // one write at a time for one recipe
  const chain = new Map();
  function put(id, data) {
    const p = (chain.get(id) || Promise.resolve()).catch(() => {}).then(async () => {
      const cur = map.get(id), next = Object.assign({}, cur, data);
      try { if (cur) await col().doc(id).update(data); else await col().doc(id).set(next); } catch (e) { throw dbErr(e); }
      map.set(id, next); rev++;
    });
    chain.set(id, p);
    return p;
  }

  /* ---------- start ---------- */
  async function open(onChange) {
    changed = onChange;
    const use = n => window.claude && window.claude.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
    const all = Promise.all([use("db"), use("assets"), use("sample")]);
    db = await use("db");
    if (!db) throw err("Nie można otworzyć podglądu. Otwórz link w przeglądarce, w której jesteś zalogowany w Claude.");
    all.then(async ([, a, s]) => {
      assets = a; sample = s;
      img = s ? await s.limits().then(l => l.images || null, () => null) : null;
      rev++; changed(); work();
    });
    shopCol().onSnapshot(snap => {
      shop.clear();
      snap.docs.forEach(d => { if (/^[a-f0-9]{16}$/.test(d.id)) shop.set(d.id, d.data()); });
      rev++; changed();
    }, () => {});
    await new Promise((ok, no) => {
      const t = setTimeout(() => no(err("Baza podglądu nie odpowiada. Odśwież stronę.")), 20000);
      col().onSnapshot(snap => {
        map.clear();
        snap.docs.forEach(d => { if (/^[a-f0-9]{16}$/.test(d.id)) map.set(d.id, Object.assign({}, d.data())); });
        rev++;
        if (!snap.metadata.fromCache || snap.docs.length) { clearTimeout(t); ok(); }
        changed();
      }, e => { clearTimeout(t); no(dbErr(e)); });
    });
  }
  const row = (id, r) => {
    const o = Object.assign({ id, fav: false, err: "", by: "", at: 0, upd: 0, del: 0, st: "ok", src: "" }, clean(r), { photos: photos(r.photos), art: art(r.art, photos(r.photos)), pic: /^[a-z]{0,20}$/.test(r.pic || "") ? r.pic || "" : "", fav: r.fav === true,
      st: ["ok", "check", "queued", "error", "photo"].includes(r.st) ? r.st : "ok", err: line(r.err, 400), at: +r.at || 0, upd: +r.upd || 0, del: +r.del || 0 });
    if (o.st === "queued" && !running.has(id) && Date.now() - o.upd > STALE) { o.st = "error"; o.err = "Odczyt został przerwany, bo strona była zamknięta."; }
    return o;
  };
  const list = () => [...map].map(([id, r]) => row(id, r)).filter(r => !r.del || Date.now() - r.del < TRASH).sort((a, b) => b.at - a.at);

  const shopList = () => [...shop].map(([id, x]) => ({ id, name: line(x.name, 200), qty: line(x.qty, 60), rid: line(x.rid, 16), line: line(x.line, 3000), done: x.done ? 1 : 0, at: +x.at || 0 })).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));

  /* ---------- the same actions as in api.php ---------- */
  async function api(a, b) {
    const id = b.id, r = map.get(id), now = Date.now();
    if (a === "state") return { ok: true, rev: String(rev), recipes: list(), shop: shopList(), me: "", names: [], ai: !!img };
    if (a.startsWith("shop_")) {
      try {
        if (a === "shop_add") for (const [i, x] of b.items.entries()) { const d = { name: line(x.name, 200), qty: line(x.qty, 60), rid: line(x.rid, 16), line: line(x.line, 3000), done: 0, at: now + i }; await shopCol().doc(x.id).set(d); shop.set(x.id, d); }
        else for (const i of b.ids) if (a === "shop_del") { await shopCol().doc(i).delete(); shop.delete(i); } else if (shop.has(i)) { const d = Object.assign({}, shop.get(i), { done: b.done ? 1 : 0 }); await shopCol().doc(i).set(d); shop.set(i, d); }
      } catch (e) { throw dbErr(e); }
      rev++;
      return { ok: true };
    }
    if (a === "work") { work(); return { ok: true }; }
    if (a === "photo_add") {
      if (!assets) throw err("Zdjęcia może tu dodawać właściciel i osoby z prawem edycji.");
      const blob = s => new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))], { type: "image/jpeg" });
      try {
        const big = blob(b.image), x = await assets.upload(big), t = await assets.upload(blob(b.thumb));
        const pid = x.id + "." + t.id;
        blobs.set(pid, big);
        return { ok: true, id: pid };
      } catch (e) { throw err(e && e.code === "quota_or_state" ? "Skończyło się miejsce na zdjęcia w podglądzie." : "Nie udało się wysłać zdjęcia. Spróbuj jeszcze raz."); }
    }
    if (a === "draft") {
      if (!r) await put(id, Object.assign(clean({ title: "Kartka ze zdjęcia" }), { photos: photos(b.photos), st: img ? "queued" : "photo", dev, err: "", fav: false, at: now, upd: now, del: 0 }));
      return { ok: true, id };
    }
    if (a === "save") {
      const c = clean(b);
      if (!c.title) throw err("Wpisz nazwę przepisu.");
      if (r && !b.force && b.base !== (+r.upd || 0)) throw err("Ktoś w międzyczasie zmienił ten przepis na innym telefonie.", 409, { conflict: true });
      await put(id, Object.assign(c, { photos: photos(b.photos), art: art(b.art, photos(b.photos)), st: "ok", err: "", upd: now }, r ? {} : { fav: false, at: now, del: 0 }));
      return { ok: true, id };
    }
    if (!r) throw err("Nie ma już tego przepisu.", 404);
    if (a === "retry") {
      if (!img) throw err("Tutaj Claude nie może czytać zdjęć.");
      await put(id, { st: "queued", err: "", dev, upd: now });
    } else if (a === "approve") await put(id, { st: "ok", upd: now });
    else if (a === "look") {
      const ph = photos(r.photos);
      if (b.photo && ph.length >= 8) throw err("Przepis ma już 8 zdjęć. Usuń jedno w edycji.");
      await put(id, b.photo ? { photos: photos([{ id: b.photo, k: "dish" }, ...ph]), upd: now } : { pic: String(b.pic || "") });
    } else if (a === "fav") await put(id, { fav: !!b.fav });
    else if (a === "del" || a === "restore") await put(id, { del: a === "del" ? now : 0 });
    else throw err("Tego podgląd nie potrafi.");
    return { ok: true };
  }

  /* ---------- reading: one card after another, only cards sent from this device ---------- */
  const running = new Set();
  let working = false;
  async function work() {
    if (working || !img) return;
    working = true;
    try {
      const skip = new Set();
      for (;;) {
        const n = [...map].filter(([id, r]) => r.st === "queued" && !r.del && r.dev === dev && !skip.has(id) && Date.now() - r.upd < STALE).sort((x, y) => x[1].at - y[1].at)[0];
        if (!n) break;
        skip.add(n[0]);
        const lease = () => col().doc(n[0]).acquire({ holder: tab, ttlMs: LEASE }).catch(() => ({ acquired: false }));
        if (!(await lease()).acquired) continue; // read in another tab
        const beat = setInterval(lease, LEASE / 3);
        running.add(n[0]);
        let stop = "";
        try { await readOne(n[0], n[1]); } catch (e) {
          stop = e.stop ? e.message : "";
          await put(n[0], { st: "error", err: e.message, upd: Date.now() }).catch(() => {});
        }
        clearInterval(beat); running.delete(n[0]);
        if (stop) for (const [id, r] of [...map]) if (r.st === "queued" && r.dev === dev) await put(id, { st: "error", err: stop, upd: Date.now() }).catch(() => {});
        changed();
      }
    } finally { working = false; }
  }
  async function bytes(pid) {
    if (blobs.has(pid)) return blobs.get(pid);
    const res = await fetch("/_blob/" + pid.split(".")[0]).catch(() => null);
    if (!res || !res.ok) throw err("Nie udało się otworzyć zdjęcia kartki.");
    return new Blob([await res.arrayBuffer()], { type: "image/jpeg" });
  }
  // claude.ai makes every picture smaller, so small writing also goes in as enlarged parts
  async function parts(blob) {
    const b = await createImageBitmap(blob), tall = b.height >= b.width, L = tall ? b.height : b.width, r = [blob];
    for (const at of [0, 0.31, 0.62]) {
      const c = document.createElement("canvas"), n = Math.round(L * 0.38), o = Math.round(L * at);
      c.width = tall ? b.width : n; c.height = tall ? n : b.height;
      c.getContext("2d").drawImage(b, tall ? 0 : -o, tall ? -o : 0);
      r.push(await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.9)));
    }
    b.close();
    return r;
  }
  async function readOne(id, r) {
    const cards = photos(r.photos).filter(p => p.k === "card");
    if (!cards.length) throw err("Ten przepis nie ma zdjęcia kartki.");
    const src = [];
    for (const p of cards) src.push(await bytes(p.id));
    const zoom = img.maxCount >= src.length * 4;
    const pics = zoom ? (await Promise.all(src.map(parts))).flat() : src.slice(0, img.maxCount);
    const prompt = window.PRZ_RULES + "\n\n" + (src.length > 1 ? `To są ${src.length} zdjęcia jednego przepisu.` : "To jest zdjęcie kartki z przepisem.")
      + (zoom ? " Po każdym całym zdjęciu są trzy jego powiększone fragmenty, które częściowo na siebie zachodzą. To ta sama kartka: niczego nie powtarzaj, w drawings numeruj tylko całe zdjęcia i podawaj miejsca na całym zdjęciu, a trudne miejsca sprawdzaj na fragmentach." : "")
      + `\n\nOdpowiedz samym obiektem JSON: {"recipes":[{"title":"","category":"","yield":"","time":"","ingredients":[""],"steps":[""],"note":"","drawings":[{"photo":1,"x":0,"y":0,"w":0,"h":0,"step":0}]}]}. Pole category to jedno z: ${CATS.join(", ")}.`;
    let j;
    try { j = await sample.json(prompt, { images: pics, modelTier: "complex", cache: false }); } catch (e) {
      const c = e && e.code;
      if (c === "rate_limited") throw Object.assign(err("Limit Claude na teraz się wyczerpał. Spróbuj później."), { stop: true });
      if (c === "not_granted" || c === "sampling_disabled" || c === "session_expired" || c === "images_unavailable") throw Object.assign(err("Claude nie ma zgody na czytanie zdjęć na tej stronie. Odśwież stronę, dotknij „Odczytaj ponownie” i zezwól."), { stop: true });
      throw err("Nie udało się odczytać przepisu. Dotknij „Odczytaj ponownie”.");
    }
    const found = (j && Array.isArray(j.recipes) ? j.recipes : []).slice(0, 20).map(x => {
      const t = v => (Array.isArray(v) ? v : []).map(s => line(s, 3000)).join("\n");
      const c = clean({ title: x.title, cat: x.category, yield: x.yield, time: x.time, ing: t(x.ingredients), steps: t(x.steps), note: x.note });
      c.art = (Array.isArray(x.drawings) ? x.drawings : []).filter(d => d && cards[(d.photo || 1) - 1]).map(d => ({ p: cards[(d.photo || 1) - 1].id, x: Math.max(0, d.x - 1.5), y: Math.max(0, d.y - 1), w: +d.w + 3, h: +d.h + 2, s: d.step | 0 }));
      return c.title || c.ing || c.steps ? Object.assign(c, { title: c.title || "Bez nazwy [?]" }) : null;
    }).filter(Boolean);
    if (!found.length) throw err("Nie widać tu przepisu. Zrób wyraźniejsze zdjęcie całej kartki albo wpisz przepis ręcznie.");
    const cur = map.get(id);
    if (!cur || cur.st !== "queued" || cur.del) return; // written by hand or thrown away in the meantime
    for (const [i, c] of found.entries()) {
      const now = Date.now(), d = Object.assign(c, { art: art(c.art, photos(cur.photos)), st: "check", err: "", upd: now });
      if (i) await put(newId(), Object.assign(d, { photos: photos(cur.photos), fav: false, at: cur.at - i, del: 0 }));
      else await put(id, Object.assign(d, { src: cur.src || "" }));
    }
  }

  /* ---------- a new version of the page reloads it: keep what somebody is typing ---------- */
  let kept = null;
  const fields = () => [...document.querySelectorAll("#app form.wrap input, #app form.wrap textarea, #app form.wrap select")];
  let typed = false;
  addEventListener("input", e => { if (e.target.closest && e.target.closest("form.wrap")) typed = true; }, true);
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => typed && fields().length ? { hash: location.hash, v: fields().map(f => f.value) } : {});
  if (hot && hot.ready) hot.ready(d => { kept = d; restore(); });
  let opened = false;
  function restore() {
    opened = opened || !!db;
    if (!opened || !kept || !Array.isArray(kept.v)) return;
    const k = kept; kept = null;
    if (location.hash !== k.hash) location.hash = k.hash;
    setTimeout(() => { const f = fields(); if (f.length === k.v.length) f.forEach((x, i) => { if (x.value !== k.v[i]) { x.value = k.v[i]; x.dispatchEvent(new Event("input", { bubbles: true })); } }); }, 60);
  }

  // a file from this page is saved only through claude.ai
  async function save(file) {
    const d = window.claude && await window.claude.use("downloads");
    if (!d) throw new Error("Tutaj nie da się zapisać pliku. W wersji na NAS-ie PDF działa.");
    try { await d.save({ filename: file.name, data: file }); return true; } catch (e) { return false; }
  }

  return { api, open, restore, save, photo: (id, small) => PH.test(id) ? "/_blob/" + id.split(".")[small ? 1 : 0] : "",
    notice: "To podgląd przed wgraniem na NAS. Zdjęcia kartek czyta tu Claude z Twojego konta. Linki będą działać dopiero na NAS-ie." };
})();
