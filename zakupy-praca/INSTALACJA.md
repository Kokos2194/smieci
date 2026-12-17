# Zakupy w pracy – instalacja na NAS Synology krok po kroku

Ta instrukcja prowadzi od paczki ZIP do działającej aplikacji na Twoim iPhonie. Po każdym kroku jest **✅ Sprawdź**: jeśli wygląda tak samo, idź dalej. Jeśli nie, zajrzyj do części **Gdy coś nie działa** na końcu.

Czas: około 30 minut (bez skanowania kartek). Większość robi się tak samo jak przy Zakupach i Rodzinie, tylko z innym folderem i innym portem. Nazwy menu w DSM mogą się trochę różnić od opisanych – jeśli coś wygląda inaczej, zrób zrzut ekranu i zapytaj.

---

## Jak to działa (w skrócie)

```
iPhone (ikona „Zakupy praca”, dodana z Safari)
   │  https://NAZWA-NAS.TWOJA-SIEC.ts.net:8448   ← Tailscale daje kłódkę (https)
   ▼
NAS: Tailscale ──► Web Station, port 8095 ──► PHP (api.php) ──► baza SQLite w web/zakupy-praca/data-…
```

- Aplikacja działa tak samo jak Zakupy i Rodzina: Web Station + PHP + baza w pliku, **bez Dockera**.
- Z pracy, hurtowni albo budowy wchodzisz przez **Tailscale**. **Nie otwieraj żadnych portów na routerze.**
- Porty aplikacji na NAS-ie:

| Aplikacja | Port w domu (HTTP) | Port przez Tailscale (HTTPS) |
|---|---|---|
| Odbiory | 8090 | 8443 |
| Rodzina | 8091 | 8444 |
| Zakupy | 8092 | 8445 |
| Opłaty | 8093 | 8446 |
| Śmieci | 8094 | 8447 |
| **Zakupy w pracy** | **8095** | **8448** |

- Lista w pracy jest **osobna** od domowych Zakupów: ma własną bazę i własne hasło. Żona jej nie widzi.

## Co będzie potrzebne

- Komputer w domu (do DSM i wgrania plików).
- Konto administratora DSM.
- Plik **`zakupy-praca.zip`** (dostałeś go razem z tą instrukcją). Można też pobrać folder `zakupy-praca` z GitHuba.
- Twój iPhone (iOS 16.4 lub nowszy) z aplikacją **Tailscale** (masz ją już od Rodziny i Zakupów).
- Do skanowania kartek (opcjonalnie): klucz Claude API. Może być ten sam co w Zakupach.

---

## Krok 1. Rozpakuj paczkę

1. Na komputerze kliknij `zakupy-praca.zip` prawym przyciskiem → **Wyodrębnij wszystkie…** → **Wyodrębnij**.
2. Powstanie folder **`zakupy-praca`**. Wejdź do niego.

✅ **Sprawdź:** w folderze `zakupy-praca` jest 12 plików i folder `vendor`:

```
zakupy-praca/
├── api.php                ← serwer
├── index.html             ← cała aplikacja
├── sw.js                  ← praca bez zasięgu
├── manifest.webmanifest   ← instalacja na telefonie
├── icon-192.png, icon-512.png, icon-maskable-512.png
├── apple-touch-icon.png, badge-72.png      ← ikony (niebieska paczka)
├── README.md, INSTALACJA.md, .gitignore
└── vendor/                ← czcionka (2 pliki .woff2 i licencja)
```

(Plik `.gitignore` może być niewidoczny w Windows – to nic nie szkodzi.)

Jeśli po rozpakowaniu widzisz folder `zakupy-praca`, a w nim **drugi** folder `zakupy-praca` – używaj tego wewnętrznego (tego, w którym leży `index.html`).

---

## Krok 2. Sprawdź pakiety na NAS-ie

DSM → **Centrum pakietów** → zakładka **Zainstalowane**.

Muszą tam być (od Rodziny i Zakupów już są):

| Pakiet | Do czego |
|---|---|
| **Web Station** | serwer stron |
| **PHP 8.2** (albo inne PHP 8.x) | uruchamia `api.php` |
| **Tailscale** | adres https i dostęp spoza domu |
| **Hyper Backup** | kopie zapasowe (zalecane) |

✅ **Sprawdź:** przy każdym z nich jest napis **Uruchomiono**.

---

## Krok 3. Ustawienia PHP

Zakupy w pracy używają tego samego profilu PHP co Zakupy i Rodzina.

**a) Sprawdź, którego profilu używają Zakupy:**

1. DSM → **Web Station** → po lewej **Usługa WWW**.
2. Zaznacz **zakupy** (albo **rodzina**) → **Edytuj**.
3. Zapamiętaj nazwę w polu **Profil PHP** (np. `PHP 8.2 rodzina`) → **Anuluj**.

**b) Sprawdź rozszerzenia w tym profilu:**

1. **Web Station** → **Ustawienia języka skryptowego** → zakładka **PHP**.
2. Zaznacz profil z punktu a) → **Edytuj**.
3. Zakładka **Rozszerzenia** – muszą być zaznaczone:
    - `pdo_sqlite` – baza danych (bez tego aplikacja się nie uruchomi),
    - `openssl` – szyfrowanie i klucze,
    - `curl` – skanowanie kartek (jeśli go nie ma na liście, aplikacja poradzi sobie bez niego).
4. Zakładka **Core** (albo **Ustawienia podstawowe**): `post_max_size` co najmniej `16M` (od Rodziny jest `30M` – zostaw).
5. Jeśli niczego nie zmieniałeś – **Anuluj**. Jeśli coś zaznaczyłeś – **Zapisz**.

✅ **Sprawdź:** znasz nazwę profilu PHP, a w nim są zaznaczone `pdo_sqlite` i `openssl`. Jeśli coś zmieniałeś, odczekaj 10 sekund – Web Station restartuje PHP.

---

## Krok 4. Wgraj pliki na NAS

**a) Utwórz folder:**

1. DSM → **File Station** → po lewej folder współdzielony **web**.
2. Na górze **Utwórz** → **Utwórz folder**.
3. Nazwa: `zakupy-praca` (małymi literami, z myślnikiem, bez spacji) → **OK**.

**b) Wgraj pliki:**

1. Wejdź do nowego folderu **web/zakupy-praca** (dwuklik).
2. Na komputerze otwórz rozpakowany folder `zakupy-praca`, zaznacz **całą zawartość** (Ctrl+A) i **przeciągnij** do okna File Station.
    Przeciąganie wgrywa też podfolder `vendor`. (Przycisk **Prześlij** wgrywa tylko pliki, bez folderów.)
3. Poczekaj, aż pasek wysyłania w prawym dolnym rogu DSM dojdzie do końca.
4. Jeśli DSM zapyta o nadpisanie – **Zastąp**.

✅ **Sprawdź:** w **web/zakupy-praca** widać `api.php`, `index.html`, `sw.js`, `manifest.webmanifest`, 5 plików `.png` i folder `vendor`. W `vendor` są 3 pliki (2 × `.woff2` i `fonts-OFL-LICENSE.txt`).

Uwaga: pliki mają leżeć **bezpośrednio** w `web/zakupy-praca`, a nie w `web/zakupy-praca/zakupy-praca`.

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

## Krok 5. Usługa WWW na porcie 8095

**a) Usługa:**

1. **Web Station** → **Usługa WWW** → **Utwórz** → **Natywna witryna języka skryptowego** → **Dalej**.
2. Wypełnij:
    - **Nazwa:** `zakupy-praca`,
    - **Opis:** możesz zostawić puste,
    - **Katalog dokumentów:** **Przeglądaj** → `web` → `zakupy-praca` → **Wybierz**,
    - **Serwer zaplecza HTTP:** **Nginx** (nie Apache – z Apache przez Tailscale bywa błąd 502),
    - **Profil PHP:** ten z kroku 3.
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

Jeśli DSM napisze, że port 8095 jest zajęty – napisz do mnie, dobierzemy inny (trzeba go będzie zmienić też w kroku 6).

**c) Test w domu (na komputerze):**

Adres IP NAS-a znajdziesz w DSM → **Panel sterowania** → **Sieć** → **Interfejs sieciowy** (np. `192.168.1.20`).

Wpisz w przeglądarce: `http://ADRES-IP-NAS:8095/api.php?a=me`

✅ **Sprawdź:** widać tekst podobny do:

```
{"ok":true,"app":"zakupy-praca","setup":true,"me":null,"names":[]}
```

Ważne jest `"app":"zakupy-praca"`. Jeśli widać `"app":"zakupy"`, to otworzyłeś domowe Zakupy – sprawdź port (8095, nie 8092).

Teraz w **File Station** odśwież folder **web/zakupy-praca** (ikona odświeżania albo F5).

✅ **Sprawdź:** pojawiły się plik **`config.local.php`** i folder **`data-…`** (z długą losową nazwą). To znaczy, że uprawnienia z kroku 4c działają.

Jeśli zamiast tego widać komunikat po polsku (np. o uprawnieniach albo SQLite) – on mówi, co poprawić. Zobacz też **Gdy coś nie działa**.

---

## Krok 6. Adres https przez Tailscale (port 8448)

Ikona w osobnym oknie i działanie bez zasięgu działają **tylko** pod adresem `https://`.

**a) Dopisz aplikację do zadania startowego.** Linia do dopisania (skopiuj ją w całości):

```
/var/packages/Tailscale/target/bin/tailscale serve --bg --https=8448 http://127.0.0.1:8095
```

1. DSM → **Panel sterowania** → **Harmonogram zadań**.
2. Znajdź zadanie typu **Zadanie wyzwalane**, zdarzenie **Uruchomienie**, w którym są linie `tailscale serve …` (dla Odbiorów 8443, Rodziny 8444, Zakupów 8445…).
3. Zaznacz je → **Edytuj** → zakładka **Ustawienia zadania**.
4. W polu **Skrypt zdefiniowany przez użytkownika** kliknij na koniec ostatniej linii, naciśnij **Enter** i wklej powyższą linię. Istniejących linii nie zmieniaj.
5. **OK**.
6. Zaznacz zadanie → **Uruchom** → potwierdź **OK**.

Jeśli takiego zadania nie ma: **Utwórz** → **Zadanie wyzwalane** → **Skrypt zdefiniowany przez użytkownika** → zakładka **Ogólne**: nazwa `tailscale-https`, użytkownik **root**, zdarzenie **Uruchomienie** → zakładka **Ustawienia zadania**: wklej tę samą linię → **OK** → zaznacz → **Uruchom**.

✅ **Sprawdź:** po uruchomieniu w kolumnie wyniku (albo w **Akcja** → **Wyświetl wynik**) nie ma błędu. Zadanie uruchomi się samo przy każdym starcie NAS-a.

**b) Ułóż adres aplikacji:**

Każda sieć Tailscale ma własną nazwę, więc adresu **nie da się przepisać z instrukcji**. Najprościej:

1. Na iPhonie otwórz domowe **Zakupy** albo **Rodzinę** w Safari i skopiuj adres (przytrzymaj pasek adresu → **Kopiuj**).
    Wygląda mniej więcej tak: `https://ds220.tail4f7c9e.ts.net:8445/`. Twój będzie inny.
2. Zmień tylko liczbę na końcu na **`8448`**:

```
https://TA-SAMA-NAZWA.ts.net:8448/
```

Drugi sposób, na komputerze: **login.tailscale.com** → zakładka **Machines** → kliknij NAS → skopiuj pełną nazwę kończącą się na **`.ts.net`** (pole **Full domain** albo **MagicDNS**) → doklej `https://` na początku i `:8448/` na końcu.

Gotowy adres wyślij sobie na iPhone'a (np. przez iMessage, WhatsApp do siebie albo Notatki), żeby nie przepisywać go ręcznie.

✅ **Sprawdź:** na iPhonie z włączonym Tailscale otwórz ten adres w **Safari**. Pojawia się ekran **Zakupy w pracy** z rysunkiem paczki, a przy adresie jest kłódka. Pierwsze otwarcie może trwać do minuty (Tailscale pobiera certyfikat).

---

## Krok 7. Pierwsze uruchomienie (hasło)

Na iPhonie, w Safari, pod adresem z kroku 6:

1. Ekran pokaże „Pierwsze uruchomienie”.
2. **Nowe hasło listy** – wpisz dwa razy. Co najmniej 4 znaki, może być PIN. Może być inne niż w domowych Zakupach. Listy używasz tylko Ty, więc hasło znasz tylko Ty.
3. **Kto używa tego telefonu?** – wpisz `Patryk`.
4. **Utwórz listę**.

✅ **Sprawdź:** widać zakładki **Fimal** i **Inne**, a pod liczbami u góry zielona kropka i napis „Na żywo — zmiany widać od razu na każdym telefonie.”

Hasło zapisz sobie (np. w Notatkach albo w Hasłach iPhone'a). Będzie potrzebne przy dodawaniu ikony w kroku 8 i na komputerze. Telefon pamięta logowanie ponad rok.

Dopóki aplikacja jest otwarta w Safari, u góry jest żółta karta z podpowiedzią, jak dodać ikonę. Zniknie po kroku 8 (albo po dotknięciu ✕).

---

## Krok 8. iPhone: ikona na ekranie początkowym

**a) Sprawdź wersję iOS:**
**Ustawienia** → **Ogólne** → **Informacje** → **Wersja iOS**. Musi być **16.4 lub nowsza**. Jeśli jest starsza: **Ustawienia** → **Ogólne** → **Uaktualnienia** i zaktualizuj.

**b) Tailscale ma się łączyć sam:**

1. Otwórz aplikację **Tailscale** i sprawdź, że jest **połączona** (Connected).
2. W ustawieniach Tailscale (ikona konta albo zębatki) sprawdź, że jest włączone **VPN On Demand**. Masz to już od Zakupów.
    Dzięki temu iPhone sam włączy Tailscale, gdy otworzysz aplikację, także w pracy na danych komórkowych.

**c) Dodaj aplikację do ekranu początkowego:**

1. Otwórz **Safari** (nie Chrome – na iPhonie tylko Safari dobrze instaluje takie aplikacje) i wejdź na adres z kroku 6.
2. Dotknij **Udostępnij**: kwadrat ze strzałką w górę, na dole ekranu (w nowszym iOS czasem najpierw **⋯**, potem **Udostępnij**).
3. Przewiń listę w dół → **Do ekranu początkowego** (albo **Dodaj do ekranu początkowego**).
4. Jeśli jest przełącznik **Otwórz jako aplikację internetową** – ma być **włączony**.
5. Nazwa: `Zakupy praca` → **Dodaj** (prawy górny róg).
6. Zamknij Safari i od teraz otwieraj niebieską ikonę z paczką **Zakupy praca**.

✅ **Sprawdź:** aplikacja otwiera się na cały ekran, **bez paska adresu Safari**, a ikona jest niebieska (domowe Zakupy mają zieloną).

Jeśli po otwarciu z ikony znów prosi o hasło – to normalne na iPhonie (ikona ma osobną pamięć od Safari). Wpisz hasło listy i imię `Patryk` → **Wejdź**.

Ikonę możesz przenieść obok domowych Zakupów albo do folderu z aplikacjami do pracy: przytrzymaj ją → **Edytuj ekran początkowy** → przeciągnij.

---

## Krok 9. Test

Zrób to raz, zaraz po instalacji, żeby mieć pewność, że wszystko działa.

| Co zrobić | Co powinno się stać |
|---|---|
| Zakładka **Fimal** → wpisz „Pianka montażowa” → czarny **+** | Pozycja pojawia się na liście, przy **Fimal** u góry liczba 1 |
| Dotknij kółka przy „Pianka montażowa” | Pozycja jest przekreślona i spada na dół |
| Zakładka **Inne** → wklej dowolny link z Allegro → **+** | Pojawia się pozycja z nazwą z linku i niebieskim przyciskiem **allegro.pl** |
| Dotknij przycisku **allegro.pl** | Otwiera się strona w Safari |
| Dotknij pierwszego kółka (**Zamówione**) | Pozycja przechodzi do „Zamówione – czekam”, pod nią data |
| Dotknij drugiego kółka (**Dostarczone**) | Pozycja przechodzi do „Dostarczone” i jest przekreślona |
| Dotknij nazwy pozycji → wpisz notatkę → **Zapisz** | Notatkę widać pod nazwą |
| Zamknij aplikację (wyjście na ekran początkowy) i otwórz ponownie | Wszystko jest na miejscu |
| Włącz tryb samolotowy, odhacz coś, wyłącz tryb samolotowy | Przez chwilę u góry czerwony napis „Brak połączenia z NAS-em… zmiany wyślą się same”, potem znów „Na żywo” |

Na koniec usuń testowe pozycje: **Wyczyść kupione** (Fimal) i **Wyczyść dostarczone** (Inne) → **Tak, usuń**.

Jeśli wszystko się zgadza – gotowe. Kroki 10–12 są dodatkami.

---

## Krok 10. Komputer (opcjonalnie)

Przydaje się do wklejania wielu linków przy biurku.

- **W domu:** otwórz `http://ADRES-IP-NAS:8095/` w przeglądarce, wpisz hasło listy i imię, np. `Patryk komputer`.
- **W pracy:** tylko jeśli na komputerze jest Tailscale zalogowany na Twoje konto. Otwórz adres z kroku 6. W Chrome i Edge można aplikację zainstalować: ikona instalacji po prawej stronie paska adresu albo menu **⋮** → **Zainstaluj stronę jako aplikację**.

Jeśli na służbowym komputerze nie wolno instalować Tailscale, używaj tylko telefonu.

---

## Krok 11. Skanowanie kartek (opcjonalnie)

Przycisk aparatu robi zdjęcie odręcznej listy, a Claude odczytuje z niej pozycje. Klucz zostaje tylko na NAS-ie.

**Koszt:** kilka groszy za jedno zdjęcie, z tego samego konta co w Zakupach.

**a) Klucz:**

- Najprościej użyj **tego samego klucza** co w domowych Zakupach. Jeśli go nie masz zapisanego: na komputerze **console.anthropic.com** → **API Keys** → **Create Key** → nazwa `zakupy-praca` → **Create** → **Copy**. Klucz zaczyna się od `sk-ant-` i jest pokazywany **tylko raz**.

**b) Wklej klucz w aplikacji:**

1. Najwygodniej z komputera w domu: `http://ADRES-IP-NAS:8095/` → zaloguj się hasłem listy.
2. Zębatka (obok zakładek Fimal / Inne) → **Skanowanie kartek** → wklej klucz → **Zapisz klucz**. Aplikacja sprawdzi go w Claude (kilka sekund).

✅ **Sprawdź:** w ustawieniach jest „Włączone (klucz …abcd)”, a na dolnym pasku iPhone'a pojawił się przycisk aparatu (czasem trzeba zamknąć i otworzyć aplikację).

**c) Użycie:** aparat → zdjęcie kartki (blisko, przy dobrym świetle) → po kilkunastu sekundach lista do sprawdzenia → popraw nazwy, przy każdej pozycji wybierz **Fimal** albo **Inne** → **Dodaj do listy**.

---

## Krok 12. Kopie zapasowe

1. DSM → **Hyper Backup** → zadanie, w którym jest już `web/rodzina` (albo `web/zakupy`) → **Edytuj**.
2. Zakładka **Folder** → rozwiń **web** → zaznacz też **zakupy-praca** → **Zastosuj**.

Aplikacja sama robi raz dziennie spójną kopię bazy w `web/zakupy-praca/data-…/backup` (ostatnie 14 dni), więc w kopii Hyper Backup zawsze jest cała lista.

---

## Codzienne używanie – ściągawka

- **Zakładki Fimal / Inne:** to, co dopisujesz, trafia do otwartej zakładki (nad polem widać „Dopisujesz do: …”). Liczby u góry też przełączają zakładki.
- **Fimal:** dopisz, w hurtowni odhaczaj kółko po prawej. Na koniec **Wyczyść kupione** → **Tak, usuń**.
- **Zamówienie do Fimalu z wyprzedzeniem:** samolocik na dole → **WhatsApp** (gotowe „Dzień dobry, proszę o przygotowanie…”), **Kopiuj tekst**, **PDF** albo **Obrazek** (otworzy menu udostępniania iPhone'a).
- **Inne:** wklej link z Allegro albo wpisz nazwę. Kiedy zamówisz – pierwsze kółko (**Zamówione**). Kiedy przyjdzie – drugie (**Dostarczone**). Na koniec **Wyczyść dostarczone**.
- **Notatka, dodatkowy link, zmiana nazwy, przeniesienie do drugiego działu, usunięcie:** dotknij nazwy pozycji.
- **Link przy pozycji:** dotknij niebieskiego przycisku z nazwą sklepu – otworzy stronę.
- **Ta sama rzecz drugi raz:** aplikacja nie doda jej podwójnie. Jeśli była już kupiona albo dostarczona, wraca na listę. Jeśli wkleisz nowy link do rzeczy, która już jest, link się dopisze.
- **Bez zasięgu** (piwnica, budowa): lista dalej jest widoczna, a zmiany wyślą się same, gdy wróci zasięg.

---

## Aktualizacja aplikacji (w przyszłości)

1. Dostaniesz nowy `zakupy-praca.zip` (albo pobierzesz folder z GitHuba) i rozpakujesz go jak w kroku 1.
2. W **File Station** → **web/zakupy-praca** przeciągnij nowe pliki i folder `vendor` → **Zastąp**.
3. Na iPhonie zamknij aplikację i otwórz ją ponownie (czasem dwa razy – za pierwszym razem pobiera nową wersję).

**Nigdy nie usuwaj pliku `config.local.php` ani folderu `data-…`.** Tam jest lista, hasło i klucz Claude.

---

## Gdy coś nie działa

**Krok 5: zamiast tekstu `{"ok":true,"app":"zakupy-praca"…}`:**

- **„Serwer nie może zapisywać w folderze aplikacji”** albo **„Nie udało się utworzyć folderu na dane”** → popraw uprawnienia z kroku 4c (grupa **http**, odczyt i zapis, „zastosuj do podfolderów”).
- **„PHP na NAS-ie nie ma włączonej obsługi SQLite”** → krok 3b: zaznacz `pdo_sqlite` w profilu, którego używa usługa **zakupy-praca**. Sprawdź też, czy usługa ma ten sam profil co Zakupy (Web Station → **Usługa WWW** → **zakupy-praca** → **Edytuj**).
- **Strona się nie otwiera** → Web Station → **Portal usług WWW**: czy jest portal dla **zakupy-praca** na porcie **8095**? Czy adres IP jest dobry?
- **Pobiera się plik `api.php` albo widać kod PHP** → usługa nie ma przypisanego profilu PHP (krok 5a – **Edytuj** usługę i wybierz profil).
- **Błąd 404** → pliki leżą o jeden folder za głęboko (`web/zakupy-praca/zakupy-praca`). Przenieś je poziom wyżej (krok 4b).
- **Widać `"app":"zakupy"`** → to domowe Zakupy na porcie 8092. Wpisz port **8095**.

**Krok 6: adres https się nie otwiera:**

- **„Safari nie może otworzyć tej strony; nie można znaleźć serwera”**:
    1. Czy w adresie jest **prawdziwa** nazwa NAS-a (skopiowana z adresu Zakupów albo z login.tailscale.com), a nie przykład z instrukcji?
    2. Czy Tailscale na iPhonie jest **Connected**?
    3. W ustawieniach aplikacji Tailscale musi być włączone **Use Tailscale DNS**.
- Czy zadanie z kroku 6a zostało **uruchomione** po dopisaniu linii? Uruchom je jeszcze raz.
- Czy na końcu adresu jest **`:8448`**, a na początku **`https://`**?
- **Błąd 502** → w usłudze zakupy-praca (Web Station → **Usługa WWW** → **Edytuj**) ustaw serwer zaplecza na **Nginx**.
- Zakupy (port 8445) działają, a ta aplikacja nie → najczęściej literówka w dopisanej linii. Porównaj ją znak po znaku: `--https=8448 http://127.0.0.1:8095`.
- Otwiera się, ale **domowe Zakupy** zamiast Zakupów w pracy → w dopisanej linii jest `8092` zamiast `8095`. Popraw i uruchom zadanie ponownie.

**iPhone:**

- **Ikona otwiera Safari z paskiem adresu** → usuń ikonę (przytrzymaj → **Usuń zakładkę**) i dodaj ją jeszcze raz z Safari (krok 8c), z włączonym **Otwórz jako aplikację internetową**.
- **Po otwarciu z ikony prosi o hasło** → to normalne przy pierwszym otwarciu. Wpisz hasło listy i imię `Patryk`.
- **W pracy nie działa, w domu działa** → Tailscale się nie połączył. Otwórz aplikację Tailscale i sprawdź **Connected** oraz **VPN On Demand** (krok 8b).

**Na co dzień:**

- **„Brak połączenia z NAS-em”** → Tailscale wyłączony albo brak internetu. Odhaczenia i dopisane rzeczy wyślą się same po połączeniu – nie trzeba nic robić.
- **Link nie chce się dodać** („To nie wygląda na link”) → skopiuj cały adres ze strony (w Safari: przytrzymaj pasek adresu → **Kopiuj**) i wklej jeszcze raz.
- **Nazwa z linku jest brzydka** (bez polskich liter) → dotknij nazwy pozycji, popraw ją i **Zapisz**. Link zostaje.
- **Inne aplikacje na NAS-ie zwalniają, gdy ta jest otwarta** → każde otwarte okno trzyma jedno połączenie PHP. W profilu PHP (krok 3) zwiększ liczbę procesów PHP-FPM o kilka, jeśli jest takie ustawienie.
- **Skanowanie: „Klucz Claude API jest nieprawidłowy”** → wklej klucz jeszcze raz albo utwórz nowy (krok 11).
- **Skanowanie: „wyczerpany limit”** → doładuj konto w console.anthropic.com (**Billing**) albo podnieś limit.
- **Zapomniane hasło listy** → zalogowany telefon może je zmienić: zębatka → **Zmień hasło listy**. Jeśli nigdzie nie jesteś zalogowany, usuń w File Station plik `web/zakupy-praca/data-…/praca.sqlite`: lista i hasło znikną, a przy następnym otwarciu ustawisz nowe hasło (krok 7).
