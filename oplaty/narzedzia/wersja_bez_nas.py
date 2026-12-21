#!/usr/bin/env python3
"""Opłaty: paczka dla innej osoby – ta sama aplikacja, ale bez NAS-a.

Dane zapisują się tylko na urządzeniu (w przeglądarce), w Ustawieniach nie ma sekcji
„Wspólne dane (NAS)”, a aplikacja nie łączy się z api.php. Pliku api.php ani instrukcji
NAS w paczce nie ma.

Użycie (z folderu repozytorium):
    python3 oplaty/narzedzia/wersja_bez_nas.py [FOLDER_WYJŚCIOWY]

Powstaje FOLDER_WYJŚCIOWY/Oplaty/ (6 plików aplikacji) i FOLDER_WYJŚCIOWY/Oplaty-aplikacja.zip.
Domyślny folder wyjściowy: ./oplaty-dla-innych
"""
import os
import sys
import zipfile

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ['index.html', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']


def main():
    out = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'oplaty-dla-innych')
    dst = os.path.join(out, 'Oplaty')
    os.makedirs(dst, exist_ok=True)
    for f in FILES:
        with open(os.path.join(APP, f), 'rb') as fh:
            data = fh.read()
        if f == 'index.html':
            html = data.decode('utf-8')
            if html.count('const SOLO=false;') != 1:
                sys.exit('Nie znalazłem w index.html linii „const SOLO=false;”.')
            data = html.replace('const SOLO=false;', 'const SOLO=true;').encode('utf-8')
        with open(os.path.join(dst, f), 'wb') as fh:
            fh.write(data)
    zpath = os.path.join(out, 'Oplaty-aplikacja.zip')
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in FILES:
            z.write(os.path.join(dst, f), 'Oplaty/' + f)
    print('Gotowe:', dst)
    print('       ', zpath)


if __name__ == '__main__':
    main()
