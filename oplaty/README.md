# Opłaty – koszty eksploatacji domu

Zastępuje arkusz Excela z opłatami (miesiące × rodzaje kosztów, wpłata, wynik). Działa na telefonie i komputerze, także bez internetu.

## Co jest w aplikacji

- **Miesiąc**: koszty w miesiącu, wpłata, wynik i stan budżetu („✓ W ramach budżetu – zostaje …” / „⚠ Budżet przekroczony o …”). Pod spodem lista kategorii z kwotami. Dotknięcie kategorii dodaje albo zmienia koszt.
  - **✓ Wpłynęło 1500 zł**: wpłata jednym dotknięciem (kwota domyślna z Ustawień).
  - **Stałe opłaty**: wpisuje naraz wszystkie kategorie oznaczone jako stałe (woda, ścieki, śmieci, internet, ubezpieczenie). Kwoty bierze z poprzedniego miesiąca i można je poprawić przed zapisaniem. Gdy którejś brakuje, aplikacja to podpowiada („Brakuje jeszcze: Woda, Ścieki”).
  - W jednej kategorii może być kilka pozycji w miesiącu, np. dwie faktury za prąd. Każda pozycja ma opcjonalny opis.
  - **Zwrot / nadpłata**: wpisuje się jako koszt z minusem, np. nadpłatę z rozliczenia prądu.
  - **Saldo roku narastająco**: wpłaty minus koszty od stycznia do danego miesiąca.
- **Rok**: tabela jak w arkuszu (dotknij kwoty, żeby ją zmienić), wykres kosztów z linią wpłaty, podsumowanie (koszty, wpłaty, saldo, suma przekroczeń, średnio na miesiąc) i porównanie z tym samym okresem poprzedniego roku. Kategorie są posortowane od największego kosztu, z udziałem procentowym i średnią. Są też notatki roku, np. podatek czy polisa. Eksport tabeli do Excela (.csv) i wydruk / PDF.
- **Liczniki**: odczyty prądu, wody i dowolnych innych liczników. Aplikacja liczy zużycie między odczytami, średnio na dzień i na miesiąc oraz od początku roku.
- **Ustawienia**: nazwa domu, domyślna wpłata, własne kategorie (zmiana nazwy, kolejność, „stała”, ukrywanie), import z Excela, eksport, kopia zapasowa i synchronizacja z NAS-em.

## Import z Excela

Ustawienia → **Import z Excela** → wybierz plik `.xlsx`. Aplikacja czyta plik sama, bez internetu:

- w każdym arkuszu szuka wiersza z nagłówkiem **„Miesiąc”** i wierszy z nazwami miesięcy,
- kolumny dopasowuje do kategorii także po skrótach („Energia elektr.” → Energia elektryczna, „Podat. od nieruch.” → Podatek od nieruchomości, „Ubezp.” → Ubezpieczenie), a dla nieznanych tworzy nowe kategorie,
- kolumnę **„Wpłata”** wpisuje jako wpłaty, a kolumny „Suma”, „Wynik”, „Kolumna…” i „Razem” pomija, bo liczy je sama,
- rok bierze z nazwy arkusza (np. „Dom rok 2026”) albo z tytułu nad tabelą,
- tekst pod tabelą (np. „Ubezpieczenie – 1200 zł”) dopisuje do notatek roku.

Przed zapisaniem pokazuje, co znalazła: liczbę kwot, sumę i dopasowanie kolumn. Rok można poprawić. Jeśli w aplikacji są już dane z tego roku, zostaną zastąpione (aplikacja to wyraźnie pokazuje). Wiele lat = wiele arkuszy albo plików, każdy wczytuje się tak samo.

## Gdzie są dane

- **GitHub Pages** (https://kokos2194.github.io/smieci/oplaty/): dane zostają tylko na tym jednym urządzeniu. Wystarczy do wypróbowania.
- **NAS (Synology)**: wspólne dane dla Ciebie i żony, synchronizowane między telefonami i komputerem. Instrukcja: [INSTALACJA.md](INSTALACJA.md).
  - Każdy koszt, wpłata, kategoria i odczyt to osobny kawałek danych z czasem zmiany. Przy różnicach wygrywa nowsza wersja. Koszty dopisane w tym samym czasie na dwóch telefonach, także bez internetu, zostają oba.
  - Aplikacja synchronizuje się po każdej zmianie, przy otwarciu i co 30 s. Bez połączenia działa normalnie, a zmiany wysyła, gdy połączenie wróci (w nagłówku widać „offline · czeka 2”).
  - Dane chroni hasło, które wpisuje się raz na każdym urządzeniu.
- **Kopia zapasowa**: Ustawienia → **Pobierz kopię (.json)**. **Wczytaj kopię** niczego nie kasuje: dokłada brakujące wpisy i przy różnicach zostawia nowszą wersję. W ten sposób przeniesiesz dane z wersji z GitHuba na NAS.

## Pliki

| Plik | Co to |
|---|---|
| `index.html` | cała aplikacja |
| `api.php` | synchronizacja na NAS-ie (PHP 7.4+, bez bazy danych) |
| `sw.js` | praca bez internetu |
| `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png` | ikona na ekranie głównym |
| `config.local.php`, `data-…/` | tworzą się same na NAS-ie, **nie trafiają do repozytorium** |

Na NAS-ie w `data-…/` są: `dane.php` (wszystkie dane), `haslo.php` (skrót hasła) i `kopie/` (codzienna kopia danych z ostatnich 30 dni). Pliki zaczynają się linią PHP, która blokuje ich odczyt przez przeglądarkę.
