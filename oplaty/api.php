<?php
/*
 * Opłaty – synchronizacja kosztów domu między telefonami i komputerem (Synology Web Station + PHP 7.4+).
 * Bez bazy danych: jeden plik JSON w folderze o losowej nazwie, zapisywany pod blokadą.
 *
 * Dane to dokumenty {klucz: {u: znacznik czasu, data | deleted}}: ustawienia, każda kategoria,
 * każdy wpis kosztu, każdy miesiąc (wpłata), notatka roku, licznik i odczyt osobno.
 * Urządzenie wysyła zmienione dokumenty, serwer zostawia nowszą wersję każdego z nich i odsyła całość.
 * Dzięki temu koszty dopisane w tym samym czasie na dwóch telefonach, także bez internetu, zostają oba.
 *
 *   GET  api.php?a=ping        czy serwer działa i czy ustalono hasło (bez hasła)
 *   POST api.php?a=haslo       {haslo} – ustalenie hasła przy pierwszym uruchomieniu
 *   POST api.php?a=zmien       {nowe}  – zmiana hasła (wymaga obecnego)
 *   GET  api.php?a=dane&rev=N  wszystkie dokumenty albo {same:true}, jeśli nic się nie zmieniło
 *   POST api.php?a=dane        {docs:{...}} -> scalone dokumenty
 * Hasło w nagłówku X-Haslo (zakodowane jak w adresie). Instrukcja: INSTALACJA.md.
 */
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');
date_default_timezone_set('Europe/Warsaw');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// Files start with a PHP guard line, so the web server never shows them as text.
const GUARD = "<?php http_response_code(404); exit; ?>\n";
const KEY_RE = '/^(settings|[kwmylo]-[A-Za-z0-9_-]{1,40})$/';

function out(array $body, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(string $msg, int $code = 400, string $err = 'error'): void
{
    out(['ok' => false, 'error' => $err, 'message' => $msg], $code);
}
function readGuarded(string $file): string
{
    $raw = is_file($file) ? (string) file_get_contents($file) : '';
    $nl = strpos($raw, "\n");
    return $nl === false ? '' : substr($raw, $nl + 1);
}

/* ---------- storage folder with a random name, created on first use ---------- */
$dir = __DIR__;
$cfgFile = $dir . '/config.local.php';
if (!is_file($cfgFile)) {
    if (!is_writable($dir)) fail('Serwer nie może zapisywać w folderze aplikacji. W File Station nadaj grupie „http” prawo odczytu i zapisu do folderu oplaty (INSTALACJA.md, krok 2).', 500, 'not_writable');
    file_put_contents($cfgFile, "<?php return ['data' => 'data-" . bin2hex(random_bytes(12)) . "'];\n");
}
$cfg = require $cfgFile;
$dataDir = $dir . '/' . $cfg['data'];
if (!is_dir($dataDir)) {
    @mkdir($dataDir . '/kopie', 0770, true);
    @file_put_contents($dataDir . '/index.html', '');
    @file_put_contents($dataDir . '/.htaccess', "Require all denied\n");
    if (!is_dir($dataDir)) fail('Nie udało się utworzyć folderu na dane. Sprawdź uprawnienia grupy „http” do folderu oplaty.', 500, 'not_writable');
}
$storeFile = $dataDir . '/dane.php';
$passFile = $dataDir . '/haslo.php';

function hasPass(string $passFile): bool
{
    return trim(readGuarded($passFile)) !== '';
}
function givenPass(): string
{
    return rawurldecode((string) ($_SERVER['HTTP_X_HASLO'] ?? ''));
}
function needPass(string $passFile): void
{
    if (!hasPass($passFile)) fail('Najpierw ustal hasło.', 401, 'no_password');
    if (!password_verify(givenPass(), trim(readGuarded($passFile)))) {
        sleep(1);
        fail('Nieprawidłowe hasło.', 401, 'unauthorized');
    }
}
function body(): array
{
    $raw = file_get_contents('php://input', false, null, 0, 8 * 1024 * 1024 + 1);
    if ($raw === false || strlen($raw) > 8 * 1024 * 1024) fail('Za dużo danych naraz.', 413, 'too_large');
    $b = json_decode($raw, true);
    if (!is_array($b)) fail('Niepoprawne dane.');
    return $b;
}

$a = (string) ($_GET['a'] ?? '');
$isPost = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';

if ($a === 'ping') out(['ok' => true, 'app' => 'oplaty', 'api' => 1, 'haslo' => hasPass($passFile)]);

if ($a === 'haslo' && $isPost) {
    $lock = fopen($dataDir . '/.lock', 'c');
    if ($lock) flock($lock, LOCK_EX);
    if (hasPass($passFile)) fail('Hasło jest już ustalone.', 409, 'exists');
    $p = (string) (body()['haslo'] ?? '');
    if (strlen($p) < 6) fail('Hasło musi mieć co najmniej 6 znaków.');
    file_put_contents($passFile, GUARD . password_hash($p, PASSWORD_DEFAULT));
    out(['ok' => true]);
}

if ($a === 'zmien' && $isPost) {
    needPass($passFile);
    $n = (string) (body()['nowe'] ?? '');
    if (strlen($n) < 6) fail('Nowe hasło musi mieć co najmniej 6 znaków.');
    file_put_contents($passFile, GUARD . password_hash($n, PASSWORD_DEFAULT));
    out(['ok' => true]);
}

if ($a !== 'dane') fail('Nieznane polecenie.', 404);
needPass($passFile);

$fp = @fopen($storeFile, 'c+');
if (!$fp) fail('Brak prawa zapisu w folderze z danymi.', 500, 'not_writable');
flock($fp, LOCK_EX);
$raw = stream_get_contents($fp);
$store = null;
if (is_string($raw) && $raw !== '') {
    $nl = strpos($raw, "\n");
    $store = json_decode($nl === false ? '' : substr($raw, $nl + 1), true);
}
if (!is_array($store)) $store = ['rev' => 0, 'docs' => []];
if (!is_array($store['docs'] ?? null)) $store['docs'] = [];
$store['rev'] = (int) ($store['rev'] ?? 0);

function send(array $store): void
{
    out(['ok' => true, 'rev' => $store['rev'], 'docs' => (object) $store['docs']]);
}

if (!$isPost) {
    flock($fp, LOCK_UN);
    fclose($fp);
    if (isset($_GET['rev']) && (int) $_GET['rev'] === $store['rev']) out(['ok' => true, 'rev' => $store['rev'], 'same' => true]);
    send($store);
}

$in = body();
if (!is_array($in['docs'] ?? null)) fail('Niepoprawne dane.');
$changed = false;
foreach ($in['docs'] as $k => $d) {
    if (!is_string($k) || !preg_match(KEY_RE, $k)) continue;
    if (!is_array($d) || !isset($d['u']) || !is_numeric($d['u'])) continue;
    $u = (float) $d['u'];
    $deleted = !empty($d['deleted']);
    if (!$deleted && !is_array($d['data'] ?? null)) continue;
    if (!$deleted && strlen(json_encode($d['data'])) > 20000) continue;
    $cur = $store['docs'][$k] ?? null;
    if ($cur === null || $u > (float) ($cur['u'] ?? 0)) {
        $store['docs'][$k] = $deleted ? ['u' => $u, 'deleted' => true] : ['u' => $u, 'data' => $d['data']];
        $changed = true;
    }
}
if ($changed) {
    $store['rev']++;
    $json = json_encode(['rev' => $store['rev'], 'docs' => (object) $store['docs']], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, GUARD . $json);
    fflush($fp);
    // a dated copy once a day, last 30 days
    $bakDir = $dataDir . '/kopie';
    if (!is_dir($bakDir)) @mkdir($bakDir, 0770);
    $bak = $bakDir . '/dane-' . date('Y-m-d') . '.php';
    if (!is_file($bak)) {
        @file_put_contents($bak, GUARD . $json);
        $old = glob($bakDir . '/dane-*.php') ?: [];
        sort($old);
        foreach (array_slice($old, 0, max(0, count($old) - 30)) as $f) @unlink($f);
    }
}
flock($fp, LOCK_UN);
fclose($fp);
send($store);
