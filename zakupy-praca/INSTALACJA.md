# Zakupy w pracy – instalacja na NAS Synology krok po kroku

Instalacja wygląda tak samo jak przy Zakupach i Rodzinie, tylko z innym folderem i innym portem. Po każdym kroku jest **✅ Sprawdź**: jeśli wygląda tak samo, idź dalej. Jeśli nie, zajrzyj do części **Gdy coś nie działa** na końcu.

Czas: około 20–30 minut. Nazwy menu w DSM mogą się trochę różnić od opisanych – jeśli coś wygląda inaczej, zrób zrzut ekranu i zapytaj.

---

## Jak to działa (w skrócie)

```
iPhone (ikona „Zakupy praca”, otwierana z Safari)
   │  https://NAZWA-NAS.TWOJA-SIEC.ts.net:8448   ← Tailscale daje kłódkę (https)
   ▼
NAS: Tailscale ──► Web Station, port 8095 ──► PHP (api.php) ──► baza SQLite w web/zakupy-praca/data-…
```

- Z pracy wchodzisz przez **Tailscale**, tak jak do Zakupów i Rodziny. **Nie otwieraj żadnych portów na routerze.**
- Porty aplikacji na NAS-ie: Odbiory 8090/8443, Rodzina 8091/8444, Śmieci 8092/8445, Opłaty 8093/8446, **Zakupy w pracy 8095/8448**.
- Lista w pracy jest **osobna** od domowych Zakupów: ma własną bazę i własne hasło.

## Co będzie potrzebne

- Komputer w domu (do DSM i wgrania plików).
- Konto administratora DSM.
- Folder **`zakupy-praca`** z tego repozytorium (albo paczka `zakupy-praca.zip`).
- Twój iPhone z aplikacją **Tailscale** (masz ją już od Rodziny i Zakupów).

---

## Krok 1. Ustawienia PHP

Aplikacja używa tego samego profilu PHP co Rodzina i Zakupy. Nic nie trzeba zmieniać, wystarczy sprawdzić nazwę profilu.

1. **Web Station** → **Usługa WWW** → zaznacz **rodzina** (albo **zakupy**) → **Edytuj**.
2. Zapamiętaj nazwę w polu **Profil PHP** → **Anuluj**.

Jeśli Rodzina i Zakupy działają, ten profil ma już zaznaczone rozszerzenia `pdo_sqlite`, `openssl` i `curl`.

✅ **Sprawdź:** znasz nazwę profilu PHP (np. `PHP 8.2 rodzina`).

---

## Krok 2. Wgraj pliki na NAS

**a) Utwórz folder:**

1. DSM → **File Station** → po lewej folder współdzielony **web**.
2. **Utwórz** → **Utwórz folder** → nazwa: `zakupy-praca` (małymi literami, z myślnikiem) → **OK**.

**b) Wgraj pliki:**

1. Wejdź do nowego folderu **web/zakupy-praca** (dwuklik).
2. Na komputerze otwórz folder `zakupy-praca`, zaznacz **całą zawartość** (Ctrl+A) i **przeciągnij** do okna File Station.
    Przeciąganie wgrywa też podfolder `vendor`. (Przycisk **Prześlij** wgrywa tylko pliki, bez folderów.)
3. Jeśli DSM zapyta o nadpisanie – **Zastąp**.

✅ **Sprawdź:** w **web/zakupy-praca** widać `api.php`, `index.html`, `sw.js`, `manifest.webmanifest`, ikony (5 plików `.png`) i folder `vendor`. W `vendor` są 3 pliki.

**c) Uprawnienia (ważne – bez tego aplikacja nie zapisze listy):**

1. Wróć do folderu **web**, kliknij **zakupy-praca** prawym przyciskiem → **Właściwości** → zakładka **Uprawnienia**.
2. **Utwórz**:
    - **Użytkownik lub grupa:** wybierz grupę **http** (z listy, nie wpisuj ręcznie),
    - **Typ:** Zezwalaj,
    - **Uprawnienia:** zaznacz **Odczyt** i **Zapis** (wszystkie pola w obu kolumnach),
    - **Zastosuj do:** Ten folder, podfoldery i pliki,
    - **Gotowe**.
3. Na dole okna zaznacz **„Zastosuj do tego folderu, podfolderów i plików”** → **Zapisz**.

✅ **Sprawdź:** na liście uprawnień folderu `zakupy-praca` jest grupa **http** z odczytem i zapisem.

---

## Krok 3. Usługa WWW na porcie 8095

**a) Usługa:**

1. **Web Station** → **Usługa WWW** → **Utwórz** → **Natywna witryna języka skryptowego** → **Dalej**.
2. Wypełnij:
    - **Nazwa:** `zakupy-praca`,
    - **Katalog dokumentów:** **Przeglądaj** → `web` → `zakupy-praca` → **Wybierz**,
    - **Serwer zaplecza HTTP:** **Nginx** (nie Apache – z Apache przez Tailscale bywa błąd 502),
    - **Profil PHP:** ten z kroku 1.
3. **Dalej** → **Utwórz**.

**b) Portal (port):**

Jeśli DSM od razu zapyta o utworzenie portalu – zgódź się i ustaw jak niżej. Jeśli nie:

1. **Web Station** → **Portal usług WWW** → **Utwórz** → **Portal usługi WWW**.
2. Wypełnij:
    - **Usługa:** zakupy-praca,
    - **Typ portalu:** **Oparty na porcie**,
    - **HTTP:** `8095`,
    - **HTTPS:** zostaw puste (https da Tailscale).
3. **Utwórz**.

Jeśli DSM napisze, że port 8095 jest zajęty, wybierz inny wolny (np. 8096) i użyj go też w kroku 4.

**c) Test w domu (na komputerze):**

Wpisz w przeglądarce: `http://ADRES-IP-NAS:8095/api.php?a=me` (adres IP NAS-a jest w DSM → **Panel sterowania** → **Sieć** → **Interfejs sieciowy**, np. `192.168.1.20`).

✅ **Sprawdź:** widać tekst podobny do:

```
{"ok":true,"app":"zakupy-praca","setup":true,"me":null,"names":[]}
```

Teraz w **File Station** odśwież folder **web/zakupy-praca**.

✅ **Sprawdź:** pojawiły się plik **`config.local.php`** i folder **`data-…`** (z długą losową nazwą). To znaczy, że uprawnienia z kroku 2c działają.

---

## Krok 4. Adres https przez Tailscale (port 8448)

Ikona w osobnym oknie, powiadomienia i praca bez zasięgu działają **tylko** pod adresem `https://`.

**a) Dopisz aplikację do zadania startowego.** Linia do dopisania (skopiuj ją w całości):

```
/var/packages/Tailscale/target/bin/tailscale serve --bg --https=8448 http://127.0.0.1:8095
```

1. DSM → **Panel sterowania** → **Harmonogram zadań**.
2. Znajdź zadanie typu **Zadanie wyzwalane**, zdarzenie **Uruchomienie**, w którym są linie `tailscale serve …` (dla Odbiorów, Rodziny i pozostałych).
3. Zaznacz je → **Edytuj** → zakładka **Ustawienia zadania** → w polu **Skrypt zdefiniowany przez użytkownika** wklej powyższą linię **jako nową linię na końcu** (nie zmieniaj istniejących).
4. **OK**.
5. Zaznacz zadanie → **Uruchom** → potwierdź.

**b) Adres aplikacji:**

Weź adres Rodziny z telefonu (np. `https://ds220.tail4f7c9e.ts.net:8444/`) i zmień końcówkę na **`:8448/`**:

```
https://TA-SAMA-NAZWA-CO-W-RODZINIE.ts.net:8448/
```

Jeśli nie masz go pod ręką: **login.tailscale.com** → **Machines** → kliknij NAS → skopiuj pełną nazwę kończącą się na `.ts.net` → dopisz `https://` na początku i `:8448/` na końcu.

Gotowy adres wyślij sobie na iPhone'a (np. przez iMessage albo Notatki), żeby nie przepisywać go ręcznie.

✅ **Sprawdź:** na iPhonie z włączonym Tailscale otwórz ten adres w Safari. Pojawia się ekran **Zakupy w pracy** z rysunkiem paczki, a przy adresie jest kłódka. Pierwsze otwarcie może trwać do minuty (Tailscale pobiera certyfikat).

---

## Krok 5. Pierwsze uruchomienie (hasło)

Na iPhonie, w Safari, pod adresem z kroku 4:

1. Ekran pokaże „Pierwsze uruchomienie”.
2. **Nowe hasło listy** – wpisz dwa razy. Co najmniej 4 znaki. Może być inne niż w domowych Zakupach.
3. **Kto używa tego telefonu?** – wpisz `Patryk`.
4. **Utwórz listę**.

✅ **Sprawdź:** widać zakładki **Fimal** i **Inne**, a u góry „Na żywo — zmiany widać od razu na każdym telefonie.”

---

## Krok 6. iPhone: ikona na ekranie początkowym

1. W **Safari**, pod adresem z kroku 4, dotknij **Udostępnij** (kwadrat ze strzałką w górę, na dole ekranu; w nowszym iOS czasem najpierw **⋯**, potem **Udostępnij**).
2. Przewiń w dół → **Do ekranu początkowego**.
3. Jeśli jest przełącznik **Otwórz jako aplikację internetową** – ma być **włączony**.
4. Nazwa: `Zakupy praca` → **Dodaj** (prawy górny róg).
5. Zamknij Safari i od teraz otwieraj niebieską ikonę z paczką **Zakupy praca**.

✅ **Sprawdź:** aplikacja otwiera się na cały ekran, **bez paska adresu Safari**.

Jeśli po otwarciu z ikony znów prosi o hasło – to normalne na iPhonie (ikona ma osobną pamięć od Safari). Wpisz hasło listy i imię `Patryk` → **Wejdź**.

**VPN On Demand** w Tailscale masz już włączone od Zakupów (Tailscale → ustawienia → **VPN On Demand**). Dzięki temu iPhone sam łączy się z NAS-em, gdy otworzysz aplikację.

---

## Krok 7. Komputer w pracy (opcjonalnie)

Jeśli na komputerze w pracy jest Tailscale (zalogowany na Twoje konto), otwórz adres z kroku 4 w przeglądarce, wpisz hasło listy i imię, np. `Patryk komputer`. W Chrome i Edge można aplikację zainstalować: ikona instalacji w pasku adresu albo menu **⋮** → **Zainstaluj stronę jako aplikację**.

Jeśli na służbowym komputerze nie wolno instalować Tailscale, używaj tylko telefonu.

---

## Krok 8. Ktoś jeszcze z pracy (opcjonalnie)

Listy może używać np. osoba, która robi zamówienia. Wtedy przydają się powiadomienia: dostaniesz „Marek zamówił: …”, a on „Patryk dodał: …”.

1. Ta osoba instaluje **Tailscale** (App Store albo Sklep Play) i loguje się swoim kontem (najprościej **Sign in with Google**).
2. Ty na komputerze: **login.tailscale.com** → **Machines** → przy NAS-ie **⋯** → **Share…** → jej e-mail → wyślij. Zobaczy tylko NAS, nie Twoje inne urządzenia. Dostęp cofniesz w tym samym miejscu.
3. Ona przyjmuje zaproszenie z e-maila (sprawdźcie też Spam) i w Tailscale dotyka **Connect**.
4. Otwiera adres z kroku 4: iPhone w **Safari**, Android w **Chrome**. Wpisuje hasło listy i **swoje imię** (inne niż Twoje, inaczej powiadomienia do niej nie dojdą).
5. Ikona: iPhone tak jak w kroku 6, Android: karta **„Zainstaluj aplikację”** → **Zainstaluj** (albo **⋮** → **Dodaj do ekranu głównego**).

Pamiętaj: ta osoba zobaczy całą listę w pracy, ale nie Twoje domowe aplikacje – każda ma osobne hasło.

**Powiadomienia** (na każdym telefonie, w aplikacji otwartej z ikony): zębatka obok zakładek → **Powiadomienia** → **Włącz powiadomienia** → **Zezwól** → **Wyślij próbne**.

✅ **Sprawdź:** w ciągu kilku sekund przychodzi powiadomienie **„🔔 Działa!”**.

Jeśli używasz listy sam, powiadomień nie trzeba włączać.

---

## Krok 9. Skanowanie kartek (opcjonalnie)

Przycisk aparatu odczytuje zdjęcie odręcznej listy. Możesz użyć **tego samego klucza Claude API** co w Zakupach (albo utworzyć nowy w **console.anthropic.com** → **API Keys** → **Create Key**, nazwa `zakupy-praca`).

Zębatka → **Skanowanie kartek** → wklej klucz → **Zapisz klucz**.

Użycie: aparat → zdjęcie kartki → sprawdź pozycje, przy każdej wybierz **Fimal** albo **Inne** → **Dodaj do listy**.

---

## Krok 10. Kopie zapasowe

**Hyper Backup** → zadanie, w którym jest już `web/rodzina` → **Edytuj** → **Folder** → zaznacz też **web/zakupy-praca** → **Zastosuj**.

Aplikacja sama robi raz dziennie kopię bazy w `web/zakupy-praca/data-…/backup` (ostatnie 14 dni).

---

## Codzienne używanie – ściągawka

- **Zakładki Fimal / Inne:** to, co dopisujesz, trafia do otwartej zakładki (widać „Dopisujesz do: …”).
- **Fimal:** dopisz, w hurtowni odhaczaj kółko po prawej. Na koniec **Wyczyść kupione**.
- **Zamówienie do Fimalu z wyprzedzeniem:** samolocik na dole → **WhatsApp** (gotowe „Dzień dobry, proszę o przygotowanie…”), **PDF** albo **Obrazek**.
- **Inne:** wklej link z Allegro albo wpisz nazwę. Kiedy zamówisz – pierwsze kółko (**Zamówione**). Kiedy przyjdzie – drugie (**Dostarczone**). Na koniec **Wyczyść dostarczone**.
- **Notatka, dodatkowy link, zmiana nazwy, przeniesienie do drugiego działu, usunięcie:** dotknij nazwy pozycji.
- **Link przy pozycji:** dotknij niebieskiego przycisku z nazwą sklepu – otworzy stronę.
- **Ta sama rzecz drugi raz:** aplikacja nie doda jej podwójnie. Jeśli była już kupiona albo dostarczona, wraca na listę. Jeśli wkleisz nowy link do rzeczy, która już jest, link się dopisze.

---

## Aktualizacja aplikacji (w przyszłości)

1. Pobierz nowy folder `zakupy-praca` z GitHuba.
2. W **File Station** → **web/zakupy-praca** przeciągnij nowe pliki i folder `vendor` → **Zastąp**.
3. Na telefonie zamknij aplikację i otwórz ją ponownie (czasem dwa razy – za pierwszym razem pobiera nową wersję).

**Nigdy nie usuwaj pliku `config.local.php` ani folderu `data-…`.** Tam jest lista, hasło i klucz Claude.

---

## Gdy coś nie działa

**Krok 3: zamiast tekstu `{"ok":true,"app":"zakupy-praca"…}`:**

- **„Serwer nie może zapisywać w folderze aplikacji”** albo **„Nie udało się utworzyć folderu na dane”** → popraw uprawnienia z kroku 2c (grupa **http**, odczyt i zapis, „zastosuj do podfolderów”).
- **„PHP na NAS-ie nie ma włączonej obsługi SQLite”** → usługa **zakupy-praca** ma inny profil PHP niż Rodzina. Web Station → **Usługa WWW** → **zakupy-praca** → **Edytuj** → wybierz profil z kroku 1.
- **Strona się nie otwiera** → Web Station → **Portal usług WWW**: czy jest portal dla **zakupy-praca** na porcie **8095**?
- **Pobiera się plik `api.php` albo widać kod PHP** → usługa nie ma przypisanego profilu PHP (krok 3a).

**Krok 4: adres https się nie otwiera:**

- Czy na końcu adresu jest **`:8448`**, a na początku **`https://`**?
- Czy zadanie z kroku 4a zostało **uruchomione** po dopisaniu linii? Uruchom je jeszcze raz.
- Rodzina działa, a ta aplikacja nie → najczęściej literówka w dopisanej linii. Porównaj ją znak po znaku.
- **Błąd 502** → w usłudze zakupy-praca ustaw serwer zaplecza na **Nginx** (krok 3a).

**Na co dzień:**

- **„Brak połączenia z NAS-em”** → Tailscale wyłączony albo brak internetu. Odhaczenia i dopisane rzeczy wyślą się same po połączeniu.
- **Link nie chce się dodać** („To nie wygląda na link”) → skopiuj cały adres ze strony (w Safari: przytrzymaj pasek adresu → **Kopiuj**).
- **iPhone: brak przycisku „Włącz powiadomienia”** → aplikacja jest otwarta w Safari, a nie z ikony. Zrób krok 6.
- **Próbne powiadomienie przychodzi, a o zmianach nie** → czy na telefonach są **różne imiona**? Imię zmienisz w zębatce → **Kto używa tego telefonu**.
- **Zapomniane hasło listy** → zalogowany telefon może je zmienić: zębatka → **Zmień hasło listy**. Jeśli żaden telefon nie jest zalogowany, usuń w File Station plik `web/zakupy-praca/data-…/praca.sqlite`: lista i hasło znikną, a przy następnym otwarciu ustawisz nowe hasło (krok 5).
