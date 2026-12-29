#!/bin/sh
# Buduje program i paczkę instalacyjną dla Windows (potrzebne: Go, Python 3).
# Użycie: sh kp/windows/zbuduj-zip.sh [plik.zip]
set -e
cd "$(dirname "$0")"
cp ../index.html ../icon-192.png .
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-s -w -H=windowsgui" -o DrukKP.exe .
python3 - "${1:-DrukKP.zip}" <<'PY'
import sys,zipfile
with zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED) as z:
    for f in ('Zainstaluj.bat','instaluj.ps1','kp.ico','DrukKP.exe'):
        z.write(f,'DrukKP/'+f)
PY
