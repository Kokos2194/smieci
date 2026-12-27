# Przepisy – instalacja na NAS Synology krok po kroku

Po każdym kroku jest **✅ Sprawdź**. Jeśli wygląda tak samo, idź dalej. Jeśli nie, zajrzyj do części **Gdy coś nie działa** na końcu.

Instaluje się tak samo jak Zakupy i Rodzina, tylko z innym folderem i innym portem. Czas: około 30 minut. Nazwy menu w DSM mogą się trochę różnić.

- Dostęp jest w domu i z zewnątrz przez **Tailscale**. **Nie otwieraj portów na routerze.**
- Port w domu: **8096**. Port przez Tailscale (https): **8449**.

## Co będzie potrzebne

- Komputer w domu i konto administratora DSM.
- Plik `przepisy.zip` albo folder `przepisy` z GitHuba.
- Klucz Claude API do czytania zdjęć. Może być **ten sam co w Zakupach**. Bez klucza działa wpisywanie ręczne i większość linków.

---

## Krok 1. Rozpakuj paczkę

1. Kliknij `przepisy.zip` prawym przyciskiem → **Wyodrębnij wszystkie…** → **Wyodrębnij**.
2. Wejdź do folderu **`przepisy`**.

✅ **Sprawdź:** widać `api.php`, `index.html`, `app.js`, `ilosci.js`, `produkty.js`, `obrazki.js`, `tlo.svg`, `sw.js`, `manifest.webmanifest`, cztery ikony `.png` i folder `vendor`. Jeśli w środku jest drugi folder `przepisy`, wejdź do niego.

## Krok 2. Sprawdź pakiety

DSM → **Centrum pakietów** → **Zainstalowane**: **Web Station**, **PHP 8.2** (albo inne 8.x), **Tailscale**, **Hyper Backup**. Od Rodziny i Zakupów już są.

## Krok 3. Ustawienia PHP

1. DSM → **Web Station** → **Usługa WWW** → zaznacz **zakupy** (albo **rodzina**) → **Edytuj**. Zapamiętaj nazwę w polu **Profil PHP** → **Anuluj**.
2. **Web Station** → **Ustawienia języka skryptowego** → zakładka **PHP** → zaznacz ten profil → **Edytuj**.
3. Zakładka **Rozszerzenia** – zaznacz:
   - `pdo_sqlite` – baza przepisów (konieczne),
   - `openssl` – połączenia szyfrowane (konieczne),
   - `curl` – wczytywanie z linków (konieczne do linków),
   - `gd` – zmniejszanie zdjęć potraw ze stron (zalecane).
4. Zakładka **Core** (albo **Ustawienia podstawowe**): `post_max_size` co najmniej `16M`. Od Rodziny jest `30M` – zostaw.
5. **Zapisz** i odczekaj 10 sekund.

✅ **Sprawdź:** znasz nazwę profilu, a te cztery rozszerzenia są zaznaczone.

## Krok 4. Wgraj pliki

1. DSM → **File Station** → folder **web** → **Utwórz** → **Utwórz folder** → nazwa `przepisy` (małymi literami) → **OK**.
2. Wejdź do **web/przepisy**. Na komputerze zaznacz całą zawartość rozpakowanego folderu (Ctrl+A) i **przeciągnij** do okna File Station. Przeciąganie wgrywa też folder `vendor`.
3. Wróć do **web**, kliknij **przepisy** prawym przyciskiem → **Właściwości** → zakładka **Uprawnienia** → **Utwórz**:
   - **Użytkownik lub grupa:** grupa **http**,
   - **Typ:** Zezwalaj,
   - **Uprawnienia:** cały **Odczyt** i cały **Zapis**,
   - **Zastosuj do:** Ten folder, podfoldery i pliki → **Gotowe**.
4. Zaznacz **„Zastosuj do tego folderu, podfolderów i plików”** → **Zapisz**.

✅ **Sprawdź:** `api.php` leży bezpośrednio w `web/przepisy`, a na liście uprawnień jest grupa **http** z odczytem i zapisem.

## Krok 5. Usługa WWW na porcie 8096

1. **Web Station** → **Usługa WWW** → **Utwórz** → **Natywna witryna języka skryptowego** → **Dalej**:
   - **Nazwa:** `przepisy`,
   - **Katalog dokumentów:** `web/przepisy`,
   - **Serwer zaplecza HTTP:** **Nginx**,
   - **Profil PHP:** ten z kroku 3.
2. **Dalej** → **Utwórz**.
3. **Web Station** → **Portal usług WWW** → **Utwórz** → **Portal usługi WWW**:
   - **Usługa:** przepisy,
   - **Typ portalu:** **Oparty na porcie**,
   - **HTTP:** `8096`, **HTTPS:** puste → **Utwórz**.
4. Na komputerze otwórz `http://ADRES-IP-NAS:8096/api.php?a=me` (adres IP: DSM → **Panel sterowania** → **Sieć** → **Interfejs sieciowy**).

✅ **Sprawdź:** widać `{"ok":true,"app":"przepisy","setup":true,…}`, a w **web/przepisy** pojawiły się `config.local.php` i folder `data-…`.

## Krok 6. Adres https przez Tailscale

1. DSM → **Panel sterowania** → **Harmonogram zadań** → zadanie przy uruchomieniu, w którym są linie `tailscale serve …` → **Edytuj** → **Ustawienia zadania**.
2. Na końcu dopisz nową linię. Pozostałych nie zmieniaj:

```
/var/packages/Tailscale/target/bin/tailscale serve --bg --https=8449 http://127.0.0.1:8096
```

3. **OK** → zaznacz zadanie → **Uruchom**.
4. Adres aplikacji: otwórz na iPhonie Zakupy albo Rodzinę w Safari, skopiuj adres i zmień tylko liczbę na końcu na **8449**:

```
https://TA-SAMA-NAZWA.ts.net:8449/
```

✅ **Sprawdź:** z włączonym Tailscale adres otwiera się na telefonie i widać ekran **Przepisy**. Pierwsze otwarcie może potrwać do minuty.

Wyślij ten adres sobie i żonie (np. przez WhatsApp).

## Krok 7. Hasło i klucz Claude (Ty, najlepiej na komputerze)

1. Otwórz `http://ADRES-IP-NAS:8096/`. Ustaw **Nowe hasło** (co najmniej 4 znaki, wspólne dla Was obojga), **Powtórz hasło**, imię `Patryk` → **Utwórz książkę**.
2. Koło zębate u góry → **Odczyt zdjęć (Claude)** → wklej klucz `sk-ant-…` → **Zapisz klucz**.
   Jeśli nie masz go zapisanego: **console.anthropic.com** → **API Keys** → **Create Key** → nazwa `przepisy` → **Copy**. Klucz widać tylko raz.

✅ **Sprawdź:** w ustawieniach jest „Włączony, klucz …abcd”.

**Przepisy z wersji próbnej** (jeśli masz plik `przepisy-z-podgladu.json`): koło zębate → **Przepisy z wersji próbnej** → **Wczytaj przepisy z pliku** → wskaż plik. Nic nie kosztuje. Wczytanie drugi raz niczego nie zdubluje.

**Koszt:** szacunkowo 15–35 groszy za kartkę, z konta Claude API. Wpisywanie ręczne i większość linków są za darmo.

---

## Krok 8. Twój iPhone

1. Aplikacja **Tailscale**: połączona (**Connected**), z włączonym **VPN On Demand**. Masz to już od Zakupów.
2. Otwórz adres z kroku 6 w **Safari** (nie w Chrome).
3. **Udostępnij** (kwadrat ze strzałką w górę; w nowszym iOS najpierw **⋯**) → **Do ekranu początkowego**. Jeśli jest przełącznik **Otwórz jako aplikację internetową**, ma być włączony → **Dodaj**.
4. Otwórz ceglaną ikonę **Przepisy**, wpisz hasło i imię → **Wejdź**. iPhone pyta drugi raz, bo ikona ma osobną pamięć od Safari.

✅ **Sprawdź:** aplikacja otwiera się bez paska adresu Safari.

Tryb gotowania nie pozwala zgasnąć ekranowi. W aplikacji otwartej z ikony działa to od iOS 18.4. Jeśli w trybie gotowania widzisz „Ekran może zgasnąć”, zaktualizuj iPhone'a: **Ustawienia** → **Ogólne** → **Uaktualnienia**.

## Krok 9. Samsung żony

Potrzebny jest **Tailscale**, bo bez niego telefon nie połączy się z NAS-em. Jeśli żona ma go już od Rodziny albo Zakupów, przejdź do punktu 2.

1. **Tailscale:**
   1. Na Samsungu: **Sklep Play** → wyszukaj **Tailscale** → **Zainstaluj**.
   2. Otwórz Tailscale → **Get Started** → zaloguj się kontem Google żony (jej własne konto, nie Twoje) → zgódź się na połączenie VPN.
   3. Ty, na komputerze: **login.tailscale.com** → **Machines** → przy NAS-ie **⋯** → **Share** → wpisz e-mail żony → wyślij. Żona otwiera zaproszenie z maila na swoim telefonie → **Accept**. Widzi wtedy tylko NAS, nic więcej z Twojej sieci.
   4. Żeby działał sam: **Ustawienia** → **Połączenia** → **Więcej ustawień połączeń** → **VPN** → koło zębate przy **Tailscale** → włącz **Zawsze włączona sieć VPN**.
2. Otwórz adres z kroku 6 w **Chrome** → menu **⋮** → **Dodaj do ekranu głównego** (albo **Zainstaluj aplikację**) → **Zainstaluj**.
3. Otwórz ikonę **Przepisy** → wspólne hasło i imię żony → **Wejdź**.

✅ **Sprawdź:** żona widzi te same przepisy co Ty.

Dodatek na Samsungu: na stronie z przepisem w Chrome **⋮** → **Udostępnij** → **Przepisy**. Link sam wpisze się do aplikacji. Na iPhonie tego nie ma, tam wklej link ręcznie.

## Krok 10. Test

| Co zrobić | Co powinno się stać |
|---|---|
| **Dodaj** → **Ręcznie** → nazwa i 2 składniki → **Zapisz** | Przepis jest na liście, po chwili także na drugim telefonie |
| W przepisie **+** przy porcjach | Ilości się przeliczają, zmienione liczby są kolorowe |
| **Dodaj** → **Zdjęcie** → **Zrób zdjęcie** jednej kartki → **Odczytaj** | „Claude czyta przepis”, a zwykle przed upływem minuty przepis do sprawdzenia |
| Popraw miejsca z żółtym **?** → **Zapisz w przepisach** | Przepis przechodzi z „Do sprawdzenia” na listę |
| **Dodaj** → **Link** → wklej adres przepisu → **Wczytaj** | Przepis ze zdjęciem potrawy |
| **WWW** → **Ania gotuje** → wpisz „gofry” → **Szukaj** → **Dodaj** przy jednym z wyników | Po kilku sekundach przepis ze zdjęciem |
| Koło zębate → **Aplikacja Zakupy** → wpisz hasło do Zakupów → **Połącz** | „Połączona” |
| W przepisie dotknij koszyka przy składniku → **Lista zakupów** → **Wyślij do Zakupów** | Produkt jest w aplikacji Zakupy |
| Koło zębate → **Cookidoo (Thermomix)** → e-mail i hasło do Cookidoo → **Połącz z Cookidoo** | „Połączone” i Twój e-mail |
| Otwórz przepis → **Wyślij do Cookidoo** | Przepis jest w aplikacji Cookidoo w Utworzonych przepisach |
| **Lista zakupów** → **Pobierz z Cookidoo** | Produkty z listy w Cookidoo są w Przepisach |
| **WWW** → **Cookidoo** → wpisz „gofry” → **Szukaj** → **Na Thermomix** | Przepis jest w Cookidoo i na Thermomixie w **Moim tygodniu**, pod dzisiejszą datą |
| W przepisie strzałka u góry (**Wyślij przepis**) → **PDF** | Okno udostępniania: Wiadomości, WhatsApp, Drukuj albo Zachowaj w Plikach |
| Tryb samolotowy → otwórz aplikację | Przepisy dalej można czytać |

## Krok 11. Kopie zapasowe (ważne, to przepisy rodzinne)

DSM → **Hyper Backup** → zadanie, w którym jest `web/rodzina` → **Edytuj** → zakładka **Folder** → zaznacz też **web/przepisy** → **Zastosuj**.

W folderze `data-…` są przepisy i zdjęcia kartek (`photos`). Aplikacja robi też codziennie kopię samej bazy do `data-…/backup` (ostatnie 14 dni).

---

## Jak przepisać cały stos kartek

1. Połóż kartki pojedynczo, w dobrym świetle, bez cienia telefonu. Jedna kartka na zdjęcie, cała w kadrze. Zrób zdjęcia zwykłym aparatem.
2. W aplikacji **Dodaj** → **Zdjęcie** → **Z galerii** → zaznacz do 40 zdjęć.
3. **Każde zdjęcie to osobny przepis** → **Odczytaj**. Poczekaj, aż zdjęcia się wyślą. Potem możesz zamknąć aplikację, bo NAS czyta je dalej sam.
4. Przepisy pojawiają się w **Do sprawdzenia**. Przy każdym porównaj ilości ze zdjęciem.

Kartkę zapisaną z dwóch stron dodaj osobno: dwa zdjęcia i **Wszystkie zdjęcia to jeden przepis**.

## Thermomix (Cookidoo)

- **Wysłany przepis to kopia.** Późniejsze zmiany w Przepisach nie przechodzą same. Dotknij **Jest w Cookidoo** → **Zastąp w Cookidoo**.
- **Czas, temperaturę i obroty** dopisujesz w Cookidoo: otwórz przepis → edycja. „Zastąp” je skasuje, dlatego najpierw popraw przepis u nas, a dopiero potem dopisuj ustawienia.
- **Przepis z szukania w Cookidoo** trafia do Mojego tygodnia na dziś. Usunąć go albo przenieść na inny dzień możesz w Cookidoo.
- **Zdjęcia nie są wysyłane**, tylko tekst.
- **Liczba porcji:** gdy przepis jej nie podaje, w Cookidoo będzie 1 porcja, a np. „blacha 20 × 30 cm” trafi do wskazówek.
- **Lista zakupów:** kolejne pobranie dodaje tylko nowe produkty. W Cookidoo nic się nie zmienia, więc kupione odhaczasz tam osobno.

## Aktualizacja

Rozpakuj nową paczkę i przeciągnij pliki do **web/przepisy** → **Zastąp**. Na telefonie zamknij i otwórz aplikację. Nowa wersja wczyta się sama po chwili. Jej numer jest na samym dole Ustawień.

**Nigdy nie usuwaj `config.local.php` ani folderu `data-…`.** Tam są przepisy, zdjęcia, hasło i klucz.

---

## Gdy coś nie działa

- **„Serwer nie może zapisywać w folderze aplikacji”** → uprawnienia grupy **http** (krok 4, punkt 3).
- **„PHP na NAS-ie nie ma włączonej obsługi SQLite”** → rozszerzenie `pdo_sqlite` w profilu, którego używa usługa **przepisy** (krok 3).
- **Widać kod PHP albo pobiera się `api.php`** → usługa nie ma profilu PHP (krok 5).
- **Aplikacja pokazuje „To pokaz z przykładowymi przepisami”** → serwer nie znalazł `api.php`. Sprawdź, czy pliki nie leżą w `web/przepisy/przepisy`.
- **Adres https się nie otwiera** → czy Tailscale na telefonie jest połączony, czy zadanie z kroku 6 zostało uruchomione, czy na końcu adresu jest `:8449`.
- **Błąd 502** → w usłudze **przepisy** ustaw serwer zaplecza **Nginx**.
- **„Zdjęcie jest za duże dla ustawień PHP”** → `post_max_size` co najmniej `16M` (krok 3).
- **Odczyt stoi na „Claude czyta…”** dłużej niż 5 minut → otwórz aplikację i zostaw ją na chwilę na ekranie, wznowi odczyt sama.
- **„Na koncie Claude API skończyły się środki”** → **console.anthropic.com** → **Billing**. Zdjęcia nie przepadły: otwórz przepis → **Odczytaj ponownie**.
- **„Ta strona nie pozwala się wczytać”** → niektóre strony blokują takie programy. Zrób zrzut ekranu przepisu i dodaj go przez **Dodaj** → **Zdjęcie** → **Z galerii**.
- **„Zakupy nie odpowiadają”** → sprawdź, czy aplikacja Zakupy działa na tym samym NAS-ie na porcie **8092**.
- **„Zakupy wylogowały Przepisy”** → hasło do Zakupów się zmieniło. Połącz je ponownie w Ustawieniach.
- **„Cookidoo odmówiło (…, kod 403)”** → Cookidoo zablokowało połączenie. Odczekaj godzinę. Jeśli wraca, przyślij mi cały komunikat.
- **„Cookidoo wylogowało Przepisy”** → połącz je ponownie w Ustawieniach.
- **Usunięty przepis** → koło zębate → **Kosz** → **Przywróć** (przez 60 dni).
- **Zapomniane hasło** → jeśli nikt nie jest zalogowany, zapytaj mnie. Nie usuwaj bazy, bo znikną przepisy.
