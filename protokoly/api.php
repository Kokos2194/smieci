<?php
/*
 * Protokoły odbioru robót – serwer na NAS Synology (Web Station + PHP 7.4+). Bez bazy danych.
 *
 *  - wspólne dane telefonu i komputera: jeden plik data-…/stan.php z dokumentami {klucz: {u: czas zmiany, data | deleted}}.
 *    Każde urządzenie wysyła swoje dokumenty, serwer zostawia nowszą wersję każdego (budowa, wykonawca, protokół osobno);
 *  - archiwum PDF: wystawione protokoły trafiają do folderów Miasto/Budowa/Wykonawca;
 *  - codzienna kopia danych (30 dni).
 *
 *   GET  api.php?a=ping                 czy serwer działa, czy ustalono hasło (bez hasła)
 *   POST api.php?a=haslo  {nowe[,stare]} ustalenie lub zmiana hasła
 *   GET  api.php?a=sync&rev=N           wszystkie dokumenty albo {same:true}
 *   POST api.php?a=sync   {docs:{...}}   scalone dokumenty
 *   POST api.php?a=pdf    {folder:[...], nazwa, dane(base64)}  zapis PDF w archiwum
 *   POST api.php?a=plik&f[]=…&nazwa=…  (treść: plik)  zapis skanu (zdjęcie/PDF) w archiwum
 *   GET  api.php?a=plik&p=Miasto/Budowa/Wykonawca/plik  odczyt skanu
 *   POST api.php?a=ai-klucz {klucz}      klucz API Anthropic do odczytu skanów (pusty = usuń)
 *   POST api.php?a=ai-odczyt {pliki:[{typ,dane}], budowy, wykonawcy}  odczyt skanu przez Claude
 * Hasło w nagłówku X-Protokoly-Key. Instrukcja: INSTALACJA.md.
 */
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');
date_default_timezone_set('Europe/Warsaw');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const GUARD = "<?php http_response_code(404); exit; ?>\n";   // data files are .php so they are never served as text
const MAX_BODY = 30 * 1024 * 1024;

function out(int $code, array $body): void
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function readGuarded(string $f)
{
    $raw = @file_get_contents($f);
    if (!is_string($raw) || $raw === '') return null;
    $nl = strpos($raw, "\n");
    return json_decode($nl === false ? '' : substr($raw, $nl + 1));
}
function writeGuarded(string $f, $data): bool
{
    return @file_put_contents($f, GUARD . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX) !== false;
}
// one folder or file name: no slashes, no characters Windows/SMB cannot show
function safeName(string $s, int $max = 80): string
{
    $s = preg_replace('/[\x00-\x1F\x7F\/\\\\:*?"<>|]+/u', ' ', $s) ?? '';
    $s = trim(preg_replace('/\s+/u', ' ', $s) ?? '', " .\t");
    if (function_exists('mb_substr')) $s = mb_substr($s, 0, $max, 'UTF-8');
    else { preg_match('/^.{0,' . $max . '}/us', $s, $m); $s = $m[0] ?? ''; }
    $s = trim($s, " .");
    return $s === '' ? '_' : $s;
}

/* ---------- configuration: data folder with a random name (Nginx on Synology ignores .htaccess) ---------- */
$dir = __DIR__;
$cfgFile = $dir . '/config.local.php';
if (!is_file($cfgFile)) {
    if (!is_writable($dir)) out(500, ['error' => 'not_writable', 'message' => 'Serwer nie może zapisywać w folderze aplikacji. W File Station nadaj grupie „http” prawo odczytu i zapisu do folderu protokoly (INSTALACJA.md, krok 2).']);
    file_put_contents($cfgFile, "<?php\n// Utworzone automatycznie. Nie usuwaj: wskazuje folder z danymi.\n// Archiwum PDF można przenieść do innego folderu udostępnionego, np.:\n// 'archiwum' => '/volume1/Protokoly',\nreturn [\n  'data' => 'data-" . bin2hex(random_bytes(12)) . "',\n];\n");
}
$cfg = require $cfgFile;
if (!is_array($cfg) || empty($cfg['data'])) out(500, ['error' => 'config', 'message' => 'Plik config.local.php jest uszkodzony.']);
$dataDir = $dir . '/' . $cfg['data'];
if (!is_dir($dataDir) && !@mkdir($dataDir, 0770, true)) out(500, ['error' => 'not_writable', 'message' => 'Nie mogę utworzyć folderu na dane. Sprawdź uprawnienia grupy „http” (INSTALACJA.md, krok 2).']);
$archDir = rtrim((string)($cfg['archiwum'] ?? ($dataDir . '/archiwum')), '/');
$passFile = $dataDir . '/haslo.php';

$a = (string)($_GET['a'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pass = readGuarded($passFile);
$hasPass = is_object($pass) && !empty($pass->hash);

$aiFile = $dataDir . '/ai.php';
function aiKey(array $cfg, string $aiFile): string
{
    if (!empty($cfg['anthropic_key']) && is_string($cfg['anthropic_key'])) return $cfg['anthropic_key'];
    $j = readGuarded($aiFile);
    return is_object($j) && isset($j->key) && is_string($j->key) ? $j->key : '';
}
if ($a === 'ping') out(200, ['app' => 'protokoly', 'api' => 1, 'haslo' => $hasPass, 'ai' => aiKey($cfg, $aiFile) !== '']);

function body(): object
{
    $b = file_get_contents('php://input', false, null, 0, MAX_BODY + 1);
    if ($b === false || strlen($b) > MAX_BODY) out(413, ['error' => 'too_large', 'message' => 'Za duży plik.']);
    $j = json_decode($b);
    if (!is_object($j)) out(400, ['error' => 'bad_request']);
    return $j;
}
function authed($pass): bool
{
    $key = $_SERVER['HTTP_X_PROTOKOLY_KEY'] ?? '';
    return is_string($key) && $key !== '' && is_object($pass) && password_verify($key, (string)$pass->hash);
}

if ($a === 'haslo' && $method === 'POST') {
    $in = body();
    $new = is_string($in->nowe ?? null) ? $in->nowe : '';
    if (strlen($new) < 6) out(400, ['error' => 'short', 'message' => 'Hasło musi mieć co najmniej 6 znaków.']);
    if ($hasPass && !authed($pass)) { usleep(800000); out(401, ['error' => 'unauthorized', 'message' => 'Obecne hasło się nie zgadza.']); }
    if (!writeGuarded($passFile, ['hash' => password_hash($new, PASSWORD_DEFAULT), 'at' => date('c')])) out(500, ['error' => 'not_writable', 'message' => 'Nie mogę zapisać hasła. Sprawdź uprawnienia grupy „http”.']);
    out(200, ['ok' => true]);
}

if (!$hasPass) out(403, ['error' => 'no_password', 'message' => 'Najpierw ustal hasło w aplikacji (Ustawienia → Serwer NAS).']);
if (!authed($pass)) { usleep(800000); out(401, ['error' => 'unauthorized', 'message' => 'Złe hasło.']); }

/* ---------- sync ---------- */
if ($a === 'sync') {
    $file = $dataDir . '/stan.php';
    $fp = @fopen($file, 'c+');
    if (!$fp) out(500, ['error' => 'not_writable', 'message' => 'Brak prawa zapisu w folderze danych.']);
    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $store = null;
    if (is_string($raw) && $raw !== '') { $nl = strpos($raw, "\n"); $store = json_decode($nl === false ? '' : substr($raw, $nl + 1)); }
    if (!is_object($store)) $store = (object)['rev' => 0, 'docs' => new stdClass()];
    if (!isset($store->docs) || !is_object($store->docs)) $store->docs = new stdClass();
    $store->rev = (int)($store->rev ?? 0);

    if ($method === 'GET') {
        flock($fp, LOCK_UN); fclose($fp);
        if (isset($_GET['rev']) && (int)$_GET['rev'] === $store->rev) out(200, ['rev' => $store->rev, 'same' => true]);
        out(200, (array)$store);
    }
    if ($method !== 'POST') { flock($fp, LOCK_UN); fclose($fp); out(405, ['error' => 'method']); }
    $in = body();
    if (!isset($in->docs) || !is_object($in->docs)) { flock($fp, LOCK_UN); fclose($fp); out(400, ['error' => 'bad_request']); }
    $changed = false;
    foreach ($in->docs as $k => $d) {
        if (!is_string($k) || !preg_match('/^(settings|[scp]-[A-Za-z0-9_-]{1,48})$/', $k)) continue;
        if (!is_object($d) || !isset($d->u) || !is_numeric($d->u)) continue;
        $u = (float)$d->u;
        $deleted = !empty($d->deleted);
        if (!$deleted && (!isset($d->data) || !is_object($d->data))) continue;
        $cur = $store->docs->{$k} ?? null;
        if ($cur === null || $u > (float)($cur->u ?? 0)) {
            $store->docs->{$k} = $deleted ? (object)['u' => $u, 'deleted' => true] : (object)['u' => $u, 'data' => $d->data];
            $changed = true;
        }
    }
    if ($changed) {
        $store->rev++;
        $json = json_encode($store, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        ftruncate($fp, 0); rewind($fp); fwrite($fp, GUARD . $json); fflush($fp);
        $bdir = $dataDir . '/kopie';
        if (!is_dir($bdir)) @mkdir($bdir, 0770, true);
        $bak = $bdir . '/stan-' . date('Y-m-d') . '.php';
        @file_put_contents($bak, GUARD . $json);   // the day's last state
        foreach (glob($bdir . '/stan-*.php') ?: [] as $f) if (filemtime($f) < time() - 30 * 86400) @unlink($f);
    }
    flock($fp, LOCK_UN); fclose($fp);
    out(200, (array)$store);
}

/* ---------- PDF archive ---------- */
if ($a === 'pdf' && $method === 'POST') {
    $in = body();
    $parts = is_array($in->folder ?? null) ? $in->folder : [];
    if (count($parts) < 1 || count($parts) > 4) out(400, ['error' => 'bad_request']);
    $rel = [];
    foreach ($parts as $p) $rel[] = safeName(is_string($p) ? $p : '');
    $name = safeName(is_string($in->nazwa ?? null) ? preg_replace('/\.pdf$/i', '', $in->nazwa) : '', 120) . '.pdf';
    $data = base64_decode(is_string($in->dane ?? null) ? $in->dane : '', true);
    if (!is_string($data) || strncmp($data, '%PDF', 4) !== 0) out(400, ['error' => 'not_pdf', 'message' => 'To nie jest plik PDF.']);
    $target = $archDir . '/' . implode('/', $rel);
    if (!is_dir($target) && !@mkdir($target, 0775, true)) out(500, ['error' => 'not_writable', 'message' => 'Nie mogę utworzyć folderu archiwum: ' . $target]);
    if (@file_put_contents($target . '/' . $name, $data, LOCK_EX) === false) out(500, ['error' => 'not_writable', 'message' => 'Nie mogę zapisać pliku w archiwum.']);
    out(200, ['ok' => true, 'plik' => implode('/', $rel) . '/' . $name]);
}

/* ---------- scans (photos and PDFs of protocols made by others), stored in the same archive ---------- */
const SCAN_TYPES = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'pdf' => 'application/pdf'];
function sniff(string $d): string
{
    if (strncmp($d, "\xFF\xD8\xFF", 3) === 0) return 'jpg';
    if (strncmp($d, "\x89PNG", 4) === 0) return 'png';
    if (strncmp($d, 'RIFF', 4) === 0 && substr($d, 8, 4) === 'WEBP') return 'webp';
    if (strncmp($d, '%PDF', 4) === 0) return 'pdf';
    return '';
}
if ($a === 'plik' && $method === 'POST') {
    $parts = $_GET['f'] ?? [];
    if (!is_array($parts) || count($parts) < 1 || count($parts) > 4) out(400, ['error' => 'bad_request']);
    $rel = [];
    foreach ($parts as $p) $rel[] = safeName(is_string($p) ? $p : '');
    $data = file_get_contents('php://input', false, null, 0, MAX_BODY + 1);
    if (!is_string($data) || $data === '') out(400, ['error' => 'empty', 'message' => 'Pusty plik. Jeśli skan jest duży, zwiększ post_max_size w PHP (INSTALACJA.md).']);
    if (strlen($data) > MAX_BODY) out(413, ['error' => 'too_large', 'message' => 'Plik jest za duży (max 30 MB).']);
    $ext = sniff($data);
    if ($ext === '') out(400, ['error' => 'type', 'message' => 'Skan musi być zdjęciem (JPG, PNG, WEBP) albo PDF-em.']);
    $name = safeName(is_string($_GET['nazwa'] ?? null) ? $_GET['nazwa'] : 'skan', 120) . '.' . $ext;
    $target = $archDir . '/' . implode('/', $rel);
    if (!is_dir($target) && !@mkdir($target, 0775, true)) out(500, ['error' => 'not_writable', 'message' => 'Nie mogę utworzyć folderu archiwum: ' . $target]);
    if (@file_put_contents($target . '/' . $name, $data, LOCK_EX) === false) out(500, ['error' => 'not_writable', 'message' => 'Nie mogę zapisać skanu w archiwum.']);
    out(200, ['ok' => true, 'plik' => implode('/', $rel) . '/' . $name]);
}
if ($a === 'plik' && $method === 'GET') {
    $p = (string)($_GET['p'] ?? '');
    $segs = explode('/', $p);
    if (count($segs) < 2 || count($segs) > 5) out(400, ['error' => 'bad_request']);
    foreach ($segs as $s) if ($s === '' || $s !== safeName($s, 200)) out(400, ['error' => 'bad_request']);   // no "..", no odd characters
    $ext = strtolower(pathinfo($p, PATHINFO_EXTENSION));
    $file = $archDir . '/' . $p;
    if (!isset(SCAN_TYPES[$ext]) || !is_file($file)) out(404, ['error' => 'not_found']);
    header('Content-Type: ' . SCAN_TYPES[$ext]);
    header('Content-Length: ' . (string)filesize($file));
    readfile($file);
    exit;
}

/* ---------- reading scans with Claude (Anthropic API): handwriting included ---------- */
// Raw HTTP on purpose: the app is a folder copied to the NAS, without Composer, so the PHP SDK is not used here.
const AI_MODEL = 'claude-opus-5-5';
if ($a === 'ai-klucz' && $method === 'POST') {
    $in = body();
    $k = trim(is_string($in->klucz ?? null) ? $in->klucz : '');
    if ($k === '') { @unlink($aiFile); out(200, ['ok' => true, 'ai' => aiKey($cfg, $aiFile) !== '']); }
    if (!preg_match('/^sk-ant-[A-Za-z0-9_\-]{20,}$/', $k)) out(400, ['error' => 'bad_key', 'message' => 'To nie wygląda na klucz API Anthropic (zaczyna się od sk-ant-).']);
    if (!writeGuarded($aiFile, ['key' => $k, 'at' => date('c')])) out(500, ['error' => 'not_writable', 'message' => 'Nie mogę zapisać klucza.']);
    out(200, ['ok' => true, 'ai' => true]);
}
function aiCall(string $key, string $url, array $req): array
{
    $body = json_encode($req, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $headers = ['Content-Type: application/json', 'x-api-key: ' . $key, 'anthropic-version: 2026-10-21', 'anthropic-beta: server-side-fallback-2026-07-01'];
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => $headers, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 170, CURLOPT_CONNECTTIMEOUT => 15]);
        $res = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($res === false) return [0, null, $err];
    } else {
        $ctx = stream_context_create(['http' => ['method' => 'POST', 'header' => implode("\r\n", $headers), 'content' => $body, 'timeout' => 170, 'ignore_errors' => true]]);
        $res = @file_get_contents($url, false, $ctx);
        if ($res === false) return [0, null, 'brak połączenia'];
        $code = 0;
        foreach ($http_response_header ?? [] as $h) if (preg_match('#^HTTP/\S+\s+(\d+)#', $h, $m)) $code = (int)$m[1];
    }
    return [$code, json_decode((string)$res, true), ''];
}
if ($a === 'ai-odczyt' && $method === 'POST') {
    @set_time_limit(200);
    $key = aiKey($cfg, $aiFile);
    if ($key === '') out(409, ['error' => 'no_key', 'message' => 'Brak klucza API Anthropic (Ustawienia → Odczyt skanów przez Claude).']);
    $in = body();
    $content = [];
    foreach (is_array($in->pliki ?? null) ? array_slice($in->pliki, 0, 8) : [] as $f) {
        $typ = is_string($f->typ ?? null) ? $f->typ : '';
        $dane = is_string($f->dane ?? null) ? preg_replace('/\s+/', '', $f->dane) : '';
        if ($dane === '') continue;
        if ($typ === 'application/pdf') $content[] = ['type' => 'document', 'source' => ['type' => 'base64', 'media_type' => 'application/pdf', 'data' => $dane]];
        elseif (in_array($typ, ['image/jpeg', 'image/png', 'image/webp'], true)) $content[] = ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => $typ, 'data' => $dane]];
    }
    if (!$content) out(400, ['error' => 'empty', 'message' => 'Brak pliku skanu.']);
    $ctxJson = json_encode(['dzisiaj' => date('Y-m-d'), 'budowy' => $in->budowy ?? [], 'wykonawcy' => $in->wykonawcy ?? []], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $content[] = ['type' => 'text', 'text' => "Znane budowy i wykonawcy (wybieraj id tylko z tej listy):\n" . $ctxJson . "\n\nOdczytaj ten protokół i zwróć pola według schematu."];
    $S = fn(string $d) => ['anyOf' => [['type' => 'string'], ['type' => 'null']], 'description' => $d];
    $N = fn(string $d) => ['anyOf' => [['type' => 'number'], ['type' => 'null']], 'description' => $d];
    $props = [
        'budowa_id' => $S('id budowy z listy, gdy pasuje symbol lub adres; inaczej null'),
        'budowa_symbol' => $S('symbol budowy z protokołu, np. B6'),
        'budowa_adres' => $S('Budowa /adres/ jak w protokole'),
        'obiekt' => $S('Obiekt /symbol/ jak w protokole'),
        'wykonawca_id' => $S('id wykonawcy z listy, gdy pasuje firma lub osoba; inaczej null'),
        'wykonawca_firma' => $S('1) Wykonawca: nazwa firmy'),
        'wykonawca_kontakt' => $S('tel. Kontaktowy Wykonawcy: osoba lub telefon'),
        'kierownik' => $S('2) Kierownik budowy'),
        'inspektor' => $S('3) Inspektor nadzoru'),
        'numer' => ['anyOf' => [['type' => 'integer'], ['type' => 'null']], 'description' => 'numer protokołu'],
        'data' => $S('Z DNIA, format RRRR-MM-DD'),
        'okres_od' => $S('roboty od dnia, RRRR-MM-DD'),
        'okres_do' => $S('roboty do dnia, RRRR-MM-DD'),
        'pozycje' => ['type' => 'array', 'description' => 'roboty z tabeli na stronie 1', 'items' => ['type' => 'object', 'additionalProperties' => false, 'required' => ['nazwa', 'kwota'], 'properties' => ['nazwa' => ['type' => 'string'], 'kwota' => $N('kwota w zł')]]],
        'obciazenia_opis' => $S('opis obciążeń, np. prąd, Toi-Toi'),
        'obciazenia' => $N('obciążenia razem w zł (poz. II)'),
        'kol3' => $N('kolumna 3, wiersz Razem, zł'),
        'kol5' => $N('kolumna 5 (od początku budowy), wiersz Razem, zł'),
        'kol6' => $N('kolumna 6 (wg ostatniego protokołu), wiersz Razem, zł'),
        'kol7' => $N('kolumna 7 (w okresie rozliczeniowym), wiersz Razem, zł; gdy nie ma strony 2: suma pozycji'),
        'wstrzymania' => $N('wstrzymania w zł'),
        'do_wyplaty' => $N('do wypłaty netto w zł'),
        'niepewne' => ['type' => 'array', 'items' => ['type' => 'string', 'enum' => ['budowa', 'wykonawca', 'numer', 'data', 'okres_od', 'okres_do', 'kol5', 'kol6', 'kol7', 'obciazenia', 'do_wyplaty']], 'description' => 'pola odczytane z wątpliwościami'],
        'uwagi' => ['type' => 'string', 'description' => 'krótko po polsku: co było nieczytelne, przekreślone albo się nie sumuje; pusty tekst, gdy nic'],
    ];
    $system = "Odczytujesz zeskanowane albo sfotografowane protokoły odbioru etapu robót budowlanych (polski druk z Excela, często wypełniony ręcznie). "
        . "Strona 1: nagłówek, tabela robót (I.), obciążenia (II.), Razem (III. = roboty minus obciążenia). Strona 2 (często obrócona): zestawienie z kolumnami 3–7, wiersz Razem, wstrzymania, obciążenia, do wypłaty netto. "
        . "Zasady: przekreślone wartości pomijaj i bierz te ważne, dopisane obok. Kwoty to złote: „45.125,-” = 45125, „10.000,-” = 10000, „0,00” = 0. Daty zapisuj RRRR-MM-DD, rok dwucyfrowy to 20xx. "
        . "Sprawdzaj rachunki (kol. 5 = kol. 6 + kol. 7; do wypłaty = kol. 7 − wstrzymania − obciążenia; Razem str. 1 = suma robót − obciążenia) i opisz niezgodności w uwagach. "
        . "budowa_id i wykonawca_id wybieraj tylko z podanej listy, gdy pasują (pismo odręczne bywa niewyraźne: porównuj symbol, adres, nazwisko, firmę); gdy nie pasuje nic, daj null i przepisz nazwy. "
        . "Nie zgaduj: czego nie da się odczytać, daj null. Wątpliwe pola wpisz do niepewne.";
    $req = [
        'model' => AI_MODEL,
        'max_tokens' => 16000,
        'fallbacks' => 'default',
        'output_config' => ['effort' => 'medium', 'format' => ['type' => 'json_schema', 'schema' => ['type' => 'object', 'additionalProperties' => false, 'required' => array_keys($props), 'properties' => $props]]],
        'system' => $system,
        'messages' => [['role' => 'user', 'content' => $content]],
    ];
    [$code, $j, $err] = aiCall($key, (string)($cfg['anthropic_url'] ?? 'https://api.anthropic.com/v1/messages'), $req);
    if ($code === 0) out(502, ['error' => 'ai_offline', 'message' => 'NAS nie połączył się z Anthropic: ' . $err]);
    if ($code === 401) out(502, ['error' => 'ai_key', 'message' => 'Klucz API Anthropic jest nieprawidłowy albo wyłączony.']);
    if ($code !== 200 || !is_array($j)) out(502, ['error' => 'ai_error', 'message' => 'Błąd odczytu (' . $code . '): ' . (is_array($j) ? (string)($j['error']['message'] ?? '') : '')]);
    if (($j['stop_reason'] ?? '') === 'refusal') out(502, ['error' => 'ai_refusal', 'message' => 'Model odmówił odczytu tego pliku.']);
    $text = '';
    foreach ($j['content'] ?? [] as $b) if (($b['type'] ?? '') === 'text') $text .= $b['text'];
    $data = json_decode($text, true);
    if (!is_array($data)) out(502, ['error' => 'ai_format', 'message' => ($j['stop_reason'] ?? '') === 'max_tokens' ? 'Odpowiedź za długa.' : 'Nie udało się odczytać odpowiedzi.']);
    out(200, ['ok' => true, 'dane' => $data, 'model' => $j['model'] ?? AI_MODEL, 'usage' => $j['usage'] ?? null]);
}

out(400, ['error' => 'bad_request']);
