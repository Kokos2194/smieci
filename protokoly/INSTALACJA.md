# Protokoły odbioru robót na NAS Synology

Po co: na NAS-ie telefon i komputer mają te same budowy, wykonawców i protokoły. Wystawione protokoły zapisują się też jako PDF w archiwum, w folderach **Miasto / Budowa / Wykonawca**, np. `Słupsk/B6/Piotr Gnatowski/Protokół_5_B6_Piotr_Gnatowski.pdf`. Obok trafiają skany protokołów od innych kierowników, np. `Protokół_6_B6_Tadeusz_Diegner_skan_str1.jpg`.

Działa tak samo jak Śmieci, Rodzina i Odbiory: Web Station + PHP, dostęp w domu i z zewnątrz przez **Tailscale**. **Nie otwieraj portów na routerze.** Nie potrzeba bazy danych ani dodatkowych rozszerzeń PHP.

Wersja na GitHubie (https://kokos2194.github.io/smieci/protokoly/) też działa, ale dane zostają wtedy tylko w przeglądarce na jednym urządzeniu i nie ma archiwum PDF.

Jeśli Śmieci albo Rodzina już działają na NAS-ie, całość zajmie około 15 minut.

---

## 1. Wgranie plików

1. Na GitHubie: repozytorium `smieci` → zielony przycisk **Code** → **Download ZIP**. Rozpakuj na komputerze.
2. DSM → **File Station** → folder **web** → **Prześlij** → wgraj cały folder **`protokoly`** (ten z `index.html`, `api.php` i podfolderem `vendor`).
3. Prawy przycisk na folderze `protokoly` → **Właściwości** → **Uprawnienia** → **Utwórz**: grupa **`http`**, **Odczyt** i **Zapis**, zaznacz „Zastosuj do tego folderu, podfolderów i plików” → **OK**.

## 2. Usługa WWW na porcie 8093

1. **Web Station** → **Usługa WWW** → **Utwórz** → **Natywna witryna języka skryptowego**:
   - profil PHP: ten sam co przy Śmieciach albo Rodzinie (PHP 8.2 lub nowszy). Sprawdź w nim (**Ustawienia języka skryptowego** → **PHP** → profil → **Edytuj** → **Core**): `upload_max_filesize` = `25M`, `post_max_size` = `30M`. Bez tego większy skan PDF nie przejdzie. Rodzina i Śmieci mają to już ustawione,
   - serwer zaplecza HTTP: **Nginx**,
   - nazwa: `protokoly`,
   - katalog dokumentów: **web/protokoly**.
2. **Web Station** → **Portal usług WWW** → **Utwórz**: usługa **protokoly**, typ **oparty na porcie**, port HTTP **8093**.

Szybki test na komputerze w domu: `http://ADRES-IP-NAS:8093/api.php?a=ping` powinien pokazać tekst `{"app":"protokoly","api":1,"haslo":false}`.

## 3. Adres https przez Tailscale

1. DSM → **Panel sterowania** → **Harmonogram zadań** → otwórz zadanie przy uruchomieniu, w którym są już linie `tailscale serve` dla innych aplikacji → **Ustawienia zadania** → **dopisz linię**:
   ```
   /var/packages/Tailscale/target/bin/tailscale serve --bg --https=8446 http://127.0.0.1:8093
   ```
2. Zaznacz zadanie → **Uruchom**.
3. Adres aplikacji: **`https://NAZWA-NAS.TWOJA-SIEC.ts.net:8446/`**, ta sama nazwa co przy innych aplikacjach, tylko port 8446.

## 4. Pierwsze uruchomienie: hasło

1. Na komputerze otwórz adres z kroku 3.
2. Kółko zębate w prawym górnym rogu → **Serwer NAS** → wpisz dwa razy nowe hasło (co najmniej 6 znaków) → **Ustal hasło**.
3. Pod nazwą aplikacji pojawi się „NAS · zsynchronizowano …”.

Hasło chroni kwoty i dane wykonawców. Każde urządzenie pyta o nie raz, potem je pamięta.

## 5. Przeniesienie dotychczasowych protokołów

Ustawienia → **Import protokołów z Excela** → **Wybierz pliki .xlsx**. Wystarczy **ostatni protokół każdego wykonawcy** (można zaznaczyć kilka plików naraz). Aplikacja:

- rozpozna budowę po symbolu (B6, A7, K53, U5, S7) i pozwoli ją zmienić przed importem,
- doda wykonawcę (nazwa na tablicy z nazwy pliku, np. `Protokół_9_B6_Raven.xlsx` → „Raven”),
- przepisze pozycje robót, obciążenia i kwoty z obu stron.

Następny protokół tego wykonawcy dostanie kolejny numer, a w kolumnie 6 kwotę z kolumny 5 zaimportowanego.

Starych plików `.xls` aplikacja nie czyta. Otwórz taki plik w Excelu → **Plik** → **Zapisz jako** → **Skoroszyt programu Excel (.xlsx)**.

Zamiast importu można też przy wykonawcy wpisać **Start**: numer ostatniego protokołu z Excela i jego kolumnę 5.

## 6. Skany od innych kierowników

Na tablicy **Dodaj skan** (albo na karcie budowy przy wykonawcy **Skan od innego kierownika**):

1. **Zrób zdjęcie** (każda strona osobno, cała kartka w kadrze, dobre światło) albo **Wybierz plik**: zdjęcie lub PDF, np. ze skanera w iPhonie (aplikacja Pliki → **⋯** → **Skanuj dokumenty**).
2. Aplikacja odczytuje wydrukowany tekst (około 5–10 sekund na stronę, za pierwszym razem dłużej). Rozpoznaje budowę (symbol i adres), wykonawcę (nazwisko i firma), numer, daty i kwoty: kolumny 5, 6 i 7, obciążenia, do wypłaty. Pisma odręcznego i podpisów nie czyta.
3. Obok formularza jest podgląd skanu (**Powiększ**, **Obróć**). Przy każdym polu widać, skąd jest wartość:
   - **ze skanu**: odczytane z kartki, sprawdź;
   - **podpowiedź**: wyliczone, np. kolejny numer, „od dnia” jako dzień po poprzednim protokole, obciążenia z ustawień wykonawcy, kolumna 7 jako „Razem” + obciążenia;
   - **uzupełnij**: puste i potrzebne, wpisz z podglądu.

   Przy protokołach pisanych ręcznie aplikacja zwykle odczyta tylko część (budowę, wykonawcę, czasem numer i daty), a resztę wpisujesz sam. Możesz pisać i zapisać skan, zanim odczyt się skończy. Jeśli wykonawcy jeszcze nie ma, wybierz **+ nowy wykonawca** (dane uzupełnisz później).
4. **Zapisz skan**. Wymagane są tylko budowa, wykonawca i numer. Skan bez daty albo kwoty ma na tablicy oznaczenie „skan · uzupełnij”. Protokół jest w historii wykonawcy z oznaczeniem „skan”, a następny protokół dostanie kolejny numer i w kolumnie 6 jego kolumnę 5.

Rozpoznawanie działa w aplikacji, bez wysyłania skanu do internetu. Pliki skanu trafiają na NAS do archiwum (Miasto / Budowa / Wykonawca). Bez NAS-a zostają w przeglądarce na tym urządzeniu.

### Odczyt pisma odręcznego przez Claude (zalecane)

Wbudowany odczyt radzi sobie z drukiem, ale nie z pismem odręcznym. Pismo odręczne, przekreślenia i kwoty typu „45.125,-” odczytuje Claude: NAS wysyła skan do Anthropic i dostaje gotowe pola. Claude dostaje też listę Waszych budów i wykonawców, więc sam wybiera właściwych. Pola, których nie był pewien, mają oznaczenie **sprawdź**.

Potrzebny jest klucz API (jednorazowo, na komputerze):

1. Wejdź na **console.anthropic.com** i załóż konto (e-mailem). To osobne konto od claude.ai.
2. **Settings** → **Billing** → dodaj kartę i doładuj konto (np. 5 USD; rozliczenie z góry, nic nie pobiera się samo, jeśli nie włączysz automatycznego doładowania).
3. **Settings** → **API Keys** → **Create Key** → nazwa `Protokoły NAS` → **Copy**. Klucz zaczyna się od `sk-ant-` i widać go tylko raz.
4. W aplikacji otwartej z NAS-a: **Ustawienia** → **Odczyt skanów przez Claude** → wklej klucz → **Zapisz klucz**.

Koszt: około 20–40 groszy za skan dwóch stron (model Claude Opus 5.5). Klucz zostaje na NAS-ie (`data-…/ai.php`), telefon go nie widzi. Skany wysłane do odczytu przechodzą przez serwery Anthropic. Bez klucza, bez internetu albo przy błędzie aplikacja czyta skan sama, jak dotąd.

Przy zapisanym już skanie z brakami jest przycisk **Odczytaj przez Claude**: uzupełnia puste pola i mówi, jeśli odczytał coś inaczej niż jest wpisane.

## 7. iPhone

1. Zainstaluj aplikację **Tailscale** z App Store i zaloguj się tym samym kontem co na NAS-ie.
2. W aplikacji Tailscale włącz **VPN On Demand**. Telefon połączy się sam, gdy otworzysz aplikację.
3. W **Safari** otwórz adres z kroku 3.
4. Przycisk **Udostępnij** (kwadrat ze strzałką) → **Do ekranu początkowego** → **Dodaj**.
5. Otwórz ikonę **Protokoły** → kółko zębate → **Hasło do serwera** → wpisz hasło z kroku 4 → **Zapisz i połącz**.

Wydruk z iPhone'a: w protokole **PDF** → **Udostępnij** → **Drukuj**, albo wyślij PDF mailem.

## 8. Komputer

Zainstaluj Tailscale (https://tailscale.com/download), zaloguj się tym samym kontem i otwórz adres z kroku 3 w Chrome albo Edge. Hasło wpisz raz, jak w kroku 7.5. W Chrome i Edge można dodać aplikację jako osobne okno: menu **⋮** → **Przesyłaj, zapisuj i udostępniaj** → **Zainstaluj stronę jako aplikację**.

## 9. Archiwum PDF jako zwykły folder (zalecane)

Domyślnie PDF-y leżą w ukrytym folderze `web/protokoly/data-…/archiwum`. Wygodniej mieć je w osobnym folderze udostępnionym. Wtedy widać je w File Station, na komputerze przez sieć (SMB) i w Hyper Backup.

1. DSM → **Panel sterowania** → **Folder udostępniony** → **Utwórz** → nazwa `Protokoly` → dalej do końca.
2. Zaznacz `Protokoly` → **Edytuj** → **Uprawnienia** → z listy nad tabelą wybierz **Grupy systemowe** → grupa **http**: **Odczyt/Zapis** → **Zapisz**.
3. Centrum pakietów → zainstaluj **Edytor tekstu** (Text Editor).
4. File Station → `web/protokoly` → prawy przycisk na **`config.local.php`** → **Otwórz za pomocą** → **Edytor tekstu**.
5. Pod linią `'data' => 'data-…',` dopisz:
   ```
   'archiwum' => '/volume1/Protokoly',
   ```
   (jeśli folder jest na innym woluminie, zmień `volume1`; ścieżkę widać we **Właściwościach** folderu). Zapisz.
6. W aplikacji otwórz dowolny wystawiony protokół → **Zapisz PDF w archiwum NAS** i sprawdź, czy plik pojawił się w `Protokoly`.

Protokoły wystawione wcześniej możesz przenieść ręcznie z `data-…/archiwum` albo wysłać ponownie przyciskiem w protokole.

## Kopie

- Aplikacja co dzień zapisuje kopię wszystkich danych w `data-…/kopie` (ostatnie 30 dni).
- **Hyper Backup**: dodaj do zadania kopii folder `web/protokoly` (i `Protokoly`, jeśli zrobiłeś krok 9).
- Ustawienia → **Zapisz kopię** robi plik `.json` z całą bazą na komputerze.

## Aktualizacja aplikacji

Pobierz nowy ZIP z GitHuba i w File Station nadpisz w folderze `protokoly` wszystkie pliki (także folder `vendor`).

**Nigdy nie usuwaj pliku `config.local.php` ani folderu `data-…`.** To są dane.

## Gdy coś nie działa

- **„Dane na tym urządzeniu”** pod nazwą aplikacji: aplikacja jest otwarta z adresu github.io, a nie z NAS-a (krok 3), albo PHP nie działa (test z kroku 2).
- **„Brak połączenia z NAS”:** Tailscale na telefonie albo komputerze jest wyłączony. Dane wpisane w tym czasie zostają na urządzeniu i wyślą się same, gdy połączenie wróci.
- **„Serwer nie może zapisywać w folderze aplikacji”:** uprawnienia grupy `http` z kroku 1.
- **„NAS nie połączył się z Anthropic”:** w profilu PHP (Web Station → Ustawienia języka skryptowego → PHP → Edytuj → Rozszerzenia) zaznacz `openssl` i `curl` (Rodzina ma je już włączone). NAS musi mieć dostęp do internetu.
- **„Klucz API Anthropic jest nieprawidłowy”:** utwórz nowy klucz (krok 6, „Odczyt pisma odręcznego”) i wklej go w Ustawieniach. Sprawdź też, czy konto na console.anthropic.com ma środki.
- **„Pusty plik” albo skan nie trafia na NAS:** limity PHP z kroku 2 (`post_max_size` = `30M`).
- **Skan źle rozpoznany:** zrób zdjęcie jeszcze raz z bliska, prosto nad kartką, bez cienia. Pola zawsze możesz poprawić ręcznie.
- **„Nie mogę utworzyć folderu archiwum”:** uprawnienia grupy `http` do folderu `Protokoly` albo zła ścieżka w `config.local.php` (krok 9).
- **Nie pamiętam hasła:** w File Station w folderze `protokoly/data-…` usuń plik `haslo.php`. Aplikacja poprosi o ustalenie nowego hasła. Dane zostają.
