# Harmonogram – program na Windows (instalator)

`build.sh` robi z `../index.html` program `Harmonogram.exe` (Electron) i instalator `build/Harmonogram-Instalator.exe`.

Instalator:
- instaluje tylko dla bieżącego użytkownika, bez uprawnień administratora, do `%LOCALAPPDATA%\Programs\Harmonogram`;
- tworzy skróty na pulpicie i w menu Start (przypięcie do paska zadań Windows pozwala zrobić tylko użytkownikowi: prawy klik na ikonie uruchomionego programu → Przypnij do paska zadań);
- dodaje wpis w Ustawienia → Aplikacje, skąd można go odinstalować;
- nowsza wersja instaluje się na starą; dane i ustawienia zostają.

W programie zapis i otwieranie idą przez zwykłe okna Windows („Zapisz” nadpisuje ten sam plik), a w oknie wydruku jest „Zapisz PDF…”, który robi PDF dokładnie w wybranym formacie (A4–A0).

Instalator nie jest podpisany certyfikatem, więc przy pierwszym uruchomieniu Windows pokaże „System Windows ochronił ten komputer” → **Więcej informacji** → **Uruchom mimo to**.

## Budowanie (Linux)

Potrzebne: node + npm, curl, unzip, python3 z PIL, `makensis` (pakiet `nsis`).

```bash
./build.sh
```

Skrypt pobiera Electrona (wersja w `build.sh`), sprawdza sumę SHA-256, wstawia ikonę i nazwę do `.exe` (`patch-exe.js`, pakiet `resedit`) i pakuje wszystko NSIS-em (`installer.nsi`). Nową wersję oznacza się polem `version` w `package.json`.

| Plik | Co robi |
|---|---|
| `main.js` | okno programu, okna zapisu/otwierania, druk i PDF |
| `preload.js` | `window.harmDesktop` – most między stroną a programem |
| `make-icon.py` | ikona `.ico` / `.png` |
| `patch-exe.js` | ikona i nazwa w `Harmonogram.exe` |
| `installer.nsi` | instalator (po polsku) |
