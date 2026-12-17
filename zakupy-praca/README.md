# Zakupy w pracy

Lista zakupów do pracy, na telefon i komputer. Są w niej dwa działy:

- **Fimal**: zwykła lista do odhaczenia, jak w aplikacji Zakupy. Kupione spadają na dół. Przycisk wysyłania przygotowuje wiadomość „Dzień dobry, proszę o przygotowanie: …” na WhatsAppa, jako tekst, PDF albo obrazek.
- **Inne**: rzeczy zamawiane gdzie indziej (Allegro, hurtownie, biuro). Każda pozycja ma dwa kółka: **Zamówione** i **Dostarczone**. Lista dzieli się sama na *Do zamówienia*, *Zamówione – czekam* i *Dostarczone*. Przy pozycji widać datę i kto zamówił albo odebrał.

Działa na NAS-ie Synology tak jak Zakupy: ta sama lista na telefonie i komputerze, zmiany na żywo, działanie bez zasięgu. Instalacja: [`INSTALACJA.md`](INSTALACJA.md).

Pod adresem GitHub Pages (https://kokos2194.github.io/smieci/zakupy-praca/) działa **pokaz** z przykładowymi pozycjami. Lista zapisuje się tylko w tej przeglądarce, bez powiadomień i skanowania.

## Co robi

- **Zakładki Fimal / Inne** u góry. Nowa pozycja trafia do działu z otwartej zakładki (nad polem tekstowym widać „Dopisujesz do: …”). Wybrana zakładka zostaje zapamiętana na telefonie.
- **Liczby w nagłówku:** do kupienia w Fimalu, do zamówienia, czeka na dostawę. Dotknięcie liczby przełącza zakładkę.
- **Linki:** wklej link (np. z Allegro) w pole na dole. Aplikacja zrobi z niego pozycję z nazwą odczytaną z adresu, np. „Wkretarka makita ddf485 (allegro.pl)”. Można też wpisać nazwę i wkleić link w jednym wierszu. Przy pozycji widać przycisk z nazwą sklepu, który otwiera link.
- **Szczegóły pozycji** (dotknij nazwy): zmiana nazwy, notatka (ilość, wymiar, numer zamówienia, termin), linki (do 8), przeniesienie do drugiego działu, usuwanie.
- **Zamówione / Dostarczone:** odhaczenie „Dostarczone” zaznacza też „Zamówione”. Odznaczenie „Zamówione” cofa też „Dostarczone”.
- **Wyczyść kupione** (Fimal) i **Wyczyść dostarczone** (Inne), z potwierdzeniem.
- **Wyślij:** w Fimalu lista do przygotowania, w Inne wybrane grupy (do zamówienia, zamówione, dostarczone) z notatkami i linkami. WhatsApp, kopiowanie, PDF i obrazek.
- **Skanowanie kartki** (opcjonalne, klucz Claude API): zdjęcie → lista do sprawdzenia → wybór działu → dodanie.
- **Powiadomienia** są gotowe na wypadek, gdyby kiedyś listy używał ktoś jeszcze („Marek zamówił: Wkrętarka”). Dopóki korzysta tylko jedna osoba, aplikacja ich nie proponuje.
- **Bez zasięgu** (np. na budowie albo w hurtowni) widać ostatnią wersję listy, a zmiany wyślą się same, gdy wróci zasięg.

## Logowanie

Jedno hasło listy. Wpisuje się je raz na każdym telefonie i komputerze, razem z imieniem. Telefon pamięta logowanie ponad rok.

## Pliki

- `index.html`: cała aplikacja (wygląd, lista, szczegóły, wysyłanie, PDF).
- `api.php`: serwer na NAS-ie (baza SQLite, zmiany na żywo, powiadomienia Web Push, odczyt zdjęć przez Claude, bez zewnętrznych bibliotek). Kod oparty na aplikacji Zakupy.
- `sw.js`: działanie bez zasięgu i odbieranie powiadomień.
- `manifest.webmanifest` i ikony: instalacja na telefonie.
- `vendor/`: czcionka Jost (licencja w `vendor/fonts-OFL-LICENSE.txt`), żeby aplikacja nie pobierała niczego z internetu.

Na NAS-ie powstają `config.local.php` (losowa nazwa folderu danych) i `data-…/` (baza `praca.sqlite` i kopie z 14 dni). Nie trafiają do repozytorium.

Dane są osobne od aplikacji Zakupy (inna baza, inne hasło, inne logowanie), nawet na tym samym NAS-ie.
