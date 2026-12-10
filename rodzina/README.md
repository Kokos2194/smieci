# Rodzina

Rodzinna aplikacja na telefon i komputer: sprawy do załatwienia, wspólny kalendarz, plany zajęć dzieci, przypomnienia i powiadomienia push. Dane leżą na Waszym NAS-ie Synology. Instalacja: [`INSTALACJA.md`](INSTALACJA.md).

Pod adresem GitHub Pages (https://kokos2194.github.io/smieci/rodzina/) działa **pokaz** z przykładową rodziną. Dane pokazu żyją tylko w przeglądarce i znikają po odświeżeniu. Po dotknięciu swojego kółka w lewym dolnym rogu (ustawienia) można przełączyć się na inną osobę i zobaczyć aplikację jej oczami.

## Co robi

Na dole jest pasek do obsługi jednym kciukiem: z lewej Twoje kółko z ustawieniami, w środku przełącznik **Sprawy / Kalendarz** (z liczbą nowych spraw), potem ikonka **planów zajęć** dzieci i **+** (nowa sprawa albo nowy wpis w kalendarzu). Kolory oznaczają tylko osoby: każda osoba ma swój kolor i inicjał, więc od razu widać, kogo dotyczy sprawa albo wpis.

Ekran główny mieści się na jednym ekranie telefonu i ma trzy pola:
- **Ty masz do załatwienia:** Twoje otwarte sprawy, najpilniejsze na górze (termin, potem nowe). Kółko z lewej odhacza sprawę jako załatwioną, a niebieska kropka oznacza sprawę jeszcze nieprzeczytaną.
- **Dziś w kalendarzu:** dzisiejsze wpisy z godziną i osobą.
- **Reszta rodziny:** stałe pole z każdą osobą, liczbą jej spraw i najpilniejszą z nich. Dotknięcie osoby otwiera jej sprawy: co ma do załatwienia, o co prosi Ciebie (albo, na Twojej stronie, co zleciłeś innym) i zwinięte załatwione. Jest tam też przycisk „Zleć Joli”/„Zleć Kacprowi”.

Dwa górne pola przewijają się, gdy wpisów jest więcej. Lupa u góry szuka w sprawach i notatkach.

Na komputerze (okno szersze niż ok. 1000 px) ekran główny ma trzy kolumny:
- **Twoje sprawy:** do załatwienia oraz to, co zleciłeś innym.
- **Kalendarz:** najbliższe dwa tygodnie dzień po dniu i plany zajęć.
- **Reszta rodziny:** każda osoba z listą swoich spraw, które można od razu odhaczyć.

Strona osoby ma na komputerze dwie kolumny: po lewej sprawy do załatwienia, po prawej zlecone sprawy i ostatnio załatwione.

- **Sprawy:** „Mamo, umów mnie do dentysty”, „Kończą się szczepienia Prota”.
  - Adresatem może być jedna osoba, kilka osób albo grupa: **Rodzice**, **Dzieci**, **Wszyscy**. Można też zapisać sprawę „dla siebie”.
  - Pod sprawą jest wątek notatek ze zdjęciami, plikami i skanami.
  - Status to *Nowa → W toku → Załatwione* (z konfetti). Gdy adresat odpisze, sprawa sama przechodzi na „W toku”.
  - Sprawę widzi nadawca i adresaci, a całą rodzinę tylko wtedy, gdy ktoś zaznaczy „Widoczna dla całej rodziny”.
  - Ikonka **łańcuszka** u góry sprawy kopiuje link do sprawy, który można wkleić w maila albo SMS.
- **Przypomnienia:** każdy ustawia je sobie i, jeśli chce, także innym osobom. Mają szybkie terminy: za godzinę, jutro 9:00, dzień przed wizytą i inne. Przycisk **Szturchnij** wysyła powiadomienie jeszcze raz.
- **Kalendarz:** widok miesiąca w prostokątach. Każdy wpis zaczyna się kółkiem z inicjałem osoby (K, H, JP…), a wyjazd jest paskiem w jej kolorze przez kilka dni. Wpisy całej rodziny są szare, polskie święta na czerwono. Filtr osób pokazuje tylko wpisy danej osoby i całej rodziny. Pod miesiącem jest lista wybranego dnia (z przyciskiem „Dodaj”) i **Najbliższe** wpisy pogrupowane po dniach, z osobami przy każdym wpisie. Przesunięcie palcem zmienia miesiąc. Wpis może być powiązany ze sprawą.
- **Plany zajęć:** ikonka obok **+** na dolnym pasku (przy jednym planie otwiera go od razu, przy kilku pokazuje wybór). Plan to zdjęcie albo skan, przybliżany palcami. Może mieć kilka stron.
- **Skaner:** zdjęcie kartki → aplikacja sama znajduje rogi (można je poprawić palcem z lupą) → prostuje → filtr „Dokument” (czarno-biały i ostry), „Kolor” albo „Oryginał” → kilka stron → jeden PDF.
- **Powiadomienia push i plakietka:** przy nowej sprawie, notatce, zmianie statusu, nowym terminie, szturchnięciu i o godzinie przypomnienia. Liczba na ikonie to liczba spraw z czymś nowym.
  - **iPhone:** liczba pojawia się na ikonie, gdy Rodzina jest otwierana z ekranu początkowego i powiadomienia są włączone.
  - **Samsung:** liczba na ikonie to liczba powiadomień Rodziny. Aplikacja pokazuje jedno powiadomienie na sprawę i sama je chowa, gdy sprawa zostanie przeczytana. Jeśli zamiast liczby jest kropka: Ustawienia → Powiadomienia → Ustawienia zaawansowane → Plakietki ikon aplikacji → Pokaż liczbę.
  - W pokazie: ustawienia (kółko) → **Pokaż liczbę na ikonie**.

## Pliki

- `index.html`: cała aplikacja (wygląd, kalendarz, skaner, PDF, pokaz).
- `api.php`: serwer na NAS-ie (konta, baza SQLite, pliki, powiadomienia Web Push bez zewnętrznych bibliotek).
- `sw.js`: działanie offline (ostatnio pobrane dane i obejrzane załączniki), odbieranie powiadomień, plakietka.
- `manifest.webmanifest` i ikony: dodanie do ekranu telefonu.

Na NAS-ie powstają `config.local.php` (losowa nazwa folderu danych i klucz do przypomnień) oraz `data-…/` (baza, pliki, kopie). Nie trafiają do repozytorium.

## Ograniczenia

- Na iPhonie powiadomienia działają tylko z ikony na ekranie początkowym (iOS 16.4+).
- Link do sprawy otwarty z maila na iPhonie otwiera się w Safari, a nie w ikonie aplikacji, więc w Safari trzeba się raz zalogować. Na Samsungu link zwykle otwiera zainstalowaną aplikację.
- Wykrywanie kartki w skanerze działa najlepiej na ciemniejszym, jednolitym tle. Gdy się pomyli, popraw rogi palcem albo wybierz „Cała”.
- Bez połączenia z NAS-em (Tailscale wyłączony) widać ostatnio pobrane dane, ale nie można nic dodać.
