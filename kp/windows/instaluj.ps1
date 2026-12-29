# Instaluje Druk KP dla bieżącego użytkownika (bez uprawnień administratora).
# Ponowne uruchomienie aktualizuje program; zapisane listy zostają, bo trzyma je przeglądarka.
$ErrorActionPreference = 'Stop'
try {
  $cel = Join-Path $env:LOCALAPPDATA 'DrukKP'
  New-Item -ItemType Directory -Force -Path $cel | Out-Null
  foreach ($p in 'index.html', 'icon-192.png', 'kp.ico') {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $p) -Destination $cel -Force
    Unblock-File -LiteralPath (Join-Path $cel $p)
  }
  $strona = Join-Path $cel 'index.html'
  $adres = ([Uri]$strona).AbsoluteUri

  # Edge jest w każdym Windows 10 i 11; Chrome w zapasie. Parametr --app daje okno bez paska adresu.
  $przegladarka = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
  ) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

  $sh = New-Object -ComObject WScript.Shell
  foreach ($folder in 'Desktop', 'Programs') {
    $s = $sh.CreateShortcut((Join-Path ([Environment]::GetFolderPath($folder)) 'Druk KP.lnk'))
    if ($przegladarka) { $s.TargetPath = $przegladarka; $s.Arguments = "--app=`"$adres`"" }
    else { $s.TargetPath = $strona }
    $s.WorkingDirectory = $cel
    $s.IconLocation = (Join-Path $cel 'kp.ico')
    $s.Save()
  }
  Write-Host 'Gotowe. Program uruchamia ikona "Druk KP" na pulpicie i w menu Start.'
} catch {
  Write-Host "Nie udało się zainstalować: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}
