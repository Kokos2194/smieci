#!/usr/bin/env bash
# Builds build/Harmonogram-Instalator.exe (Windows, 64-bit) on Linux: needs node, npm, curl, unzip, python3-pil, makensis.
set -euo pipefail
cd "$(dirname "$0")"
EV=45.4.1                                   # Electron version
VER=$(node -p "require('./package.json').version")
B=build; APP=$B/win
mkdir -p $B/cache
[ -d node_modules/resedit ] || npm install --no-audit --no-fund --no-save resedit@3
ZIP=$B/cache/electron-v$EV-win32-x64.zip
URL=https://github.com/electron/electron/releases/download/v$EV
[ -f $ZIP ] || curl -fsSL -o $ZIP $URL/electron-v$EV-win32-x64.zip
[ -f $B/cache/SHASUMS256-$EV.txt ] || curl -fsSL -o $B/cache/SHASUMS256-$EV.txt $URL/SHASUMS256.txt
(cd $B/cache && grep " \*electron-v$EV-win32-x64.zip" SHASUMS256-$EV.txt | sed 's/ \*/  /' | sha256sum -c -)
rm -rf $APP && mkdir -p $APP && unzip -q $ZIP -d $APP
mv $APP/electron.exe $APP/Harmonogram.exe
rm -f $APP/resources/default_app.asar
find $APP/locales -name '*.pak' ! -name 'pl.pak' ! -name 'en-US.pak' -delete
python3 make-icon.py $B
mkdir -p $APP/resources/app/app
cp main.js preload.js package.json $B/icon.png $APP/resources/app/
cp ../index.html ../icon-192.png $APP/resources/app/app/
node patch-exe.js $APP/Harmonogram.exe $B/icon.ico $VER
SIZE=$(du -sk $APP | cut -f1)
makensis -V2 -DVERSION=$VER -DSRC=$APP -DICON=$B/icon.ico -DSIZE_KB=$SIZE -DOUTFILE=$B/Harmonogram-Instalator.exe installer.nsi
ls -la $B/Harmonogram-Instalator.exe
