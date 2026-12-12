# Zakupy – instalacja na NAS Synology krok po kroku

Ta instrukcja prowadzi od paczki ZIP do działającej aplikacji na dwóch Samsungach z powiadomieniami. Po każdym kroku jest **✅ Sprawdź**: jeśli wygląda tak samo, idź dalej. Jeśli nie, zajrzyj do części **Gdy coś nie działa** na końcu.

Czas: około 30–40 minut (bez skanowania kartek). Nazwy menu w DSM mogą się trochę różnić od opisanych – jeśli coś wygląda inaczej, zrób zrzut ekranu i zapytaj.

---

## Jak to działa (w skrócie)

```
Telefon (Chrome, ikona Zakupy)
   │  https://NAZWA-NAS.TWOJA-SIEC.ts.net:8445   ← Tailscale daje kłódkę (https)
   ▼
NAS: Tailscale ──► Web Station, port 8092 ──► PHP (api.php) ──► baza SQLite w web/zakupy/data-…
```

- Aplikacja działa tak samo jak Rodzina: Web Station + PHP + baza w pliku, **bez Dockera**.
- Z zewnątrz (sklep, praca) wchodzicie przez **Tailscale**. **Nie otwieraj żadnych portów na routerze.**
- Porty: Odbiory 8090/8443, Rodzina 8091/8444, **Zakupy 8092/8445**.

## Co będzie potrzebne

- Komputer w domu (do DSM i wgrania plików).
- Konto administratora DSM.
- Plik **`zakupy.zip`** (dostałeś go razem z tą instrukcją).
- Oba telefony z aplikacją **Tailscale** i przeglądarką **Chrome**.
- Do skanowania kartek (opcjonalnie): karta płatnicza do konta Claude API, kilka dolarów.

---

## Krok 1. Rozpakuj paczkę

1. Kliknij `zakupy.zip` prawym przyciskiem → **Wyodrębnij wszystkie…** → **Wyodrębnij**.
2. Powstanie folder **`zakupy`**.

✅ **Sprawdź:** w folderze `zakupy` jest 12 plików i folder `vendor`:

```
zakupy/
├── api.php                ← serwer
├── index.html             ← cała aplikacja
├── sw.js                  ← praca bez zasięgu i powiadomienia
├── manifest.webmanifest   ← instalacja na telefonie
├── icon-192.png, icon-512.png, icon-maskable-512.png
├── apple-touch-icon.png, badge-72.png      ← ikony
├── README.md, INSTALACJA.md, .gitignore
└── vendor/                ← czcionki (4 pliki .woff2 i licencja)
```

(Plik `.gitignore` może być niewidoczny w Windows – to nic nie szkodzi.)

---

## Krok 2. Sprawdź pakiety na NAS-ie

DSM → **Centrum pakietów** → zakładka **Zainstalowane**.

Muszą tam być (od Rodziny zwykle już są):

| Pakiet | Do czego |
|---|---|
| **Web Station** | serwer stron |
| **PHP 8.2** (albo inne PHP 8.x) | uruchamia `api.php` |
| **Tailscale** | adres https i dostęp spoza domu |
| **Hyper Backup** | kopie zapasowe (zalecane) |

Jeśli któregoś brakuje: zakładka **Wszystkie pakiety** → wyszukaj nazwę → **Zainstaluj**.

✅ **Sprawdź:** przy każdym z nich jest napis **Uruchomiono**.

---

## Krok 3. Ustawienia PHP

Zakupy mogą używać tego samego profilu PHP co Rodzina.

**a) Sprawdź, którego profilu używa Rodzina:**
**Web Station** → **Usługa WWW** → zaznacz **rodzina** → **Edytuj** → zapamiętaj nazwę w polu **Profil PHP** → **Anuluj**.

**b) Sprawdź rozszerzenia w tym profilu:**

1. **Web Station** → **Ustawienia języka skryptowego** → zakładka **PHP**.
2. Zaznacz profil z punktu a) → **Edytuj**.
3. Zakładka **Rozszerzenia** – muszą być zaznaczone:
    - `pdo_sqlite` – baza danych (bez tego aplikacja się nie uruchomi),
    - `openssl` – powiadomienia push,
    - `curl` – skanowanie kartek (jeśli nie ma go na liście, trudno – aplikacja poradzi sobie bez niego).
4. Zakładka **Core** (albo **Ustawienia podstawowe**): `post_max_size` co najmniej `16M` (od Rodziny jest `30M` – zostaw).
5. **Zapisz**.

✅ **Sprawdź:** po zapisaniu profil jest na liście bez błędów. Jeśli coś zmieniałeś, Web Station może przez chwilę restartować PHP – odczekaj 10 sekund.

---

## Krok 4. Wgraj pliki na NAS

**a) Utwórz folder:**

1. DSM → **File Station** → po lewej folder współdzielony **web**.
2. **Utwórz** → **Utwórz folder** → nazwa: `zakupy` (małymi literami) → **OK**.

**b) Wgraj pliki:**

1. Wejdź do nowego folderu **web/zakupy** (dwuklik).
2. Na komputerze otwórz rozpakowany folder `zakupy`, zaznacz **całą zawartość** (Ctrl+A) i **przeciągnij** do okna File Station.
    Przeciąganie wgrywa też podfolder `vendor`. (Przycisk **Prześlij** wgrywa tylko pliki, bez folderów.)
3. Jeśli DSM zapyta o nadpisanie – **Zastąp**.

✅ **Sprawdź:** w **web/zakupy** widać `api.php`, `index.html`, `sw.js`, `manifest.webmanifest`, ikony i folder `vendor`. W `vendor` jest 5 plików.

**c) Uprawnienia (ważne – bez tego aplikacja nie zapisze listy):**

1. Wróć do folderu **web**, kliknij **zakupy** prawym przyciskiem → **Właściwości** → zakładka **Uprawnienia**.
2. **Utwórz**:
    - **Użytkownik lub grupa:** wybierz grupę **http** (z listy, nie wpisuj ręcznie),
    - **Typ:** Zezwalaj,
    - **Uprawnienia:** zaznacz **Odczyt** i **Zapis** (wszystkie pola w obu kolumnach),
    - **Zastosuj do:** Ten folder, podfoldery i pliki,
    - **Gotowe**.
3. Na dole okna zaznacz **„Zastosuj do tego folderu, podfolderów i plików”** → **Zapisz**.

✅ **Sprawdź:** na liście uprawnień folderu `zakupy` jest grupa **http** z odczytem i zapisem.

---

## Krok 5. Usługa WWW na porcie 8092

**a) Usługa:**

1. **Web Station** → **Usługa WWW** → **Utwórz** → **Natywna witryna języka skryptowego** → **Dalej**.
2. Wypełnij:
    - **Nazwa:** `zakupy`,
    - **Katalog dokumentów:** **Przeglądaj** → `web` → `zakupy` → **Wybierz**,
    - **Serwer zaplecza HTTP:** **Nginx** (nie Apache – z Apache przez Tailscale bywa błąd 502),
    - **Profil PHP:** ten z kroku 3.
3. **Dalej** → **Utwórz**.

**b) Portal (port):**

Jeśli DSM od razu zapyta o utworzenie portalu – zgódź się i ustaw jak niżej. Jeśli nie:

1. **Web Station** → **Portal usług WWW** → **Utwórz** → **Portal usługi WWW**.
2. Wypełnij:
    - **Usługa:** zakupy,
    - **Typ portalu:** **Oparty na porcie**,
    - **HTTP:** `8092`,
    - **HTTPS:** zostaw puste (https da Tailscale).
3. **Utwórz**.

**c) Test w domu (na komputerze):**

Adres IP NAS-a znajdziesz w DSM → **Panel sterowania** → **Sieć** → **Interfejs sieciowy** (np. `192.168.1.20`).

Wpisz w przeglądarce: `http://ADRES-IP-NAS:8092/api.php?a=me`

✅ **Sprawdź:** widać tekst podobny do:

```
{"ok":true,"app":"zakupy","setup":true,"me":null,"names":[]}
```

Teraz w **File Station** odśwież folder **web/zakupy**.

✅ **Sprawdź:** pojawiły się plik **`config.local.php`** i folder **`data-…`** (z długą losową nazwą). To znaczy, że uprawnienia z kroku 4c działają.

Jeśli zamiast tego widać komunikat po polsku (np. o uprawnieniach albo SQLite) – on mówi, co poprawić. Zobacz też **Gdy coś nie działa**.

---

## Krok 6. Adres https przez Tailscale (port 8445)

Ikona w osobnym oknie, powiadomienia i praca bez zasięgu działają **tylko** pod adresem `https://`.

**a) Sprawdź ustawienia Tailscale (raz, od Rodziny zwykle zrobione):**
W przeglądarce: **login.tailscale.com** → **DNS** → włączone **MagicDNS** i **HTTPS Certificates**.

**b) Dopisz Zakupy do zadania startowego.** Linia do dopisania (skopiuj ją w całości):

```
/var/packages/Tailscale/target/bin/tailscale serve --bg --https=8445 http://127.0.0.1:8092
```

1. DSM → **Panel sterowania** → **Harmonogram zadań**.
2. Znajdź zadanie typu **Zadanie wyzwalane**, zdarzenie **Uruchomienie**, w którym są linie `tailscale serve …` (dla Odbiorów 8443 i Rodziny 8444).
3. Zaznacz je → **Edytuj** → zakładka **Ustawienia zadania** → w polu **Skrypt zdefiniowany przez użytkownika** wklej powyższą linię **jako nową linię na końcu** (nie zmieniaj istniejących).
4. **OK**.
5. Zaznacz zadanie → **Uruchom** → potwierdź.

Jeśli takiego zadania nie ma: **Utwórz** → **Zadanie wyzwalane** → **Skrypt zdefiniowany przez użytkownika** → zakładka **Ogólne**: nazwa `tailscale-https`, użytkownik **root**, zdarzenie **Uruchomienie** → zakładka **Ustawienia zadania**: wklej tę samą linię → **OK** → zaznacz → **Uruchom**.

**c) Znajdź nazwę NAS-a w Tailscale:**
**login.tailscale.com** → **Machines** → kliknij NAS → skopiuj pełną nazwę, np. `nas.tail1a2b3.ts.net`.

Adres aplikacji to:

```
https://nas.tail1a2b3.ts.net:8445/
```
(z Twoją nazwą zamiast `nas.tail1a2b3.ts.net`). Zapisz go sobie – wyślesz go też żonie.

✅ **Sprawdź:** na telefonie z włączonym Tailscale otwórz ten adres w Chrome. Pojawia się ekran **Lista zakupów** z zielonym koszykiem, a przy adresie jest kłódka. Pierwsze otwarcie może trwać do minuty (Tailscale pobiera certyfikat).

---

## Krok 7. Pierwsze uruchomienie (ustawienie hasła)

Na swoim telefonie, pod adresem z kroku 6:

1. Ekran pokaże „Pierwsze uruchomienie”.
2. **Nowe hasło listy** – wpisz dwa razy. Co najmniej 4 znaki, może być PIN (np. `2194`). To samo hasło wpisze żona.
3. **Kto używa tego telefonu?** – wpisz `Patryk`.
4. **Utwórz listę**.

✅ **Sprawdź:** widać pustą listę z działami, u góry „Na żywo — zmiany widzicie oboje od razu.”

Hasło zapamiętaj – będzie potrzebne przy każdym nowym telefonie. Każdy telefon pamięta logowanie ponad rok.

---

## Krok 8. Twój telefon (Samsung): instalacja i powiadomienia

**a) Zainstaluj aplikację:**

1. W Chrome, na liście zakupów, pojawi się karta **„Zainstaluj Zakupy…”** → **Zainstaluj** → **Zainstaluj**.
    Jeśli karty nie ma: menu **⋮** (prawy górny róg) → **Dodaj do ekranu głównego** → **Zainstaluj**.
2. Na ekranie głównym pojawi się zielona ikona **Zakupy**.
3. Zamknij Chrome i od teraz otwieraj **ikonę**.

✅ **Sprawdź:** aplikacja otwiera się w osobnym oknie, **bez paska adresu**. W ostatnich aplikacjach jest jako „Zakupy”, nie jako Chrome.

**b) Włącz powiadomienia:**

1. W aplikacji dotknij karty **„Włącz powiadomienia”** → **Włącz** → w okienku telefonu **Zezwól**.
    (Albo: zębatka w prawym górnym rogu → **Powiadomienia** → **Włącz powiadomienia**.)
2. Zębatka → **Wyślij próbne**.

✅ **Sprawdź:** w ciągu kilku sekund przychodzi powiadomienie **„🔔 Działa!”**.

**c) Bateria (żeby powiadomienia nie przychodziły z opóźnieniem):**
Ustawienia telefonu → **Bateria** (albo **Pielęgnacja urządzenia** → **Bateria**) → **Limity użycia w tle** → sprawdź listy **„Usypiane aplikacje”** i **„Głęboko usypiane aplikacje”**: nie może tam być **Zakupy** ani **Chrome**. Jeśli są – usuń je z listy.

---

## Krok 9. Telefon żony

**a) Tailscale – dostęp do NAS-a.**
Jeśli żona ma już Tailscale dla Rodziny, pomiń ten punkt.

1. Ty na komputerze: **login.tailscale.com** → **Machines** → przy NAS-ie **⋯** → **Share…** → wpisz e-mail żony → wyślij.
    (Żona widzi wtedy tylko NAS, nie Twoje inne urządzenia.)
2. Żona: instaluje **Tailscale** z Google Play → loguje się tym e-mailem (np. przez Google) → akceptuje zaproszenie.
3. Żona: Ustawienia → **Połączenia** → **Więcej ustawień połączeń** → **VPN** → koło zębate przy **Tailscale** → włącz **Zawsze włączona sieć VPN**. Dzięki temu nie trzeba pamiętać o włączaniu.

**b) Aplikacja:**

1. Wyślij żonie adres z kroku 6 (np. SMS-em albo na WhatsAppie).
2. Żona otwiera go w **Chrome** → wpisuje **hasło listy** → w polu „Kto używa tego telefonu?” wpisuje `Żona` (albo swoje imię) → **Wejdź**.
3. Dalej tak samo jak w kroku 8: **Zainstaluj** → otwiera z ikony → **Włącz powiadomienia** → **Wyślij próbne** → ustawienia baterii.

---

## Krok 10. Test we dwoje

| Co zrobić | Co powinno się stać |
|---|---|
| Ty dopisujesz „Mleko” | U żony „Mleko” pojawia się na liście po ok. sekundzie |
| Zamykasz aplikację u żony (wyjście na ekran główny), Ty dopisujesz „Chleb” | Po kilku sekundach żona dostaje powiadomienie **„Patryk dodał: Chleb”** |
| Dopisujesz szybko „Jajka”, „Masło”, „Ser” | Żona dostaje **jedno** powiadomienie z trzema pozycjami (uzupełnia się zamiast trzech osobnych) |
| Żona odhacza „Mleko” | U Ciebie „Mleko” jest przekreślone |
| Ty dopisujesz coś | **Ty** nie dostajesz powiadomienia (tylko żona) |
| Włączasz tryb samolotowy, odhaczasz coś, wyłączasz tryb samolotowy | Przez chwilę u góry czerwony napis „Brak połączenia z NAS-em… zmiany wyślą się same”, potem zmiana dochodzi do żony |

Jeśli wszystko się zgadza – gotowe. Skanowanie kartek (krok 11) jest dodatkiem.

---

## Krok 11. Skanowanie kartek (opcjonalnie)

Przycisk aparatu robi zdjęcie kartki, a Claude odczytuje z niej pozycje i działy. Potrzebny jest **klucz Claude API**. Klucz zostaje tylko na NAS-ie, telefony go nie znają.

**Koszt:** płaci się za użycie, ok. **kilku groszy za jedno zdjęcie**. Doładowanie 5 USD wystarczy na setki skanów.

**a) Załóż konto i klucz (na komputerze):**

1. Otwórz **console.anthropic.com** → załóż konto (e-mail albo Google). To osobne konto od claude.ai.
2. **Settings** → **Billing** → **Add credits** (albo „Buy credits”) → np. 5 USD → kartą.
3. Opcjonalnie: **Settings** → **Limits** → ustaw miesięczny limit wydatków (np. 5 USD), żeby mieć pewność, że nie wyjdzie więcej.
4. **API Keys** → **Create Key** → nazwa `zakupy-nas` → **Create** → **Copy**.
    Klucz zaczyna się od `sk-ant-` i jest pokazywany **tylko raz**. Jeśli go zgubisz, utwórz nowy.

**b) Wklej klucz w aplikacji:**

1. Najprościej z komputera: otwórz adres z kroku 6 w przeglądarce (z włączonym Tailscale) albo w domu `http://ADRES-IP-NAS:8092/` i zaloguj się tym samym hasłem i imieniem `Patryk` (komputer nie dostaje powiadomień, więc to nic nie zmienia).
2. Zębatka → **Skanowanie kartek** → wklej klucz → **Zapisz klucz**. Aplikacja sprawdzi go w Claude (kilka sekund).

✅ **Sprawdź:** w ustawieniach jest „Włączone (klucz …abcd)”, a na dolnym pasku obu telefonów pojawił się przycisk aparatu (czasem trzeba zamknąć i otworzyć aplikację).

**c) Użycie:** aparat → zrób zdjęcie kartki (blisko, przy dobrym świetle) → po kilkunastu sekundach lista do sprawdzenia → popraw, co trzeba → **Dodaj do listy**. Druga osoba dostanie jedno powiadomienie z całą kartką.

Wyłączenie: zębatka → **Usuń klucz** (albo usuń klucz w console.anthropic.com).

---

## Krok 12. Kopie zapasowe

**Hyper Backup** → otwórz zadanie, w którym jest już `web/rodzina` → **Edytuj** → **Folder** → zaznacz też **web/zakupy** → **Zastosuj**.

Aplikacja sama robi raz dziennie spójną kopię bazy w `web/zakupy/data-…/backup` (ostatnie 14 dni), więc w kopii Hyper Backup zawsze jest cała lista.

---

## Codzienne używanie – ściągawka

- **Dopisywanie:** wpisz na dole i dotknij zielonego **+**. Dział dobiera się sam (napis AUTO na kategorii). Inny dział: dotknij kategorii przed dodaniem.
- **Odhaczanie:** kółko po prawej. Odhaczone spadają na dół działu.
- **Zmiana działu:** strzałki ⇄ przy pozycji → wybierz dział. **Usunięcie:** ✕.
- **Karty / Lista:** przełącznik u góry. Lista ma numerację 1, 2, 3…
- **Po zakupach:** na dole **Wyczyść kupione** → **Tak, usuń**.
- **Wysłanie do sklepu / na WhatsApp:** ikona samolocika na dole → wybierz działy → **WhatsApp**, **Kopiuj tekst**, **PDF** albo **Obrazek** (otworzy menu udostępniania telefonu).
- **Rzecz już jest na liście:** aplikacja to powie i nie doda drugi raz. Jeśli była już kupiona, wróci na listę.

---

## Aktualizacja aplikacji (w przyszłości)

1. Dostaniesz nowy `zakupy.zip` (albo pobierzesz z GitHuba).
2. W **File Station** → **web/zakupy** przeciągnij nowe pliki i folder `vendor` → **Zastąp**.
3. Na telefonach zamknij aplikację i otwórz ją ponownie (czasem dwa razy – za pierwszym razem pobiera nową wersję).

**Nigdy nie usuwaj pliku `config.local.php` ani folderu `data-…`.** Tam jest Wasza lista, hasło i klucz Claude.

---

## Gdy coś nie działa

**Krok 5: zamiast tekstu `{"ok":true,"app":"zakupy"…}`:**

- **„Serwer nie może zapisywać w folderze aplikacji”** albo **„Nie udało się utworzyć folderu na dane”** → popraw uprawnienia z kroku 4c (grupa **http**, odczyt i zapis, „zastosuj do podfolderów”).
- **„PHP na NAS-ie nie ma włączonej obsługi SQLite”** → krok 3: zaznacz `pdo_sqlite` w profilu, którego używa usługa **zakupy**.
- **Strona się nie otwiera** → Web Station → **Portal usług WWW**: czy jest portal dla **zakupy** na porcie **8092**? Czy adres IP jest dobry?
- **Pobiera się plik `api.php` albo widać kod PHP** → usługa nie ma przypisanego profilu PHP (krok 5a – Edytuj usługę i wybierz profil).

**Krok 6: adres https się nie otwiera:**

- Czy Tailscale na telefonie jest włączony (kluczyk VPN na pasku)?
- Czy zadanie z kroku 6b zostało **uruchomione** po dopisaniu linii? Uruchom je jeszcze raz.
- Czy na końcu adresu jest **`:8445`** i na początku **`https://`**?
- **Błąd 502** → w usłudze zakupy (Web Station → Usługa WWW → Edytuj) ustaw serwer zaplecza na **Nginx**.
- Rodzina (port 8444) działa, a Zakupy nie → najczęściej literówka w dopisanej linii. Porównaj ją znak po znaku.

**Instalacja i powiadomienia:**

- **Nie ma karty „Zainstaluj” ani opcji w menu ⋮** → adres musi zaczynać się od `https://` (krok 6). Pod `http://ADRES-IP:8092` aplikacja działa, ale nie da się jej zainstalować ani włączyć powiadomień.
- **W ustawieniach: „Zablokowane w przeglądarce”** → przytrzymaj ikonę **Zakupy** → **ⓘ Informacje o aplikacji** → **Powiadomienia** → włącz. Potem zębatka → **Włącz powiadomienia**.
- **„Serwer powiadomień odrzucił wiadomość”** → zębatka → **Wyłącz**, potem **Włącz powiadomienia**.
- **„PHP na NAS-ie nie ma rozszerzenia openssl”** → krok 3, zaznacz `openssl`.
- **Próbne przychodzi, a o nowych pozycjach nie** → czy na obu telefonach wpisane są **różne imiona**? Powiadomienia nie idą do telefonów z tym samym imieniem co osoba, która dodała. Imię zmienisz w zębatce → **Kto używa tego telefonu**.
- **Powiadomienia przychodzą z opóźnieniem** → ustawienia baterii z kroku 8c.

**Na co dzień:**

- **„Brak połączenia z NAS-em”** → Tailscale wyłączony albo brak internetu. Odhaczenia i dopisane rzeczy wyślą się same po połączeniu – nie trzeba nic robić.
- **Zmiany od drugiej osoby dochodzą co kilka sekund, a nie od razu** → coś po drodze wstrzymuje połączenie na żywo, więc aplikacja sama sprawdza listę co 4 sekundy. Działa, tylko trochę wolniej.
- **Inne aplikacje na NAS-ie zwalniają, gdy Zakupy są otwarte** → każdy telefon z otwartą aplikacją trzyma jedno połączenie PHP. W profilu PHP (krok 3) zwiększ liczbę procesów PHP-FPM o kilka, jeśli jest takie ustawienie.
- **Skanowanie: „Klucz Claude API jest nieprawidłowy”** → wklej klucz jeszcze raz albo utwórz nowy (krok 11).
- **Skanowanie: „wyczerpany limit”** → doładuj konto w console.anthropic.com (Billing) albo podnieś limit.
- **Zapomniane hasło listy** → zalogowany telefon może je zmienić: zębatka → **Zmień hasło listy**. Jeśli żaden telefon nie jest zalogowany, usuń w File Station plik `web/zakupy/data-…/zakupy.sqlite`: lista i hasło znikną, a przy następnym otwarciu ustawisz nowe hasło (krok 7).
