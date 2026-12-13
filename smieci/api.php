<?php
/*
 * Śmieci – serwer na NAS Synology (Web Station + PHP). Bez bazy danych: zwykłe pliki JSON.
 * Wspólne dla całej rodziny harmonogramy wywozu (wpisane w aplikacji), zdjęcia ulotek od gminy
 * i ściągi w zakładce Wiedza. Czytać może każdy w sieci; dodawanie i usuwanie wymaga hasła do zmian.
 * Wymaga PHP 7.4+. Instrukcja: INSTALACJA.md.
 */
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');
date_default_timezone_set('Europe/Warsaw');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const MAX_FILE = 25 * 1024 * 1024;
const FRACTIONS = 'MPSBKWT';
// accepted uploads, recognised by their first bytes (fileinfo is often off on Synology)
const TYPES = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'pdf' => 'application/pdf'];

function out(array $data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(string $msg, int $code = 400): void
{
    out(['ok' => false, 'error' => $msg], $code);
}
function cut(string $s, int $max): string
{
    $s = trim(preg_replace('/\s+/u', ' ', $s) ?? '');
    if (function_exists('mb_substr')) return mb_substr($s, 0, $max, 'UTF-8');
    preg_match('/^.{0,' . $max . '}/us', $s, $m);
    return $m[0] ?? '';
}
function newId(): string
{
    return bin2hex(random_bytes(8));
}
function validDate($s): bool
{
    if (!is_string($s) || !preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', $s, $m)) return false;
    return checkdate((int) $m[2], (int) $m[3], (int) $m[1]);
}

/* ---------- storage folder (random name, so nobody can guess file paths) ---------- */
$dir = __DIR__;
$cfgFile = $dir . '/config.local.php';
if (!is_file($cfgFile)) {
    if (!is_writable($dir)) {
        fail('Serwer nie może zapisywać w folderze aplikacji. W File Station nadaj grupie „http” prawo odczytu i zapisu do folderu smieci (INSTALACJA.md, krok 2).', 500);
    }
    file_put_contents($cfgFile, "<?php return ['data' => 'data-" . bin2hex(random_bytes(12)) . "'];\n");
}
$cfg = require $cfgFile;
$dataDir = $dir . '/' . $cfg['data'];
if (!is_dir($dataDir . '/pliki')) {
    @mkdir($dataDir . '/pliki', 0770, true);
    @file_put_contents($dataDir . '/.htaccess', "Require all denied\n");
    @file_put_contents($dataDir . '/index.html', '');
    if (!is_dir($dataDir . '/pliki')) {
        fail('Nie udało się utworzyć folderu na dane. Sprawdź uprawnienia grupy „http” do folderu smieci.', 500);
    }
}
$storeFile = $dataDir . '/dane.json';
$passFile = $dataDir . '/haslo.txt';

/* ---------- data: one JSON file, written under a lock ---------- */
function load(string $file): array
{
    $d = is_file($file) ? json_decode((string) file_get_contents($file), true) : null;
    if (!is_array($d)) $d = [];
    $d += ['harmonogramy' => [], 'wiedza' => []];
    return $d;
}
function save(string $file, array $d): void
{
    $tmp = $file . '.tmp';
    if (file_put_contents($tmp, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT)) === false || !rename($tmp, $file)) {
        fail('Nie udało się zapisać danych na NAS-ie.', 500);
    }
    // daily copy, last 14 days
    $bak = dirname($file) . '/kopie';
    if (!is_dir($bak)) @mkdir($bak, 0770);
    $today = $bak . '/dane-' . date('Y-m-d') . '.json';
    if (!is_file($today)) {
        @copy($file, $today);
        $old = glob($bak . '/dane-*.json') ?: [];
        sort($old);
        foreach (array_slice($old, 0, max(0, count($old) - 14)) as $f) @unlink($f);
    }
}
$lock = fopen($dataDir . '/.lock', 'c');
if ($lock) flock($lock, LOCK_EX);

/* ---------- password for changes ---------- */
function givenPass(): string
{
    return rawurldecode((string) ($_SERVER['HTTP_X_HASLO'] ?? ''));
}
function hasPass(string $passFile): bool
{
    return is_file($passFile) && trim((string) file_get_contents($passFile)) !== '';
}
function needPass(string $passFile): void
{
    if (!hasPass($passFile)) fail('Najpierw ustal hasło do zmian.', 401);
    if (!password_verify(givenPass(), trim((string) file_get_contents($passFile)))) {
        sleep(1);
        fail('Nieprawidłowe hasło do zmian.', 403);
    }
}

function cleanSchedule($s): array
{
    if (!is_array($s)) fail('Brak harmonogramu.');
    $nazwa = cut((string) ($s['nazwa'] ?? ''), 60);
    if ($nazwa === '') fail('Podaj nazwę harmonogramu, np. „2027, II półrocze”.');
    $od = $s['od'] ?? '';
    $do = $s['do'] ?? '';
    if (!validDate($od) || !validDate($do) || $od > $do) fail('Sprawdź daty „od” i „do”.');
    if (!is_array($s['dni'] ?? null) || !$s['dni']) fail('Harmonogram nie ma żadnych terminów.');
    $dni = [];
    foreach ($s['dni'] as $k => $v) {
        if (!validDate($k) || $k < $od || $k > $do) fail('Termin ' . $k . ' jest poza okresem harmonogramu.');
        if (!is_string($v) || !preg_match('/^[MPSBKWT]{1,7}$/', $v)) fail('Nieznane oznaczenie frakcji przy ' . $k . '.');
        $c = array_unique(str_split($v));
        usort($c, fn($a, $b) => strpos(FRACTIONS, $a) <=> strpos(FRACTIONS, $b));
        $dni[$k] = implode('', $c);
    }
    ksort($dni);
    return ['nazwa' => $nazwa, 'od' => $od, 'do' => $do, 'dni' => $dni];
}
function detectType(string $path): ?string
{
    $h = (string) file_get_contents($path, false, null, 0, 12);
    if (strncmp($h, "\xFF\xD8\xFF", 3) === 0) return 'jpg';
    if (strncmp($h, "\x89PNG", 4) === 0) return 'png';
    if (strncmp($h, 'RIFF', 4) === 0 && substr($h, 8, 4) === 'WEBP') return 'webp';
    if (strncmp($h, '%PDF', 4) === 0) return 'pdf';
    return null;
}
function dropFile(string $dataDir, ?array $f): void
{
    if ($f && preg_match('/^[a-f0-9]{16}\.(jpg|png|webp|pdf)$/', $f['plik'] ?? '')) @unlink($dataDir . '/pliki/' . $f['plik']);
}

$a = (string) ($_GET['a'] ?? '');
$isPost = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$body = [];
if ($isPost && stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') === 0) {
    $body = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($body)) fail('Niepoprawne dane.');
}

switch ($a) {
    case 'stan': {
        $d = load($storeFile);
        out(['ok' => true, 'app' => 'smieci', 'haslo' => hasPass($passFile), 'harmonogramy' => array_values($d['harmonogramy']), 'wiedza' => array_values($d['wiedza'])]);
    }

    case 'plik': {
        if ($isPost) break;
        $id = (string) ($_GET['id'] ?? '');
        if (!preg_match('/^[a-f0-9]{16}\.(jpg|png|webp|pdf)$/', $id, $m)) fail('Brak pliku.', 404);
        $p = $dataDir . '/pliki/' . $id;
        if (!is_file($p)) fail('Brak pliku.', 404);
        header_remove('Cache-Control');
        header('Cache-Control: private, max-age=31536000, immutable');
        header('Content-Type: ' . TYPES[$m[1]]);
        header('Content-Length: ' . filesize($p));
        header('Content-Disposition: inline; filename="' . $id . '"');
        readfile($p);
        exit;
    }

    case 'sprawdz': {
        // first use: sets the password; later: only checks it
        if (!$isPost) break;
        $p = givenPass();
        if (!hasPass($passFile)) {
            if (strlen($p) < 4) fail('Hasło musi mieć co najmniej 4 znaki.');
            file_put_contents($passFile, password_hash($p, PASSWORD_DEFAULT));
            out(['ok' => true, 'nowe' => true]);
        }
        needPass($passFile);
        out(['ok' => true, 'nowe' => false]);
    }

    case 'haslo': {
        if (!$isPost) break;
        needPass($passFile);
        $n = (string) ($body['nowe'] ?? '');
        if (strlen($n) < 4) fail('Nowe hasło musi mieć co najmniej 4 znaki.');
        file_put_contents($passFile, password_hash($n, PASSWORD_DEFAULT));
        out(['ok' => true]);
    }

    case 'zapisz': {
        if (!$isPost) break;
        needPass($passFile);
        $s = cleanSchedule($body['harmonogram'] ?? null);
        $d = load($storeFile);
        $id = (string) ($body['id'] ?? '');
        $i = null;
        foreach ($d['harmonogramy'] as $n => $h) if ($h['id'] === $id) $i = $n;
        if ($i === null) {
            $d['harmonogramy'][] = ['id' => newId(), 'dodano' => date('c')] + $s;
            $i = count($d['harmonogramy']) - 1;
        } else {
            $d['harmonogramy'][$i] = array_merge($d['harmonogramy'][$i], $s, ['zmieniono' => date('c')]);
        }
        save($storeFile, $d);
        out(['ok' => true, 'harmonogram' => $d['harmonogramy'][$i]]);
    }

    case 'wyslij': {
        // multipart: plik + cel=harmonogram (id) albo cel=wiedza (tytul, opis)
        if (!$isPost) break;
        needPass($passFile);
        $f = $_FILES['plik'] ?? null;
        if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) {
            $e = $f['error'] ?? -1;
            fail(in_array($e, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 'Plik jest za duży dla ustawień PHP na NAS-ie (INSTALACJA.md, krok 1).' : 'Plik nie dotarł na NAS. Spróbuj jeszcze raz.');
        }
        if ($f['size'] > MAX_FILE) fail('Plik jest za duży (najwyżej 25 MB).');
        $ext = detectType($f['tmp_name']);
        if (!$ext) fail('Przyjmuję zdjęcia (JPG, PNG, WEBP) i PDF.');
        $name = newId() . '.' . $ext;
        if (!move_uploaded_file($f['tmp_name'], $dataDir . '/pliki/' . $name)) fail('Nie udało się zapisać pliku na NAS-ie.', 500);
        $meta = ['plik' => $name, 'typ' => $ext];
        $d = load($storeFile);
        $cel = (string) ($_POST['cel'] ?? '');
        if ($cel === 'harmonogram') {
            $id = (string) ($_POST['id'] ?? '');
            $i = null;
            foreach ($d['harmonogramy'] as $n => $h) if ($h['id'] === $id) $i = $n;
            if ($i === null) { @unlink($dataDir . '/pliki/' . $name); fail('Nie ma takiego harmonogramu.', 404); }
            dropFile($dataDir, $d['harmonogramy'][$i]['skan'] ?? null);
            $d['harmonogramy'][$i]['skan'] = $meta;
            save($storeFile, $d);
            out(['ok' => true, 'harmonogram' => $d['harmonogramy'][$i]]);
        }
        if ($cel === 'wiedza') {
            $t = cut((string) ($_POST['tytul'] ?? ''), 80);
            if ($t === '') { @unlink($dataDir . '/pliki/' . $name); fail('Podaj tytuł.'); }
            $w = ['id' => newId(), 'tytul' => $t, 'opis' => cut((string) ($_POST['opis'] ?? ''), 400), 'dodano' => date('c')] + $meta;
            $d['wiedza'][] = $w;
            save($storeFile, $d);
            out(['ok' => true, 'wiedza' => $w]);
        }
        @unlink($dataDir . '/pliki/' . $name);
        fail('Nieznany cel pliku.');
    }

    case 'usun': {
        if (!$isPost) break;
        needPass($passFile);
        $typ = (string) ($body['typ'] ?? '');
        $id = (string) ($body['id'] ?? '');
        $key = $typ === 'wiedza' ? 'wiedza' : ($typ === 'harmonogram' ? 'harmonogramy' : '');
        if ($key === '') fail('Nieznany rodzaj.');
        $d = load($storeFile);
        $found = false;
        foreach ($d[$key] as $n => $x) {
            if ($x['id'] !== $id) continue;
            dropFile($dataDir, $key === 'wiedza' ? $x : ($x['skan'] ?? null));
            unset($d[$key][$n]);
            $found = true;
        }
        if (!$found) fail('Już usunięte.', 404);
        $d[$key] = array_values($d[$key]);
        save($storeFile, $d);
        out(['ok' => true]);
    }

    case 'ics': {
        // calendar feed for subscription (iPhone: Kalendarz → Dodaj kalendarz subskrybowany);
        // same rules as index.html and narzedzia/generuj_kalendarz.py
        if ($isPost) break;
        $list = [];
        $idx = json_decode((string) @file_get_contents($dir . '/harmonogramy/index.json'), true);
        foreach (($idx['pliki'] ?? []) as $f) {
            if (!is_string($f) || !preg_match('/^[\w.-]+\.json$/', $f)) continue;
            $s = json_decode((string) @file_get_contents($dir . '/harmonogramy/' . $f), true);
            if (is_array($s) && validDate($s['od'] ?? '') && validDate($s['do'] ?? '') && is_array($s['dni'] ?? null)) $list[] = $s;
        }
        $nas = load($storeFile)['harmonogramy'];
        usort($nas, fn($a, $b) => strcmp($a['dodano'] ?? '', $b['dodano'] ?? ''));
        $days = [];
        foreach (array_merge($list, $nas) as $s) {
            foreach (array_keys($days) as $k) if ($k >= $s['od'] && $k <= $s['do']) unset($days[$k]);
            foreach ($s['dni'] as $k => $v) if ($k >= $s['od'] && $k <= $s['do'] && is_string($v)) $days[$k] = $v;
        }
        ksort($days);
        $NAZ = ['M' => 'zmieszane', 'P' => 'plastik i metale', 'S' => 'szkło', 'B' => 'bio', 'K' => 'papier', 'W' => 'wielkogabaryty', 'T' => 'tekstylia'];
        $KR = ['P' => 'plastik', 'K' => 'papier'];
        $EMO = ['M' => '🗑️', 'P' => '♻️', 'S' => '🍾', 'B' => '🥬', 'K' => '📰', 'W' => '🛋️', 'T' => '👕'];
        $NA = ['niedzielę', 'poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę'];
        $ev = [];
        $from = new DateTime('-45 days');
        foreach ($days as $k => $v) {
            $c = array_values(array_filter(str_split($v), fn($x) => isset($NAZ[$x])));
            if (!$c) continue;
            usort($c, fn($a, $b) => strpos(FRACTIONS, $a) <=> strpos(FRACTIONS, $b));
            $d = new DateTime($k);
            $t = (clone $d)->modify('-1 day')->setTime(18, 0);
            $ev[] = [$t, $k, 'Jutro wywóz: ' . implode(' + ', array_map(fn($x) => $NAZ[$x], $c)), implode('', array_map(fn($x) => $EMO[$x], $c)), 'Pojemniki i worki wystaw w dniu wywozu do godz. 7:00 przed posesję.'];
            $a2 = array_values(array_filter($c, fn($x) => isset($KR[$x])));
            $wd = (int) $d->format('w');
            if ($a2 && $wd >= 1 && $wd <= 5) {
                $s2 = (clone $d)->modify('-' . ($wd + 1) . ' days')->setTime(10, 0);
                $ev[] = [$s2, $k . '-A', 'Przygotuj na ' . $NA[$wd] . ' ' . implode(' + ', array_map(fn($x) => $KR[$x], $a2)), implode('', array_map(fn($x) => $EMO[$x], $a2)), 'Wywóz ' . $d->format('j.m') . ' (do godz. 7:00 przed posesję).'];
            }
        }
        usort($ev, fn($a, $b) => $a[0] <=> $b[0]);
        $seq = (int) floor((time() - mktime(0, 0, 0, 1, 1, 2026)) / 86400);
        $stamp = gmdate('Ymd\THis\Z');
        $L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wywoz smieci//PL', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Wywóz śmieci', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
        foreach ($ev as [$t, $uid, $title, $em, $desc]) {
            if ($t < $from) continue;
            $e = (clone $t)->modify('+15 minutes');
            array_push($L, 'BEGIN:VEVENT', 'UID:smieci-' . $uid . '@local', 'SEQUENCE:' . $seq, 'DTSTAMP:' . $stamp,
                'DTSTART:' . $t->format('Ymd\THis'), 'DTEND:' . $e->format('Ymd\THis'), 'SUMMARY:' . $em . ' ' . $title, 'DESCRIPTION:' . $desc,
                'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Wywóz śmieci', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
        }
        $L[] = 'END:VCALENDAR';
        header('Content-Type: text/calendar; charset=utf-8');
        header('Content-Disposition: inline; filename="wywoz-smieci.ics"');
        echo implode("\r\n", $L) . "\r\n";
        exit;
    }
}
fail('Nieznane polecenie.', 404);
