#!/usr/bin/env python3
"""Generuje plik kalendarza (.ics) z przypomnieniami o wywozie śmieci.

Użycie (z folderu smieci/):
    python3 narzedzia/generuj_kalendarz.py                 # od dziś, do przypomnienia.ics
    python3 narzedzia/generuj_kalendarz.py --od 2027-01-01 --wyjscie moj.ics

Zasady przypomnień (ustalone z użytkownikiem):
  * każdy wywóz: dzień wcześniej o 18:00, np. "Jutro wywóz: plastik i metale + szkło";
  * plastik i papier dodatkowo: w sobotę o 10:00 przed wywozem,
    np. "Przygotuj na wtorek plastik" (pomijane, gdy wywóz wypada w weekend).
Dane czyta z harmonogramy/index.json. Identyfikatory zdarzeń (UID) są stałe,
więc ponowny import aktualizuje wpisy zamiast je dublować.
Tylko biblioteka standardowa.
"""
import argparse, datetime as dt, json, pathlib

NAZWY = {"M": "zmieszane", "P": "plastik i metale", "S": "szkło", "B": "bio",
         "K": "papier", "W": "wielkogabaryty", "T": "tekstylia"}
KROTKIE = {"P": "plastik", "K": "papier"}
EMOJI = {"M": "🗑️", "P": "♻️", "S": "🍾", "B": "🥬", "K": "📰", "W": "🛋️", "T": "👕"}
NA = ["poniedziałek", "wtorek", "środę", "czwartek", "piątek", "sobotę", "niedzielę"]


def wczytaj(folder: pathlib.Path) -> dict:
    index = json.loads((folder / "index.json").read_text(encoding="utf-8"))
    dni = {}
    for nazwa in index["pliki"]:
        dni.update(json.loads((folder / nazwa).read_text(encoding="utf-8"))["dni"])
    return {k: "".join(sorted(v, key="MPSBKWT".index)) for k, v in dni.items()}


def zdarzenia(dni: dict, od: dt.datetime):
    wynik = []
    for k, v in sorted(dni.items()):
        dzien = dt.date.fromisoformat(k)
        wynik.append((dt.datetime.combine(dzien - dt.timedelta(1), dt.time(18, 0)), k,
                      "Jutro wywóz: " + " + ".join(NAZWY[c] for c in v),
                      "".join(EMOJI[c] for c in v),
                      "Pojemniki i worki wystaw w dniu wywozu do godz. 7:00 przed posesję."))
        a = [c for c in v if c in KROTKIE]
        if a and dzien.weekday() < 5:
            wstecz = (dzien.weekday() - 5) % 7 or 7
            wynik.append((dt.datetime.combine(dzien - dt.timedelta(wstecz), dt.time(10, 0)), k + "-A",
                          f"Przygotuj na {NA[dzien.weekday()]} " + " + ".join(KROTKIE[c] for c in a),
                          "".join(EMOJI[c] for c in a),
                          f"Wywóz {dzien.day}.{dzien.month:02d} (do godz. 7:00 przed posesję)."))
    return sorted(e for e in wynik if e[0] > od)


def main():
    here = pathlib.Path(__file__).resolve().parent.parent
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--od", help="generuj przypomnienia po tej dacie (RRRR-MM-DD), domyślnie teraz")
    p.add_argument("--wyjscie", default="przypomnienia.ics")
    a = p.parse_args()
    od = dt.datetime.fromisoformat(a.od) if a.od else dt.datetime.now()
    sekw = (dt.date.today() - dt.date(2026, 1, 1)).days  # rośnie z dnia na dzień, żeby import nadpisywał stare wpisy
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wywoz smieci//PL", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Wywóz śmieci"]
    ev = zdarzenia(wczytaj(here / "harmonogramy"), od)
    for kiedy, uid, tytul, em, opis in ev:
        L += ["BEGIN:VEVENT", f"UID:smieci-{uid}@local", f"SEQUENCE:{sekw}", f"DTSTAMP:{stamp}",
              "DTSTART:" + kiedy.strftime("%Y%m%dT%H%M%S"),
              "DTEND:" + (kiedy + dt.timedelta(minutes=15)).strftime("%Y%m%dT%H%M%S"),
              f"SUMMARY:{em} {tytul}", f"DESCRIPTION:{opis}",
              "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Wywóz śmieci", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"]
    L.append("END:VCALENDAR")
    pathlib.Path(a.wyjscie).write_text("\r\n".join(L) + "\r\n", encoding="utf-8", newline="")
    print(f"Zapisano {len(ev)} przypomnień do {a.wyjscie}")


if __name__ == "__main__":
    main()
