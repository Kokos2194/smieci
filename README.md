# Aplikacje

Sześć niezależnych aplikacji na telefon i komputer. Każda leży w swoim folderze i działa sama: można ją skopiować osobno, np. na NAS.

| Folder | Aplikacja | Co robi | Adres |
|---|---|---|---|
| [`smieci/`](smieci/) | **Śmieci** | Harmonogram wywozu odpadów (2026 i 2027) – Gmina Redzikowo. Na NAS-ie: wspólne harmonogramy wpisywane w aplikacji, Wiedza, przypomnienia w kalendarzu | https://kokos2194.github.io/smieci/smieci/ |
| [`odbiory/`](odbiory/) | **Protokół usterek** | Odbiory budynków: usterki, zdjęcia, zestawienia, PDF. Na NAS-ie praca zespołowa z kontami | https://kokos2194.github.io/smieci/odbiory/ |
| [`harmonogram/`](harmonogram/) | **Harmonogram** | Harmonogram robót (wykres Gantta): etapy, zależności między zadaniami, dni robocze i święta, wydruk A4–A0 i PDF | https://kokos2194.github.io/smieci/harmonogram/ |
| [`delegacje/`](delegacje/) | **Delegacje** | Polecenie wyjazdu służbowego + rachunek kosztów podróży, PDF i druk 1:1. Na NAS-ie synchronizacja telefon ↔ komputer | https://kokos2194.github.io/smieci/delegacje/ |
| [`rodzina/`](rodzina/) | **Rodzina** | Sprawy rodzinne z notatkami i skanami, wspólny kalendarz, plany zajęć, przypomnienia i powiadomienia push. Działa na NAS-ie (na GitHub Pages tylko pokaz) | https://kokos2194.github.io/smieci/rodzina/ |
| [`protokoly/`](protokoly/) | **Protokoły odbioru robót** | Protokoły odbioru etapu robót dla podwykonawców: tablica miast i budów, numeracja, rozliczenie narastająco (kol. 3–7), PDF i druk 1:1 z Excelem, import starych .xlsx, skany od innych kierowników z rozpoznawaniem budowy i wykonawcy. Na NAS-ie wspólne dane i archiwum PDF | https://kokos2194.github.io/smieci/protokoly/ |

Pod adresem https://kokos2194.github.io/smieci/ jest lista wszystkich sześciu.

Szczegóły każdej aplikacji są w jej folderze, w pliku `README.md`. Instalacja na Synology: [`odbiory/INSTALACJA.md`](odbiory/INSTALACJA.md), sekcja „Instalacja na Synology” w [`delegacje/README.md`](delegacje/README.md), [`rodzina/INSTALACJA.md`](rodzina/INSTALACJA.md), [`smieci/INSTALACJA.md`](smieci/INSTALACJA.md) i [`protokoly/INSTALACJA.md`](protokoly/INSTALACJA.md).

## Dane

Na GitHub Pages dane zostają w przeglądarce na danym urządzeniu (zmiana adresu czy folderu ich nie kasuje, o ile domena jest ta sama). Kopię zapasową każda aplikacja robi do pliku `.json` w Ustawieniach. Na NAS-ie z PHP Odbiory i Delegacje trzymają dane na serwerze, Śmieci trzymają tam harmonogramy dodane w aplikacji i zdjęcia ulotek, Protokoły trzymają tam wszystkie dane i archiwum PDF, a Rodzina działa tylko z serwerem.

Hasła i dane z serwera (`delegacje/config.php`, `delegacje/data/`, `odbiory/config.local.php`, `odbiory/data-*/`, `rodzina/config.local.php`, `rodzina/data-*/`, `smieci/config.local.php`, `smieci/data-*/`, `protokoly/config.local.php`, `protokoly/data-*/`) nie trafiają do repozytorium.

## Pozostałe pliki w głównym folderze

- `index.html` – lista aplikacji (strona główna).
- `sw.js` – sprząta po starej wersji Śmieci, która była kiedyś w głównym folderze. Można go usunąć za kilka miesięcy.
