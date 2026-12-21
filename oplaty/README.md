# Opłaty – koszty eksploatacji domu

Zastępuje arkusz Excela z opłatami (miesiące × rodzaje kosztów, wpłata, wynik). Działa na telefonie i komputerze, także bez internetu.

## Co jest w aplikacji

- **Tabela** (ekran główny): rok w tabeli jak w arkuszu – miesiące w wierszach, kategorie w kolumnach, potem Suma, Wpłata, Wynik i Przekroczenie, na dole RAZEM. Te same formuły co w arkuszu: Suma = suma kategorii, Wynik = „Budżet przekroczony”, gdy Suma > Wpłata, w przeciwnym razie „W ramach budżetu”, Przekroczenie = Wpłata − Suma, gdy wpłata jest mniejsza (inaczej 0), a w wierszu RAZEM sumy kolumn i suma przekroczeń. Miesiąc bez wpisanej wpłaty ma „brak wpłaty”, a nie „przekroczony”. Nagłówek, kolumna miesięcy i wiersz RAZEM stoją w miejscu przy przewijaniu (jak zablokowane okienka w Excelu). Na telefonie tabelę przesuwa się palcem w bok; w poziomie mieści się więcej kolumn.
  - **Dotknięcie kwoty** wpisuje lub zmienia koszt w tej komórce (także wpłatę). Mała cyfra przy kwocie = kilka pozycji w komórce, np. dwie faktury za prąd.
  - **Dotknięcie nazwy miesiąca** otwiera okienko miesiąca nad tabelą: koszty, wpłata, wynik i stan budżetu („✓ W ramach budżetu – zostaje …” / „⚠ Budżet przekroczony o …”), lista kategorii z pozycjami i opisami, saldo roku narastająco. Strzałki przechodzą do sąsiednich miesięcy.
  - Nad tabelą przyciski dla bieżącego miesiąca: **+ Dodaj koszt**, **Stałe opłaty** (wpisuje naraz kategorie oznaczone jako stałe – woda, ścieki, śmieci, internet, ubezpieczenie – z kwotami z poprzedniego miesiąca do poprawienia) i **✓ Wpłata 1500 zł**. Gdy brakuje stałej opłaty, aplikacja to podpowiada.
  - **Kwoty roczne** (Podatek od nieruchomości, Ubezpieczenie): obok podpowiedzi są pola „zł/rok”. Po wpisaniu kwoty za rok tabela wpisuje w każdym miesiącu tej kolumny 1/12 tej kwoty (grosze rozkłada tak, żeby suma roku zgadzała się co do grosza). Jeśli w kolumnie są już kwoty, aplikacja pyta, czy je zastąpić. Wyczyszczenie pola usuwa podział. Które kategorie są roczne, ustawia się w Ustawieniach (pole „roczna”); takie kategorie nie liczą się do „Stałych opłat”.
  - **Zwrot / nadpłata** wpisuje się jako koszt z minusem.
  - Pod tabelą: podsumowanie roku (koszty, wpłaty, saldo, suma przekroczeń, średnio na miesiąc, porównanie z tym samym okresem poprzedniego roku), wykres kosztów z linią wpłaty, kategorie od największego kosztu, notatki roku (np. podatek, polisa), eksport tabeli do Excela (.csv) i wydruk / PDF.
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

## Wersja dla innych (bez NAS-a)

Ta sama aplikacja dla kogoś, kto nie korzysta z Twojego NAS-a. Dane są tylko na jego urządzeniu (w przeglądarce). W Ustawieniach zamiast „Wspólne dane (NAS)” jest „Gdzie są dane”, a aplikacja nie łączy się z `api.php`.

```bash
python3 oplaty/narzedzia/wersja_bez_nas.py oplaty-dla-innych
```

Skrypt robi folder `oplaty-dla-innych/Oplaty/` (6 plików) i `Oplaty-aplikacja.zip`. Bierze aktualny `index.html` i włącza w nim przełącznik `SOLO`, więc poprawki trafiają do obu wersji. Tę paczkę wgrywa się na GitHub Pages osoby, która będzie z aplikacji korzystać (własne repozytorium `oplaty`, Settings → Pages). Potem dodaje się ikonę na telefonie lub komputerze. Na komputerze można też otworzyć `index.html` prosto z dysku w Chrome.

## Pliki

| Plik | Co to |
|---|---|
| `index.html` | cała aplikacja |
| `api.php` | synchronizacja na NAS-ie (PHP 7.4+, bez bazy danych) |
| `sw.js` | praca bez internetu |
| `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png` | ikona na ekranie głównym |
| `config.local.php`, `data-…/` | tworzą się same na NAS-ie, **nie trafiają do repozytorium** |

Na NAS-ie w `data-…/` są: `dane.php` (wszystkie dane), `haslo.php` (skrót hasła) i `kopie/` (codzienna kopia danych z ostatnich 30 dni). Pliki zaczynają się linią PHP, która blokuje ich odczyt przez przeglądarkę.
