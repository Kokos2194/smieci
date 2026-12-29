# Druk KP

Wypełnianie dowodów wpłaty KP na komputerze. Po lewej pola, po prawej druk, który uzupełnia się w trakcie pisania. Działa lokalnie, bez NAS-a i bez internetu.

- **Od kogo** i **za co** można zapisać na listach i potem wybierać. Za co zapisuje się razem z kontem.
- Razem i kwota słownie liczą się same.
- **Nowy druk** podbija numer (12/2026 → 13/2026) i wstawia dzisiejszą datę. Pieczątka i podpisy zostają.
- Wydruk na zwykłym papierze: A4 albo A6, jeden egzemplarz albo oryginał i kopia. PDF: w oknie drukowania „Zapisz jako PDF”.
- Aplikacja nie prowadzi rejestru wystawionych KP. „Nowy druk” zastępuje poprzedni, więc ważny druk trzeba wydrukować albo zapisać w PDF.

## Instalacja w Windows

1. Zapisz `DrukKP.zip` na komputerze.
2. Kliknij go prawym przyciskiem myszy i wybierz **Wyodrębnij wszystkie**, potem **Wyodrębnij**.
3. Otwórz folder `DrukKP` i kliknij dwa razy **Zainstaluj.bat**.
4. Jeśli pojawi się niebieskie okno „System Windows ochronił ten komputer”, kliknij **Więcej informacji**, potem **Uruchom mimo to**. Okno pojawia się, bo plik nie ma płatnego podpisu cyfrowego.
5. Uruchom ikonę **Druk KP** na pulpicie. Folder z rozpakowanymi plikami można usunąć.

Aktualizacja: to samo z nowym plikiem ZIP, listy zostają. Odinstalowanie: usuń skróty i folder `%LOCALAPPDATA%\DrukKP`.

Bez instalacji też działa: wystarczy otworzyć `index.html` w przeglądarce.

## Dane

Listy, pieczątka i bieżący druk są zapisane w przeglądarce (Edge) na tym komputerze. Wyczyszczenie danych przeglądarki je usuwa, dlatego warto czasem użyć **Kopia zapasowa → Zapisz kopię do pliku**.

## Pliki

`index.html` to cała aplikacja. `windows/` zawiera instalator, a paczkę składa `sh kp/windows/zbuduj-zip.sh`. `manifest.webmanifest` i `sw.js` są używane tylko pod adresem https.
