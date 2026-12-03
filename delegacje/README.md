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

Dane są zapisywane tylko w przeglądarce na urządzeniu. Aplikację można dodać do ekranu głównego telefonu i działa bez internetu.

Pliki: `index.html` (cała aplikacja), `sw.js` (offline), `vendor/pdfmake.min.js` (pdfmake 0.2.10, MIT), `vendor/liberation-sans.js` (Liberation Sans 2.1.5, SIL OFL 1.1).
