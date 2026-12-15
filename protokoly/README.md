# Protokoły odbioru robót

Protokoły odbioru etapu robót dla podwykonawców na dotychczasowym druku z Excela (strona 1 pionowo, strona 2 „Zestawienie wykonanych robót” poziomo).

- **Tablica:** kolumny z miastami (Słupsk, Koszalin, Szczecinek). W każdej są karty budów (B6, A7 / K53, U5 / S7), a na karcie wykonawcy z dwoma ostatnimi protokołami i przyciskiem „Nowy protokół nr N”. Zakończoną budowę przenosi się do **Archiwum** i można ją wznowić. Miasta i ich kolejność zmienia się w Ustawieniach.
- **Protokół:** numer kolejny u danego wykonawcy, daty (okres zaczyna się dzień po końcu poprzedniego), pozycje robót jako „ilość × cena” albo kwota ryczałtowa, obciążenia (prąd, Toi-Toi…), jakość i uwagi. Nazwy robót, jednostki i ceny podpowiadają się z poprzednich protokołów. Przycisk „Pozycje z nr …” kopiuje pozycje poprzedniego protokołu bez ilości.
- **Rozliczenie (strona 2):**
  - kol. 7 = suma pozycji z okresu,
  - kol. 6 = kol. 5 poprzedniego protokołu tego wykonawcy,
  - kol. 5 = 6 + 7,
  - kol. 3 = kol. 5 (albo wartość umowy, jeśli jest wpisana u wykonawcy),
  - kol. 4 i wstrzymania liczą się z kaucji gwarancyjnej %, jeśli wykonawca ją ma,
  - do wypłaty netto = 7 − wstrzymania − obciążenia.

  Każdą z kolumn 3, 4, 6 i wstrzymania można w protokole wpisać ręcznie.
- **Wystawienie** zamraża protokół: późniejsza zmiana danych budowy czy wykonawcy go nie zmienia. Można go odblokować do poprawki.
- **PDF i druk** odwzorowują druk z Excela (czcionka Liberation Sans o wymiarach Ariala). Na NAS-ie wystawiony protokół zapisuje się jako PDF w archiwum `Miasto/Budowa/Wykonawca/Protokół_<nr>_<budowa>_<wykonawca>.pdf`.
- **Import z Excela (.xlsx)** dotychczasowych protokołów: budowa, wykonawca, numer, daty, pozycje, obciążenia i kwoty narastająco.
- **Skany od innych kierowników** (zdjęcie z aparatu albo PDF): aplikacja odczytuje wydrukowany tekst (OCR w przeglądarce, Tesseract), sama dopasowuje budowę i wykonawcę, wpisuje numer, daty i kwoty do sprawdzenia. Przy pismie odręcznym odczytuje, co się da; każde pole ma oznaczenie „ze skanu”, „podpowiedź” albo „uzupełnij”, a podgląd skanu jest obok formularza. Pismo odręczne czyta Claude (Anthropic API, model Claude Opus 5.5) przez NAS, po wpisaniu klucza API w Ustawieniach (`api.php?a=ai-odczyt`, wynik w ustalonym schemacie JSON); bez klucza działa odczyt w przeglądarce. Skan wchodzi do historii wykonawcy (numeracja, kolumna 6). Pliki są na urządzeniu i w archiwum NAS obok PDF-ów.
- **Kopia zapasowa** do pliku .json (Ustawienia).

Bez serwera dane są zapisywane w przeglądarce na urządzeniu. Instalacja na Synology (wspólne dane telefonu i komputera, archiwum PDF, codzienne kopie): [INSTALACJA.md](INSTALACJA.md).

Pliki: `index.html` (cała aplikacja), `sw.js` (offline), `api.php` (serwer na NAS), `vendor/pdfmake.min.js` (pdfmake 0.2.10, MIT), `vendor/liberation-sans.js` (Liberation Sans 2.1.5, SIL OFL 1.1), `vendor/ocr/` (Tesseract.js 5.1.1 i tesseract.js-core 5.1.1, Apache 2.0; dane języka polskiego tessdata 4.0.0_best_int jako `pol-traineddata.js`, Apache 2.0), `vendor/pdfjs/` (PDF.js 3.11.174, Apache 2.0). OCR i PDF.js wczytują się dopiero przy dodawaniu skanu. Na serwerze powstają `config.local.php` i `data-…/` (nie trafiają do repozytorium).
