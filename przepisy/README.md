# Przepisy

Domowa książka kucharska, wspólna dla telefonów i komputera. Działa na NAS-ie Synology tak jak Zakupy i Rodzina. Instalacja: [`INSTALACJA.md`](INSTALACJA.md).

Na GitHub Pages (https://kokos2194.github.io/smieci/przepisy/) działa **pokaz** z przykładowymi przepisami, bez zdjęć i linków.

## Co robi

- **Ze zdjęcia kartki:** Claude odczytuje pismo i dzieli przepis na nazwę, składniki, kroki i notatki. Niepewne miejsca oznacza żółtym **?**. Przepis czeka w „Do sprawdzenia”, aż ktoś porówna go z kartką. Zdjęcie kartki zostaje przy przepisie.
- **Wiele kartek naraz:** do 40 zdjęć. Kolejkę czyta NAS, więc po wysłaniu zdjęć można zamknąć aplikację. Błąd odczytu nie gubi zdjęcia.
- **Z linku:** najpierw dane przepisu zapisane na stronie (schema.org, za darmo), a gdy ich nie ma, tekst strony czyta Claude. Zapisuje też zdjęcie potrawy.
- **Ręcznie**, z edycją wszystkiego później.
- **Szukanie** po nazwie, składnikach i notatkach, także w odmianie („z cukinii” znajdzie „cukinia”). Kategorie i ulubione.
- **Przeliczanie porcji.** Przelicza składniki, ale nie ilości w opisie przygotowania.
- **Tryb gotowania:** duże litery, odhaczanie, ekran nie gaśnie.
- **Bez zasięgu** przepisy można czytać. Dodawanie i zmiany wymagają połączenia z NAS-em.
- **Kosz** na 60 dni i ostrzeżenie, gdy dwie osoby zmieniają ten sam przepis.

## Pliki

- `index.html`, `app.js`: wygląd i działanie aplikacji.
- `ilosci.js`: przeliczanie ilości. Test: `node przepisy/narzedzia/test-ilosci.js`.
- `api.php`: serwer (SQLite, zdjęcia, linki, kolejka odczytu przez Claude), bez zewnętrznych bibliotek.
- `sw.js`, `manifest.webmanifest`, ikony: instalacja na telefonie i czytanie bez zasięgu.
- `narzedzia/podglad/`: podgląd aplikacji na claude.ai przed wgraniem na NAS (`node przepisy/narzedzia/podglad/zbuduj.js FOLDER`). Na NAS-ie niepotrzebny.
- `vendor/`: czcionka Jost (licencja w środku).

Na NAS-ie powstają `config.local.php` i `data-…/` (baza `przepisy.sqlite`, `photos`, `backup`). Nie trafiają do repozytorium.

## Prywatność

Zdjęcia kartek i teksty stron bez danych schema.org trafiają do Anthropic tylko po to, żeby je odczytać. Używany model wymaga przechowywania zapytań przez 30 dni. Klucz API jest tylko na NAS-ie. Wczytywanie linków nie ma dostępu do adresów w sieci domowej ani w Tailscale.
