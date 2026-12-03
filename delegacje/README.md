# Delegacje

Rozliczanie wyjazdów służbowych samochodem na urzędowym druku „Polecenie wyjazdu służbowego” + „Rachunek kosztów podróży” (2 strony A4).

- **Wpis wyjazdu:** dzień, jedna z trzech tras i godziny wyjazdu z każdego miejsca. Godziny przyjazdu, kilometry i kwoty aplikacja liczy sama ze stałych odcinków:
  1. Słupsk → Szczecinek → Słupsk
  2. Słupsk → Szczecinek → Koszalin → Słupsk
  3. Słupsk → Koszalin → Słupsk

  | Odcinek | km | czas jazdy |
  |---|---|---|
  | Słupsk – Szczecinek | 103 | 1:30 |
  | Szczecinek – Koszalin | 73 | 1:00 |
  | Koszalin – Słupsk | 65 | 0:30 |

  Stawka 1,15 zł/km. Odcinki, stawkę i dane z pierwszej strony można zmienić w Ustawieniach.
- **Tabelka ma 12 wierszy.** Na ekranie widać 12 pól, które się zapełniają. Gdy tabelka jest pełna (albo kolejny wyjazd by się nie zmieścił), aplikacja zamyka delegację, proponuje wydruk / PDF i zaczyna następną.
- **Numeracja:** `kolejny w miesiącu / miesiąc / rok`, wg daty pierwszego wyjazdu (np. `1/12/2026`, `2/12/2026`). Numer można wpisać ręcznie.
- **PDF i druk** odwzorowują druk 1:1 (te same współrzędne co wzór, czcionka Liberation Sans o wymiarach Ariala). Kwota ogółem jest też wpisana słownie.
- **Archiwum** zamkniętych delegacji z ponownym wydrukiem; ostatnią zamkniętą można otworzyć ponownie, jeśli bieżąca jest pusta.
- **Kopia zapasowa** do pliku .json (Ustawienia).

Dane są zapisywane w przeglądarce na urządzeniu. Aplikację można dodać do ekranu głównego telefonu i działa bez internetu.

## Synchronizacja (Synology)

Gdy aplikacja jest otwierana z serwera z PHP (np. Synology z Web Station), telefon i komputer widzą te same dane. Kopia na GitHub Pages nie ma PHP, więc tam dane zostają tylko na urządzeniu.

- `api.php` przechowuje dane w `data/state.php` (niedostępnym z przeglądarki) i co dzień robi kopię `data/backup-RRRR-MM-DD.php` (trzyma 30 dni).
- Dane są podzielone na kawałki: ustawienia, każda delegacja i każdy wyjazd osobno. Każdy kawałek ma czas ostatniej zmiany i wygrywa nowsza wersja. Wyjazdy dopisane w tym samym czasie na dwóch urządzeniach, także bez internetu, zostają oba.
- Aplikacja synchronizuje się po każdej zmianie, przy otwarciu i co 30 s, gdy jest na ekranie. Bez połączenia działa normalnie i wysyła zmiany, gdy połączenie wróci.
- Dostęp chroni hasło z `config.php`, wpisywane raz na każdym urządzeniu (Ustawienia → Synchronizacja).

### Instalacja na Synology (DSM 7)

1. Centrum pakietów: zainstaluj **Web Station** i **PHP 8.2** (lub nowszy).
2. Skopiuj folder `delegacje` do udostępnionego folderu `web` (`/volume1/web/delegacje`).
3. W tym folderze skopiuj `config.sample.php` jako `config.php` i wpisz własne hasło (min. 8 znaków).
4. File Station → `web/delegacje` → Właściwości → Uprawnienia: dodaj użytkownika **http** z prawem Odczyt i Zapis (zaznacz stosowanie do podfolderów).
5. Web Station → **Usługa WWW** → Utwórz → Natywna witryna internetowa języka skryptów → PHP. Nazwa `delegacje`, folder dokumentu `web/delegacje`, profil PHP 8.2, serwer HTTP Nginx.
   Potem **Portal sieciowy** → Utwórz → Portal usługi WWW → usługa `delegacje`, typ **Alias**, alias `delegacje` (adres `https://ADRES-NAS:5001/delegacje/`) albo typ oparty na porcie (np. HTTPS 8443).
6. Otwórz adres portalu (np. `https://ADRES-NAS:5001/delegacje/`), wpisz hasło w Ustawieniach i dodaj stronę do ekranu głównego.

Dostęp spoza domu: DDNS (`nazwa.synology.me`) + certyfikat Let's Encrypt + przekierowanie portu 443 na routerze, albo Tailscale na NAS i telefonie (bez otwierania portów).

Pliki serwera: `api.php`, `config.sample.php` → `config.php` (nie trafia do repozytorium), `data/` (tworzy się sam).

Pliki: `index.html` (cała aplikacja), `sw.js` (offline), `api.php` (synchronizacja), `vendor/pdfmake.min.js` (pdfmake 0.2.10, MIT), `vendor/liberation-sans.js` (Liberation Sans 2.1.5, SIL OFL 1.1).
