# Śmieci

Harmonogram wywozu odpadów dla Gminy Redzikowo (Krępa Słupska, Łupiny, Płaszewko, Kusowo). Działa na telefonie i komputerze, także bez internetu.

- Na NAS-ie (docelowo): `https://NAZWA-NAS.TWOJA-SIEC.ts.net:8446/`, wspólne dane dla całej rodziny. Instalacja: [INSTALACJA.md](INSTALACJA.md).
- Na GitHub Pages: https://kokos2194.github.io/smieci/smieci/, z wbudowanymi harmonogramami. Nowy harmonogram zapisuje tylko na danym telefonie.

Aplikacja łączy kilka harmonogramów (obecnie 2026 oraz 2027, I półrocze) w jeden kalendarz.

## Zakładki

- **Terminarz:** najbliższy wywóz (gdy jest dziś lub jutro, blok robi się czarny), kalendarz miesiąca ze strzałkami, lista kolejnych wywozów, kolejne miesiące, oznaczenia. Gdy do końca znanego harmonogramu zostało mniej niż 30 dni, pojawia się przypomnienie o dodaniu nowego.
- **Wiedza:** zasady wywozu (pojemniki do 7:00 przed posesję, norma PN-EN 840-1, najczęstsze błędy), ściąga „Co gdzie wrzucać” (`co-gdzie-wrzucac.jpg`) i plakat „Tego nie wrzucaj” (`tego-nie-wrzucaj.jpg`). Na NAS-ie można dodawać własne pozycje: zdjęcie lub PDF z tytułem i opisem.
- **Gdzie wyrzucić:** odnośnik do gdzietowyrzucic.pl (elektronika, baterie, chemia, gruz).
- **Harmonogramy i przypomnienia** (`#harmonogramy`, link na dole Terminarza): lista harmonogramów (Ulotka, Przypomnienia, Edytuj lub Popraw, Usuń), dodawanie nowego, przypomnienia do kalendarza telefonu, hasło do zmian, wczytanie pliku `.json`.
- **Edytor harmonogramu** (`#edytor`): nazwa i okres, zdjęcie ulotki nad kalendarzem (na komputerze obok), frakcje w kolorach z ulotki, dotykanie dni, serie („co 2 tygodnie od…”), Cofnij, podpowiedzi (inny dzień tygodnia niż zwykle, za długa przerwa), zapis i pobranie `.json`.

## Dane

### Wbudowane: folder `harmonogramy/`

Każdy harmonogram to osobny plik `.json`, a `harmonogramy/index.json` wymienia pliki, które aplikacja wczytuje:

```json
{ "nazwa": "2027, I półrocze", "od": "2027-01-01", "do": "2027-06-30",
  "dni": { "2027-01-05": "BK", "2027-01-09": "M", "2027-01-12": "PS" } }
```

Litery frakcji: `M` zmieszane, `P` plastik/metale/opakowania, `S` szkło, `B` bio, `K` papier, `W` wielkogabaryty/RTV/AGD, `T` tekstylia. Kilka liter oznacza kilka frakcji tego dnia. Kolejność liter jest dowolna (aplikacja ją ujednolica). Kolory z ulotki: szary M, żółty P, zielony S, brązowy B, niebieski K, czerwony W, fioletowy T.

### Na NAS-ie: `api.php`

Jeden plik PHP, bez bazy danych. Dane leżą w `data-<losowe>/` (nazwa w `config.local.php`, poza repozytorium): `dane.json` (harmonogramy i Wiedza), `pliki/` (zdjęcia ulotek, PDF-y), `haslo.txt` (skrót hasła do zmian), `kopie/` (codzienna kopia `dane.json`, 14 dni).

| Polecenie | Co robi |
|---|---|
| `GET ?a=stan` | harmonogramy i Wiedza z NAS-a, czy ustalono hasło |
| `GET ?a=plik&id=…` | zdjęcie lub PDF |
| `GET ?a=ics` | kalendarz z przypomnieniami do subskrypcji (wbudowane + NAS) |
| `POST ?a=sprawdz` | pierwsze wywołanie ustala hasło, kolejne je sprawdzają |
| `POST ?a=zapisz` / `wyslij` / `usun` / `haslo` | zmiany, wymagają nagłówka `X-Haslo` |

Czytać może każdy w sieci (Tailscale). Hasło do zmian chroni tylko przed przypadkowym dodaniem lub usunięciem.

### Kolejność i poprawki

Najpierw wczytywane są wbudowane harmonogramy, potem te z NAS-a (według daty dodania), na końcu zapisane na telefonie. Późniejszy harmonogram zastępuje wcześniejsze w całym swoim okresie (`od`–`do`). Dzięki temu poprawka wbudowanego harmonogramu (przycisk „Popraw”) zapisuje się na NAS-ie i wygrywa z wersją z repozytorium. Na liście jest wtedy oznaczenie „zastąpiony przez …”.

### Jak dodać nowy harmonogram

Na NAS-ie: w aplikacji, krok po kroku w [INSTALACJA.md](INSTALACJA.md#nowy-harmonogram-od-gminy-co-pół-roku). Nic nie trzeba wgrywać do repozytorium.

Żeby nowy harmonogram był też wbudowany (wersja na GitHub Pages): w edytorze **Pobierz plik .json**, zapisz go w `harmonogramy/` (np. `2027-2.json`), dopisz do `harmonogramy/index.json` i do `ASSETS` w `sw.js`, podbij numer cache w `sw.js` (`smieci-app-vN`).

## Przypomnienia w kalendarzu

Aplikacja nie wyśle powiadomienia, gdy jest zamknięta, dlatego przypomnienia idą przez kalendarz telefonu. Zasady: każdy wywóz dzień wcześniej o 18:00 („Jutro wywóz: …”), a plastik i papier dodatkowo w sobotę o 10:00 („Przygotuj na wtorek plastik”). Identyfikatory zdarzeń są stałe, więc ponowny import aktualizuje wpisy.

- **iPhone + NAS:** subskrypcja `api.php?a=ics`, aktualizuje się sama (wyłączyć „Usuń alarmy”).
- **Samsung i GitHub Pages:** przycisk **Pobierz przypomnienia (.ics)** (wszystkie przyszłe) albo **Przypomnienia** przy jednym harmonogramie. Plik powstaje w przeglądarce.
- Z komputera: `python3 narzedzia/generuj_kalendarz.py --od 2026-12-13 --wyjscie przypomnienia.ics` (tylko wbudowane harmonogramy).

Wszystkie trzy dają te same wydarzenia (sprawdzone na danych 2027).

## Wygląd

Skandynawski, bauhausowy minimalizm: ciepła biel, czarny tekst, cienkie linie bez cieni i kart, lekka czcionka Jost, duże liczby. Frakcje oznaczają proste figury geometryczne w kolorach (kwadrat, koło, trójkąt, półkole, romb, krzyż, pigułka), a nie emotki. Tryb ciemny włącza się sam.

## Pliki

`index.html` (cała aplikacja), `api.php` (serwer na NAS-ie), `sw.js` (offline; sieć najpierw, pamięć podręczna jako zapas), `manifest.webmanifest` i ikony, `harmonogramy/` (wbudowane dane), `narzedzia/generuj_kalendarz.py`, zdjęcia w zakładce Wiedza, `INSTALACJA.md`.

## Do sprawdzenia

- Harmonogram 2026: zmieszane 23.12.2026 (komórka na zdjęciu była nieczytelna) i bio przy wtorkach z papierem w drugiej połowie roku (zdjęcie było wyblakłe).
- Brak harmonogramu na II półrocze 2027: aplikacja po 30.06.2027 pokaże „Brak harmonogramu” aż do dodania nowego.
- Opis zakładki „Gdzie wyrzucić” jest ogólny: strona gdzietowyrzucic.pl nie otwierała się przy sprawdzaniu.
- Ścieżka w Kalendarzu iPhone'a („Dodaj kalendarz subskrybowany”) i nazwy menu Samsunga mogą się różnić zależnie od wersji systemu.
