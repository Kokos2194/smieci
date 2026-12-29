# Instaluje Druk KP dla bieżącego użytkownika (bez uprawnień administratora).
# Ponowne uruchomienie aktualizuje program. Dane są osobno, w folderze Dokumenty\Druk KP, i zostają.
$ErrorActionPreference = 'Stop'
try {
  $cel = Join-Path $env:LOCALAPPDATA 'DrukKP'
  $exe = Join-Path $cel 'DrukKP.exe'
  New-Item -ItemType Directory -Force -Path $cel | Out-Null
  # działającego programu nie da się podmienić
  Get-Process -Name 'DrukKP' -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe } | ForEach-Object { $_ | Stop-Process -Force; $_.WaitForExit(5000) | Out-Null }
  foreach ($p in 'DrukKP.exe', 'kp.ico') {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $p) -Destination $cel -Force
    Unblock-File -LiteralPath (Join-Path $cel $p)
  }
  $sh = New-Object -ComObject WScript.Shell
  foreach ($folder in 'Desktop', 'Programs') {
    $s = $sh.CreateShortcut((Join-Path ([Environment]::GetFolderPath($folder)) 'Druk KP.lnk'))
    $s.TargetPath = $exe
    $s.Arguments = ''
    $s.WorkingDirectory = $cel
    $s.IconLocation = (Join-Path $cel 'kp.ico')
    $s.Save()
  }
  Write-Host 'Gotowe. Program uruchamia ikona "Druk KP" na pulpicie i w menu Start.'
} catch {
  Write-Host "Nie udało się zainstalować: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}
