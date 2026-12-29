# Druk KP

Wypełnianie dowodów wpłaty KP na komputerze. Po lewej pola, po prawej druk, który uzupełnia się w trakcie pisania. Działa lokalnie, bez NAS-a i bez internetu.

- **Od kogo** i **za co** można zapisać na listach i potem wybierać.
- Razem i kwota słownie liczą się same.
- Pieczątka firmy: do czterech linii tekstu albo zdjęcie. Tło zdjęcia jest usuwane, a obraz przycinany do pieczątki; można to wyłączyć i obrócić zdjęcie.
- **Nowy druk** podbija numer (12/2026 → 13/2026) i wstawia dzisiejszą datę. Pieczątka i podpisy zostają.
- Wydruk na zwykłym papierze: A4 albo A6, jeden egzemplarz albo oryginał i kopia.
- **Zapisz PDF** tworzy plik bez internetu.
- **Wyślij**: „Wyślij z załącznikiem” otwiera okno udostępniania Windows (WhatsApp, Outlook itd.) z dołączonym PDF-em. Gmail, program pocztowy i WhatsApp z listy otwierają gotową wiadomość, a PDF jest skopiowany i wkleja się go klawiszami Ctrl+V. Wysyłanie wymaga internetu.

## Instalacja w Windows

1. Zapisz `DrukKP.zip` na komputerze.
2. Kliknij go prawym przyciskiem myszy i wybierz **Wyodrębnij wszystkie**, potem **Wyodrębnij**.
3. Otwórz folder `DrukKP` i kliknij dwa razy **Zainstaluj.bat**.
4. Jeśli pojawi się niebieskie okno „System Windows ochronił ten komputer”, kliknij **Więcej informacji**, potem **Uruchom mimo to**. Okno pojawia się, bo program nie ma płatnego podpisu cyfrowego.
5. Uruchom ikonę **Druk KP** na pulpicie. Folder z rozpakowanymi plikami można usunąć.

Aktualizacja: to samo z nowym plikiem ZIP, dane zostają. Odinstalowanie: usuń skróty i folder `%LOCALAPPDATA%\DrukKP`.

## Dane

Wszystko jest w zwykłych plikach w folderze `Dokumenty\Druk KP`:

- `dane.json` – listy, tekst pieczątki i bieżący druk (`dane.json.bak` to kopia z poprzedniego uruchomienia),
- `pieczatka.json` – zdjęcie pieczątki,
- `Wystawione KP\` – PDF każdego druku, który został wydrukowany, zapisany lub wysłany. Poprawiony druk z tym samym numerem i nazwiskiem dostaje dopisek (2), nic nie jest nadpisywane.

Pod adresem na GitHub Pages i po otwarciu samego `index.html` dane zostają w przeglądarce, a PDF trafia do folderu Pobrane.

## Pliki

`index.html` to cały interfejs. `windows/` zawiera program (`main.go`, Go), który pokazuje go w oknie Edge i zapisuje pliki, oraz instalator. Program nasłuchuje tylko na `127.0.0.1` i wymaga losowego klucza. Kończy się sam po zamknięciu okna. Paczkę składa `sh kp/windows/zbuduj-zip.sh`. `manifest.webmanifest` i `sw.js` są używane tylko pod adresem https.
