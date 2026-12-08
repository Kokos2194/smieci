# Instalacja Rodziny na NAS Synology (DS223j)

Rodzina działa tak samo jak Protokół usterek: mała strona z PHP i bazą SQLite, bez Dockera. Wszyscy pracują na wspólnej bazie na NAS-ie, a zdjęcia i skany leżą na jego dyskach.

Dostęp: w domu i z dowolnego miejsca przez **Tailscale**. **Nie otwieraj dla tej aplikacji portów na routerze.**

Jeśli Odbiory już działają, kroki 1, 2 i 6 są w większości zrobione. Trzeba tylko dodać to, co opisano przy każdym kroku. Całość zajmie około 30 minut.

---

## 1. Pakiety

DSM → **Centrum pakietów**. Powinny być zainstalowane (zwykle są już od Odbiorów): **Web Station**, **PHP 8.2** (albo nowsze 8.x), **Tailscale**, **Hyper Backup**.

## 2. Ustawienia PHP

**Web Station** → **Ustawienia języka skryptowego** → **PHP** → profil PHP 8.2 → **Edytuj**:

- **Rozszerzenia:** `pdo_sqlite` i **`openssl`** (bez niego nie będzie powiadomień push). Jeśli są na liście, zaznacz też `curl`, `sqlite3` i `mbstring`.
- **Core:** `upload_max_filesize` = `25M`, `post_max_size` = `30M` (skany i zdjęcia).

Możesz użyć tego samego profilu co Odbiory. Wtedy zwiększ w nim tylko limity i dodaj `openssl`. Odbiorom to nie przeszkadza.

## 3. Wgranie plików

1. Na GitHubie: repozytorium `smieci` → **Code** → **Download ZIP**, rozpakuj na komputerze.
2. DSM → **File Station** → folder **web** → **Prześlij** → wgraj cały folder **`rodzina`**.
3. Prawy przycisk na folderze `rodzina` → **Właściwości** → **Uprawnienia** → **Utwórz**: grupa **`http`**, **Odczyt** i **Zapis**, zaznacz „Zastosuj do tego folderu, podfolderów i plików” → **OK**.

## 4. Usługa WWW na porcie 8091

1. **Web Station** → **Usługa WWW** → **Utwórz** → **Natywna witryna języka skryptowego**:
   - profil PHP: ten z kroku 2,
   - serwer zaplecza HTTP: **Nginx**,
   - nazwa: `rodzina`,
   - katalog dokumentów: **web/rodzina**.
2. **Web Station** → **Portal usług WWW** → **Utwórz**: usługa **rodzina**, typ **oparty na porcie**, port HTTP **8091**.

Szybki test: `http://ADRES-IP-NAS:8091/api.php?a=me` powinien pokazać tekst z `"app":"rodzina"`.

## 5. Pierwsze uruchomienie

W domu, na komputerze: `http://ADRES-IP-NAS:8091/`. Pojawi się **Witaj w Rodzinie**. Załóż swoje konto, które będzie rodzicem i administratorem.

Potem w aplikacji: Twoje kółko w prawym górnym rogu → **Rodzina** → **Dodaj osobę**: Jola (rodzic), Kacper (dziecko), Hania (dziecko). Przycisk „Losuj” podpowiada hasło łatwe do przekazania, np. `sowa-narty-42`.

Rola „dziecko” różni się od „rodzica” tylko tym, że dziecko może dodać plan zajęć tylko sobie. Prywatność ustawia się przy każdej sprawie: sprawę widzi nadawca i adresaci, chyba że ktoś zaznaczy „Widoczna dla całej rodziny”.

## 6. Adres https przez Tailscale

Powiadomienia push, ikona na ekranie telefonu i praca offline wymagają adresu `https://`. Daje go Tailscale.

1. W panelu Tailscale (login.tailscale.com) → **DNS** muszą być włączone **MagicDNS** i **HTTPS Certificates** (od Odbiorów zwykle już są).
2. DSM → **Panel sterowania** → **Harmonogram zadań**. Jest tam zadanie przy uruchomieniu z Odbiorów (`tailscale serve … 8443 …`). Otwórz je → **Ustawienia zadania** i **dopisz drugą linię**:
   ```
   /var/packages/Tailscale/target/bin/tailscale serve --bg --https=8444 http://127.0.0.1:8091
   ```
   Jeśli takiego zadania nie ma, utwórz je: **Utwórz** → **Zadanie wyzwalane** → **Skrypt zdefiniowany przez użytkownika**, użytkownik **root**, zdarzenie **Uruchomienie**, a w skrypcie wpisz linię powyżej.
3. Zaznacz zadanie → **Uruchom**.
4. Adres aplikacji: **`https://NAZWA-NAS.TWOJA-SIEC.ts.net:8444/`** (ta sama nazwa co przy Odbiorach, tylko port 8444).

## 7. Przypomnienia o czasie (ważne)

Przypomnienie musi wyjść o ustawionej godzinie także wtedy, gdy nikt nie ma otwartej aplikacji. Robi to NAS co kilka minut.

1. W aplikacji, jako administrator: Twoje kółko w prawym górnym rogu → sekcja **Przypomnienia o czasie**. Jest tam gotowe polecenie z Waszym kluczem, np.:
   ```
   curl -s "http://127.0.0.1:8091/api.php?a=cron&key=…"
   ```
2. DSM → **Harmonogram zadań** → **Utwórz** → **Zaplanowane zadanie** → **Skrypt zdefiniowany przez użytkownika**:
   - Ogólne: nazwa `rodzina-przypomnienia`, użytkownik **root**,
   - Harmonogram: **codziennie**, „Kontynuuj uruchamianie”: **co 1 minutę** (jeśli nie ma takiej opcji, wybierz co 5 minut), do 23:59,
   - Ustawienia zadania: wklej polecenie z punktu 1.
3. Po kilku minutach w ustawieniach aplikacji pojawi się „NAS sprawdza przypomnienia”.

Zadanie raz dziennie robi też kopię bazy do folderu `data-…/backup` (ostatnie 14 dni).

## 8. Telefony rodziny

Każda osoba robi to raz na swoim telefonie.

**a) Tailscale.** Rodzina musi mieć dostęp do NAS-a. Są dwie drogi:

- **Udostępnienie samego NAS-a (polecane, zwłaszcza gdy Twoja sieć Tailscale jest firmowa).** Każdy zakłada własne konto Tailscale (np. przez Google albo Apple). Ty w panelu Tailscale → **Machines** → NAS → **⋯** → **Share** wysyłasz zaproszenie na jego e-mail. Taka osoba widzi tylko NAS, a nie resztę Twoich urządzeń.
- **Zaproszenie do Twojej sieci:** **Users** → **Invite**. Darmowy plan Personal pozwala na 6 osób.

Potem: zainstaluj aplikację **Tailscale** (App Store / Google Play) i zaloguj się. Żeby nie trzeba było jej pilnować:

- iPhone: w aplikacji Tailscale włącz **VPN On Demand**. Połączy się sam, gdy będzie potrzebny.
- Samsung: Ustawienia → Połączenia → Więcej ustawień połączeń → VPN → Tailscale → **Zawsze włączona sieć VPN**.

Powiadomienia przychodzą także **bez** włączonego Tailscale, bo NAS wysyła je przez serwery Apple i Google. Tailscale jest potrzebny dopiero, żeby otworzyć sprawę.

**b) Ikona i powiadomienia.**

- **iPhone (iOS 16.4 lub nowszy):** otwórz adres z kroku 6 w **Safari** → **Udostępnij** → **Do ekranu początkowego**. Otwórz Rodzinę **z ikony**, zaloguj się, potem swoje kółko w prawym górnym rogu → **Włącz powiadomienia** → Zezwól. Na iPhonie powiadomienia i plakietka działają tylko z ikony, nie w samym Safari.
- **Samsung:** otwórz adres w **Chrome** (albo Samsung Internet) → menu **⋮** → **Zainstaluj aplikację**. Otwórz z ikony, zaloguj się, swoje kółko w prawym górnym rogu → **Włącz powiadomienia**. Jeśli nie widać liczby na ikonie: Ustawienia → Powiadomienia → Ustawienia zaawansowane → **Plakietki ikon aplikacji**.

Na koniec w tym samym miejscu **Wyślij próbne**. Powiadomienie powinno przyjść w kilka sekund.

## 9. Kopie zapasowe

**Hyper Backup**: dodaj folder `web/rodzina` do istniejącego zadania kopii (albo utwórz nowe, codziennie, z rotacją). Pliki rodziny (zdjęcia, skany) są w `web/rodzina/data-…/files`.

---

## Aktualizacja aplikacji

Pobierz nowy ZIP z GitHuba i w File Station nadpisz w folderze `rodzina`: `index.html`, `api.php`, `sw.js`, `manifest.webmanifest` i ikony.

**Nigdy nie usuwaj pliku `config.local.php` ani folderu `data-…`.** To są Wasze dane, a w `config.local.php` jest klucz z kroku 7.

## Gdy coś nie działa

- **„Brak połączenia z NAS-em”:** Tailscale na telefonie jest wyłączony albo NAS śpi.
- **Brak przycisku „Włącz powiadomienia” na iPhonie:** aplikacja jest otwarta w Safari, a nie z ikony, albo adres nie zaczyna się od `https://`.
- **„Serwer powiadomień odrzucił wiadomość”:** wyłącz i włącz powiadomienia w ustawieniach (kółko w prawym górnym rogu). Jeśli nie pomoże, usuń ikonę z ekranu i dodaj ją jeszcze raz.
- **Plik się nie wysyła:** limity z kroku 2 (`upload_max_filesize`, `post_max_size`).
- **Brak powiadomień w ogóle:** sprawdź, czy w kroku 2 jest zaznaczony `openssl`, i czy NAS ma dostęp do internetu.
