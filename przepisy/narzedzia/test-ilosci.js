// node przepisy/narzedzia/test-ilosci.js
const { scaleLine, portions, baking, shopLine, shopCat } = require("../ilosci.js");
const s = (l, k) => scaleLine(l, k).map(p => p.t).join("");
let bad = 0;
const eq = (a, b, n) => { if (a !== b) { bad++; console.log(`ŹLE ${n}: „${a}”, a miało być „${b}”`); } };
for (const [l, k, w] of [
  ["500 g mąki", 2, "1000 g mąki"], ["1 1/2 szklanki mąki", 2, "3 szklanki mąki"], ["1/2 łyżeczki soli", 2, "1 łyżeczki soli"],
  ["1½ łyżki", 2, "3 łyżki"], ["1,5 kg ziemniaków", 0.5, "0,75 kg ziemniaków"], ["2-3 jajka", 2, "4-6 jajka"], ["1 jajko", 0.5, "½ jajko"],
  ["mąka tortowa typ 450 300 g", 2, "mąka tortowa typ 450 600 g"], ["śmietana 30% 200 ml", 2, "śmietana 30% 400 ml"], ["śmietana 30 % 200 ml", 2, "śmietana 30 % 400 ml"],
  ["1 puszka (400 g) pomidorów", 3, "3 puszka (400 g) pomidorów"], ["2 puszki po 400 g", 2, "4 puszki po 400 g"], ["szczypta soli", 2, "szczypta soli"],
  ["2 [?] łyżki cukru", 2, "4 [?] łyżki cukru"], ["ser wędzony (2 plastry)", 2, "ser wędzony (2 plastry)"], ["250 ml mleka", 1.5, "375 ml mleka"],
  ["1 łyżka", 1 / 3, "⅓ łyżka"], ["3 ząbki czosnku", 0.5, "1½ ząbki czosnku"], ["10 g drożdży", 0.25, "2,5 g drożdży"], ["mąka T45 100 g", 2, "mąka T45 200 g"],
  ["1 l mleka", 0.25, "0,25 l mleka"], ["1 000 g cukru", 2, "2000 g cukru"], ["kawałek imbiru 2 cm", 2, "kawałek imbiru 2 cm"], ["1 pęczek kopru", 2, "2 pęczek kopru"],
  ["500 g mąki", 1, "500 g mąki"], ["2 liście laurowe", 2, "4 liście laurowe"], ["2 gałązki tymianku", 1.5, "3 gałązki tymianku"],
]) eq(s(l, k), w, `${l} × ${k}`);
for (const [y, n] of [["4 porcje", 4], ["4-6 porcji", 4], ["tortownica 24 cm", 0], ["", 0], ["dla 6 osób", 6], ["12 babeczek", 12], ["6", 6], ["blacha 20x30", 0]]) eq(portions(y), n, `porcje „${y}”`);
for (const [t, w] of [["Piec w temperaturze 165°C około 50 minut.", "165°C|50 minut"], ["Piec 20 min w 180°, a gdy wyrosną, podkręcić do 200°.", "180 → 200°C|20 min"],
  ["Wstaw do lodówki na 30 minut.\nPodsmaż pieczarki 5 min.\nNagrzej piekarnik do 180 stopni.\nOdstaw na 1 godz., potem piecz 1 h 10 min.", "180°C|1 h 10 min"], ["Upiec w temp. 170 przez 45-50 min", "170°C|45-50 min"],
  ["Piec ok. 40 min.", "|40 min"], ["Piecz 60-70 minut. Sprawdź po 60 minutach, moje piekło się 70 minut.", "|60-70 minut"], ["Piecz 15 min, potem jeszcze 40 min.", "|15 min + 40 min"], ["Gotuj 20 minut.", "|"], ["Dodaj 2 łyżeczki proszku do pieczenia i mieszaj 5 min.", "|"], ["Wyłóż na papier do pieczenia, odstaw na 10 min.", "|"]]) { const b = baking(t); eq(b.temp + "|" + b.time, w, `pieczenie „${t}”`); }
for (const [t, w] of [["25 dkg miodu", "25 dkg|miodu"], ["2 jajka", "2|jajka"], ["1 [?] żółtko", "1|żółtko"], ["sól", "|sól"], ["2 szt. cebuli zwykłej", "2 szt.|cebuli zwykłej"], ["1/3 kostki masła", "1/3 kostki|masła"],
  ["2 duże łyżki śmietany", "2 duże łyżki|śmietany"], ["ziemniaki (sałatkowe) - 1kg", "1kg|ziemniaki (sałatkowe)"], ["4 gałki muszkatołowe", "4|gałki muszkatołowe"], ["250 ml mleka 3,2%", "250 ml|mleka 3,2%"], ["olej - do smażenia", "|olej - do smażenia"], ["mąka pszenna - 320 g / 2 szklanki", "320 g|mąka pszenna"], ["jaja - 2 / około 120 g", "2|jaja"]]) { const b = shopLine(t); eq(b.qty + "|" + b.name, w, `zakupy „${t}”`); }
const { names } = require("../produkty.js");
for (const [t, w] of [["3 szklanki mąki", "mąka"], ["1 1/2 szklanki (240 g) mąki pszennej", "mąka pszenna"], ["mąka pszenna np. tortowa - 320 g / 2 szklanki", "mąka pszenna"], ["2 niepełne szklanki mąki pszennej - 300 g", "mąka pszenna"], ["1 i 1/3 szklanki (350 ml) mleka", "mleko"], ["1 łyżeczka cynamonu", "cynamon"], ["1 surowe żółtko", "jajka"], ["jaja na twardo", "jajka"], ["1/3 kostki masła", "masło"], ["1 kostka rosołowa", "kostka rosołowa"], ["250 g serka mascarpone (1 małe opakowanie)", "serek mascarpone"], ["2 łyżki tartego parmezanu", "parmezan"], ["50 g gorzkiej czekolady", "gorzka czekolada"], ["2 łyżeczki sody oczyszczonej", "soda oczyszczona"], ["1,5 kg kwaśnych jabłek", "kwaśne jabłka"], ["2 szt. cebuli zwykłej", "cebula"], ["olej do smażenia", "olej"], ["sól i pieprz", "sól+pieprz"], ["sól, pieprz, majeranek", "sól+pieprz+majeranek"], ["marmolada lub powidła śliwkowe", "marmolada lub powidła śliwkowe"], ["3 liście laurowe", "liść laurowy"], ["sok z cytryny", "sok z cytryny"], ["masło - zimne, prosto z lodówki - 200 g / 1 kostka", "masło"], ["2 piersi z kurczaka", "pierś z kurczaka"], ["100 g topinamburu", "topinamburu"]]) eq(names(t).join("+"), w, `do kupienia „${t}”`);
for (const [t, w] of [["cukinii", "veg"], ["masła", "dairy"], ["kremówka", "dairy"], ["masło", "dairy"], ["jajka", "dairy"], ["kiełbasy", "meat"], ["mąki", "other"], ["drożdży (50g)", "other"], ["nieznane coś", "other"]]) eq(shopCat(t), w, `dział „${t}”`);
console.log(bad ? `${bad} błędów` : "Wszystko się zgadza");
process.exit(bad ? 1 : 0);
