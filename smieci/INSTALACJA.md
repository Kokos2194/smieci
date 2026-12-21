# Śmieci na NAS Synology

Po co: na NAS-ie aplikacja ma wspólne dane dla całej rodziny. Nowy harmonogram od gminy wpisujesz sam w aplikacji (ze zdjęciem ulotki obok), a po zapisaniu od razu widzą go wszystkie telefony. W zakładce **Wiedza** możesz dodawać zdjęcia i PDF-y z zasadami segregacji. iPhone dostaje przypomnienia przez kalendarz, który sam się aktualizuje.

Działa tak samo jak Rodzina i Odbiory: Web Station + PHP, dostęp w domu i z zewnątrz przez **Tailscale**. **Nie otwieraj portów na routerze.** Nie potrzeba bazy danych ani dodatkowych rozszerzeń PHP.

Wersja na GitHubie (https://kokos2194.github.io/smieci/smieci/) nadal działa, ale nowy harmonogram zapisuje tylko na jednym telefonie.

Jeśli Rodzina już działa na NAS-ie, całość zajmie około 15 minut.

---

## 1. PHP

Użyj tego samego profilu PHP co Rodzina (**Web Station** → **Ustawienia języka skryptowego** → **PHP**). Sprawdź w nim na zakładce **Core**:

- `upload_max_filesize` = `25M`
- `post_max_size` = `30M`

(Rodzina ma to już ustawione.) Aplikacja i tak zmniejsza zdjęcia przed wysłaniem, ale skan PDF z iPhone'a potrafi mieć kilka MB.

## 2. Wgranie plików

1. Na GitHubie: repozytorium `smieci` → zielony przycisk **Code** → **Download ZIP**. Rozpakuj na komputerze.
2. DSM → **File Station** → folder **web** → **Prześlij** → wgraj cały folder **`smieci`** (ten z `index.html`, `api.php` i podfolderem `harmonogramy`).
   Sprawdź: w `web/smieci` mają być od razu `index.html`, `api.php` i folder `harmonogramy`. Windows przy rozpakowaniu często tworzy folder w folderze (`web/smieci/smieci`), a wtedy aplikacja pokazuje **błąd 403**. Przenieś wtedy zawartość wewnętrznego folderu o poziom wyżej.
3. Prawy przycisk na folderze `smieci` → **Właściwości** → **Uprawnienia** → **Utwórz**: grupa **`http`**, **Odczyt** i **Zapis**, zaznacz „Zastosuj do tego folderu, podfolderów i plików” → **OK**.

## 3. Usługa WWW na porcie 8093

1. **Web Station** → **Usługa WWW** → **Utwórz** → **Natywna witryna języka skryptowego**:
   - profil PHP: ten z kroku 1,
   - serwer zaplecza HTTP: **Nginx**,
   - nazwa: `smieci`,
   - katalog dokumentów: **web/smieci**.
2. **Web Station** → **Portal usług WWW** → **Utwórz**: usługa **smieci**, typ **oparty na porcie**, port HTTP **8093** (8092 jest zajęty przez inną usługę).

Szybki test na komputerze w domu: `http://ADRES-IP-NAS:8093/api.php?a=stan` powinien pokazać tekst zaczynający się od `{"ok":true,"app":"smieci"`.

## 4. Adres https przez Tailscale

1. DSM → **Panel sterowania** → **Harmonogram zadań** → otwórz zadanie przy uruchomieniu, w którym są już linie `tailscale serve` dla Odbiorów i Rodziny → **Ustawienia zadania** → **dopisz linię**:
   ```
   /var/packages/Tailscale/target/bin/tailscale serve --bg --https=8447 http://127.0.0.1:8093
   ```
   Każdy port `--https=` może wystąpić tylko raz. Na tym NAS-ie zajęte są już: 8443, 8444, 8445, 8446 (opłaty za dom) i 8448, dlatego Śmieci mają 8447. Gdy dwie linie mają ten sam port, wygrywa ostatnia, a druga aplikacja przestaje być widoczna.
2. Zaznacz zadanie → **Uruchom**.
3. Adres aplikacji: **`https://NAZWA-NAS.TWOJA-SIEC.ts.net:8447/`**, ta sama nazwa co przy Rodzinie, tylko port 8447.

## 5. Pierwsze uruchomienie: hasło do zmian

Otwórz adres z kroku 4 → link **Harmonogramy i przypomnienia** na dole Terminarza → **Dodaj nowy harmonogram** → wpisz cokolwiek → **Zapisz**. Aplikacja poprosi, żeby **ustalić hasło do zmian** (co najmniej 4 znaki). Potem możesz ten próbny harmonogram usunąć.

Hasło jest jedno dla całej rodziny. Oglądać może każdy, a hasło jest potrzebne tylko do dodawania i usuwania. Chroni to przed przypadkowym skasowaniem harmonogramu. Telefon pamięta hasło po pierwszym wpisaniu. Zmienisz je w **Harmonogramy** → **Hasło do zmian**.

## 6. Twój iPhone

1. **Tailscale** jest już zainstalowany (od Rodziny), z włączonym **VPN On Demand**.
2. Otwórz adres z kroku 4 w **Safari** → przycisk **Udostępnij** (kwadrat ze strzałką) → **Do ekranu początkowego** → **Dodaj**.
3. Jeśli masz na ekranie starą ikonę Śmieci (z adresu github.io), usuń ją: przytrzymaj ikonę → **Usuń aplikację** → **Usuń z ekranu początkowego**.
4. **Przypomnienia w kalendarzu** (robisz raz, potem nowe harmonogramy pojawiają się same):
   1. W aplikacji: **Harmonogramy i przypomnienia** → przy adresie kalendarza stuknij **Kopiuj**.
   2. Otwórz aplikację **Kalendarz** → na dole **Kalendarze** → **Dodaj kalendarz** → **Dodaj kalendarz subskrybowany**.
   3. Wklej adres → **Subskrybuj**.
   4. Na ekranie ustawień: nazwa „Wywóz śmieci”, **wyłącz „Usuń alarmy”** (inaczej nie będzie powiadomień) → **Dodaj**.

   Jeśli w Kalendarzu nie ma tej opcji: **Ustawienia** → **Aplikacje** → **Kalendarz** → **Konta kalendarza** → **Dodaj konto** → **Inne** → **Dodaj subskrybowany kalendarz**.

   Jeżeli wcześniej zaimportowałeś przypomnienia z pliku `.ics`, usuń tamten kalendarz, żeby się nie dublowały.

## 7. Samsung żony

Potrzebny jest **Tailscale**, bo bez niego telefon nie połączy się z NAS-em. Jeśli żona ma już Tailscale od Rodziny, przejdź od razu do punktu 2.

1. **Tailscale:**
   1. Na Samsungu: **Sklep Play** → wyszukaj **Tailscale** → **Zainstaluj**.
   2. Otwórz Tailscale → **Get Started** → zaloguj się kontem Google żony (własne konto, nie Twoje).
   3. Ty, na komputerze: login.tailscale.com → **Machines** → przy NAS-ie **⋯** → **Share** → wpisz e-mail żony → wyślij. Żona otwiera zaproszenie z maila na telefonie → **Accept**. Widzi wtedy tylko NAS, nic więcej z Twojej sieci.
   4. Żeby Tailscale działał sam: **Ustawienia** → **Połączenia** → **Więcej ustawień połączeń** → **VPN** → koło zębate przy **Tailscale** → włącz **Zawsze włączona sieć VPN**.
2. **Ikona aplikacji:** otwórz adres z kroku 4 w **Chrome** → menu **⋮** (prawy górny róg) → **Dodaj do ekranu głównego** / **Zainstaluj aplikację** → **Zainstaluj**.
3. **Przypomnienia w kalendarzu:** Samsung nie umie subskrybować kalendarza z NAS-a, więc przypomnienia dodaje się z pliku:
   1. W aplikacji: **Harmonogramy i przypomnienia** → **Pobierz przypomnienia (.ics)**.
   2. Na dole pojawi się pobrany plik → **Otwórz** (albo: aplikacja **Moje pliki** → **Pobrane** → plik `przypomnienia-….ics`).
   3. Wybierz **Kalendarz** (Samsung) → wybierz konto, np. telefon lub Google → **Zapisz**.
   4. Gdy dojdzie nowy harmonogram (co pół roku): **Harmonogramy** → przy nowym harmonogramie **Przypomnienia** → otwórz plik jak wyżej. Pobieraj tylko nowy harmonogram, wtedy wpisy się nie dublują.

## 8. Kopie zapasowe

**Hyper Backup**: dodaj folder `web/smieci` do zadania kopii (tego samego co Rodzina). Dane są w `web/smieci/data-…`: `dane.json` (harmonogramy i Wiedza) i folder `pliki` (zdjęcia ulotek). Aplikacja dodatkowo robi codzienną kopię `dane.json` w `data-…/kopie` (ostatnie 14 dni).

---

## Nowy harmonogram od gminy (co pół roku)

1. Zrób zdjęcie ulotki telefonem (płasko, w dobrym świetle).
2. Aplikacja → **Harmonogramy i przypomnienia** → **Dodaj nowy harmonogram**. Nazwa i daty podpowiadają się same (kolejne półrocze), sprawdź je.
3. **Zdjęcie ulotki od gminy** → wybierz zdjęcie. Będzie widoczne nad kalendarzem (na komputerze obok), a **Powiększ** pozwala je przybliżyć.
4. Zaznacz frakcje jak kolory na ulotce, np. **Papier** (niebieski) + **Bio** (brązowy), i dotykaj tych dni w kalendarzu. Ponowne dotknięcie dnia usuwa z niego zaznaczone frakcje. **Cofnij** cofa ostatnią zmianę.
   - Szybciej: **dodaj serię**, np. papier + bio od pierwszego wtorku co 2 tygodnie. Potem popraw dni przesunięte przez święta.
5. **Sprawdź i zapisz**: aplikacja pokazuje liczbę terminów każdej frakcji i podpowiada podejrzane miejsca, np. „Zmieszane: sobota 9 stycznia, a zwykle środa” albo „przerwa 28 dni, brakuje terminu?”. Porównaj je z ulotką.
6. **Zapisz**. Harmonogram trafia na NAS razem ze zdjęciem ulotki i od razu widzą go wszyscy.
7. Na Samsungu pobierz przypomnienia nowego harmonogramu (krok 7.3.4). iPhone zaktualizuje się sam.

Pomyłkę poprawisz w **Harmonogramy** → **Edytuj**. Wbudowane harmonogramy (2026, 2027 I półrocze) mają przycisk **Popraw**: poprawiona wersja zapisuje się na NAS-ie i zastępuje wbudowaną w swoim okresie.

## Aktualizacja aplikacji

Pobierz nowy ZIP z GitHuba i w File Station nadpisz w folderze `smieci` wszystkie pliki (także folder `harmonogramy`).

**Nigdy nie usuwaj pliku `config.local.php` ani folderu `data-…`.** To Wasze dane.

## Gdy coś nie działa

- **Błąd 403 „Wystąpił błąd podczas przetwarzania tego żądania”:** pliki są w podwójnym folderze `web/smieci/smieci` (krok 2) albo grupa `http` nie ma uprawnień.
- **„Ta wersja nie jest połączona z NAS-em”** w Harmonogramach: aplikacja jest otwarta z adresu github.io, a nie z NAS-a (krok 4), albo PHP nie działa (test z kroku 3).
- **„Brak połączenia z NAS-em”:** Tailscale na telefonie jest wyłączony.
- **„Serwer nie może zapisywać w folderze aplikacji”:** uprawnienia grupy `http` z kroku 2.
- **„Plik jest za duży…”:** limity z kroku 1.
- **Nie zgadzam hasła:** hasło można wyzerować. W File Station w folderze `smieci/data-…` usuń plik `haslo.txt`. Przy następnej zmianie aplikacja poprosi o ustalenie nowego.
- **iPhone nie przypomina, choć wydarzenia są w kalendarzu:** w ustawieniach subskrypcji („Wywóz śmieci”) wyłącz „Usuń alarmy”.
