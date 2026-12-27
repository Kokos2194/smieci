# Zakupy

Wspólna lista zakupów na telefon: odświeża się na żywo u obu osób, wysyła powiadomienie, gdy druga osoba coś dopisze, i odczytuje zdjęcie odręcznej kartki. Dane leżą na Waszym NAS-ie Synology. Instalacja: [`INSTALACJA.md`](INSTALACJA.md).

Pod adresem GitHub Pages (https://kokos2194.github.io/smieci/zakupy/) działa **pokaz**: lista zapisuje się tylko w tej przeglądarce, bez powiadomień i skanowania.

Aplikacja powstała z artefaktu na claude.ai. Działa tak samo, a wygląd dostała w stylu aplikacji Opłaty. Zmieniło się też to, czego poza claude.ai nie da się użyć (baza, odczyt zdjęć, pobieranie plików, logowanie).

## Co robi

- **Działy:** Warzywa i owoce, Nabiał, Mięso, Pozostałe, Chemia. Dział dobiera się sam po słowie (np. „mleko” → Nabiał, „płyn do naczyń” → Chemia). Można go zmienić ręcznie przed dodaniem (kategorie nad polem tekstowym) albo później (strzałki przy pozycji).
- **Pod prawy kciuk:** pasek dodawania jest przyklejony do dołu (kategorie, Wyślij, pole tekstowe, aparat, duży czarny „+”). Kółka do odhaczania są po prawej.
- **Nagłówek (jeden wiersz):** mały rysunek torby, data z kropką połączenia (zielona – na żywo, czerwona – brak połączenia), tytuł i po prawej liczba rzeczy do kupienia, a pod nią „w koszyku · %”. Pod spodem cienki pasek postępu.
- **Pasek na dole:** wiersz z widokiem (Karty / Lista / Osoby jako ikonki), filtrem Wszystko · On · Ona · Kacper · Hania i zębatką; pod nim działy i pole do wpisywania. Krótkie komunikaty pokazują się na chwilę nad paskiem.
- **Wygląd:** jasne „papierowe” tło, czarne przyciski, cienkie linie i czcionka Jost (jak w aplikacji Opłaty). Kolory i piktogramy mają działy.
- **Karty / Lista / Osoby:** Lista to ciągła numeracja 1, 2, 3… w kolejności działów. Wybór zostaje zapamiętany na telefonie.
- **Kto kupuje:** są cztery osoby: **On**, **Ona** i dzieci, **Kacper** i **Hania** (ikonki mężczyzny, kobiety, chłopca i dziewczynki). Przy każdej pozycji z lewej są zawsze wszystkie cztery ikonki: dotknięcie wybiera osobę, dotknięcie innej ją zmienia, ponowne dotknięcie tej samej odznacza. Na dole jest filtr **Wszystko / On / Ona / Kacper / Hania**: po wybraniu osoby widać tylko jej rzeczy, a nowe pozycje dopisują się od razu dla niej. Przycisk z ikonką osoby obok pola tekstowego wybiera, dla kogo jest nowa pozycja. Trzeci widok, **Osoby**, grupuje listę według tego, kto kupuje.
- **Odhaczanie, przenoszenie, usuwanie, „Wyczyść kupione”** (z potwierdzeniem). Gdy dopiszesz coś, co już jest na liście, aplikacja to powie. Gdy było już kupione, wraca na listę.
- **Wyślij:** wybór działów, gotowa wiadomość, WhatsApp, kopiowanie, PDF i obrazek. PDF i obrazek otwierają na telefonie menu udostępniania (WhatsApp, Gmail…), a na komputerze zapisują się w Pobranych.
- **Skanowanie kartki:** zdjęcie → Claude odczytuje pozycje i działy → przegląd i poprawki → dodanie do listy. Działa po wpisaniu klucza Claude API w ustawieniach. Bez klucza przycisku aparatu nie ma.
- **Na żywo:** zmiany widać u pozostałych osób po około sekundzie.
- **Powiadomienia:** „Ona dodała: Mleko 2 l, Pomidory”. Idą do pozostałych osób, nie do tej, która dodała. Kilka pozycji dodanych jedna po drugiej (albo całe zdjęcie kartki) daje jedno powiadomienie, które się uzupełnia.
- **Bez zasięgu** (np. w markecie w piwnicy): widać ostatnią wersję listy, a odhaczenia i dopisane rzeczy wysyłają się same, gdy wróci zasięg.

## Logowanie

Jedno wspólne hasło listy dla całej rodziny. Wpisuje się je raz na każdym telefonie i wybiera, kto go używa: **On**, **Ona**, **Kacper** albo **Hania** (na każdym swoim urządzeniu to samo; zmiana w zębatce). Telefon pamięta logowanie ponad rok i przedłuża je przy używaniu.

## Pliki

- `index.html`: cała aplikacja (wygląd, lista, skanowanie, wysyłanie, PDF).
- `api.php`: serwer na NAS-ie (baza SQLite, zmiany na żywo, powiadomienia Web Push i odczyt zdjęć przez Claude, bez zewnętrznych bibliotek).
- `sw.js`: działanie bez zasięgu i odbieranie powiadomień.
- `manifest.webmanifest` i ikony: instalacja na telefonie.
- `vendor/`: czcionki Jost i Figtree (licencja w `vendor/fonts-OFL-LICENSE.txt`), żeby aplikacja nie pobierała niczego z internetu.

Na NAS-ie powstają `config.local.php` (losowa nazwa folderu danych) i `data-…/` (baza i kopie). Nie trafiają do repozytorium.

## Ograniczenia

- Powiadomienia wymagają adresu `https://` (daje go Tailscale, INSTALACJA.md krok 4).
- Skanowanie kosztuje kilka groszy za zdjęcie (płatne konto Claude API).
- Bez połączenia z NAS-em (Tailscale wyłączony) nie da się skanować ani zmienić ustawień. Lista działa i wyśle zmiany później.
