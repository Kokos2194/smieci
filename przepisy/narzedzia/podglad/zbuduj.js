/* Składa podgląd na claude.ai: node przepisy/narzedzia/podglad/zbuduj.js FOLDER-DOCELOWY */
"use strict";
const fs = require("fs"), path = require("path");
const src = path.join(__dirname, "..", ".."), out = process.argv[2];
if (!out) throw new Error("Podaj folder docelowy.");
fs.mkdirSync(path.join(out, "vendor"), { recursive: true });
for (const f of ["app.js", "ilosci.js", "produkty.js", "obrazki.js", "pdf.js", "vendor/jspdf.js", "vendor/jspdf-LICENSE.txt", "vendor/figtree-pdf.ttf", "vendor/figtree-pdf-bold.ttf", "tlo.svg", "icon-192.png", "vendor/figtree-latin.woff2", "vendor/figtree-latin-ext.woff2", "vendor/fonts-OFL-LICENSE.txt", "vendor/fluent-emoji-LICENSE.txt"]) fs.copyFileSync(path.join(src, f), path.join(out, f));
// reading rules have one source: api.php
const m = fs.readFileSync(path.join(src, "api.php"), "utf8").match(/\$rules = implode\("\\n", \[\n([\s\S]*?)\n    \]\);/);
const rules = [...m[1].matchAll(/^\s*'(.*)',$/gm)].map(x => x[1].replace(/\\'/g, "'"));
if (rules.length !== m[1].trim().split("\n").length) throw new Error("Nie rozumiem listy zasad w api.php.");
fs.writeFileSync(path.join(out, "chmura.js"), `window.PRZ_RULES = ${JSON.stringify(rules.join("\n"), null, 1)};\n` + fs.readFileSync(path.join(__dirname, "chmura.js"), "utf8"));
let h = fs.readFileSync(path.join(src, "index.html"), "utf8");
const rep = (a, b) => { if (!h.includes(a)) throw new Error("Brak w index.html: " + a); h = h.replace(a, b); };
rep('<link rel="manifest" href="manifest.webmanifest">\n', "");
rep('<link rel="apple-touch-icon" href="apple-touch-icon.png">\n', "");
rep("<title>Przepisy</title>", '<title>Przepisy</title>\n<meta name="claude:search" content="Domowa książka kucharska (recipe book): przepisy odczytywane ze zdjęć odręcznych kartek albo wpisywane ręcznie, wyszukiwanie, kategorie, ulubione, przeliczanie porcji i tryb gotowania. Jasny, papierowy wygląd z ceglanym akcentem.">');
rep('<script src="app.js"></script>', '<script src="chmura.js"></script>\n<script src="app.js"></script>');
fs.writeFileSync(path.join(out, "index.html"), h);
console.log("Gotowe:", out, "- zasad odczytu:", rules.length);
