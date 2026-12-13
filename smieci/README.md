# Śmieci

Harmonogram wywozu odpadów dla Gminy Redzikowo (Krępa Słupska, Łupiny, Płaszewko, Kusowo). Działa na telefonie i komputerze, także bez internetu. Adres: https://kokos2194.github.io/smieci/smieci/

Aplikacja używa kilku harmonogramów naraz (obecnie 2026 oraz 2027, I półrocze) i łączy je w jeden kalendarz.

## Zakładki

- **Terminarz:** najbliższy wywóz (gdy jest dziś lub jutro, blok robi się czarny), kalendarz miesiąca ze strzałkami, lista kolejnych wywozów, kolejne miesiące, oznaczenia. Gdy do końca znanego harmonogramu zostało mniej niż 30 dni, pojawia się przypomnienie o dodaniu nowego.
- **Wiedza:** zasady wywozu (pojemniki do 7:00 przed posesję, norma PN-EN 840-1), ściąga „Co gdzie wrzucać” (`co-gdzie-wrzucac.jpg`) i plakat „Tego nie wrzucaj” (`tego-nie-wrzucaj.jpg`).
- **Gdzie wyrzucić:** odnośnik do gdzietowyrzucic.pl (elektronika, baterie, chemia, gruz).
- **Harmonogramy** (adres `#harmonogramy`, link na dole Terminarza): lista wczytanych harmonogramów i dodawanie nowego z pliku.

## Dane: folder `harmonogramy/`

Każdy harmonogram to osobny plik `.json`, a `harmonogramy/index.json` wymienia pliki, które aplikacja wczytuje:

```json
{ "nazwa": "2027, I półrocze", "od": "2027-01-01", "do": "2027-06-30",
  "dni": { "2027-01-05": "BK", "2027-01-09": "M", "2027-01-12": "PS" } }
```

Litery frakcji: `M` zmieszane, `P` plastik/metale/opakowania, `S` szkło, `B` bio, `K` papier, `W` wielkogabaryty/RTV/AGD, `T` tekstylia. Kilka liter oznacza kilka frakcji tego dnia. Kolejność liter jest dowolna (aplikacja ją ujednolica).

### Jak dodać nowy harmonogram

1. Gmina wysyła zdjęcie lub skan (zwykle raz na pół roku lub rok). Z kolorowych komórek spisz daty. Kolory z legendy: szary M, żółty P, zielony S, brązowy B, niebieski K, czerwony W, fioletowy T.
2. Zapisz je jako nowy plik w `harmonogramy/` (np. `2027-2.json`) i dopisz jego nazwę do `harmonogramy/index.json`.
3. Sprawdź daty: wywozy P, S, K, B wypadają zwykle we wtorki, M w środy (przy święcie bywa przesunięty, np. na sobotę 9.01.2027), T i W w środy lub czwartki. Niezgodność dnia tygodnia to zwykle błąd przy spisywaniu. Przy wątpliwych komórkach powiększ zdjęcie.
4. Podbij numer cache w `sw.js` (`smieci-app-vN`) i dopisz nowy plik do listy `ASSETS`, żeby działał offline.
5. Wygeneruj nowy kalendarz (patrz niżej) i zaimportuj go do kalendarza.

**Dodawanie z poziomu aplikacji:** zakładka Harmonogramy przyjmuje plik `.json` w powyższym formacie i zapisuje go tylko na tym urządzeniu (w `localStorage`). Wygodne do sprawdzenia nowego harmonogramu przed wgraniem do repozytorium. Żeby widzieli go wszyscy, plik musi trafić do `harmonogramy/` w repozytorium. Aplikacja nie potrafi sama odczytać zdjęcia: to zadanie spisywania dat (np. z pomocą Claude’a) i zamiany na `.json`.

## Przypomnienia w kalendarzu

Aplikacja (strona bez serwera) nie wyśle powiadomienia, gdy jest zamknięta, dlatego przypomnienia idą przez kalendarz telefonu:

```
python3 narzedzia/generuj_kalendarz.py --od 2026-12-13 --wyjscie przypomnienia.ics
```

Plik `.ics` importuje się do Kalendarza Google (osobny kalendarz „Wywóz śmieci”, można go udostępnić żonie) albo otwiera na telefonie. Zasady: każdy wywóz dzień wcześniej o 18:00 („Jutro wywóz: …”), a plastik i papier dodatkowo w sobotę o 10:00 („Przygotuj na wtorek plastik”). Identyfikatory zdarzeń są stałe, więc ponowny import aktualizuje wpisy.

## Wygląd

Skandynawski, bauhausowy minimalizm: ciepła biel, czarny tekst, cienkie linie bez cieni i kart, lekka czcionka Jost, duże liczby. Frakcje oznaczają proste figury geometryczne w kolorach (kwadrat, koło, trójkąt, półkole, romb, krzyż, pigułka), a nie emotki. Tryb ciemny włącza się sam.

## Pliki

`index.html` (cała aplikacja), `sw.js` (offline; sieć najpierw, pamięć podręczna jako zapas), `manifest.webmanifest` i ikony (dodanie do ekranu głównego), `harmonogramy/` (dane), `narzedzia/generuj_kalendarz.py`, zdjęcia w zakładce Wiedza.

## Do sprawdzenia

- Harmonogram 2026: zmieszane 23.12.2026 (komórka na zdjęciu była nieczytelna) i bio przy wtorkach z papierem w drugiej połowie roku (zdjęcie było wyblakłe).
- Brak harmonogramu na II półrocze 2027: aplikacja po 30.06.2027 pokaże „Brak harmonogramu” aż do dodania nowego.
- Opis zakładki „Gdzie wyrzucić” jest ogólny: strona gdzietowyrzucic.pl nie otwierała się przy sprawdzaniu.
