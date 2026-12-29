#!/bin/sh
# Składa paczkę instalacyjną dla Windows: sh kp/windows/zbuduj-zip.sh [plik.zip]
set -e
cd "$(dirname "$0")/.."
python3 - "${1:-DrukKP.zip}" <<'PY'
import sys,zipfile
with zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED) as z:
    for f in ('windows/Zainstaluj.bat','windows/instaluj.ps1','windows/kp.ico','index.html','icon-192.png'):
        z.write(f,'DrukKP/'+f.split('/')[-1])
PY
