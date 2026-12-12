# Aplikacje

Sześć niezależnych aplikacji na telefon i komputer. Każda leży w swoim folderze i działa sama: można ją skopiować osobno, np. na NAS.

| Folder | Aplikacja | Co robi | Adres |
|---|---|---|---|
| [`smieci/`](smieci/) | **Śmieci** | Harmonogram wywozu odpadów 2026 – Gmina Redzikowo | https://kokos2194.github.io/smieci/smieci/ |
| [`odbiory/`](odbiory/) | **Protokół usterek** | Odbiory budynków: usterki, zdjęcia, zestawienia, PDF. Na NAS-ie praca zespołowa z kontami | https://kokos2194.github.io/smieci/odbiory/ |
| [`harmonogram/`](harmonogram/) | **Harmonogram** | Harmonogram robót (wykres Gantta): etapy, zależności między zadaniami, dni robocze i święta, wydruk A4–A0 i PDF | https://kokos2194.github.io/smieci/harmonogram/ |
| [`delegacje/`](delegacje/) | **Delegacje** | Polecenie wyjazdu służbowego + rachunek kosztów podróży, PDF i druk 1:1. Na NAS-ie synchronizacja telefon ↔ komputer | https://kokos2194.github.io/smieci/delegacje/ |
| [`rodzina/`](rodzina/) | **Rodzina** | Sprawy rodzinne z notatkami i skanami, wspólny kalendarz, plany zajęć, przypomnienia i powiadomienia push. Działa na NAS-ie (na GitHub Pages tylko pokaz) | https://kokos2194.github.io/smieci/rodzina/ |
| [`zakupy/`](zakupy/) | **Zakupy** | Wspólna lista zakupów na żywo, powiadomienia push o nowych pozycjach, skanowanie kartki, wysyłanie na WhatsApp i PDF. Działa na NAS-ie (na GitHub Pages tylko pokaz) | https://kokos2194.github.io/smieci/zakupy/ |

Pod adresem https://kokos2194.github.io/smieci/ jest lista wszystkich sześciu.

Szczegóły każdej aplikacji są w jej folderze, w pliku `README.md`. Instalacja na Synology: [`odbiory/INSTALACJA.md`](odbiory/INSTALACJA.md) sekcja „Instalacja na Synology” w [`delegacje/README.md`](delegacje/README.md), [`rodzina/INSTALACJA.md`](rodzina/INSTALACJA.md) i [`zakupy/INSTALACJA.md`](zakupy/INSTALACJA.md).

## Dane

Na GitHub Pages dane zostają w przeglądarce na danym urządzeniu (zmiana adresu czy folderu ich nie kasuje, o ile domena jest ta sama). Kopię zapasową każda aplikacja robi do pliku `.json` w Ustawieniach. Na NAS-ie z PHP Odbiory i Delegacje trzymają dane na serwerze, a Rodzina i Zakupy działają tylko z serwerem.

Hasła i dane z serwera (`delegacje/config.php`, `delegacje/data/`, `odbiory/config.local.php`, `odbiory/data-*/`, `rodzina/config.local.php`, `rodzina/data-*/`, `zakupy/config.local.php`, `zakupy/data-*/`) nie trafiają do repozytorium.

## Pozostałe pliki w głównym folderze

- `index.html` – lista aplikacji (strona główna).
- `sw.js` – sprząta po starej wersji Śmieci, która była kiedyś w głównym folderze. Można go usunąć za kilka miesięcy.
