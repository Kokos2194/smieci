# Przepisy

Domowa książka kucharska, wspólna dla telefonów i komputera. Działa na NAS-ie Synology tak jak Zakupy i Rodzina. Instalacja: [`INSTALACJA.md`](INSTALACJA.md).

Na GitHub Pages (https://kokos2194.github.io/smieci/przepisy/) działa **pokaz** z przykładowymi przepisami, bez zdjęć i linków.

## Co robi

- **Ze zdjęcia kartki:** Claude odczytuje pismo i dzieli przepis na nazwę, składniki, kroki i notatki. Niepewne miejsca oznacza żółtym **?**. Przepis czeka w „Do sprawdzenia”, aż ktoś porówna go z kartką. Zdjęcie kartki zostaje przy przepisie.
- **Wiele kartek naraz:** do 40 zdjęć. Kolejkę czyta NAS, więc po wysłaniu zdjęć można zamknąć aplikację. Błąd odczytu nie gubi zdjęcia.
- **WWW:** szukanie w Ania gotuje i Kwestia smaku z wynikami w aplikacji i przyciskiem „Dodaj” (działa przez NAS). W Cookidoo zamiast „Dodaj” jest „Na Thermomix”: przepis trafia do „Mojego tygodnia” na połączonym koncie, na dziś, a jego treść zostaje w Cookidoo. „Cała sieć” otwiera Google.
- **Z linku:** najpierw dane przepisu zapisane na stronie (schema.org, układ Kwestii smaku, za darmo), a gdy ich nie ma, tekst strony czyta Claude. Zapisuje też zdjęcie potrawy.
- **Ręcznie**, z edycją wszystkiego później.
- **Ekran główny z kafli:** Ostatnie, Ciasta, Dania główne, Zupy, Desery i inne używane kategorie. Trójkąt rozwija całą listę.
- **Pieczenie na wierzchu:** temperatura i czas z kroków są w ramce nad składnikami i wyróżnione w tekście.
- **Lista zakupów:** koszyk przy każdym składniku albo „Wszystko na listę”. Ten sam produkt z kilku przepisów jest w jednym wierszu. Po połączeniu w Ustawieniach lista trafia prosto do domowej aplikacji Zakupy (ten sam NAS, port 8092; inny adres: `zakupy` w `config.local.php`). Bez połączenia wysyła się ją jako tekst.
- **Cookidoo (Thermomix):** po połączeniu w Ustawieniach przepis można wysłać do „Utworzonych przepisów” na własnym koncie, a listę zakupów z Cookidoo pobrać do Przepisów (same nazwy produktów; lista w Cookidoo zostaje bez zmian). Połączenie jest nieoficjalne i może przestać działać.
- **Obrazki:** rysunek dobrany do nazwy, propozycje dla nietypowych nazw albo własne zdjęcie.
- **Szkice z kartki:** rysunek wycięty ze zdjęcia przy właściwym kroku. Można go też wyciąć samemu w edycji.
- **Szukanie** po nazwie, składnikach i notatkach, także w odmianie („z cukinii” znajdzie „cukinia”). Kategorie i ulubione.
- **Przeliczanie porcji.** Przelicza składniki, ale nie ilości w opisie przygotowania.
- **Tryb gotowania:** duże litery, odhaczanie, ekran nie gaśnie.
- **Bez zasięgu** przepisy można czytać. Dodawanie i zmiany wymagają połączenia z NAS-em.
- **Wysyłanie:** przepis jako PDF (A4, z rysunkiem albo zdjęciem, przeliczonymi ilościami i szkicami z kartki) lub jako tekst. PDF powstaje na telefonie, także bez zasięgu.
- **Kosz** na 60 dni i ostrzeżenie, gdy dwie osoby zmieniają ten sam przepis.

## Pliki

- `index.html`, `app.js`: wygląd i działanie aplikacji.
- `produkty.js`: ze składnika robi nazwę do kupienia bez ilości („3 szklanki mąki pszennej” → „mąka pszenna”). Słownik produktów jest na początku pliku.
- `tlo.svg`: wzór tła, rysowany skryptem `narzedzia/tlo.js`.
- `obrazki.js`: rysunki potraw (Fluent Emoji, MIT) i dobieranie ich do nazwy przepisu.
- `ilosci.js`: przeliczanie ilości, wyszukiwanie temperatury i czasu pieczenia, podział dopisanej pozycji na ilość i nazwę. Test: `node przepisy/narzedzia/test-ilosci.js`.
- `api.php`: serwer (SQLite, zdjęcia, linki, kolejka odczytu przez Claude), bez zewnętrznych bibliotek.
- `pdf.js`: układ strony PDF. Bibliotekę (`vendor/jspdf.js`) i czcionki (`vendor/figtree-pdf*.ttf`) wczytuje dopiero przy wysyłaniu.
- `cookidoo.php`: połączenie z kontem Cookidoo. Hasło nie jest zapisywane, w bazie na NAS-ie jest tylko token logowania. Inny kraj: `cookidoo` i `cookidoo_lang` w `config.local.php`.
- `sw.js`, `manifest.webmanifest`, ikony: instalacja na telefonie i czytanie bez zasięgu.
- `narzedzia/podglad/`: podgląd aplikacji na claude.ai przed wgraniem na NAS (`node przepisy/narzedzia/podglad/zbuduj.js FOLDER`). Na NAS-ie niepotrzebny.
- `vendor/`: czcionka Figtree, jsPDF (MIT) i licencja obrazków.

Na NAS-ie powstają `config.local.php` i `data-…/` (baza `przepisy.sqlite`, `photos`, `backup`). Nie trafiają do repozytorium.

## Prywatność

Zdjęcia kartek i teksty stron bez danych schema.org trafiają do Anthropic tylko po to, żeby je odczytać. Używany model wymaga przechowywania zapytań przez 30 dni. Klucz API jest tylko na NAS-ie. Wczytywanie linków nie ma dostępu do adresów w sieci domowej ani w Tailscale.
