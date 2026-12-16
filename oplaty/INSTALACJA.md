# Opłaty na NAS Synology

Po co: na NAS-ie Ty i żona widzicie te same koszty. Rachunek wpisany na jednym telefonie po chwili jest na drugim i na komputerze.

Działa tak samo jak Rodzina i Śmieci: Web Station + PHP, dostęp w domu i z zewnątrz przez **Tailscale**. **Nie otwieraj portów na routerze.** Nie potrzeba bazy danych ani dodatkowych rozszerzeń PHP.

Jeśli Rodzina albo Śmieci już działają na NAS-ie, całość zajmie około 10 minut.

---

## 1. Wgranie plików

1. Na GitHubie: repozytorium `smieci` → zielony przycisk **Code** → **Download ZIP**. Rozpakuj na komputerze.
2. DSM → **File Station** → folder **web** → **Prześlij** → wgraj cały folder **`oplaty`** (ten z `index.html` i `api.php`).
3. Prawy przycisk na folderze `oplaty` → **Właściwości** → **Uprawnienia** → **Utwórz**: grupa **`http`**, **Odczyt** i **Zapis**, zaznacz „Zastosuj do tego folderu, podfolderów i plików” → **OK**.

## 2. Usługa WWW na porcie 8093

1. **Web Station** → **Usługa WWW** → **Utwórz** → **Natywna witryna języka skryptowego**:
   - profil PHP: ten sam co przy Rodzinie i Śmieciach,
   - serwer zaplecza HTTP: **Nginx**,
   - nazwa: `oplaty`,
   - katalog dokumentów: **web/oplaty**.
2. **Web Station** → **Portal usług WWW** → **Utwórz**: usługa **oplaty**, typ **oparty na porcie**, port HTTP **8093**.

Szybki test na komputerze w domu: otwórz `http://ADRES-IP-NAS:8093/api.php?a=ping`. Powinien pojawić się tekst zaczynający się od `{"ok":true,"app":"oplaty"`.

## 3. Adres https przez Tailscale

1. DSM → **Panel sterowania** → **Harmonogram zadań** → otwórz zadanie przy uruchomieniu, w którym są już linie `tailscale serve` dla Rodziny i Śmieci → **Ustawienia zadania** → **dopisz linię**:
   ```
   /var/packages/Tailscale/target/bin/tailscale serve --bg --https=8446 http://127.0.0.1:8093
   ```
2. Zaznacz zadanie → **Uruchom**.
3. Adres aplikacji: **`https://NAZWA-NAS.TWOJA-SIEC.ts.net:8446/`**, ta sama nazwa co przy Rodzinie, tylko port 8446.

## 4. Pierwsze uruchomienie: hasło i Twój arkusz

Najwygodniej na komputerze:

1. Otwórz adres z kroku 3 → **Ustawienia** → **Wspólne dane (NAS)**.
2. Wpisz dwa razy nowe hasło (co najmniej 6 znaków) → **Ustal hasło i połącz**. To hasło wpiszesz potem raz na każdym telefonie.
3. **Import z Excela** → **Wybierz plik .xlsx** → wskaż swój arkusz z opłatami. Sprawdź podgląd: rok, liczbę kwot, sumę i dopasowanie kolumn do kategorii → **Wczytaj**. Jeśli masz arkusze z wcześniejszych lat, wczytaj je tak samo.
4. W **Ustawieniach** wpisz nazwę domu (pojawi się w nagłówku) i sprawdź domyślną wpłatę (1500 zł).

Jeśli wcześniej wpisywałeś koszty w wersji z GitHuba: tam **Ustawienia** → **Pobierz kopię (.json)**, a tu **Wczytaj kopię**.

## 5. Twój iPhone

1. **Tailscale** jest już zainstalowany (od Rodziny), z włączonym **VPN On Demand**.
2. Otwórz adres z kroku 3 w **Safari** → **Ustawienia** w aplikacji → wpisz hasło z kroku 4 → **Połącz**. Telefon zapamięta hasło.
3. Przycisk **Udostępnij** (kwadrat ze strzałką) → **Do ekranu początkowego** → nazwa „Opłaty” → **Dodaj**.

## 6. Samsung żony

Potrzebny jest **Tailscale**, bo bez niego telefon nie połączy się z NAS-em. Jeśli żona ma już Tailscale od Rodziny albo Śmieci, przejdź od razu do punktu 2.

1. **Tailscale:**
   1. Na Samsungu: **Sklep Play** → wyszukaj **Tailscale** → **Zainstaluj**.
   2. Otwórz Tailscale → **Get Started** → zaloguj się kontem Google żony (własne konto, nie Twoje).
   3. Ty, na komputerze: login.tailscale.com → **Machines** → przy NAS-ie **⋯** → **Share** → wpisz e-mail żony → wyślij. Żona otwiera zaproszenie z maila na telefonie → **Accept**. Widzi wtedy tylko NAS, nic więcej z Twojej sieci.
   4. Żeby Tailscale działał sam: **Ustawienia** → **Połączenia** → **Więcej ustawień połączeń** → **VPN** → koło zębate przy **Tailscale** → włącz **Zawsze włączona sieć VPN**.
2. **Aplikacja:** otwórz adres z kroku 3 w **Chrome** → **Ustawienia** w aplikacji → wpisz hasło z kroku 4 → **Połącz**.
3. **Ikona:** menu **⋮** (prawy górny róg) → **Dodaj do ekranu głównego** albo **Zainstaluj aplikację** → **Zainstaluj**.

## 7. Kopie zapasowe

**Hyper Backup**: dodaj folder `web/oplaty` do zadania kopii (tego samego co Rodzina). Dane są w `web/oplaty/data-…`. Aplikacja dodatkowo robi codzienną kopię w `data-…/kopie` (ostatnie 30 dni).

---

## Na co dzień

- **Przyszedł rachunek:** w **Tabeli** dotknij komórki (miesiąc × kategoria, np. grudzień × Energia elektryczna) → kwota → **Zapisz**. Albo **+ Dodaj koszt** nad tabelą.
- **Początek miesiąca:** **Stałe opłaty** nad tabelą → sprawdź kwoty → **Dodaj zaznaczone**. Potem **✓ Wpłata …**, gdy przyjdzie wpłata.
- **Podsumowanie miesiąca:** dotknij nazwy miesiąca w tabeli.
- **Nadpłata / zwrot:** jak zwykły koszt, z zaznaczonym **Zwrot / nadpłata**.
- **Nowy rodzaj kosztu** (np. kominiarz, gaz): **Ustawienia** → **+ Nowa kategoria**.
- **Odczyt licznika:** zakładka **Liczniki** → **+ Dodaj odczyt**. Zużycie policzy się samo.

## Aktualizacja aplikacji

Pobierz nowy ZIP z GitHuba i w File Station nadpisz w folderze `oplaty` wszystkie pliki.

**Nigdy nie usuwaj pliku `config.local.php` ani folderu `data-…`.** To Wasze dane.

## Gdy coś nie działa

- **W Ustawieniach jest napisane „Ta kopia działa bez serwera”:** aplikacja jest otwarta z adresu github.io, a nie z NAS-a (krok 3), albo PHP nie działa (test z kroku 2).
- **W nagłówku jest „offline”:** Tailscale na telefonie jest wyłączony. Zmiany czekają na telefonie i wyślą się same.
- **„Serwer nie może zapisywać w folderze aplikacji”:** sprawdź uprawnienia grupy `http` z kroku 1.
- **Nie pamiętam hasła:** w File Station w folderze `oplaty/data-…` usuń plik `haslo.php`. Dane zostają. Przy następnym otwarciu aplikacja poprosi o ustalenie nowego hasła, a potem trzeba je wpisać na każdym urządzeniu.
