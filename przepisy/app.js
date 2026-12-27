/* Przepisy – cała aplikacja po stronie telefonu. Serwer: api.php. */
"use strict";
(() => {
  const VERSION = 12; // the same number as in sw.js; shown at the bottom of the settings
  const CATS = { zupy: "Zupy", obiady: "Dania główne", salatki: "Sałatki i surówki", przekaski: "Przekąski", sniadania: "Śniadania i kolacje", ciasta: "Ciasta", desery: "Desery",
    pieczywo: "Pieczywo", przetwory: "Przetwory", napoje: "Napoje", inne: "Inne" };
  const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    cam: I('<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>'),
    link: I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>'),
    pen: I('<path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19z"/>'),
    gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    back: I('<path d="M15 5l-7 7 7 7"/>'), x: I('<path d="M6 6l12 12M18 6L6 18"/>'),
    heart: I('<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.3 4.2 4.2 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>'),
    send: I('<path d="M12 15V4M8 7.500L12 4l4 3.500M6 12H5v8h14v-8h-1"/>'),
    book: I('<path d="M12 6.500C10 5 7 4.500 3.500 5v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500V20"/>'),
    basket: I('<path d="M3.500 10h17l-1.800 9.500H5.300zM8 10l3-5.500M16 10l-3-5.500"/>'),
    basketAdd: I('<path d="M3.500 10h17l-1.800 9.500H5.300zM8 10l3-5.500M16 10l-3-5.500M12 12.300v5M9.500 14.800h5"/>'),
    basketOk: I('<path d="M3.500 10h17l-1.800 9.500H5.300zM8 10l3-5.500M16 10l-3-5.500M9.300 14.700l2 2 3.500-3.700"/>'),
    www: I('<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.300 3.700 5.200 3.700 8.500s-1.200 6.200-3.700 8.500c-2.500-2.300-3.700-5.200-3.700-8.500s1.200-6.200 3.700-8.500z"/>'),
    page: I('<path d="M6.500 3.500h7l4 4v13h-11zM13.500 3.500v4h4M9.500 12h5M9.500 15.500h5"/>'),
    text: I('<path d="M4 5.500h16v11h-9l-4 3.500v-3.500H4zM8 9.500h8M8 12.500h5"/>'),
    out: I('<path d="M13.500 4.500h6v6M19.500 4.500l-8.500 8.500M17 13.500v5.500H5V7h5.500"/>'),
    lupa: I('<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5.500 5.500"/>'), plus: I('<circle cx="12" cy="12" r="8.500"/><path d="M12 8v8M8 12h8"/>'),
    temp: I('<path d="M10 13.500V5.500a2 2 0 0 1 4 0v8a4 4 0 1 1-4 0zM12 9v8"/>'), clock: I('<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>'),
    pot: I('<path d="M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM3 10h18M9 6.500c0-1.500 1-1.500 1-3M14 6.500c0-1.500 1-1.500 1-3"/>'),
  };
  const $app = document.getElementById("app");
  const fCam = document.getElementById("fCam"), fPick = document.getElementById("fPick");

  /* ---------- small helpers ---------- */
  function el(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === "html") e.innerHTML = v; // only our own icons
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k in e && k !== "list") e[k] = v;
      else e.setAttribute(k, v);
    }
    for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c);
    return e;
  }
  const icon = (n) => el("span", { html: IC[n], style: "display:contents" });
  const iconBtn = (n, label, onclick, cls) => el("button", { type: "button", className: "icon " + (cls || ""), "aria-label": label, title: label, html: IC[n], onclick });
  const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, "0")).join("");
  const norm = s => String(s).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const plural = (n, a, b, c) => n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c;
  const lines = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
  const isHead = l => /:$/.test(l) && l.length < 70;
  const doubts = r => (`${r.title}\n${r.yield}\n${r.time}\n${r.ing}\n${r.steps}\n${r.note}`.match(/\[\?\]/g) || []).length;
  // [?] from Claude shown as a yellow mark
  const marked = s => String(s).split("[?]").flatMap((p, i) => i ? [el("mark", { title: "Niepewne miejsce – sprawdź z kartką" }, "?"), p] : [p]);
  // the same, with temperatures and times standing out
  const hotted = s => Ilosci.hot(String(s)).flatMap(p => p.hot ? [el("b", { className: "hot" }, marked(p.t))] : marked(p.t));
  let toastT;
  function toast(m) {
    const t = document.getElementById("toast");
    t.textContent = m; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3500);
  }

  /* ---------- memory of the phone (works without the NAS) ---------- */
  const idb = {
    db: null,
    open() {
      return this.db || (this.db = new Promise((ok, no) => {
        const r = indexedDB.open("przepisy", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("kv");
        r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
      }));
    },
    async run(mode, f) {
      const d = await this.open();
      return new Promise((ok, no) => { const t = d.transaction("kv", mode), q = f(t.objectStore("kv")); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
    },
    get(k) { return this.run("readonly", s => s.get(k)).catch(() => null); },
    set(k, v) { return this.run("readwrite", s => s.put(v, k)).catch(() => null); },
  };
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };

  /* ---------- server ---------- */
  let S = { rev: "", recipes: [], shop: [], me: "", ai: false };
  let demo = false, online = true;
  // another server than api.php: the preview on claude.ai (narzedzia/podglad)
  const cloud = window.PRZ_CLOUD || null;
  class ApiError extends Error { constructor(m, code, data) { super(m); this.code = code; this.data = data || {}; } }
  async function api(a, body, query) {
    if (demo) return demoApi(a, body || {});
    if (cloud) { try { return await cloud.api(a, body || {}); } catch (e) { throw new ApiError(e.message || "Błąd zapisu.", e.code || 0, e.data); } }
    let res, j;
    try {
      res = await fetch(`api.php?a=${a}${query || ""}`, body ? { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "prz" }, body: JSON.stringify(body) } : {});
    } catch (e) {
      setOnline(false);
      throw new ApiError("Brak połączenia z NAS-em. Sprawdź, czy Tailscale jest włączony.", 0);
    }
    try { j = await res.json(); } catch (e) { throw new ApiError(`Serwer odpowiedział niezrozumiale (kod ${res.status}). Spróbuj jeszcze raz.`, res.status); }
    if (!j || !j.ok) {
      if (res.status === 401 && a !== "login") { await idb.set("state", null); showGate(false, j.names || []); }
      throw new ApiError((j && j.error) || "Błąd serwera.", res.status, j);
    }
    setOnline(true);
    return j;
  }
  function setOnline(v) {
    if (online === v) return;
    online = v;
    if (["list", "favs", "search", "shop"].includes(route().v) || route().v === "web") render();
  }
  let pollT, polling = false, again = false;
  async function refresh() {
    clearTimeout(pollT);
    if (gated) return;
    if (polling) { again = true; return; }
    polling = true;
    try {
      const j = await api("state", null, "&rev=" + encodeURIComponent(S.rev));
      if (j.idle) kick();
      if (!j.same) { S = j; if (!demo && !cloud) idb.set("state", j); softRender(); }
    } catch (e) { /* the "no connection" bar is enough */ }
    polling = false;
    if (again) { again = false; return refresh(); }
    schedule();
  }
  const schedule = () => { clearTimeout(pollT); if (!demo && !cloud && !document.hidden) pollT = setTimeout(refresh, S.recipes.some(r => r.st === "queued" && !r.del) ? 3000 : 30000); };
  // start reading the queue on the NAS; the answer does not matter
  const kick = () => { if (!demo) api("work", {}).catch(() => {}); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  window.addEventListener("online", refresh);

  const find = id => S.recipes.find(r => r.id === id);
  const photoUrl = (p, small) => demo ? (demoPhotos[p.id] || "") : cloud ? cloud.photo(p.id, small) : `api.php?a=photo&id=${p.id}${small ? "&t=1" : ""}`;
  function pic(p, small, props) {
    return el("img", Object.assign({ src: photoUrl(p, small), alt: p.k === "dish" ? "Zdjęcie potrawy" : "Zdjęcie kartki", loading: "lazy", decoding: "async" }, props));
  }

  /* ---------- addresses inside the app (so that "back" on the phone works) ---------- */
  let gated = false, dirty = false, shown = "";
  const scrolls = {}; // where each screen was left, for "back"
  function route() {
    const m = location.hash.match(/^#(r|e)\/([a-f0-9]{16})$/);
    if (m) return { v: m[1] === "r" ? "recipe" : "edit", id: m[2] };
    if (location.hash === "#nowy") return { v: "edit", id: null };
    if (location.hash === "#ustawienia") return { v: "settings" };
    if (location.hash === "#szukaj") return { v: "search" };
    if (location.hash === "#ulubione") return { v: "favs" };
    if (location.hash === "#www") return { v: "web" };
    if (location.hash === "#lista") return { v: "shop" };
    return { v: "list" };
  }
  const HOME = location.pathname; // the list: an address without #
  const go = (h, replace) => { if (replace) { history.replaceState(null, "", h || HOME); render(); } else location.hash = h; };
  // "back" inside the app; opened straight from a link there is nothing to go back to
  const back = () => { if (history.state && history.state.in) history.back(); else if (dirty) askLeave(() => go("", true)); else go("", true); };
  function askLeave(yes) {
    const d = openDialog("sheet", "Niezapisane zmiany", [el("h2", {}, "Porzucić niezapisane zmiany?"), el("div", { className: "acts" },
      el("button", { type: "button", className: "ghost danger", onclick: () => { dirty = false; d.close(); yes(); } }, "Porzuć zmiany"),
      el("button", { type: "button", className: "btn", onclick: () => d.close() }, "Wróć do edycji"))]);
  }
  let lastHash = location.hash;
  window.addEventListener("popstate", () => {
    if (location.hash === lastHash) return;
    if (dirty) { history.pushState({ in: 1 }, "", lastHash || HOME); askLeave(() => history.back()); return; }
    dirty = false;
    lastHash = location.hash;
    if (!history.state) history.replaceState({ in: 1 }, "");
    render();
  });
  window.addEventListener("beforeunload", e => { if (dirty) e.preventDefault(); });

  // new data from the NAS must not touch what somebody is typing or reading
  function softRender() {
    const v = route().v;
    if (v === "edit" || v === "settings") return;
    render();
  }
  function render() {
    if (gated) return;
    lastHash = location.hash;
    const r = route(), key = r.v + (r.id || "");
    const same = key === shown, y = scrollY;
    if (!same) scrolls[shown] = y;
    const focus = same && document.activeElement && document.activeElement.id;
    const pos = focus === "q" ? document.activeElement.selectionStart : null;
    $app.replaceChildren(...[].concat({ list: viewHome, search: viewSearch, favs: viewFavs, web: viewWeb, shop: viewShop, recipe: viewRecipe, edit: viewEdit, settings: viewSettings }[r.v](r.id)).filter(Boolean));
    if (r.v === "edit") $app.querySelectorAll("textarea").forEach(grow);
    if (focus) { const f = document.getElementById(focus); if (f) { f.focus({ preventScroll: true }); if (pos != null) f.setSelectionRange(pos, pos); } }
    scrollTo(0, same ? y : ["list", "favs", "search", "shop", "web"].includes(r.v) ? scrolls[key] || 0 : 0);
    shown = key;
  }

  /* ---------- the menu at the bottom ---------- */
  // without waiting for the address to change, so that the keyboard may open right after the tap
  function tab(h) {
    if ((h || HOME) !== (location.hash || HOME)) history.pushState({ in: 1 }, "", h || HOME);
    delete scrolls[{ "": "list", "#szukaj": "search", "#www": "web", "#ulubione": "favs", "#lista": "shop" }[h]];
    if (!h) tile = "";
    render(); scrollTo(0, 0);
    if (h === "#szukaj") document.getElementById("q").focus();
    if (h === "#www" && !web.q) document.getElementById("wq").focus();
  }
  function menu() {
    const v = route().v, n = shopRows().filter(x => !x.done).length;
    const b = (h, me, ic, t, badge) => el("button", { type: "button", "aria-current": v === me ? "page" : null, onclick: () => tab(h) }, icon(ic), el("span", {}, t), badge > 0 && el("i", { "aria-label": `${badge} do kupienia` }, String(badge)));
    return el("nav", { className: "menu", "aria-label": "Menu" }, el("div", {}, b("", "list", "book", "Przepisy"), b("#ulubione", "favs", "heart", "Ulubione"), b("#lista", "shop", "basket", "Lista zakupów", n), b("#szukaj", "search", "lupa", "Szukaj"), b("#www", "web", "www", "WWW"),
      el("button", { type: "button", onclick: addSheet }, icon("plus"), el("span", {}, "Dodaj"))));
  }
  function addSheet() {
    const o = (ic, t, h, fn) => el("button", { type: "button", className: "opt", onclick: () => { d.close(); fn(); } }, icon(ic), el("span", {}, el("b", {}, t), el("span", { className: "hint" }, h)));
    const d = openDialog("sheet", "Dodaj przepis", [sheetHead("Dodaj przepis", () => d.close()),
      o("cam", "Zdjęcie", "Kartka, zeszyt, strona z książki albo zrzut ekranu", () => photoSheet()), o("link", "Link", "Przepis ze strony internetowej", () => linkSheet("")), o("pen", "Ręcznie", "Wpisz sam", () => go("#nowy"))]);
  }

  /* ---------- pictures of dishes ---------- */
  const dishOf = r => r.photos.find(x => x.k === "dish");
  const drawing = (key, c, cls) => el("span", { className: `draw c-${c} ${cls || ""}`, html: Obrazki.svg(key) });
  // a sketch cut out of the photo of the card
  function sketch(r, a) {
    const p = r.photos.find(x => x.id === a.p);
    if (!p) return null;
    const box = el("button", { type: "button", className: "sketch", "aria-label": "Szkic z kartki, powiększ", hidden: true, onclick: () => viewer(p) });
    box.append(pic(p, false, { alt: "", loading: "eager", style: `width:${1e4 / a.w}%;left:${-100 * a.x / a.w}%;top:${-100 * a.y / a.h}%`, onload: e => {
      const k = (a.w * e.target.naturalWidth) / (a.h * e.target.naturalHeight);
      box.style.aspectRatio = String(k); box.style.width = `min(100%, ${Math.round(Math.min(340, 210 * k))}px)`; box.hidden = false;
    } }));
    return box;
  }
  /** sketches after line i of the steps (1…n), 0 = under the title; those from beyond the end go to the last line */
  const sketches = (r, i, n) => (r.art || []).filter(a => Math.min(a.s, n) === i).map(a => sketch(r, a));
  async function ownPhoto(r) {
    if (demo) { toast("Zdjęcia zapisuje wersja na NAS-ie."); return false; }
    const files = await pick(fPick);
    if (!files.length) return false;
    toast("Wysyłam zdjęcie…");
    try { return await post("look", { id: r.id, photo: await upload(await shrink(files[0])) }, "Zdjęcie dodane"); } catch (e) { toast(e.message); return false; }
  }
  const drawBtn = (r, k, after) => el("button", { type: "button", className: "pick", "aria-label": Obrazki.name(k), title: Obrazki.name(k), "aria-pressed": String(r.pic === k), html: Obrazki.svg(k), onclick: async () => { if (after) after(); await post("look", { id: r.id, pic: k }); } });
  function lookSheet(r) {
    const grid = list => list.map(k => drawBtn(r, k, () => d.close()));
    const box = el("div", { className: "picks" }, grid(Obrazki.propose(r, 8))), more = el("button", { type: "button", className: "ghost", onclick: () => { box.replaceChildren(...grid(Obrazki.all)); more.remove(); } }, "Wszystkie obrazki");
    const d = openDialog("sheet", "Obrazek przepisu", [sheetHead("Obrazek przepisu", () => d.close()), el("p", { className: "muted" }, "Zdjęcie Waszego dania albo jeden z rysunków:"), box,
      el("div", { className: "acts" }, el("button", { type: "button", className: "btn", onclick: async () => { if (await ownPhoto(r)) d.close(); } }, icon("cam"), "Własne zdjęcie"), more, r.pic && el("button", { type: "button", className: "ghost", onclick: () => { d.close(); post("look", { id: r.id, pic: "" }); } }, "Dobierz samo"))]);
  }

  /* ---------- shopping list ---------- */
  // rows added from a recipe before names lost their amounts are shown the new way too
  const shopRows = () => (S.shop || []).map(x => x.rid && x.line && x.qty ? Object.assign({}, x, { qty: "", name: Produkty.names(x.line).join(", ") }) : x);
  const onList = (r, l) => shopRows().filter(x => x.rid === r.id && x.line === l);
  // shown at once, sent in the background; when the NAS does not answer, it goes back
  async function shopOp(a, body, next) {
    const old = S.shop;
    S.shop = next; render();
    try { await api(a, body); } catch (e) { S.shop = old; render(); toast(e.message); return false; }
    await refresh();
    return true;
  }
  const shopAdd = items => shopOp("shop_add", { items }, shopRows().concat(items.map(x => Object.assign({ done: 0, at: Date.now() }, x))));
  const shopDel = rows => shopOp("shop_del", { ids: rows.map(x => x.id) }, shopRows().filter(x => !rows.some(y => y.id === x.id)));
  const shopDone = (rows, done) => shopOp("shop_done", { ids: rows.map(x => x.id), done }, shopRows().map(x => rows.some(y => y.id === x.id) ? Object.assign({}, x, { done: done ? 1 : 0 }) : x));
  // amount from the recalculated line, so that a double portion is bought double
  // just the product, without the amount: "3 szklanki mąki pszennej" → "mąka pszenna"; "sól i pieprz" makes two rows
  const toShop = (r, l) => Produkty.names(l).map(name => ({ id: newId(), rid: r.id, line: l, qty: "", name }));
  // the same product from several recipes in one row
  function shopGroups(rows) {
    const m = new Map();
    for (const x of rows) { const k = x.done + norm(Produkty.names(x.name).join()); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
    return [...m.values()];
  }
  // an amount is shown only when somebody typed it in: "2 kg ziemniaków"
  const groupOf = g => { const q = g.filter(x => x.qty); return { qty: q.map(x => x.qty).join(" + "), name: (q[0] || g[0]).name }; };
  const rowText = g => { const { qty, name } = groupOf(g); return [qty, name].filter(Boolean).join(" "); };
  let newItem = "";
  function viewShop() {
    const rows = shopRows(), todo = shopGroups(rows.filter(x => !x.done)), done = shopGroups(rows.filter(x => x.done));
    const line = g => {
      const from = [...new Set(g.map(x => { const r = x.rid && find(x.rid); return r ? r.title.replace(/ ?\[\?\]/g, "") : /^Cookidoo/.test(x.line) ? x.line : ""; }).filter(Boolean))], { qty, name } = groupOf(g);
      return el("li", { className: g[0].done ? "done" : "" }, el("button", { type: "button", className: "tick", "aria-pressed": String(!!g[0].done), onclick: () => shopDone(g, !g[0].done) }, el("span", {}, el("span", { className: "w" }, qty && el("b", { className: "q" }, qty + " "), name), from.length > 0 && el("span", { className: "hint" }, from.join(", ")))),
        el("button", { type: "button", className: "rm", "aria-label": "Usuń z listy: " + name, html: IC.x, onclick: () => shopDel(g) }));
    };
    const add = e => {
      e.preventDefault();
      const t = newItem.trim();
      if (!t) return;
      newItem = "";
      shopAdd([Object.assign({ id: newId(), rid: "", line: "" }, Ilosci.shopLine(t.slice(0, 200)))]);
    };
    return [el("div", { className: "wrap" },
      el("header", { className: "hero" }, el("h1", {}, "Lista zakupów")),
      !online && el("p", { className: "status", role: "status" }, "Brak połączenia z NAS-em. Listę możesz czytać, ale nie zmienisz jej."),
      el("form", { className: "addrow", onsubmit: add }, el("input", { type: "text", id: "ni", placeholder: "Dopisz, np. 2 kg ziemniaków", "aria-label": "Dopisz do listy", autocomplete: "off", enterKeyHint: "done", maxLength: 200, value: newItem, oninput: e => { newItem = e.target.value; } }), el("button", { className: "btn" }, "Dopisz")),
      rows.length ? [
        el("div", { className: "sec" }, el("h2", {}, todo.length ? `Do kupienia: ${todo.length}` : "Wszystko kupione")),
        todo.length > 0 && [el("ul", { className: "shop" }, todo.map(line)), el("div", { className: "acts", style: "margin-top:12px" }, el("button", { type: "button", className: "ghost", onclick: e => S.zk ? toZakupy(todo, e.currentTarget) : sendList(todo) }, icon("send"), S.zk ? "Wyślij do Zakupów" : "Wyślij listę")), !S.zk && !cloud && !demo && el("p", { className: "hint", style: "margin-top:8px" }, "W ustawieniach możesz połączyć Przepisy z aplikacją Zakupy. Lista trafi wtedy prosto do niej.")],
        done.length > 0 && [el("div", { className: "sec" }, el("h2", {}, `W koszyku: ${done.length}`), el("button", { type: "button", onclick: () => shopDel(done.flat()) }, "Usuń kupione")), el("ul", { className: "shop" }, done.map(line))]]
        : el("div", { className: "empty", style: "margin-top:16px" }, el("b", {}, "Lista jest pusta"), "Otwórz przepis i dotknij koszyka przy składniku."), ckBtns()),
    menu()];
  }
  // an ingredient is never household chemistry ("proszek do pieczenia")
  const shopCat = g => { const c = Ilosci.shopCat(g[0].name); return c === "chem" && g[0].line && g[0].line !== "Cookidoo" ? "other" : c; };
  // straight to the household app Zakupy; what was sent leaves this list
  async function toZakupy(groups, b) {
    b.disabled = true;
    try {
      const j = await api("zk_send", { rows: groups.map(g => ({ ids: g.map(x => x.id), name: rowText(g), cat: shopCat(g) })) });
      await refresh();
      toast(`Wysłane do Zakupów: ${j.n}`);
    } catch (e) { b.disabled = false; toast(e.message); refresh(); }
  }
  // from the Cookidoo list only the products, like everywhere here; the list there stays as it was
  let ckAll = 0; // how many were already taken, when nothing is new
  async function fromCookidoo(all, b) {
    b.disabled = true;
    try {
      const j = await api("ck_list", { all });
      const parts = j.items.map(x => {
        const base = { rid: "", line: x.from ? "Cookidoo: " + x.from : "Cookidoo" }, own = x.own ? Ilosci.shopLine(x.name) : null;
        return own ? [Object.assign({}, base, own, { id: x.id })] : (n => n.length ? n : [x.name])(Produkty.names(x.name)).map((name, i) => Object.assign({ id: i ? newId() : x.id, qty: "", name }, base));
      });
      ckAll = j.items.length ? 0 : j.total;
      for (let i = 0; i < parts.length; i += 50) await api("shop_add", { items: parts.slice(i, i + 50).flat(), ck: j.items.slice(i, i + 50).map(x => x.id) });
      await refresh(); render();
      toast(j.items.length ? `Dodane z Cookidoo: ${j.items.length}` : j.total ? "Wszystko z Cookidoo było już pobrane" : "Lista w Cookidoo jest pusta");
    } catch (e) { b.disabled = false; toast(e.message); refresh(); }
  }
  const ckBtns = () => S.ck ? el("div", { className: "acts", style: "margin-top:12px" }, el("button", { type: "button", className: "ghost", onclick: e => fromCookidoo(false, e.currentTarget) }, icon("basket"), "Pobierz z Cookidoo"),
    ckAll > 0 && el("button", { type: "button", className: "ghost", onclick: e => fromCookidoo(true, e.currentTarget) }, `Pobierz jeszcze raz wszystko (${ckAll})`)) : null;
  // a copy to "Utworzone przepisy" on the Cookidoo account, from there it is on the Thermomix
  async function toCookidoo(r, b, force) {
    b.disabled = true;
    try { await api("ck_send", { id: r.id, force }); toast("Przepis jest w Cookidoo, w Utworzonych przepisach"); await refresh(); render(); return true; }
    catch (e) { b.disabled = false; toast(e.message); refresh(); return false; }
  }
  function ckSheet(r) {
    const d = openDialog("sheet", "Przepis w Cookidoo", [sheetHead("Przepis w Cookidoo", () => d.close()),
      el("p", {}, `Wysłany ${new Date(r.ckAt).toLocaleDateString("pl-PL")}.${r.upd > r.ckAt ? " Od tego czasu przepis się tu zmienił." : ""}`),
      el("a", { className: "btn", href: S.ckUrl + encodeURIComponent(r.ck), target: "_blank", rel: "noopener noreferrer" }, "Otwórz w Cookidoo"),
      el("p", { className: "muted" }, "Ponowne wysłanie zastąpi przepis w Cookidoo. Zniknie to, co zostało tam dopisane, także czas, temperatura i obroty Thermomixa."),
      el("button", { type: "button", className: "ghost danger", onclick: async e => { if (await toCookidoo(r, e.currentTarget, true)) d.close(); } }, "Zastąp w Cookidoo")]);
  }
  // without the connection the list goes as text, one product in a row
  async function sendList(groups) {
    const t = groups.map(rowText).join("\n");
    try {
      if (navigator.share && !cloud) await navigator.share({ text: t });
      else { await navigator.clipboard.writeText(t); toast("Lista skopiowana. Wklej ją w Zakupach."); }
    } catch (e) { if (e.name !== "AbortError") toast("Nie udało się skopiować listy."); }
  }

  /* ---------- home: tiles, after Patryk's drawing ---------- */
  let tile = "", allTodo = false; // which tile is unfolded; all waiting recipes shown
  function viewHome() {
    const all = S.recipes.filter(r => !r.del), ok = all.filter(r => r.st === "ok").sort((a, b) => b.at - a.at), todo = all.filter(r => r.st !== "ok").sort((a, b) => a.at - b.at);
    const box = (key, t, list, art) => {
      const open = tile === key && list.length > 0, id = "k-" + key;
      const flip = () => { tile = open ? "" : key; render(); if (!open) document.getElementById(id).scrollIntoView({ block: "nearest" }); };
      return el("section", { className: `tile k-${key}${open ? " open" : ""}` },
        el("h2", {}, el("button", { type: "button", id, "aria-expanded": String(open), disabled: !list.length, onclick: flip }, el("span", {}, t), el("span", { className: "pc", html: Obrazki.svg(art) }))),
        open ? el("ul", { className: "cards" }, list.map(r => el("li", {}, card(r))))
          : list.length ? el("ul", { className: "two" }, list.slice(0, 2).map(r => el("li", {}, el("button", { type: "button", onclick: () => go("#r/" + r.id) }, el("span", {}, r.title.replace(/ ?\[\?\]/g, "")))))) : el("p", { className: "hint" }, "Jeszcze nic tu nie ma"),
        (open || list.length > 2) && el("button", { type: "button", className: "more", "aria-label": open ? "Zwiń: " + t : `Rozwiń: ${t}, wszystkich ${list.length}`, onclick: flip }, open ? "Zwiń" : `jeszcze ${list.length - 2}`, el("i", {})));
    };
    const of = c => ok.filter(r => r.cat === c), always = ["ciasta", "obiady", "zupy", "desery"], favs = ok.filter(r => r.fav);
    return [el("div", { className: "wrap" },
      el("header", { className: "hero" }, el("h1", {}, "Przepisy"), el("span", { className: "grow" }), iconBtn("gear", "Ustawienia", () => go("#ustawienia"))),
      cloud && el("div", { className: "notice" }, el("p", {}, cloud.notice)),
      demo && el("div", { className: "notice" }, el("p", {}, "To pokaz z przykładowymi przepisami. Zmiany zostają tylko w tej przeglądarce, a zdjęcia i linki wczytuje dopiero wersja na NAS-ie.")),
      !online && el("p", { className: "status", role: "status" }, "Brak połączenia z NAS-em. Przepisy możesz czytać, ale nie dodasz nowych."),
      installHint(),
      todo.length > 0 && [el("div", { className: "sec" }, el("h2", {}, `Do sprawdzenia: ${todo.length}`), todo.length > 3 && el("button", { type: "button", onclick: () => { allTodo = !allTodo; render(); } }, allTodo ? "Pokaż mniej" : "Pokaż wszystkie")), el("ul", { className: "cards todo" }, (allTodo || todo.length < 4 ? todo : todo.slice(0, 2)).map(r => el("li", {}, card(r))))],
      all.length ? el("div", { className: "tiles" }, box("new", "Ostatnie", ok.slice(0, 10), ok[0] ? Obrazki.pick(ok[0]).key : "talerz"), always.map(c => box(c, CATS[c], of(c), Obrazki.forCat(c))),
        favs.length > 0 && box("fav", "Ulubione", favs, "truskawka"), Object.keys(CATS).filter(c => !always.includes(c) && of(c).length).map(c => box(c, CATS[c], of(c), Obrazki.forCat(c))))
        : el("div", { className: "empty", style: "margin-top:16px" }, el("b", {}, "Tu będą Wasze przepisy"), "Dotknij „Dodaj” i zacznij od zdjęcia kartki albo linku.")),
    menu()];
  }

  /* ---------- search ---------- */
  let q = "", cat = "", sort = ls.get("prz-sort") || "new";
  // "z cukinii" finds "cukinia": the ending may differ by a letter or two
  function matcher(text) {
    const ws = norm(text).split(/[^a-z0-9]+/).filter(w => w.length > 1 && !["na", "ze", "do", "co", "od", "dla", "bez"].includes(w));
    return r => {
      const tok = norm(`${r.title} ${r.ing} ${r.note} ${CATS[r.cat] || ""}`).split(/[^a-z0-9]+/), ti = norm(r.title).split(/[^a-z0-9]+/);
      let score = 0;
      for (const w of ws) {
        const stem = w.length > 5 ? w.slice(0, -2) : w.length > 3 ? w.slice(0, -1) : w;
        const hit = t => t.startsWith(w) || (t.startsWith(stem) && t.length <= w.length + 2);
        if (ti.some(hit)) score += 3; else if (tok.some(hit)) score += 1; else return 0;
      }
      return score + 1;
    };
  }
  function viewFavs() {
    const l = S.recipes.filter(r => !r.del && r.st === "ok" && r.fav).sort((a, b) => a.title.localeCompare(b.title, "pl"));
    return [el("div", { className: "wrap" }, el("header", { className: "hero" }, el("h1", {}, "Ulubione")),
      !online && el("p", { className: "status", role: "status" }, "Brak połączenia z NAS-em. Przepisy możesz czytać."),
      l.length ? [el("div", { className: "sec" }, el("h2", {}, `${l.length} ${plural(l.length, "przepis", "przepisy", "przepisów")}`)), el("ul", { className: "cards" }, l.map(r => el("li", {}, card(r))))]
        : el("div", { className: "empty", style: "margin-top:16px" }, el("b", {}, "Nie macie jeszcze ulubionych"), "Otwórz przepis i dotknij serca u góry.")),
    menu()];
  }
  function viewSearch() {
    const all = S.recipes.filter(r => !r.del), ok = all.filter(r => r.st === "ok");
    const cats = Object.keys(CATS).filter(c => ok.some(r => r.cat === c)), favs = ok.filter(r => r.fav).length;
    if (cat && cat !== "fav" && !cats.includes(cat)) cat = "";
    const chip = (v, t, n) => el("button", { type: "button", className: "chip", "aria-pressed": String(cat === v), onclick: () => { cat = v; render(); } }, t, n != null && el("i", {}, String(n)));
    const chips = el("div", { className: "chips", id: "chips", role: "group", "aria-label": "Kategorie" }, chip("", "Wszystkie", ok.length), favs > 0 && chip("fav", "Ulubione", favs), cats.map(c => chip(c, CATS[c], ok.filter(r => r.cat === c).length)));
    const res = el("div", { id: "res" });
    const fill = () => {
      let l = ok.filter(r => !cat || (cat === "fav" ? r.fav : r.cat === cat));
      if (q.trim()) { const m = matcher(q); l = l.map(r => [m(r), r]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || a[1].title.localeCompare(b[1].title, "pl")).map(x => x[1]); }
      else l.sort(sort === "az" ? (a, b) => a.title.localeCompare(b.title, "pl") : (a, b) => b.at - a.at);
      res.replaceChildren(
        el("div", { className: "sec" }, el("h2", { "aria-live": "polite" }, `${l.length} ${plural(l.length, "przepis", "przepisy", "przepisów")}`),
          !q.trim() && l.length > 1 && el("button", { type: "button", onclick: () => { sort = sort === "az" ? "new" : "az"; ls.set("prz-sort", sort); fill(); } }, sort === "az" ? "Alfabetycznie" : "Od najnowszych")),
        l.length ? el("ul", { className: "cards" }, l.map(r => el("li", {}, card(r))))
          : ok.length ? el("div", { className: "empty" }, el("b", {}, "Nic nie pasuje"), "Szukam w nazwach, składnikach i notatkach. Spróbuj jednego słowa.")
            : el("div", { className: "empty" }, el("b", {}, "Tu będą Wasze przepisy"), "Dotknij „Dodaj” i zacznij od zdjęcia kartki albo linku."));
    };
    fill();
    const old = document.getElementById("chips");
    if (old) requestAnimationFrame((x => () => { chips.scrollLeft = x; })(old.scrollLeft));
    return [el("div", { className: "wrap" },
      el("header", { className: "hero" }, el("h1", {}, "Szukaj")),
      el("input", { type: "search", id: "q", className: "search", placeholder: "Nazwa albo składnik", "aria-label": "Szukaj przepisu", autocomplete: "off", enterKeyHint: "search", value: q, oninput: e => { q = e.target.value; fill(); } }),
      ok.length > 0 && chips, res),
    menu()];
  }
  /* ---------- recipes from the internet ---------- */
  const SITES = {
    all: { t: "Cała sieć", host: "Google", url: q => "https://www.google.com/search?q=" + encodeURIComponent("przepis " + q) },
    ania: { t: "Ania gotuje", host: "aniagotuje.pl", url: q => "https://aniagotuje.pl/szukaj?s=" + encodeURIComponent(q) },
    kwestia: { t: "Kwestia smaku", host: "kwestiasmaku.com", url: q => "https://www.kwestiasmaku.com/szukaj?search_api_views_fulltext=" + encodeURIComponent(q) },
    cookidoo: { t: "Cookidoo", host: "cookidoo.pl", url: q => "https://cookidoo.pl/search/pl?query=" + encodeURIComponent(q) },
  };
  const web = { q: "", site: SITES[ls.get("prz-web")] ? ls.get("prz-web") : "all", asked: "", list: null, busy: false, err: "", adding: "" };
  async function webFind() {
    const q = web.q.trim(), site = web.site;
    if (!q) { document.getElementById("wq").focus(); return; }
    Object.assign(web, { asked: q, list: null, err: "", busy: site !== "all" && !cloud && !demo });
    if (document.activeElement) document.activeElement.blur();
    if (!web.busy) { render(); if (site === "all" && !cloud) window.open(SITES.all.url(q), "_blank", "noopener"); return; }
    render();
    const mine = () => web.asked === q && web.site === site;
    try { const j = await api("web", { site, q }); if (mine()) web.list = j.list; } catch (e) { if (mine()) web.err = e.message; }
    if (mine()) { web.busy = false; if (route().v === "web") render(); }
  }
  async function webAdd(url) {
    if (web.adding) return;
    web.adding = url; render();
    try {
      const j = await api("link", { url });
      if (j.queued) kick();
      await refresh();
      web.adding = "";
      if (route().v === "web") go("#r/" + j.id);
    } catch (e) { web.adding = ""; if (route().v === "web") render(); toast(e.message); }
  }
  // a Cookidoo recipe is not copied: it goes to "Mój tydzień" on the account, and the Thermomix shows it there
  const planned = {}, dayKey = () => { const d = new Date(), z = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
  async function webPlan(x) {
    if (web.adding) return;
    const day = dayKey();
    web.adding = x.url; render();
    try { await api("ck_plan", { id: x.ck, day }); planned[x.ck] = day; toast("Na Thermomixie: Mój tydzień, dziś"); } catch (e) { toast(e.message); refresh(); }
    web.adding = "";
    if (route().v === "web") render();
  }
  function viewWeb() {
    const s = SITES[web.site], ext = (href, kids, cls) => el("a", { className: cls || "ghost", href, target: "_blank", rel: "noopener noreferrer" }, kids);
    const row = x => {
      if (x.ck) {
        const t = x.min ? [Math.floor(x.min / 60) && Math.floor(x.min / 60) + " h", x.min % 60 && x.min % 60 + " min"].filter(Boolean).join(" ") : "", done = planned[x.ck] === dayKey();
        return el("li", {}, ext(x.url, [el("b", {}, x.title), el("span", { className: "hint" }, [t, x.stars && "ocena " + String(x.stars).replace(".", ",")].filter(Boolean).join(" · ") || "Zobacz w Cookidoo")], "see"),
          S.ck && el("button", { type: "button", className: done ? "ghost" : "btn", disabled: !!web.adding || done, "aria-label": (done ? "Jest na Thermomixie: " : "Na Thermomix: ") + x.title, onclick: () => webPlan(x) }, web.adding === x.url ? el("span", { className: "spinner" }) : done ? "Na dziś" : "Na Thermomix"));
      }
      const got = S.recipes.find(r => !r.del && r.src === x.url);
      return el("li", {}, ext(x.url, [el("b", {}, x.title), el("span", { className: "hint" }, "Zobacz na stronie")], "see"),
        got ? el("button", { type: "button", className: "ghost", onclick: () => go("#r/" + got.id) }, "Już macie")
          : el("button", { type: "button", className: "btn", disabled: !!web.adding, "aria-label": "Dodaj: " + x.title, onclick: () => webAdd(x.url) }, web.adding === x.url ? el("span", { className: "spinner" }) : "Dodaj"));
    };
    const n = web.list ? web.list.length : 0;
    return [el("div", { className: "wrap" },
      el("header", { className: "hero" }, el("h1", {}, "Przepisy z sieci")),
      !online && el("p", { className: "status", role: "status" }, "Brak połączenia z NAS-em."),
      el("div", { className: "chips wrapped", role: "group", "aria-label": "Gdzie szukać" }, Object.entries(SITES).map(([k, x]) => el("button", { type: "button", className: "chip", "aria-pressed": String(web.site === k), onclick: () => { Object.assign(web, { site: k, asked: "", list: null, err: "", busy: false }); ls.set("prz-web", k); render(); if (web.q.trim() && k !== "all") webFind(); } }, x.t))),
      el("form", { className: "addrow", noValidate: true, onsubmit: e => { e.preventDefault(); webFind(); } }, el("input", { type: "search", id: "wq", placeholder: "Czego szukasz? Np. gofry", "aria-label": "Szukaj przepisu w sieci", autocomplete: "off", enterKeyHint: "search", maxLength: 80, value: web.q, oninput: e => { web.q = e.target.value; } }), el("button", { className: "btn" }, "Szukaj")),
      web.busy && el("p", { className: "muted", style: "display:flex;gap:10px;align-items:center;margin-top:18px" }, el("span", { className: "spinner" }), `Szukam w ${s.host}…`),
      web.err && el("p", { className: "err", role: "alert", style: "margin-top:16px" }, web.err),
      web.list && [el("div", { className: "sec" }, el("h2", { "aria-live": "polite" }, n ? `${n} ${plural(n, "przepis", "przepisy", "przepisów")}` : "Nic nie znaleziono")), n > 0 && el("ul", { className: "found" }, web.list.map(row)), n > 0 && web.site === "cookidoo" && el("p", { className: "hint", style: "margin-top:8px" }, S.ck ? "„Na Thermomix” dodaje przepis do Mojego tygodnia w Cookidoo, na dziś. Tam znajdziesz go też na Thermomixie." : "Połącz Cookidoo w ustawieniach, żeby wysyłać te przepisy na Thermomix.")],
      web.asked && !web.busy && el("div", { className: "acts", style: "margin-top:16px" }, ext(s.url(web.asked), [icon("out"), `${n ? "Więcej" : "Wyniki"} w ${s.host}`], web.list || web.err ? "ghost" : "btn")),
      web.asked && (cloud || demo) && web.site !== "all" && el("p", { className: "hint", style: "margin-top:8px" }, "Tutaj wyniki otwierają się na stronie. W wersji na NAS-ie będą w aplikacji, z przyciskiem " + (web.site === "cookidoo" ? "„Na Thermomix”." : "„Dodaj”.")),
      el("div", { className: "box", style: "margin-top:24px" }, el("p", {}, "Masz już stronę z przepisem? Skopiuj jej adres i wklej go tutaj."), el("div", { className: "acts" }, el("button", { type: "button", className: "ghost", onclick: () => linkSheet("") }, icon("link"), "Wklej link")))),
    menu()];
  }
  function stText(r) {
    if (r.st === "queued") return "Claude czyta…";
    if (r.st === "error") return "Nie odczytano – dotknij, żeby zobaczyć";
    if (r.st === "photo") return (S.ai ? "Czeka na odczytanie" : cloud ? "Samo zdjęcie – przepisz ręcznie" : "Samo zdjęcie – przepisz albo dodaj klucz");
    const n = doubts(r);
    return n ? `Sprawdź ${n} ${plural(n, "niepewne miejsce", "niepewne miejsca", "niepewnych miejsc")}` : "Odczytane – sprawdź i zapisz";
  }
  function card(r) {
    const p = dishOf(r) || (r.st !== "ok" && r.photos[0]);
    const ph = () => drawing(Obrazki.pick(r).key, r.cat, "ph");
    return el("button", { type: "button", className: "card", onclick: () => go("#r/" + r.id) },
      p ? pic(p, true, { className: "ph", alt: "", onerror: e => e.target.replaceWith(ph()) }) : ph(),
      el("span", { className: "t" }, el("b", {}, marked(r.title)), el("span", { className: "m" + (r.st === "error" ? " bad" : "") }, r.st === "ok" ? [CATS[r.cat], r.time, r.yield].filter(Boolean).join(" · ").replace(/\[\?\]/g, "") : stText(r))),
      r.st === "queued" ? el("span", { className: "spinner" }) : r.fav && el("span", { className: "hrt", html: IC.heart }));
  }
  function installHint() {
    const ua = navigator.userAgent, ios = /iPhone|iPad/.test(ua), and = /Android/.test(ua);
    if (demo || cloud || (!ios && !and) || matchMedia("(display-mode: standalone)").matches || navigator.standalone || ls.get("prz-hint")) return null;
    const box = el("div", { className: "notice" }, el("p", {}, ios ? "Dodaj ikonę: w Safari dotknij Udostępnij (kwadrat ze strzałką) → Do ekranu początkowego → Dodaj."
      : "Dodaj ikonę: w Chrome dotknij menu ⋮ → Dodaj do ekranu głównego → Zainstaluj."), el("button", { type: "button", "aria-label": "Zamknij podpowiedź", html: IC.x, onclick: () => { ls.set("prz-hint", "1"); box.remove(); } }));
    return box;
  }

  /* ---------- one recipe ---------- */
  const factor = {}; // recalculated portions, remembered until the app is closed
  function ingLine(l, k) {
    return Ilosci.scaleLine(l, k).map(p => p.q ? el("b", { className: "q" }, p.t) : marked(p.t));
  }
  function scaleCtl(r, redraw) {
    const n = Ilosci.portions(r.yield), k = factor[r.id] || 1;
    const F = [0.25, 0.5, 1, 1.5, 2, 3, 4];
    const set = v => { factor[r.id] = v; redraw(); };
    const step = d => { if (n) { const c = Math.round(n * k) + d; if (c > 0 && c <= 500) set(c === n ? 1 : c / n); } else { const i = F.indexOf(k) + d; if (F[i]) set(F[i]); } };
    const c = Math.round(n * k);
    return el("div", { className: "scale", role: "group", "aria-label": "Przelicz ilości" },
      el("button", { type: "button", "aria-label": "Mniej", onclick: () => step(-1) }, "−"),
      el("output", {}, n ? `${c} ${/porc|^\s*\d+\s*$/i.test(r.yield) ? plural(c, "porcja", "porcje", "porcji") : "szt."}` : "× " + String(k).replace(".", ",")),
      el("button", { type: "button", "aria-label": "Więcej", onclick: () => step(1) }, "+"));
  }
  const post = async (a, body, msg) => {
    try { const j = await api(a, body); if (msg) toast(msg); await refresh(); return j; } catch (e) { toast(e.message); return null; }
  };
  function viewRecipe(id) {
    const r = find(id);
    if (!r || r.del) return el("div", { className: "wrap" }, el("div", { className: "top" }, iconBtn("back", "Wróć", back)), el("div", { className: "empty" }, S.rev || !online ? "Nie ma już tego przepisu." : "Wczytuję…"));
    const dish = dishOf(r), look = Obrazki.pick(r), cards = r.photos.filter(p => p !== dish), ready = r.st === "ok" || r.st === "check";
    const ingBox = el("div");
    const drawIng = () => {
      const k = factor[r.id] || 1;
      ingBox.replaceChildren(el("div", { className: "r-h" }, el("h2", {}, "Składniki"), scaleCtl(r, drawIng)),
        k !== 1 ? el("p", { className: "muted" }, "Kolorowe liczby są przeliczone. Ilości w opisie przygotowania zostają bez zmian.") : "",
        el("ul", { className: "ing" }, lines(r.ing).map((l, i) => el("li", { className: isHead(l) ? "h" : "" }, isHead(l) ? marked(l) : [el("span", {}, ingLine(l, k)), basketBtn(l, i)]))));
    };
    const basketBtn = (l, i) => {
      const got = onList(r, l), name = Produkty.names(l).join(", ");
      return el("button", { type: "button", id: "kosz" + i, className: "add", "aria-pressed": String(got.length > 0), "aria-label": (got.length ? "Usuń z listy zakupów: " : "Dodaj do listy zakupów: ") + name, html: got.length ? IC.basketOk : IC.basketAdd,
        onclick: () => got.length ? shopDel(got) : shopAdd(toShop(r, l)) });
    };
    // water is not bought
    const missing = lines(r.ing).filter(l => !isHead(l) && !onList(r, l).length && !/^(\S+ )?woda\b/i.test(Produkty.names(l)[0]));
    const steps = lines(r.steps), bake = Ilosci.baking(r.steps);
    if (r.ing && ready) drawIng();
    const n = doubts(r);
    const photoStrip = list => el("div", { className: "photos" }, list.map(p => el("button", { type: "button", className: "p", "aria-label": "Powiększ zdjęcie", onclick: () => viewer(p) }, pic(p, true, { onerror: e => { e.target.style.opacity = 0; } }))));
    const retry = () => post("retry", { id }).then(j => j && kick());
    let box = null;
    if (r.st === "queued") box = el("div", { className: "box" }, el("p", { style: "display:flex;gap:10px;align-items:center" }, el("span", { className: "spinner" }), "Claude czyta przepis. Trwa to zwykle poniżej minuty."), el("p", { className: "muted" }, cloud ? "Zostaw stronę otwartą, w podglądzie odczyt działa tylko wtedy." : "Możesz zamknąć aplikację, odczyt działa na NAS-ie."), photoStrip(cards));
    else if (r.st === "error") box = el("div", { className: "box bad" }, el("p", { className: "err" }, r.err), photoStrip(cards), el("div", { className: "acts" }, S.ai && el("button", { type: "button", className: "btn", onclick: retry }, "Odczytaj ponownie"), el("button", { type: "button", className: "ghost", onclick: () => go("#e/" + id) }, "Wpisz ręcznie")));
    else if (r.st === "photo") box = el("div", { className: "box" }, el("p", {}, S.ai ? "Zdjęcie czeka na odczytanie." : cloud ? "Zdjęcie jest zapisane, ale tutaj Claude nie może go odczytać." : "Zdjęcie jest zapisane, ale nieodczytane, bo w ustawieniach nie ma klucza Claude API."), photoStrip(cards), el("div", { className: "acts" }, S.ai ? el("button", { type: "button", className: "btn", onclick: retry }, "Odczytaj") : null, el("button", { type: "button", className: "ghost", onclick: () => go("#e/" + id) }, "Przepisz ręcznie")));
    else if (r.st === "check") box = el("div", { className: "box warn" }, el("p", {}, el("strong", {}, cards.length ? "Porównaj z kartką. " : "Sprawdź przed zapisaniem. "), n ? [`${n} ${plural(n, "miejsce oznaczone", "miejsca oznaczone", "miejsc oznaczonych")} `, el("mark", {}, "?"), " było trudne do odczytania."] : cards.length ? "Zwróć uwagę na ilości." : ""),
      cards.length > 0 && photoStrip(cards),
      el("div", { className: "acts" }, el("button", { type: "button", className: "btn", onclick: () => post("approve", { id }, "Zapisane w Waszych przepisach") }, "Zgadza się, zapisz"), el("button", { type: "button", className: "ghost", onclick: () => go("#e/" + id) }, "Popraw")));
    const del = el("div", { className: "acts" }, el("button", { type: "button", className: "ghost danger", onclick: e => {
      e.target.parentNode.replaceChildren(el("button", { type: "button", className: "ghost danger", onclick: async () => { if (await post("del", { id }, "Przepis jest w koszu (Ustawienia)")) back(); } }, "Tak, usuń"), el("button", { type: "button", className: "ghost", onclick: render }, "Zostaw"));
    } }, "Usuń przepis"));
    const url = /^https?:\/\//i.test(r.src);
    return [el("div", { className: "wrap" },
      el("div", { className: "top" }, iconBtn("back", "Wróć do listy", back), el("span", { className: "grow" }),
        ready && iconBtn("send", "Wyślij przepis", () => sendSheet(r)),
        r.st === "ok" && iconBtn("heart", r.fav ? "Usuń z ulubionych" : "Dodaj do ulubionych", () => post("fav", { id, fav: !r.fav }), r.fav ? "on" : ""),
        ready && iconBtn("pen", "Popraw przepis", () => go("#e/" + id))),
      dish ? pic(dish, false, { className: "dish", onclick: () => viewer(dish), onerror: e => e.target.remove() })
        : ready && el("div", { className: "banner c-" + r.cat }, el("span", { className: "big", html: Obrazki.svg(look.key) }), el("button", { type: "button", onclick: () => lookSheet(r) }, "Zmień obrazek")),
      el("h1", { className: "r-title" }, marked(r.title)),
      ready && el("div", { className: "r-meta" }, [CATS[r.cat], r.time, r.yield].filter(Boolean).map(t => el("span", {}, marked(t)))),
      ready && sketches(r, 0, steps.length),
      box,
      ready && !dish && !look.sure && el("div", { className: "box" }, el("p", {}, "Po nazwie nie wiem, jak to danie wygląda. Wybierz obrazek albo dodaj zdjęcie."), el("div", { className: "picks" }, Obrazki.propose(r, 5).map(k => drawBtn(r, k))), el("div", { className: "acts" }, el("button", { type: "button", className: "ghost", onclick: () => ownPhoto(r) }, icon("cam"), "Własne zdjęcie"))),
      ready && (r.ing || r.steps) && el("div", { className: "acts r-acts" }, el("button", { type: "button", className: "btn", onclick: () => cook(r) }, icon("pot"), "Gotuję"),
        r.ing && el("button", { type: "button", className: "ghost", disabled: !missing.length, onclick: async () => { if (await shopAdd(missing.flatMap(l => toShop(r, l)))) toast("Składniki są na liście zakupów"); } }, icon("basket"), missing.length ? "Wszystko na listę" : "Jest na liście"),
        S.ck && r.st === "ok" && el("button", { type: "button", className: "ghost", onclick: e => r.ck ? ckSheet(r) : toCookidoo(r, e.currentTarget) }, icon("send"), r.ck ? "Jest w Cookidoo" : "Wyślij do Cookidoo")),
      ready && bakeBox(bake),
      el("div", { className: "r-body" },
        el("div", {}, r.ing && ready && ingBox),
        el("div", {},
          r.steps && [el("div", { className: "r-h" }, el("h2", {}, "Przygotowanie")), el("ol", { className: "steps" }, steps.map((l, i) => [el("li", { className: isHead(l) ? "h" : "" }, hotted(l), sketches(r, i + 1, steps.length))]))],
          r.note && [el("div", { className: "r-h" }, el("h2", {}, "Notatki")), el("p", { className: "r-note" }, marked(r.note))],
          r.src && [el("div", { className: "r-h" }, el("h2", {}, "Skąd")), url ? el("a", { className: "src", href: r.src, target: "_blank", rel: "noopener noreferrer" }, r.src.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")) : el("p", {}, r.src)],
          r.st === "ok" && cards.length > 0 && [el("div", { className: "r-h" }, el("h2", {}, "Oryginał")), photoStrip(cards)])),
      el("p", { className: "muted", style: "margin:26px 0 10px" }, `Dodane ${new Date(r.at).toLocaleDateString("pl-PL")}${r.by ? ", " + r.by : ""}`), del),
    menu()];
  }
  const bakeBox = b => (b.temp || b.time) ? el("dl", { className: "bake" }, b.temp && el("div", {}, icon("temp"), el("dt", {}, "Piekarnik"), el("dd", {}, marked(b.temp))), b.time && el("div", {}, icon("clock"), el("dt", {}, "Czas pieczenia"), el("dd", {}, marked(b.time)))) : null;
  const sayK = k => String(Math.round(k * 100) / 100).replace(".", ",");
  function pdfOf(r) {
    const k = factor[r.id] || 1, steps = lines(r.steps), bake = Ilosci.baking(r.steps), dish = dishOf(r);
    const arts = i => (r.art || []).filter(a => Math.min(a.s, steps.length) === i).map(a => { const p = r.photos.find(x => x.id === a.p); return p && { src: photoUrl(p, false), x: a.x, y: a.y, w: a.w, h: a.h }; }).filter(Boolean);
    // the colour under the drawing is the one from the screen
    const probe = el("span", { className: "c-" + r.cat }); document.body.append(probe); const ground = getComputedStyle(probe).backgroundColor; probe.remove();
    return Pdf.make({ title: r.title, meta: [CATS[r.cat], r.time, r.yield].filter(Boolean), bake: [bake.temp && ["Piekarnik", bake.temp], bake.time && ["Czas pieczenia", bake.time]].filter(Boolean),
      ing: lines(r.ing).map(l => isHead(l) ? { h: true, t: l } : { t: Ilosci.scaleLine(l, k).map(p => p.t).join("") }), ingNote: k !== 1 ? `Ilości przeliczone: × ${sayK(k)}. Liczby w opisie przygotowania są z oryginału.` : "",
      top: arts(0), steps: steps.map((l, i) => ({ h: isHead(l), t: l, art: arts(i + 1) })), note: r.note, src: r.src,
      dish: dish ? photoUrl(dish, false) : "", svg: Obrazki.svg(Obrazki.pick(r).key).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" '), ground });
  }
  function saveFile(file) {
    const a = el("a", { href: URL.createObjectURL(file), download: file.name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  // the PDF is made as soon as the window opens: Safari shares a file only right after a touch
  function sendSheet(r) {
    const o = (ic, t, h, fn, off) => el("button", { type: "button", className: "opt", disabled: !!off, onclick: fn }, icon(ic), el("span", {}, el("b", {}, t), el("span", { className: "hint" }, h)));
    const box = el("div", { style: "display:grid;gap:10px", "aria-live": "polite" });
    const d = openDialog("sheet", "Wyślij przepis", [sheetHead("Wyślij przepis", () => d.close()), box, o("text", "Tekst", navigator.share ? "Treść w wiadomości, bez obrazków" : "Skopiuj i wklej w wiadomości", () => { d.close(); share(r); })]);
    const make = async () => {
      box.replaceChildren(el("div", { className: "opt" }, el("span", { className: "spinner" }), el("span", {}, el("b", {}, "PDF"), el("span", { className: "hint" }, "Przygotowuję…"))));
      try {
        const { blob, pages } = await pdfOf(r);
        const name = (Pdf.clean(r.title).replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim().replace(/^\.+|\.+$/g, "").slice(0, 80) || "Przepis") + ".pdf";
        const file = new File([blob], name, { type: "application/pdf" }), info = `${pages} ${plural(pages, "strona", "strony", "stron")} A4, ${blob.size < 1e6 ? Math.max(1, Math.round(blob.size / 1000)) + " KB" : (blob.size / 1e6).toFixed(1).replace(".", ",") + " MB"}`;
        const can = !cloud && !!(navigator.canShare && navigator.canShare({ files: [file] })), touch = matchMedia("(pointer: coarse)").matches;
        const send = async () => { try { await navigator.share({ files: [file], title: r.title.replace(/ ?\[\?\]/g, "") }); d.close(); } catch (e) { if (e.name !== "AbortError") { toast("Nie udało się wysłać. PDF zostanie zapisany."); saveFile(file); } } };
        const save = async () => { try { if (cloud) { if (await cloud.save(file) === false) return; } else saveFile(file); d.close(); toast("PDF zapisany"); } catch (e) { toast(e.message || "Nie udało się zapisać PDF."); } };
        box.replaceChildren(...[can && o("page", "PDF", info + ". Wyślij, wydrukuj albo zapisz", send), (!can || !touch) && o("page", "Zapisz PDF", info, save)].filter(Boolean));
      } catch (e) { box.replaceChildren(o("page", "PDF: spróbuj jeszcze raz", e.message, make)); }
    };
    make();
  }
  async function share(r) {
    const k = factor[r.id] || 1;
    const t = [r.title, [r.time, r.yield].filter(Boolean).join(", ") + (k !== 1 ? ` (składniki × ${String(Math.round(k * 100) / 100).replace(".", ",")})` : ""), "", r.ing && "Składniki:", ...lines(r.ing).map(l => isHead(l) ? l : "• " + Ilosci.scaleLine(l, k).map(p => p.t).join("")), "", r.steps && "Przygotowanie:",
      ...(i => lines(r.steps).map(l => isHead(l) ? l : `${++i}. ${l}`))(0), r.note && "\n" + r.note, /^https?:/i.test(r.src) && "\n" + r.src].filter(x => x !== false && x != null).join("\n").replace(/ ?\[\?\]/g, " (?)").replace(/\n{3,}/g, "\n\n").trim();
    try {
      if (navigator.share) await navigator.share({ title: r.title, text: t });
      else { await navigator.clipboard.writeText(t); toast("Przepis skopiowany – wklej go w wiadomości"); }
    } catch (e) { if (e.name !== "AbortError") toast("Nie udało się wysłać."); }
  }

  /* ---------- windows over the page ---------- */
  function openDialog(cls, label, kids, onclose) {
    const d = el("dialog", { className: cls, "aria-label": label }, kids);
    d.addEventListener("close", () => { d.remove(); if (onclose) onclose(); });
    document.body.append(d);
    d.showModal();
    return d;
  }
  function viewer(p) {
    const d = openDialog("viewer", "Zdjęcie", [el("div", { className: "scroll" }, pic(p, false, { onclick: e => {
      const x = e.offsetX / e.target.clientWidth, y = e.offsetY / e.target.clientHeight, s = d.querySelector(".scroll");
      d.classList.toggle("zoom");
      s.scrollTo(x * e.target.clientWidth - s.clientWidth / 2, y * e.target.clientHeight - s.clientHeight / 2);
    } })), iconBtn("x", "Zamknij zdjęcie", () => d.close())]);
  }
  const sheetHead = (t, close) => el("div", { className: "sheet-h" }, el("h2", {}, t), iconBtn("x", "Zamknij", close));

  /* ---------- cooking: large letters, the screen stays on ---------- */
  function cook(r) {
    let lock = null, closed = false, z = +(ls.get("prz-z") || 1);
    const info = el("span", { className: "muted" }, "");
    const keep = async () => {
      if (closed || document.hidden) return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (closed) lock.release(); else info.textContent = "Ekran nie zgaśnie";
      } catch (e) { info.textContent = "Ekran może zgasnąć"; }
    };
    document.addEventListener("visibilitychange", keep);
    const tick = kids => el("button", { type: "button", className: "tick", "aria-pressed": "false", onclick: e => { const b = e.currentTarget; b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); } }, el("span", {}, kids));
    const zoom = v => { z = Math.min(1.6, Math.max(0.8, z + v)); ls.set("prz-z", z.toFixed(1)); d.style.setProperty("--z", z); };
    const k = factor[r.id] || 1;
    const d = openDialog("cook", "Gotowanie: " + r.title, el("div", { className: "in" },
      el("div", { className: "bar" }, el("button", { type: "button", className: "ghost", onclick: () => d.close() }, "Koniec"), info,
        el("button", { type: "button", className: "icon", "aria-label": "Mniejsze litery", onclick: () => zoom(-0.1) }, "A−"), el("button", { type: "button", className: "icon", "aria-label": "Większe litery", onclick: () => zoom(0.1) }, "A+")),
      el("h2", {}, marked(r.title)),
      bakeBox(Ilosci.baking(r.steps)),
      r.ing && [el("h3", {}, "Składniki" + (k !== 1 ? " (przeliczone)" : "")), lines(r.ing).map(l => isHead(l) ? el("h4", {}, marked(l)) : tick(ingLine(l, k)))],
      r.steps && [el("h3", {}, "Przygotowanie"), k !== 1 && el("p", { className: "muted" }, "Ilości w krokach są z oryginału."), lines(r.steps).map((l, i, all) => [isHead(l) ? el("h4", {}, marked(l)) : tick(hotted(l)), sketches(r, i + 1, all.length)])],
      r.note && [el("h3", {}, "Notatki"), el("p", { className: "r-note" }, marked(r.note))]),
    () => { closed = true; document.removeEventListener("visibilitychange", keep); if (lock) lock.release().catch(() => {}); });
    zoom(0); d.scrollTop = 0; keep();
  }

  /* ---------- photos ---------- */
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url;
      await img.decode();
      const mk = (max, qual) => {
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        const u = c.toDataURL("image/jpeg", qual); c.width = c.height = 0; return u;
      };
      // 2400 px: handwriting stays sharp for Claude
      return { image: mk(2400, 0.86), thumb: mk(360, 0.8) };
    } catch (e) { throw new Error("Nie udało się otworzyć tego zdjęcia."); } finally { URL.revokeObjectURL(url); }
  }
  async function upload(ph) {
    const j = await api("photo_add", { image: ph.image.split(",")[1], thumb: ph.thumb.split(",")[1] });
    return j.id;
  }
  const pick = input => new Promise(ok => { input.value = ""; input.onchange = () => ok([...input.files]); input.click(); });

  function photoSheet() {
    if (demo) { toast("Odczyt zdjęć działa w wersji na NAS-ie."); return; }
    let list = [], mode = "each", busy = false;
    const body = el("div", { style: "display:grid;gap:14px" });
    const d = openDialog("sheet", "Przepis ze zdjęcia", [sheetHead("Przepis ze zdjęcia", () => { if (!busy) d.close(); }), body]);
    d.addEventListener("cancel", e => { if (busy) e.preventDefault(); });
    const add = async input => {
      const files = await pick(input);
      if (!files.length) return;
      busy = true; draw("Przygotowuję zdjęcia…");
      let bad = 0;
      for (const f of files.slice(0, 40 - list.length)) { try { list.push(await shrink(f)); } catch (e) { bad++; } }
      busy = false;
      draw("", bad ? `Nie udało się otworzyć ${bad} ${plural(bad, "zdjęcia", "zdjęć", "zdjęć")}.` : "");
    };
    const send = async () => {
      busy = true;
      const groups = mode === "one" && list.length > 1 ? [list.slice()] : list.map(x => [x]);
      try {
        for (const [i, g] of groups.entries()) {
          draw(groups.length > 1 ? `Wysyłam ${i + 1} z ${groups.length}…` : "Wysyłam…");
          // remembered on the photo: after a lost connection only the rest is sent again
          for (const p of g) if (!p.id) p.id = await upload(p);
          g[0].rid = g[0].rid || newId();
          await api("draft", { id: g[0].rid, photos: g.map(p => ({ id: p.id, k: "card" })) });
          list = list.filter(x => !g.includes(x));
          if (i === 0) kick();
        }
        busy = false; d.close(); kick(); await refresh();
        toast(S.ai ? "Claude czyta. Przepisy pojawią się w „Do sprawdzenia”." : "Zdjęcia zapisane w „Do sprawdzenia”.");
        if (groups.length === 1) go("#r/" + groups[0][0].rid);
      } catch (e) { busy = false; draw("", e.message + " Reszta zdjęć czeka tutaj – spróbuj jeszcze raz."); refresh(); }
    };
    function draw(work, err) {
      const max = mode === "one" ? 8 : 40;
      const radio = (v, t, h) => el("label", { className: "radio" }, el("input", { type: "radio", name: "pm", checked: mode === v, onchange: () => { mode = v; draw(); } }), el("span", {}, t, el("br"), el("span", { className: "hint" }, h)));
      body.replaceChildren(...[
        !list.length && !work && el("p", { className: "muted" }, "Połóż kartkę płasko, w dobrym świetle, i zrób zdjęcie z bliska. Możesz wybrać z galerii wiele kartek naraz."),
        !S.ai && el("p", { className: "notice", style: "margin:0" }, cloud ? "Tutaj Claude nie może czytać zdjęć. Zdjęcie zostanie zapisane, a przepis trzeba będzie wpisać ręcznie." : "Bez klucza Claude API zdjęcie zostanie zapisane, ale przepis trzeba będzie przepisać ręcznie. Klucz dodasz w ustawieniach."),
        list.length > 0 && el("div", { className: "photos" }, list.map((p, i) => el("div", { className: "ed-photo" }, el("img", { src: p.thumb, alt: `Zdjęcie ${i + 1}`, style: "border-radius:4px" }), !work && el("button", { type: "button", className: "x", onclick: () => { list.splice(i, 1); draw(); } }, "Usuń")))),
        !work && list.length > 1 && [radio("each", "Każde zdjęcie to osobny przepis", "Gdy na jednym zdjęciu są dwa przepisy, Claude je rozdzieli."), radio("one", "Wszystkie zdjęcia to jeden przepis", "Dwie strony kartki albo kilka kartek, najwyżej 8 zdjęć.")],
        el("p", { className: "err", role: "alert" }, err || (list.length > max ? `Jeden przepis może mieć najwyżej ${max} zdjęć.` : "")),
        work ? el("p", { style: "display:flex;gap:10px;align-items:center" }, el("span", { className: "spinner" }), work)
          : el("div", { className: "acts" }, list.length > 0 && el("button", { type: "button", className: "btn", disabled: list.length > max, onclick: send }, S.ai ? "Odczytaj" : "Zapisz zdjęcia"),
            el("button", { type: "button", className: list.length ? "ghost" : "btn", onclick: () => add(fCam) }, list.length ? "Kolejne zdjęcie" : "Zrób zdjęcie"), el("button", { type: "button", className: "ghost", onclick: () => add(fPick) }, "Z galerii")),
      ].flat().filter(Boolean));
    }
    draw();
  }

  /* ---------- link ---------- */
  function linkSheet(start) {
    if (cloud) { toast("Linki wczytuje dopiero wersja na NAS-ie. Podgląd nie ma dostępu do innych stron."); return; }
    if (demo) { toast("Wczytywanie z linku działa w wersji na NAS-ie."); return; }
    let busy = false;
    const inp = el("input", { type: "url", id: "lnk", placeholder: "https://…", value: start, autocomplete: "off", inputMode: "url" }), err = el("p", { className: "err", role: "alert" }), b = el("button", { className: "btn" }, "Wczytaj");
    const d = openDialog("sheet", "Przepis z linku", [sheetHead("Przepis z linku", () => d.close()), el("form", { style: "display:grid;gap:12px", noValidate: true, onsubmit: async e => {
      e.preventDefault();
      if (busy) return;
      const m = inp.value.match(/https?:\/\/[^\s<>"]+/i);
      const url = m ? m[0] : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(inp.value.trim()) ? "https://" + inp.value.trim() : "";
      if (!url) { err.textContent = "Wklej cały adres strony z przepisem."; return; }
      busy = b.disabled = true; err.textContent = ""; b.replaceChildren(el("span", { className: "spinner" }), "Wczytuję…");
      try {
        const j = await api("link", { url });
        if (j.queued) kick();
        await refresh();
        d.close();
        if (j.dup) toast("Ten przepis już macie");
        go("#r/" + j.id);
      } catch (x) { err.textContent = x.message; busy = b.disabled = false; b.replaceChildren("Wczytaj"); }
    } }, el("label", { style: "display:grid;gap:5px" }, el("span", { className: "label" }, "Adres strony"), inp), el("p", { className: "hint" }, "Skopiuj adres z przeglądarki i wklej tutaj."), err, el("div", { className: "acts" }, b))]);
    inp.focus();
  }

  /* ---------- cutting a sketch out of the card: a frame drawn with a finger ---------- */
  function cropper(p, done) {
    let a = null, c = null;
    const frame = el("div", { className: "frame", hidden: true }), ok = el("button", { type: "button", className: "btn", disabled: true, onclick: () => { d.close(); done(c); } }, "Wytnij");
    const at = e => { const b = img.getBoundingClientRect(), k = v => Math.max(0, Math.min(100, v)); return [k((e.clientX - b.left) / b.width * 100), k((e.clientY - b.top) / b.height * 100)]; };
    const img = pic(p, false, { draggable: false });
    const box = el("div", { className: "crop", onpointerdown: e => { a = at(e); box.setPointerCapture(e.pointerId); }, onpointermove: e => {
      if (!a) return;
      const b = at(e), x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(a[0] - b[0]), h = Math.abs(a[1] - b[1]);
      c = { x, y, w, h }; frame.hidden = false; ok.disabled = w < 2 || h < 2;
      frame.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
    }, onpointerup: () => { a = null; }, onpointercancel: () => { a = null; } }, img, frame);
    const d = openDialog("sheet", "Wytnij szkic", [sheetHead("Wytnij szkic", () => d.close()), el("p", { className: "muted" }, "Przeciągnij palcem po rysunku, od rogu do rogu."), el("div", { style: "display:grid;justify-items:center" }, box), el("div", { className: "acts" }, ok)]);
  }

  /* ---------- editor ---------- */
  const grow = t => { t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; };
  function viewEdit(id) {
    const r = id ? find(id) : null;
    if (id && (!r || r.del)) return el("div", { className: "wrap" }, el("div", { className: "top" }, iconBtn("back", "Wróć", back)), el("div", { className: "empty" }, S.rev ? "Nie ma już tego przepisu." : "Wczytuję…"));
    dirty = false;
    const rid = id || newId(), base = r ? r.upd : 0;
    const v = r || { title: "", cat: CATS[tile] ? tile : "obiady", yield: "", time: "", ing: "", steps: "", note: "", src: "", photos: [], art: [] };
    let photos = v.photos.slice(), art = (v.art || []).map(a => Object.assign({ t: lines(v.steps)[a.s - 1] || "" }, a)), force = false, busy = false;
    const touch = () => { dirty = true; };
    const f = {};
    const inp = (k, label, props, hint) => el("label", {}, el("span", { className: "label" }, label), f[k] = el("input", Object.assign({ type: "text", value: v[k], oninput: touch, autocomplete: "off" }, props)), hint && el("span", { className: "hint" }, hint));
    const area = (k, label, hint, ph) => el("label", {}, el("span", { className: "label" }, label), el("span", { className: "hint" }, hint), f[k] = el("textarea", { value: v[k], placeholder: ph || "", oninput: e => { touch(); grow(e.target); } }));
    const phBox = el("div", { style: "display:grid;gap:8px" }), err = el("p", { className: "err", role: "alert" }), save = el("button", { className: "btn" }, r && r.st !== "ok" ? "Zapisz w przepisach" : "Zapisz");
    const addPhoto = async kind => {
      if (demo) { toast("Zdjęcia zapisuje wersja na NAS-ie."); return; }
      const files = await pick(fPick);
      if (!files.length) return;
      busy = save.disabled = true; err.textContent = "";
      const w = el("p", { className: "muted" }, "Wysyłam zdjęcie…"); phBox.append(w);
      try { for (const x of files.slice(0, 8 - photos.length)) { photos.push({ id: await upload(await shrink(x)), k: kind }); touch(); } } catch (e) { err.textContent = e.message; }
      busy = save.disabled = false; drawPh();
    };
    // a sketch follows its step when lines are added above it
    const artNow = () => { const st = lines(f.steps ? f.steps.value : v.steps); return art.filter(a => photos.some(p => p.id === a.p)).map(a => { const i = a.t ? st.indexOf(a.t) + 1 : 0; return Object.assign(a, { s: a.t ? i || Math.min(a.s, st.length) : 0 }); }); };
    const drawArt = () => {
      const cards = photos.filter(p => p.k === "card"), st = lines(f.steps ? f.steps.value : v.steps);
      artBox.hidden = !cards.length;
      artBox.replaceChildren(el("span", { className: "label" }, "Szkice z kartki"), el("span", { className: "hint" }, "Rysunek wycięty z kartki pokazuje się przy wybranym kroku."),
        ...artNow().map(a => el("div", { className: "ed-art" }, sketch({ photos }, a), el("select", { "aria-label": "Miejsce szkicu", onchange: e => { a.s = +e.target.value; a.t = a.s ? st[a.s - 1] : ""; touch(); } }, el("option", { value: "0", selected: a.s === 0 }, "Pod nazwą, jako ozdoba"), st.map((l, i) => el("option", { value: String(i + 1), selected: a.s === i + 1 }, l.length > 50 ? l.slice(0, 48) + "…" : l))),
          el("button", { type: "button", className: "x", onclick: () => { art = art.filter(x => x !== a); touch(); drawArt(); } }, "Usuń"))),
        art.length < 6 ? el("div", { className: "acts" }, cards.map((p, i) => el("button", { type: "button", className: "ghost", onclick: () => cropper(p, c => { art.push(Object.assign({ p: p.id, s: 0, t: "" }, c)); touch(); drawArt(); }) }, cards.length > 1 ? `Wytnij szkic z kartki ${i + 1}` : "Wytnij szkic"))) : "");
    };
    const artBox = el("div", { style: "display:grid;gap:8px;justify-items:start" });
    const drawPh = () => { drawPhotos(); drawArt(); };
    const drawPhotos = () => phBox.replaceChildren(el("span", { className: "label" }, "Zdjęcia"),
      photos.length ? el("div", { className: "photos" }, photos.map((p, i) => el("div", { className: "ed-photo" }, el("button", { type: "button", className: "p", "aria-label": "Powiększ zdjęcie", onclick: () => viewer(p) }, pic(p, true)), el("span", { className: "hint" }, p.k === "dish" ? "potrawa" : "kartka"), el("button", { type: "button", className: "x", onclick: () => { photos.splice(i, 1); touch(); drawPh(); } }, "Usuń")))) : "",
      photos.length < 8 ? el("div", { className: "acts" }, el("button", { type: "button", className: "ghost", onclick: () => addPhoto("dish") }, "Dodaj potrawę"), el("button", { type: "button", className: "ghost", onclick: () => addPhoto("card") }, "Dodaj kartkę")) : "");
    drawPh();
    const submit = async e => {
      e.preventDefault();
      if (busy) return;
      if (!f.title.value.trim()) { err.textContent = "Wpisz nazwę przepisu."; f.title.focus(); return; }
      busy = save.disabled = true; err.textContent = "";
      const data = { id: rid, base, force, photos, art: artNow().map(({ p, x, y, w, h, s }) => ({ p, x, y, w, h, s })) };
      for (const k of Object.keys(f)) data[k] = f[k].value;
      try {
        await api("save", data);
        dirty = false;
        await refresh();
        toast("Zapisane");
        if (id) back(); else { history.replaceState(history.state, "", "#r/" + rid); render(); }
      } catch (x) {
        busy = save.disabled = false;
        err.textContent = x.message;
        if (x.data && x.data.conflict) { force = true; err.textContent += " Jeśli zapiszesz, Twoja wersja zastąpi tamtą."; save.textContent = "Zapisz mimo to"; }
      }
    };
    const n = r ? doubts(r) : 0;
    return el("form", { className: "wrap", onsubmit: submit, noValidate: true },
      el("div", { className: "top" }, iconBtn("back", "Wróć bez zapisywania", back), el("h1", { style: "font-weight:700;font-size:1.35rem" }, r ? "Popraw przepis" : "Nowy przepis")),
      el("div", { className: "form" },
        n > 0 && el("p", { className: "notice", style: "margin:0" }, "Niepewne miejsca mają znacznik [?]. Popraw je i usuń znacznik. Zdjęcie kartki powiększysz poniżej."),
        n > 0 && photos.length > 0 && phBox,
        inp("title", "Nazwa", { maxLength: 160 }),
        el("label", {}, el("span", { className: "label" }, "Kategoria"), f.cat = el("select", { onchange: touch }, Object.entries(CATS).map(([k, t]) => el("option", { value: k, selected: k === v.cat }, t)))),
        el("div", { className: "two" }, inp("yield", "Ile wychodzi", { placeholder: "4 porcje", maxLength: 80 }), inp("time", "Czas", { placeholder: "1 h 20 min", maxLength: 60 })),
        area("ing", "Składniki", "Każdy w osobnym wierszu. Wiersz z dwukropkiem na końcu to nagłówek, np. „Krem:”.", "500 g mąki\n2 jajka"),
        area("steps", "Przygotowanie", "Każdy krok w osobnym wierszu, bez numerów.", "Zagnieć ciasto.\nPiecz 40 minut w 180 stopniach."),
        area("note", "Notatki", "Np. „dać mniej cukru”, „dzieci lubią”."),
        inp("src", "Skąd przepis", { maxLength: 1000, placeholder: "od babci, z zeszytu, link" }),
        !(n > 0 && photos.length > 0) && phBox, artBox),
      el("div", { className: "dock" }, el("div", { style: "flex-wrap:wrap" }, err, el("div", { style: "display:flex;gap:8px;width:100%" }, el("button", { type: "button", className: "ghost", onclick: back }, "Anuluj"), save))));
  }

  /* ---------- settings ---------- */
  // file with recipes and photos from the trial version; run twice, it adds nothing twice
  async function importFile(file, say) {
    let j;
    try { j = JSON.parse(await file.text()); } catch (e) { j = null; }
    if (!j || j.app !== "przepisy" || !Array.isArray(j.recipes)) throw new Error("To nie jest plik z przepisami.");
    const n = { ok: 0, trash: 0, was: 0 };
    for (const [i, r] of j.recipes.entries()) {
      say(`Wczytuję ${i + 1} z ${j.recipes.length}…`);
      if (find(r.id)) { n.was++; continue; }
      const ids = {}, photos = [];
      for (const p of r.photos || []) {
        const f = (j.photos || {})[p.id];
        if (!f) continue;
        ids[p.id] = (await api("photo_add", { image: f.image, thumb: f.thumb })).id;
        photos.push({ id: ids[p.id], k: p.k });
      }
      const a = await api("import", Object.assign({}, r, { photos, art: (r.art || []).map(x => Object.assign({}, x, { p: ids[x.p] })) }));
      n[!a.new ? "was" : r.del ? "trash" : "ok"]++;
    }
    return n;
  }
  let imported = ""; // result of the last import, kept when the screen is drawn again
  function importBox() {
    const err = el("p", { className: "err", role: "alert" }), say = el("p", { className: "muted", role: "status" }, imported);
    const inp = el("input", { type: "file", accept: ".json,application/json", hidden: true, "aria-label": "Plik z przepisami" }), b = el("button", { type: "button", className: "ghost", onclick: () => inp.click() }, "Wczytaj przepisy z pliku");
    inp.onchange = async () => {
      const f = inp.files[0];
      inp.value = "";
      if (!f) return;
      b.disabled = true; err.textContent = "";
      try {
        const n = await importFile(f, t => { say.textContent = t; });
        imported = [`Dodane: ${n.ok}.`, n.trash && `Do kosza: ${n.trash}.`, n.was && `Już były: ${n.was}.`].filter(Boolean).join(" ");
        toast(imported);
        await refresh();
        if (route().v === "settings") render();
        return;
      } catch (e) { say.textContent = ""; err.textContent = e.message + " Możesz wczytać plik jeszcze raz, nic się nie zdubluje."; }
      b.disabled = false;
      await refresh();
    };
    return el("section", {}, el("h2", {}, "Przepisy z wersji próbnej"), el("p", { className: "muted" }, "Wczytuje plik z przepisami i zdjęciami kartek. To, co już tu jest, zostaje bez zmian."), inp, el("div", { className: "acts" }, b), say, err);
  }
  function viewSettings() {
    const trash = S.recipes.filter(r => r.del).sort((a, b) => b.del - a.del);
    const form = (kids, label, fn) => {
      const err = el("p", { className: "err", role: "alert" }), b = el("button", { className: "ghost" }, label);
      return el("form", { style: "display:grid;gap:9px", noValidate: true, onsubmit: async e => { e.preventDefault(); b.disabled = true; err.textContent = ""; try { await fn(); await refresh(); render(); } catch (x) { err.textContent = x.message; } b.disabled = false; } }, kids, err, el("div", { className: "acts" }, b));
    };
    const fld = (label, props) => { const i = el("input", Object.assign({ autocomplete: "off" }, props)); return [i, el("label", { style: "display:grid;gap:5px" }, el("span", { className: "label" }, label), i)]; };
    const [nI, nL] = fld("Imię na tym urządzeniu", { type: "text", value: S.me, maxLength: 30 });
    const [kI, kL] = fld("Klucz Claude API", { type: "password", placeholder: "sk-ant-…" });
    const [zI, zL] = fld("Hasło do Zakupów", { type: "password" });
    const [cI, cL] = fld("E-mail do Cookidoo", { type: "email", autocapitalize: "none" }), [hI, hL] = fld("Hasło do Cookidoo", { type: "password" });
    const [oI, oL] = fld("Obecne hasło", { type: "password", autocomplete: "current-password" }), [pI, pL] = fld("Nowe hasło", { type: "password", autocomplete: "new-password" });
    return [el("div", { className: "wrap" }, el("div", { className: "top" }, iconBtn("back", "Wróć", back), el("h1", { style: "font-weight:700;font-size:1.35rem" }, "Ustawienia")),
      el("div", { className: "sets" },
        !demo && !cloud && el("section", {}, el("h2", {}, "Odczyt zdjęć (Claude)"),
          el("p", { className: "muted" }, S.ai ? `Włączony, klucz ${S.aiKey}. Zdjęcia kartek trafiają do Anthropic tylko do odczytania.` : "Wyłączony. Wklej klucz Claude API – może być ten sam, co w Zakupach. Klucz zostaje na NAS-ie. Zdjęcia kartek trafiają do Anthropic tylko do odczytania."),
          form(kL, S.ai ? "Zmień klucz" : "Zapisz klucz", async () => { if (!kI.value.trim()) throw new Error("Wklej klucz."); await api("key_save", { key: kI.value }); toast("Klucz zapisany"); }),
          S.ai && el("div", { className: "acts" }, el("button", { type: "button", className: "ghost danger", onclick: async () => { if (await post("key_save", { key: "" }, "Odczyt zdjęć wyłączony")) render(); } }, "Usuń klucz"))),
        !demo && !cloud && el("section", {}, el("h2", {}, "Aplikacja Zakupy"),
          S.zk ? [el("p", { className: "muted" }, "Połączona. Lista zakupów trafia prosto do Zakupów, a druga osoba dostaje powiadomienie."), el("div", { className: "acts" }, el("button", { type: "button", className: "ghost danger", onclick: async () => { if (await post("zk_off", {}, "Rozłączone z Zakupami")) render(); } }, "Rozłącz"))]
            : [el("p", { className: "muted" }, "Podaj raz hasło do Zakupów. Hasło nie zostaje zapisane, Przepisy logują się nim tylko teraz."), form(zL, "Połącz", async () => { if (!zI.value) throw new Error("Wpisz hasło do Zakupów."); await api("zk_connect", { password: zI.value }); toast("Połączone z Zakupami"); })]),
        !demo && !cloud && el("section", {}, el("h2", {}, "Cookidoo (Thermomix)"),
          S.ck ? [el("p", { className: "muted" }, `Połączone: ${S.ck}. W przepisie jest przycisk „Wyślij do Cookidoo”, a na liście zakupów „Pobierz z Cookidoo”.`), el("div", { className: "acts" }, el("button", { type: "button", className: "ghost danger", onclick: async () => { if (await post("ck_off", {}, "Rozłączone z Cookidoo")) render(); } }, "Rozłącz Cookidoo"))]
            : [el("p", { className: "muted" }, "Dane te same, co w aplikacji Cookidoo. Hasło nie zostaje zapisane, Przepisy logują się nim tylko teraz. To połączenie nieoficjalne: Vorwerk może je zablokować."), form([cL, hL], "Połącz z Cookidoo", async () => { if (!cI.value.trim() || !hI.value) throw new Error("Wpisz e-mail i hasło do Cookidoo."); await api("ck_connect", { email: cI.value, password: hI.value }); toast("Połączone z Cookidoo"); })]),
        !demo && !cloud && importBox(),
        el("section", {}, el("h2", {}, "Kosz"), trash.length ? [el("p", { className: "muted" }, "Usunięte przepisy znikają na dobre po 60 dniach."), el("ul", { className: "cards" }, trash.map(r => el("li", { style: "display:flex;align-items:center;gap:10px;padding:10px 12px" }, el("span", { style: "flex:1;overflow-wrap:anywhere" }, r.title.replace(/ ?\[\?\]/g, "")), el("button", { type: "button", className: "ghost", onclick: async () => { if (await post("restore", { id: r.id }, "Przywrócone")) render(); } }, "Przywróć"))))] : el("p", { className: "muted" }, "Pusty.")),
        !demo && !cloud && el("section", {}, el("h2", {}, "To urządzenie"), form(nL, "Zapisz imię", async () => { await api("name_save", { name: nI.value }); toast("Zapisane"); }),
          el("div", { className: "acts" }, el("button", { type: "button", className: "ghost", onclick: async () => { try { await api("logout", {}); } catch (e) { toast(e.message); return; } await idb.set("state", null); if (window.caches) await caches.delete("przepisy-foto"); location.replace("./"); } }, "Wyloguj"))),
        !demo && !cloud && el("section", {}, el("h2", {}, "Hasło"), el("p", { className: "muted" }, "Po zmianie pozostałe telefony i komputery muszą zalogować się od nowa."), form([oL, pL], "Zmień hasło", async () => { await api("pass_change", { old: oI.value, password: pI.value }); toast("Hasło zmienione"); }))), el("p", { className: "hint", style: "margin:18px 0 0;text-align:center" }, "Wersja " + VERSION)), menu()];
  }

  /* ---------- login ---------- */
  function showGate(setup, names) {
    gated = true; dirty = false; shown = "";
    const err = el("p", { className: "err", role: "alert" }), b = el("button", { className: "btn" }, setup ? "Utwórz książkę" : "Wejdź");
    const p1 = el("input", { type: "password", autocomplete: setup ? "new-password" : "current-password" }), p2 = el("input", { type: "password", autocomplete: "new-password" }), n = el("input", { type: "text", maxLength: 30, autocomplete: "given-name" });
    const L = (t, i) => el("label", {}, el("span", { className: "label" }, t), i);
    $app.replaceChildren(el("div", { className: "gate" }, el("form", { noValidate: true, onsubmit: async e => {
      e.preventDefault(); err.textContent = "";
      if (setup && p1.value !== p2.value) { err.textContent = "Hasła się różnią. Wpisz je jeszcze raz."; return; }
      b.disabled = true;
      try { await api(setup ? "setup" : "login", { password: p1.value, name: n.value }); gated = false; S.rev = ""; await refresh(); render(); afterLogin(); } catch (x) { err.textContent = x.message; }
      b.disabled = false;
    } }, el("img", { src: "icon-192.png", alt: "" }), el("h1", { style: "font-weight:700;font-size:1.9rem" }, "Przepisy"),
    el("p", { className: "muted" }, setup ? "Pierwsze uruchomienie. Ustaw wspólne hasło, którym zalogują się wszystkie telefony w domu." : "Wpisz wspólne hasło i imię osoby, która używa tego urządzenia."),
    L(setup ? "Nowe hasło" : "Hasło", p1), setup && L("Powtórz hasło", p2), L("Imię", n),
    names.length > 0 && el("div", { className: "acts" }, names.map(x => el("button", { type: "button", className: "chip", onclick: () => { n.value = x; } }, x))), err, b)));
  }

  /* ---------- demo on GitHub Pages (no PHP): data stays in this browser ---------- */
  const demoPhotos = {};
  let demoList = [], demoShop = [];
  async function demoApi(a, b) {
    const r = demoList.find(x => x.id === b.id), now = Date.now();
    if (a === "shop_add") demoShop = demoShop.concat(b.items.map((x, i) => Object.assign({ done: 0, at: now + i }, x)));
    else if (a === "shop_del") demoShop = demoShop.filter(x => !b.ids.includes(x.id));
    else if (a === "shop_done") demoShop = demoShop.map(x => b.ids.includes(x.id) ? Object.assign({}, x, { done: b.done ? 1 : 0 }) : x);
    else if (r && a === "look") r.pic = b.pic || "";
    else if (a === "save") {
      const d = { title: b.title.trim(), cat: b.cat, yield: b.yield, time: b.time, ing: b.ing, steps: b.steps, note: b.note, src: b.src, photos: b.photos, st: "ok", upd: now };
      if (r) Object.assign(r, d); else demoList.unshift(Object.assign({ id: b.id, fav: false, err: "", by: "", at: now, del: 0 }, d));
    } else if (r && a === "approve") r.st = "ok";
    else if (r && a === "fav") r.fav = b.fav;
    else if (r && (a === "del" || a === "restore")) r.del = a === "del" ? now : 0;
    if (a !== "state") await idb.set("demo", demoList), await idb.set("demoShop", demoShop);
    return { ok: true, rev: String(now) + Math.random(), recipes: demoList.map(x => Object.assign({}, x)), shop: demoShop.slice(), me: "", names: [], ai: false };
  }
  function demoSeed() {
    const t = Date.now(), mk = (i, o) => Object.assign({ id: "00000000000000a" + i, yield: "", time: "", note: "", src: "", photos: [], fav: false, st: "ok", err: "", by: "", at: t - i * 864e5, upd: 1, del: 0 }, o);
    return [
      mk(1, { title: "Szarlotka babci", cat: "ciasta", yield: "blacha 20 × 30 cm", time: "1 h 30 min", st: "check", ing: "Ciasto:\n500 g mąki\n250 g masła\n1/2 szklanki cukru\n2 [?] żółtka\n2 łyżeczki proszku do pieczenia\nJabłka:\n1,5 kg kwaśnych jabłek\n3 łyżki cukru\n1 łyżeczka cynamonu", steps: "Posiekaj masło z mąką, cukrem i proszkiem. Dodaj żółtka i zagnieć ciasto.\nPodziel ciasto na dwie części i włóż do lodówki na 30 minut.\nZetrzyj jabłka, odciśnij i wymieszaj z cukrem i cynamonem.\nWyłóż blachę połową ciasta, na to jabłka, na wierzch zetrzyj resztę ciasta.\nPiecz 50 [?] minut w 180 stopniach.", note: "Najlepsza z renety." }),
      mk(2, { title: "Placuszki z cukinii", cat: "obiady", yield: "4 porcje", time: "35 min", fav: true, ing: "2 średnie cukinie\n2 jajka\n5 łyżek mąki\n1 ząbek czosnku\n100 g fety\n1 łyżeczka soli\nolej do smażenia", steps: "Zetrzyj cukinię na grubych oczkach, posól i odstaw na 10 minut.\nOdciśnij wodę.\nWymieszaj z jajkami, mąką, czosnkiem i pokruszoną fetą.\nSmaż na średnim ogniu, po 3 minuty z każdej strony.", note: "Podawać z jogurtem i koperkiem." }),
      mk(3, { title: "Rosół", cat: "zupy", yield: "8 porcji", time: "3 h", ing: "1 kurczak (ok. 1,5 kg)\n3 marchewki\n2 pietruszki\n1/2 selera\n1 por\n1 cebula\n3 liście laurowe\n5 ziaren ziela angielskiego\n3 l wody\n1 łyżka soli", steps: "Zalej mięso zimną wodą i powoli zagotuj. Zbierz szumowiny.\nOpal cebulę nad ogniem.\nDodaj warzywa, cebulę i przyprawy.\nGotuj na bardzo małym ogniu 2,5 godziny.\nPosól pod koniec.", src: "od mamy" }),
      mk(4, { title: "Ogórki kiszone", cat: "przetwory", yield: "6 słoików", ing: "3 kg ogórków gruntowych\n6 ząbków czosnku\n6 baldachów kopru\n1 korzeń chrzanu\n3 l wody\n6 łyżek soli kamiennej", steps: "Umyj ogórki i namocz je 2 godziny w zimnej wodzie.\nDo słoików włóż koper, czosnek i chrzan, potem ciasno ogórki.\nZalej ciepłą wodą z solą, tak żeby zakryła ogórki.\nZakręć i zostaw na 5 dni w kuchni, potem wynieś do piwnicy." }),
    ];
  }

  /* ---------- start ---------- */
  // a link shared to the app from Chrome on Android (share_target in the manifest)
  let shared = null;
  function afterLogin() {
    if (shared) { const s = shared; shared = null; linkSheet(s); }
  }
  async function start() {
    const p = new URLSearchParams(location.search);
    if (p.has("url") || p.has("text")) {
      const m = `${p.get("url") || ""} ${p.get("text") || ""}`.match(/https?:\/\/[^\s<>"]+/i);
      shared = m ? m[0] : null;
      history.replaceState(null, "", HOME);
    }
    if (cloud) {
      $app.replaceChildren(el("div", { className: "gate" }, el("p", { className: "muted" }, "Otwieram książkę…")));
      gated = true;
      try { await cloud.open(() => refresh()); } catch (e) { $app.replaceChildren(el("div", { className: "gate" }, el("p", { className: "status" }, e.message))); return; }
      gated = false;
      await refresh(); render(); cloud.restore(); return;
    }
    if ("serviceWorker" in navigator) {
      // after an update on the NAS the new version comes in by itself, unless somebody is just writing something
      let old = !!navigator.serviceWorker.controller;
      const swap = () => { if (dirty || document.querySelector("dialog") || (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) setTimeout(swap, 5000); else location.reload(); };
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (old) { old = false; swap(); } });
      navigator.serviceWorker.register("sw.js").then(g => document.addEventListener("visibilitychange", () => { if (!document.hidden) g.update().catch(() => {}); })).catch(() => {});
    }
    const saved = await idb.get("state");
    if (saved && saved.recipes) { S = saved; if (!S.shop) { S.shop = []; S.rev = ""; } render(); }
    let me = null;
    try {
      const res = await fetch("api.php?a=me");
      const txt = await res.text();
      try { me = JSON.parse(txt); } catch (e) {
        // GitHub Pages has no PHP: show the demo
        if (res.status === 404 || /^\s*<\?php/.test(txt)) demo = true;
        else me = { ok: false, error: `Serwer odpowiedział niezrozumiale (kod ${res.status}).` };
      }
    } catch (e) { online = false; }
    if (demo) { demoList = (await idb.get("demo")) || demoSeed(); demoShop = (await idb.get("demoShop")) || []; await refresh(); render(); return; }
    if (me && !me.ok) { $app.replaceChildren(el("div", { className: "gate" }, el("p", { className: "status" }, me.error || "Błąd serwera."))); return; }
    if (me && !me.me) { showGate(me.setup, me.names || []); return; }
    if (!me && !saved) { $app.replaceChildren(el("div", { className: "gate" }, el("div", { style: "display:grid;gap:14px" }, el("p", { className: "status" }, "Brak połączenia z NAS-em. Sprawdź, czy Tailscale jest włączony."), el("button", { type: "button", className: "btn", onclick: () => location.reload() }, "Spróbuj ponownie")))); return; }
    render();
    await refresh();
    if (me) afterLogin();
  }
  start();
})();
