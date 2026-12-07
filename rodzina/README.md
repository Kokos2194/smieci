# Rodzina

Rodzinna aplikacja na telefon i komputer: sprawy do załatwienia, wspólny kalendarz, plany zajęć dzieci, przypomnienia i powiadomienia push. Dane leżą na Waszym NAS-ie Synology. Instalacja: [`INSTALACJA.md`](INSTALACJA.md).

Pod adresem GitHub Pages (https://kokos2194.github.io/smieci/rodzina/) działa **pokaz** z przykładową rodziną. Dane pokazu żyją tylko w przeglądarce i znikają po odświeżeniu. W zakładce **Ja** można przełączyć się na inną osobę i zobaczyć aplikację jej oczami.

## Co robi

- **Sprawy:** „Mamo, umów mnie do dentysty”, „Kończą się szczepienia Prota”.
  - Adresatem może być jedna osoba, kilka osób albo grupa: **Rodzice**, **Dzieci**, **Wszyscy**. Można też zapisać sprawę „dla siebie”.
  - Pod sprawą jest wątek notatek ze zdjęciami, plikami i skanami.
  - Status to *Nowa → W toku → Załatwione* (z konfetti). Gdy adresat odpisze, sprawa sama przechodzi na „W toku”.
  - Sprawę widzi nadawca i adresaci, a całą rodzinę tylko wtedy, gdy ktoś zaznaczy „Widoczna dla całej rodziny”.
  - Ikonka **🔗** kopiuje link do sprawy, który można wkleić w maila albo SMS.
- **Przypomnienia:** każdy ustawia je sobie i, jeśli chce, także innym osobom. Mają szybkie terminy: za godzinę, jutro 9:00, dzień przed wizytą i inne. Przycisk **👉 Szturchnij** wysyła powiadomienie jeszcze raz.
- **Kalendarz:** widok miesiąca w prostokątach. Wyjazdy są kolorowym paskiem przez kilka dni, kolor zależy od osoby, polskie święta są na czerwono. Dotknięcie dnia otwiera listę wpisów i przycisk „Dodaj”, a przesunięcie palcem zmienia miesiąc. Wpis może być powiązany ze sprawą.
- **Plany zajęć:** dwa kafelki na górze ekranu startowego. Plan to zdjęcie albo skan, przybliżany palcami. Może mieć kilka stron.
- **Skaner:** zdjęcie kartki → aplikacja sama znajduje rogi (można je poprawić palcem z lupą) → prostuje → filtr „Dokument” (czarno-biały i ostry), „Kolor” albo „Oryginał” → kilka stron → jeden PDF.
- **Powiadomienia push i plakietka:** przy nowej sprawie, notatce, zmianie statusu, nowym terminie, szturchnięciu i o godzinie przypomnienia. Liczba na ikonie to liczba spraw z czymś nowym.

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
