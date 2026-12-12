# Instalacja Zakupów na NAS Synology (DS223j)

Zakupy działają tak samo jak Rodzina i Protokół usterek: mała strona z PHP i bazą SQLite, bez Dockera. Lista leży na NAS-ie, więc przetrwa restart i aktualizację.

Dostęp: w domu i z dowolnego miejsca przez **Tailscale**. **Nie otwieraj dla tej aplikacji portów na routerze.**

Rodzina już działa, więc pakiety, PHP i Tailscale są gotowe. Trzeba tylko dodać to, co opisano przy każdym kroku. Całość zajmie około 20 minut.

---

## 1. Ustawienia PHP

**Web Station** → **Ustawienia języka skryptowego** → **PHP** → ten sam profil co Rodzina → **Edytuj** i sprawdź, czy są zaznaczone rozszerzenia:

- `pdo_sqlite` (baza),
- `openssl` (powiadomienia push),
- `curl` (odczyt zdjęć kartek; jeśli go nie ma na liście, aplikacja poradzi sobie bez niego).

Limity z Rodziny (`post_max_size` = `30M`) wystarczą z zapasem.

## 2. Wgranie plików

1. Na GitHubie: repozytorium `smieci` → **Code** → **Download ZIP**, rozpakuj na komputerze.
2. DSM → **File Station** → folder **web** → **Prześlij** → wgraj cały folder **`zakupy`** (razem z podfolderem `vendor`).
3. Prawy przycisk na folderze `zakupy` → **Właściwości** → **Uprawnienia** → **Utwórz**: grupa **`http`**, **Odczyt** i **Zapis**, zaznacz „Zastosuj do tego folderu, podfolderów i plików” → **OK**.

## 3. Usługa WWW na porcie 8092

1. **Web Station** → **Usługa WWW** → **Utwórz** → **Natywna witryna języka skryptowego**:
   - profil PHP: ten z kroku 1,
   - serwer zaplecza HTTP: **Nginx**,
   - nazwa: `zakupy`,
   - katalog dokumentów: **web/zakupy**.
2. **Web Station** → **Portal usług WWW** → **Utwórz**: usługa **zakupy**, typ **oparty na porcie**, port HTTP **8092**.

Szybki test na komputerze w domu: `http://ADRES-IP-NAS:8092/api.php?a=me` powinien pokazać tekst z `"app":"zakupy"`. Jeśli widać komunikat o błędzie, mówi on, co poprawić (najczęściej uprawnienia z kroku 2).

## 4. Adres https przez Tailscale

Ikona w osobnym oknie, praca bez zasięgu i powiadomienia działają tylko pod adresem `https://`. Daje go Tailscale, tak jak dla Rodziny.

1. DSM → **Panel sterowania** → **Harmonogram zadań**. Otwórz zadanie przy uruchomieniu, w którym są już linie `tailscale serve …` (8443 dla Odbiorów, 8444 dla Rodziny) → **Ustawienia zadania** i **dopisz linię**:
   ```
   /var/packages/Tailscale/target/bin/tailscale serve --bg --https=8445 http://127.0.0.1:8092
   ```
2. Zaznacz zadanie → **Uruchom**.
3. Adres aplikacji: **`https://NAZWA-NAS.TWOJA-SIEC.ts.net:8445/`** (ta sama nazwa co przy Rodzinie, tylko port 8445).

## 5. Pierwsze uruchomienie

Otwórz adres z kroku 4 na swoim telefonie (albo na komputerze). Pojawi się ekran **Lista zakupów**:

- wpisz dwa razy **hasło listy** (co najmniej 4 znaki, może być PIN). To samo hasło wpisze żona na swoim telefonie,
- w polu „Kto używa tego telefonu?” wpisz **Patryk**,
- **Utwórz listę**.

## 6. Instalacja na Samsungu (każde z Was robi to raz)

**a) Tailscale.** Telefon żony musi widzieć NAS. Jeśli ma już Tailscale dla Rodziny, nic nie trzeba robić. Jeśli nie: w panelu Tailscale (login.tailscale.com) → **Machines** → NAS → **⋯** → **Share** → zaproszenie na jej e-mail, potem aplikacja Tailscale z Google Play i logowanie. Żeby nie trzeba było jej pilnować: Ustawienia → Połączenia → Więcej ustawień połączeń → VPN → Tailscale → **Zawsze włączona sieć VPN**.

**b) Ikona na ekranie głównym.**

1. Otwórz adres z kroku 4 w **Chrome**.
2. Zaloguj się: hasło listy i imię (żona wybiera albo wpisuje „Żona”).
3. Na liście pojawi się karta **Zainstaluj** – dotknij jej. Jeśli jej nie ma: menu **⋮** → **Dodaj do ekranu głównego** → **Zainstaluj**.
4. Zamknij Chrome i otwieraj Zakupy **z nowej ikony**. Aplikacja otwiera się w osobnym oknie, bez paska adresu.

**c) Powiadomienia.**

1. W aplikacji dotknij karty **Włącz powiadomienia** (albo zębatka → **Włącz powiadomienia**) → **Zezwól**.
2. Zębatka → **Wyślij próbne**. Powiadomienie powinno przyjść w kilka sekund.
3. Sprawdź na drugim telefonie: dopisz coś do listy – po kilku sekundach drugie z Was dostanie „Patryk dodał: …”.

Powiadomienia przychodzą także **bez** włączonego Tailscale, bo NAS wysyła je przez serwery Google. Tailscale jest potrzebny dopiero, żeby otworzyć listę.

Jeśli powiadomienia przychodzą z opóźnieniem: Ustawienia telefonu → **Bateria** → **Limity użycia w tle** → upewnij się, że ani **Zakupy**, ani **Chrome** nie są na liście „Usypiane aplikacje”.

## 7. Skanowanie kartek (opcjonalnie)

Odczyt zdjęcia robi Claude. Klucz zostaje na NAS-ie i nigdy nie trafia do telefonu.

1. Na komputerze otwórz **console.anthropic.com** i załóż konto (to osobne konto od claude.ai). W **Billing** doładuj kilka dolarów: jedno zdjęcie kartki kosztuje kilka groszy.
2. **API Keys** → **Create Key** → nazwa np. `zakupy-nas` → skopiuj klucz (zaczyna się od `sk-ant-`).
3. W aplikacji: zębatka → **Skanowanie kartek** → wklej klucz → **Zapisz klucz**. Aplikacja od razu sprawdzi, czy Claude go przyjmuje.
4. Na dolnym pasku obu telefonów pojawi się przycisk aparatu.

Klucz usuwasz tym samym miejscem (**Usuń klucz**) albo w console.anthropic.com. Przycisk aparatu wtedy znika.

## 8. Kopie zapasowe

**Hyper Backup**: dodaj folder `web/zakupy` do istniejącego zadania kopii. Aplikacja sama robi codziennie spójną kopię bazy w `web/zakupy/data-…/backup` (ostatnie 14 dni).

---

## Aktualizacja aplikacji

Pobierz nowy ZIP z GitHuba i w File Station nadpisz w folderze `zakupy`: `index.html`, `api.php`, `sw.js`, `manifest.webmanifest`, ikony i folder `vendor`.

**Nigdy nie usuwaj pliku `config.local.php` ani folderu `data-…`.** To jest Wasza lista, hasło i klucz Claude.

## Gdy coś nie działa

- **„Brak połączenia z NAS-em”:** Tailscale na telefonie jest wyłączony albo NAS śpi. Odhaczenia i dopisane rzeczy wyślą się same po połączeniu.
- **Nie ma karty „Zainstaluj” ani opcji w menu ⋮:** adres musi zaczynać się od `https://` (krok 4). Pod `http://ADRES-IP:8092` aplikacja działa, ale nie da się jej zainstalować ani włączyć powiadomień.
- **„Zablokowane w przeglądarce” przy powiadomieniach:** przytrzymaj ikonę Zakupów → **Informacje o aplikacji** → **Powiadomienia** → włącz. Potem zębatka → **Włącz powiadomienia**.
- **„Serwer powiadomień odrzucił wiadomość”:** zębatka → **Wyłącz** i **Włącz powiadomienia** jeszcze raz.
- **Brak powiadomień w ogóle:** sprawdź `openssl` w kroku 1 i czy NAS ma dostęp do internetu.
- **Zmiany od drugiej osoby dochodzą co kilka sekund, a nie od razu:** coś po drodze wstrzymuje połączenie na żywo, więc aplikacja sama przeszła na sprawdzanie listy co 4 sekundy. Działa to tak samo, tylko trochę wolniej.
- **Inne aplikacje na NAS-ie zwalniają, gdy Zakupy są otwarte:** każdy otwarty telefon trzyma jedno połączenie PHP. Jeśli w profilu PHP jest ustawienie liczby procesów (FPM), zwiększ ją o kilka.
- **Zapomniane hasło listy:** zalogowany telefon może je zmienić (zębatka → **Zmień hasło listy**). Jeśli żaden nie jest zalogowany, usuń w File Station plik `data-…/zakupy.sqlite`: lista i hasło znikną, a przy następnym otwarciu ustawisz nowe hasło (krok 5).
