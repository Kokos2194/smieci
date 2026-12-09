# Harmonogram

Harmonogram robót budowlanych jako wykres Gantta. Działa w przeglądarce (Chrome / Edge) i da się go zainstalować jak osobny program: w Chrome/Edge ikona „Zainstaluj” na pasku adresu, potem uruchamia się z menu Start, we własnym oknie, także bez internetu.

Adres: https://kokos2194.github.io/smieci/harmonogram/

Instrukcja obsługi ze zrzutami ekranu: [`instrukcja.html`](instrukcja.html) – https://kokos2194.github.io/smieci/harmonogram/instrukcja.html (w programie: Więcej ▾ → Instrukcja obsługi).

## Program na Windows (plik instalacyjny)

`Harmonogram-Instalator.exe` – jeden plik, który można komuś wysłać. Uruchomienie → Dalej → Zakończ: program instaluje się bez uprawnień administratora, z ikoną na pulpicie i w menu Start, działa bez internetu. Zapis i otwieranie przez zwykłe okna Windows, w wydruku dodatkowo „Zapisz PDF…”. Jak go zbudować: [`desktop/README.md`](desktop/README.md).

## Instalacja z przeglądarki

Otwórz https://kokos2194.github.io/smieci/harmonogram/ i kliknij **Zainstaluj** na pasku narzędzi.

- **Windows – Edge:** w okienku po instalacji zaznacz „Przypnij do paska zadań” i „Utwórz skrót na pulpicie”.
- **Windows – Chrome:** po instalacji kliknij ikonę na pasku zadań prawym przyciskiem → „Przypnij do paska zadań”. Skrót na pulpicie i w menu Start Chrome tworzy sam.
- **Android – Chrome:** „Zainstaluj” dodaje ikonę na ekranie głównym.
- **iPhone / iPad – Safari:** Udostępnij → Do ekranu początkowego (przycisk „Zainstaluj” pokazuje tę instrukcję).

Zainstalowana aplikacja otwiera się we własnym oknie z nazwą „Harmonogram”, bez paska adresu, i działa bez internetu. Odinstalowanie: w oknie aplikacji menu ⋮ / … → „Odinstaluj”.

## Jak to działa

- **Wiersze:** zadania i nagłówki etapów. Etap ma kolor (dziedziczą go zadania pod nim) i pasek zbiorczy od pierwszego do ostatniego zadania etapu. Zadanie z 0 dni to kamień milowy (romb).
- **Daty:** wpisujesz rozpoczęcie i liczbę dni albo rozpoczęcie i zakończenie – reszta liczy się sama.
- **Kalendarz:** dni kalendarzowe, dni robocze pn–pt albo dni robocze pn–pt bez świąt państwowych (święta liczone same, z Wielkanocą i Bożym Ciałem).
- **Zależności** w kolumnie „Poprzednik”, numerami wierszy:

  | Wpis | Znaczenie |
  |---|---|
  | `3` | zaczyna się po zakończeniu wiersza 3 |
  | `3+2` | jw., z 2 dniami przerwy |
  | `3-5` | jw., ale nachodzi na 3 o 5 dni |
  | `3RR` / `3RR+10` | zaczyna się razem z 3 (lub 10 dni po jego rozpoczęciu) |
  | `3ZZ` | kończy się razem z 3 |
  | `3; 5RR+2` | kilku poprzedników – liczy się najpóźniejszy |

  Zmiana jednego zadania przesuwa wszystkie, które od niego zależą. Przesunięcie (myszą albo wpisaniem daty) zadania powiązanego z jednym poprzednikiem zmienia przerwę, a powiązanie zostaje. Pętle są blokowane.
- **Wykres:** podział na lata, miesiące i tygodnie (numery) / dekady / dni, zależnie od powiększenia (Ctrl + kółko myszy). Pasek można przeciągać i rozciągać myszą.
- **Czerwona kreska „stan na dzień”:** przeciągasz ją myszą na wykresie albo klikasz w podziałkę nad wykresem; dwuklik w podziałkę lub przycisk „Dziś” wraca do dzisiejszej daty (wtedy kreska co dzień sama idzie z kalendarzem). Data zapisuje się w pliku harmonogramu. Na wydruku kreska jest opcją – z nią albo bez; z kreską w nagłówku arkusza jest „Stan na: …”.
- **Cofnij / ponów:** Ctrl+Z / Ctrl+Y.
- **Kłódka** (pasek narzędzi): blokuje wszystkie zmiany harmonogramu – pola tabeli, przyciski edycji, przeciąganie pasków, skróty klawiszowe. Dalej działają czerwona kreska, przewijanie, powiększanie, zaznaczanie wierszy i wydruk. Blokada zapisuje się w pliku, więc otwarty plik jest od razu zablokowany.

## Telefon i małe okno

Na telefonie (i w oknie węższym niż ok. 1000 px) tabela zwęża się do numeru i nazwy, a pod nazwą są daty i liczba dni. Resztę ekranu zajmuje wykres. Dotknięcie wiersza otwiera okienko edycji ze wszystkimi polami i przyciskami: dodaj poniżej, powiąż z wyżej, w górę, w dół, usuń. Przy zamkniętej kłódce okienko jest tylko do podglądu. Wykres przewija się palcem i powiększa dwoma palcami. Czerwoną kreskę ustawia się dotknięciem lub przeciągnięciem po podziałce nad wykresem. Pasek narzędzi przewija się w bok; „Nowy”, „Zapisz jako” i „+ Etap” są w menu „Więcej”. Wąską tabelę można też włączyć lub wyłączyć ręcznie w menu „Więcej”.

## Wydruk / PDF

Okno „Drukuj / PDF” z podglądem. Format A4–A0, pionowo lub poziomo, zakres dat, kolumny, strzałki, nazwy przy paskach, czerwona kreska „stan na dzień” (włącz/wyłącz), tytuł, podtytuł i „Opracował”. Wszystko jest skalowane tak, żeby wypełnić arkusz; przy bardzo wielu wierszach harmonogram dzieli się na kilka arkuszy z powtórzonym nagłówkiem. W oknie drukowania przeglądarki: rozmiar papieru jak w podglądzie, skala domyślna, marginesy brak/domyślne.

## Pliki

- **Zapisz / Otwórz:** plik `.json` z harmonogramem. W Chrome/Edge „Zapisz” nadpisuje ten sam plik.
- Bieżący harmonogram jest też trzymany w przeglądarce, więc po zamknięciu okna nic nie ginie.
- **Import:** pliki GanttProject (`.gan`) z zadaniami, etapami i zależnościami; wiersze wklejone z Excela (nazwa, daty lub liczba dni).
- **Eksport:** `.csv` do Excela.

Całość to jeden plik `index.html` bez zewnętrznych bibliotek; `sw.js` i `manifest.webmanifest` służą do instalacji i pracy offline.
