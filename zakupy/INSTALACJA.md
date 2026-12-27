# Zakupy – instalacja na NAS Synology krok po kroku

Ta instrukcja prowadzi od paczki ZIP do działającej aplikacji z powiadomieniami na Twoim iPhonie i Samsungu żony. Po każdym kroku jest **✅ Sprawdź**: jeśli wygląda tak samo, idź dalej. Jeśli nie, zajrzyj do części **Gdy coś nie działa** na końcu.

Czas: około 30–40 minut (bez skanowania kartek). Nazwy menu w DSM mogą się trochę różnić od opisanych – jeśli coś wygląda inaczej, zrób zrzut ekranu i zapytaj.

---

## Jak to działa (w skrócie)

```
Telefon (ikona Zakupy: iPhone z Safari, Samsung z Chrome)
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
- Twój iPhone (iOS 16.4 lub nowszy) z aplikacją **Tailscale**.
- Telefon żony (Samsung) z przeglądarką **Chrome**. Tailscale zainstalujemy w kroku 9, jeśli go jeszcze nie ma.
- Gmail żony (do zaproszenia w Tailscale) – najlepiej ten, który jest na jej telefonie.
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

**c) Ułóż adres aplikacji z prawdziwej nazwy NAS-a:**

Każda sieć Tailscale ma własną, losową nazwę, więc adresu **nie da się przepisać z instrukcji**. Trzeba go odczytać u siebie:

1. Na komputerze wejdź na **login.tailscale.com** → zakładka **Machines**.
2. Kliknij swój NAS.
3. Znajdź pole z pełną nazwą kończącą się na **`.ts.net`** (zwykle opisane jako **Full domain** albo **MagicDNS**). Skopiuj ją.
    Wygląda mniej więcej tak: `ds220.tail4f7c9e.ts.net`. Twoja będzie inna.
4. Doklej `https://` na początku i `:8445/` na końcu:

```
https://TU-WKLEJ-NAZWĘ.ts.net:8445/
```

Jeśli Rodzina działa Ci na telefonie, to jej adres różni się tylko końcówką: Rodzina ma `:8444`, a Zakupy `:8445`. Wystarczy skopiować adres Rodziny i zmienić 4 na 5.

Gotowy adres wyślij sobie na iPhone'a (np. przez iMessage, WhatsApp albo Notatki), żeby nie przepisywać go ręcznie. Wyślesz go też żonie.

✅ **Sprawdź:** na telefonie z włączonym Tailscale otwórz ten adres w Safari. Pojawia się ekran **Lista zakupów** z rysunkiem torby z zakupami, a przy adresie jest kłódka. Pierwsze otwarcie może trwać do minuty (Tailscale pobiera certyfikat).

---

## Krok 7. Pierwsze uruchomienie (ustawienie hasła)

Na swoim iPhonie, w Safari, pod adresem z kroku 6:

1. Ekran pokaże „Pierwsze uruchomienie”.
2. **Nowe hasło listy** – wpisz dwa razy. Co najmniej 4 znaki, może być PIN (np. `2194`). To samo hasło wpisze żona.
3. **Kto używa tego telefonu?** – dotknij **On**.
4. **Utwórz listę**.

✅ **Sprawdź:** widać pustą listę z działami, a przy dacie u góry jest **zielona kropka** (na żywo).

Hasło zapamiętaj – będzie potrzebne przy każdym nowym telefonie. Każdy telefon pamięta logowanie ponad rok.

---

## Krok 8. Twój telefon (iPhone): instalacja i powiadomienia

Na iPhonie aplikację instaluje się przez **Safari**. Powiadomienia działają **tylko** wtedy, gdy Zakupy otwierasz z ikony na ekranie początkowym, a nie w samym Safari.

**a) Sprawdź wersję iOS:**
**Ustawienia** → **Ogólne** → **Informacje** → **Wersja iOS**. Musi być **16.4 lub nowsza**. Jeśli jest starsza: **Ustawienia** → **Ogólne** → **Uaktualnienia** i zaktualizuj.

**b) Tailscale ma się łączyć sam:**

1. Otwórz aplikację **Tailscale** (masz ją już od Rodziny) i sprawdź, że jest **połączona** (Connected).
2. W Tailscale wejdź w **ustawienia** (ikona konta albo zębatki) → włącz **VPN On Demand**.
    Dzięki temu iPhone sam włączy Tailscale, gdy otworzysz Zakupy. Nie trzeba o tym pamiętać.

**c) Dodaj Zakupy do ekranu początkowego:**

1. Otwórz **Safari** (nie Chrome – na iPhonie tylko Safari tak dobrze instaluje aplikacje) i wpisz adres z kroku 6.
2. Dotknij **Udostępnij**: kwadrat ze strzałką w górę, na dole ekranu (w nowszym iOS czasem najpierw **⋯**, potem **Udostępnij**).
3. Przewiń listę w dół → **Do ekranu początkowego** (albo **Dodaj do ekranu początkowego**).
4. Jeśli jest przełącznik **Otwórz jako aplikację internetową** – ma być **włączony**.
5. Nazwa: `Zakupy` → **Dodaj** (prawy górny róg).
6. Zamknij Safari i od teraz otwieraj zieloną ikonę **Zakupy**.

✅ **Sprawdź:** aplikacja otwiera się na cały ekran, **bez paska adresu Safari**.

Jeśli po otwarciu z ikony znów prosi o hasło – to normalne na iPhonie (ikona ma osobną pamięć od Safari). Wpisz hasło listy, dotknij **On** → **Wejdź**.

Dopóki otwierasz Zakupy w samym Safari, u góry listy jest karta z przypomnieniem, jak dodać ikonę. W aplikacji otwartej z ikony już jej nie ma.

**d) Włącz powiadomienia (w aplikacji otwartej z ikony):**

1. Dotknij karty **„Włącz powiadomienia”** → **Włącz** → w okienku iPhone'a **Zezwól**.
    (Albo: zębatka na dole, w prawym rogu nad działami → **Powiadomienia** → **Włącz powiadomienia**.)
2. Zębatka → **Wyślij próbne**.

✅ **Sprawdź:** w ciągu kilku sekund przychodzi powiadomienie **„🔔 Działa!”**.

Jeśli nie przyszło:

- **Ustawienia** iPhone'a → **Powiadomienia** → na liście znajdź **Zakupy** → włączone **Zezwalaj na powiadomienia**.
- Wyłącz na chwilę **Skupienie** (Nie przeszkadzać) – ono wycisza powiadomienia.

---

## Krok 9. Telefon żony (Samsung)

Ten krok jest najdłuższy, bo żona musi dostać dostęp do NAS-a przez Tailscale. Zrób go razem z nią. Potrzebny będzie jej telefon i Twój komputer.

### 9a. Czy żona już ma dostęp do NAS-a?

Jeśli żona używa już Rodziny poza domem, to dostęp już ma. Sprawdź to:

1. Na telefonie żony **wyłącz Wi-Fi** (żeby telefon nie był w sieci domowej).
2. Otwórz w **Chrome** adres Zakupów z kroku 6.

Wynik:

- **Otwiera się ekran „Lista zakupów”** → dostęp jest. Przejdź od razu do **9e**.
- **„Nie można otworzyć strony” / „Nie można uzyskać dostępu”** → zrób 9b–9d.

Na koniec **włącz Wi-Fi z powrotem**.

### 9b. Żona zakłada konto Tailscale (na swoim telefonie)

Konto jest darmowe. Najprościej przez jej konto Google, które już jest na Samsungu.

1. Telefon żony → **Sklep Play** → wyszukaj **Tailscale** → **Zainstaluj** → **Otwórz**.
2. Dotknij **Get Started** (albo **Log in**).
3. Wybierz **Sign in with Google** → wybierz **jej** konto Gmail (zapisz sobie ten adres – przyda się w 9c).
4. Jeśli Tailscale zapyta o nazwę sieci albo o zgodę na warunki – potwierdzaj (**Continue** / **Accept**).
5. Wróć do aplikacji Tailscale. Dotknij **Connect** (Połącz).
6. Android pokaże okienko **„Prośba o połączenie: Tailscale chce skonfigurować połączenie VPN…”** → **OK**.
7. Jeśli zapyta o powiadomienia – **Zezwól**.

✅ **Sprawdź:** w aplikacji Tailscale jest napis **Connected**, a na górnym pasku telefonu mały **kluczyk** (ikona VPN).

Tailscale **nie** przepuszcza przez siebie całego internetu żony. Łączy tylko z NAS-em, więc YouTube, WhatsApp i reszta działają jak dotąd.

### 9c. Ty udostępniasz żonie NAS (na komputerze)

1. Na komputerze wejdź na **login.tailscale.com** i zaloguj się **swoim** kontem.
2. Zakładka **Machines** (Urządzenia).
3. W wierszu z NAS-em kliknij **⋯** (trzy kropki po prawej) → **Share…**.
4. Wybierz zaproszenie przez e-mail (**Invite via email** lub podobnie), wpisz **Gmail żony z 9b** → **Share** (wyślij).

Żona zobaczy wtedy **tylko NAS** – nie Twój telefon ani komputer. Dostęp możesz w każdej chwili cofnąć w tym samym miejscu (**⋯** → **Share…** → usuń jej adres).

Jeśli nie widzisz opcji **Share…**: zamiast tego zaproś żonę do swojej sieci: zakładka **Users** → **Invite users** → jej Gmail → **Send invite**. Darmowy plan to wystarcza. Wtedy w 9d żona akceptuje zaproszenie do Twojej sieci. Działa tak samo, tylko żona widzi wszystkie Twoje urządzenia z Tailscale.

### 9d. Żona przyjmuje zaproszenie (na swoim telefonie)

1. Telefon żony → aplikacja **Gmail** → wiadomość od **Tailscale** (sprawdź też folder **Spam** i zakładkę **Oferty**).
2. Dotknij przycisku w wiadomości (np. **Accept invite**). Otworzy się przeglądarka.
3. Jeśli poprosi o logowanie – **Sign in with Google** → **to samo konto Gmail co w 9b**.
4. Dotknij **Accept** (Akceptuj).
5. Otwórz aplikację **Tailscale**. Na liście urządzeń powinien pojawić się Twój NAS (przy udostępnieniu z dopiskiem, że to Twoje urządzenie). Jeśli go nie ma – rozłącz i połącz Tailscale jeszcze raz (przełącznik u góry).

✅ **Sprawdź:** powtórz test z 9a (Wi-Fi wyłączone → adres Zakupów w Chrome). Teraz otwiera się ekran **„Lista zakupów”** z kłódką przy adresie. Pierwsze otwarcie może trwać kilkanaście sekund. Potem **włącz Wi-Fi z powrotem**.

### 9e. Tailscale ma działać zawsze (żeby żona nie musiała o nim pamiętać)

1. Telefon żony → **Ustawienia** → **Połączenia** → **Więcej ustawień połączeń** → **VPN**.
2. Przy **Tailscale** dotknij **⚙** (zębatka).
3. Włącz **Zawsze włączona sieć VPN**.
4. **Nie** włączaj **Blokuj połączenia bez VPN** – inaczej, gdy Tailscale się zatnie, telefon straci cały internet.

Do tego, żeby Samsung nie usypiał Tailscale:
**Ustawienia** → **Bateria** (albo **Pielęgnacja urządzenia** → **Bateria**) → **Limity użycia w tle** → **Nigdy nieusypiane aplikacje** → **+** → zaznacz **Tailscale** → **Dodaj**.

✅ **Sprawdź:** uruchom telefon ponownie. Po włączeniu kluczyk VPN pojawia się sam na górnym pasku.

Powiadomienia z Zakupów przychodzą także wtedy, gdy Tailscale akurat nie działa, bo NAS wysyła je przez serwery Google. Tailscale jest potrzebny do otwarcia listy i do dopisywania.

### 9f. Aplikacja Zakupy na telefonie żony

1. Wyślij żonie adres z kroku 6, np. SMS-em albo na WhatsAppie. Niech dotknie go na telefonie. Jeśli otworzy się w innej przeglądarce, skopiuj adres i wklej w **Chrome**.
2. Ekran **„Lista zakupów”** → wpisz **hasło listy** (to z kroku 7).
3. **Kto używa tego telefonu?** → dotknij **Ona**. Na Twoich urządzeniach jest **On**, więc powiadomienia o tym, co dopiszesz, dojdą do niej, a o tym, co ona dopisze, do Ciebie.
4. **Wejdź**.

**Instalacja:**

1. U góry listy pojawi się karta **„Zainstaluj Zakupy…”** → **Zainstaluj** → w okienku znowu **Zainstaluj**.
    Jeśli karty nie ma: menu **⋮** (prawy górny róg Chrome) → **Dodaj do ekranu głównego** → **Zainstaluj**.
2. Na ekranie głównym pojawi się zielona ikona **Zakupy**. Jeśli jej nie widać – przesuń do ostatniej strony ekranu albo poszukaj w szufladzie aplikacji i przeciągnij na ekran główny.
3. Zamknij Chrome, otwórz **ikonę Zakupy**.

✅ **Sprawdź:** aplikacja otwiera się w osobnym oknie, **bez paska adresu**. W ostatnio używanych aplikacjach widać „Zakupy”, a nie Chrome.

**Powiadomienia:**

1. W aplikacji dotknij karty **„Włącz powiadomienia”** → **Włącz** → w okienku telefonu **Zezwól**.
    (Albo: zębatka na dole, w prawym rogu nad działami → **Powiadomienia** → **Włącz powiadomienia**.)
2. Zębatka → **Wyślij próbne**.

✅ **Sprawdź:** w ciągu kilku sekund przychodzi powiadomienie **„🔔 Działa!”**.

**Bateria** (żeby powiadomienia nie przychodziły z opóźnieniem):
**Ustawienia** → **Bateria** → **Limity użycia w tle** → sprawdź listy **„Usypiane aplikacje”** i **„Głęboko usypiane aplikacje”**: nie może tam być **Zakupy** ani **Chrome**. Jeśli są – przytrzymaj i usuń. Najlepiej dodaj **Zakupy** i **Chrome** do **„Nigdy nieusypiane aplikacje”**, tak jak Tailscale w 9e.

---

### 9g. Telefony dzieci (Kacper i Hania)

Wgranie nowej wersji nic nie zmienia na telefonach dzieci, trzeba je podłączyć tak samo jak telefon żony:

1. **Tailscale.** Jeśli na telefonie dziecka działa już Rodzina, dostęp jest – przejdź do punktu 2. Jeśli nie, zrób kroki 9b–9e z kontem dziecka (każde dziecko ma swoje konto Tailscale i swoje zaproszenie **Share…**).
2. **Zakupy.** Otwórz adres z kroku 6: na Samsungu w **Chrome** (jak w 9f), na iPhonie w **Safari** (jak w kroku 8). Wpisz hasło listy i dotknij **Kacper** albo **Hania** → **Wejdź**.
3. Dodaj ikonę do ekranu głównego, otwórz z niej aplikację i włącz powiadomienia.

Dzieci mają na liście te same możliwości co Wy: dopisują, odhaczają i usuwają, a w zębatce mogą też zmienić hasło listy. Jeśli dziecko nie ma dostawać powiadomień, nie włączaj ich na jego telefonie.

---

## Krok 10. Test we dwoje

| Co zrobić | Co powinno się stać |
|---|---|
| Ty dopisujesz „Mleko” | U żony „Mleko” pojawia się na liście po ok. sekundzie |
| Zamykasz aplikację u żony (wyjście na ekran główny), Ty dopisujesz „Chleb” | Po kilku sekundach żona dostaje powiadomienie **„On dodał: Chleb”** |
| Dopisujesz szybko „Jajka”, „Masło”, „Ser” | Żona dostaje **jedno** powiadomienie z trzema pozycjami (uzupełnia się zamiast trzech osobnych) |
| Żona odhacza „Mleko” | U Ciebie „Mleko” jest przekreślone |
| Ty dopisujesz coś | **Ty** nie dostajesz powiadomienia (tylko żona) |
| Włączasz tryb samolotowy, odhaczasz coś, wyłączasz tryb samolotowy | Przez chwilę kropka przy dacie jest czerwona, a nad paskiem na dole jest napis „Brak połączenia z NAS-em… zmiany wyślą się same”, potem zmiana dochodzi do żony |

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

1. Najprościej z komputera: otwórz adres z kroku 6 w przeglądarce (z włączonym Tailscale) albo w domu `http://ADRES-IP-NAS:8092/` i zaloguj się tym samym hasłem, wybierając **On**. Na komputerze żony wybierz **Ona**.
2. Zębatka → **Skanowanie kartek** → wklej klucz → **Zapisz klucz**. Aplikacja sprawdzi go w Claude (kilka sekund).

✅ **Sprawdź:** w ustawieniach jest „Włączone (klucz …abcd)”, a na dolnym pasku wszystkich telefonów pojawił się przycisk aparatu (czasem trzeba zamknąć i otworzyć aplikację).

**c) Użycie:** aparat → zrób zdjęcie kartki (blisko, przy dobrym świetle) → po kilkunastu sekundach lista do sprawdzenia → popraw, co trzeba → **Dodaj do listy**. Druga osoba dostanie jedno powiadomienie z całą kartką.

Wyłączenie: zębatka → **Usuń klucz** (albo usuń klucz w console.anthropic.com).

---

## Krok 12. Kopie zapasowe

**Hyper Backup** → otwórz zadanie, w którym jest już `web/rodzina` → **Edytuj** → **Folder** → zaznacz też **web/zakupy** → **Zastosuj**.

Aplikacja sama robi raz dziennie spójną kopię bazy w `web/zakupy/data-…/backup` (ostatnie 14 dni), więc w kopii Hyper Backup zawsze jest cała lista.

---

## Codzienne używanie – ściągawka

- **Dopisywanie:** wpisz na dole i dotknij czarnego **+**. Dział dobiera się sam (napis AUTO na kategorii). Inny dział: dotknij kategorii przed dodaniem.
- **Odhaczanie:** kółko po prawej. Odhaczone spadają na dół działu.
- **Zmiana działu:** strzałki ⇄ przy pozycji → wybierz dział. **Usunięcie:** ✕.
- **Karty / Lista / Osoby:** trzy małe ikonki na dole, nad działami. Lista ma numerację 1, 2, 3…, a Osoby grupują listę według tego, kto kupuje.
- **Kropka przy dacie:** zielona – na żywo, czerwona – brak połączenia z NAS-em.
- **Kto kupuje:** przy każdym produkcie z lewej są zawsze cztery małe ikonki: u góry **On** i **Ona**, pod nimi **Kacper** i **Hania**. Dotknij jednej, żeby wybrać osobę; dotknięcie innej zmienia osobę, a ponowne dotknięcie tej samej odznacza.
- **Rzeczy jednej osoby:** dotknij jej ikonki na dole (pod ikonką widać, ile ma do kupienia). Widać wtedy tylko rzeczy tej osoby, a to, co dopiszesz, od razu jest dla niej. **Wszystko** pokazuje całą listę.
- **Dla kogo jest nowa pozycja:** przycisk z ikonką osoby obok pola na dole. Po dotknięciu w miejscu działów pokazują się osoby – wybierz jedną, a działy wrócą.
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

- **„Safari nie może otworzyć tej strony; nie można znaleźć serwera”** (albo w Chrome „Nie można znaleźć adresu IP serwera”):
    1. Czy w adresie jest **prawdziwa** nazwa NAS-a z login.tailscale.com, a nie przykład z instrukcji (krok 6c)?
    2. Czy Tailscale na telefonie jest **Connected**?
    3. W ustawieniach aplikacji Tailscale na telefonie musi być włączone **Use Tailscale DNS**.
- Czy Tailscale na telefonie jest włączony (kluczyk VPN na pasku)?
- Czy zadanie z kroku 6b zostało **uruchomione** po dopisaniu linii? Uruchom je jeszcze raz.
- Czy na końcu adresu jest **`:8445`** i na początku **`https://`**?
- **Błąd 502** → w usłudze zakupy (Web Station → Usługa WWW → Edytuj) ustaw serwer zaplecza na **Nginx**.
- Rodzina (port 8444) działa, a Zakupy nie → najczęściej literówka w dopisanej linii. Porównaj ją znak po znaku.

**Instalacja i powiadomienia:**

- **Nie ma karty „Zainstaluj” ani opcji w menu ⋮** → adres musi zaczynać się od `https://` (krok 6). Pod `http://ADRES-IP:8092` aplikacja działa, ale nie da się jej zainstalować ani włączyć powiadomień.
- **W ustawieniach: „Zablokowane w przeglądarce”** → Samsung: przytrzymaj ikonę **Zakupy** → **ⓘ Informacje o aplikacji** → **Powiadomienia** → włącz. iPhone: **Ustawienia** → **Powiadomienia** → **Zakupy** → **Zezwalaj na powiadomienia**. Potem w aplikacji zębatka → **Włącz powiadomienia**.
- **iPhone: w zębatce nie ma przycisku „Włącz powiadomienia”, tylko podpowiedź o ekranie początkowym** → Zakupy są otwarte w Safari, a nie z ikony. Zrób krok 8c i otwórz aplikację z ikony. Sprawdź też wersję iOS (krok 8a).
- **iPhone: ikona otwiera Safari z paskiem adresu** → usuń ikonę i dodaj ją jeszcze raz z Safari (krok 8c), z włączonym **Otwórz jako aplikację internetową**.
- **„Serwer powiadomień odrzucił wiadomość”** → zębatka → **Wyłącz**, potem **Włącz powiadomienia**.
- **„PHP na NAS-ie nie ma rozszerzenia openssl”** → krok 3, zaznacz `openssl`.
- **Próbne przychodzi, a o nowych pozycjach nie** → czy na każdym urządzeniu jest wybrana właściwa osoba (Twoje – **On**, żony – **Ona**, dzieci – **Kacper**, **Hania**)? Powiadomienia nie idą do urządzeń tej samej osoby, która dodała. Zmienisz to w zębatce → **Kto używa tego telefonu**.
- **Powiadomienia przychodzą z opóźnieniem** (Samsung) → ustawienia baterii z kroku 9f.

**Tailscale u żony (krok 9):**

- **Nie przyszedł e-mail z zaproszeniem** → sprawdź **Spam** i **Oferty**. Upewnij się, że w 9c wpisałeś dokładnie ten Gmail, którym żona zalogowała się w Tailscale. Możesz wysłać udostępnienie jeszcze raz.
- **Zaproszenie przyjęte, ale adres się nie otwiera** → w aplikacji Tailscale u żony: czy jest **Connected**? Czy na liście widać NAS? Rozłącz i połącz ponownie. Sprawdź, czy wpisany adres jest pełny: `https://…ts.net:8445/`.
- **Czasem działa, czasem nie** → adres `https://…ts.net:8445` zawsze wymaga włączonego Tailscale, także w domu. Sprawdź kluczyk VPN na górnym pasku i ustawienia z kroku 9e.
- **Po włączeniu Tailscale żonie nie działa internet** → w 9e została włączona opcja **Blokuj połączenia bez VPN**. Wyłącz ją. W aplikacji Tailscale sprawdź też, czy nie jest wybrany **Exit node** – ma być **None**.

**Na co dzień:**

- **„Brak połączenia z NAS-em”** → Tailscale wyłączony albo brak internetu. Odhaczenia i dopisane rzeczy wyślą się same po połączeniu – nie trzeba nic robić.
- **Zmiany od drugiej osoby dochodzą co kilka sekund, a nie od razu** → coś po drodze wstrzymuje połączenie na żywo, więc aplikacja sama sprawdza listę co 4 sekundy. Działa, tylko trochę wolniej.
- **Inne aplikacje na NAS-ie zwalniają, gdy Zakupy są otwarte** → każdy telefon z otwartą aplikacją trzyma jedno połączenie PHP. W profilu PHP (krok 3) zwiększ liczbę procesów PHP-FPM o kilka, jeśli jest takie ustawienie.
- **Skanowanie: „Klucz Claude API jest nieprawidłowy”** → wklej klucz jeszcze raz albo utwórz nowy (krok 11).
- **Skanowanie: „wyczerpany limit”** → doładuj konto w console.anthropic.com (Billing) albo podnieś limit.
- **Zapomniane hasło listy** → zalogowany telefon może je zmienić: zębatka → **Zmień hasło listy**. Jeśli żaden telefon nie jest zalogowany, usuń w File Station plik `web/zakupy/data-…/zakupy.sqlite`: lista i hasło znikną, a przy następnym otwarciu ustawisz nowe hasło (krok 7).
