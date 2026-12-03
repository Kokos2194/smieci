<?php
/*
 * Delegacje: synchronizacja danych między urządzeniami (np. Synology Web Station, PHP 7.4+).
 *
 * Dane: jeden plik (domyślnie data/state.php) z dokumentami {klucz: {u: znacznik czasu, data | deleted}}.
 * Każde urządzenie wysyła swoje dokumenty, serwer zostawia nowszą wersję każdego z nich
 * (ostatni zapis wygrywa osobno dla każdego wyjazdu, delegacji i ustawień) i odsyła całość.
 *
 *   GET  api.php?ping=1   czy serwer działa (bez hasła)
 *   GET  api.php?rev=N    wszystkie dokumenty albo {same:true}, jeśli nic się nie zmieniło od wersji N
 *   POST api.php          {docs:{...}} -> scalone dokumenty
 * Hasło w nagłówku X-Delegacje-Key, ustawiane w config.php (wzór: config.sample.php).
 */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function out(int $code, $body): void { http_response_code($code); echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }

$cfgFile = __DIR__ . '/config.php';
if (isset($_GET['ping'])) out(200, ['app' => 'delegacje', 'api' => 1, 'configured' => is_file($cfgFile)]);
if (!is_file($cfgFile)) out(503, ['error' => 'not_configured']);
$cfg = require $cfgFile;
$pass = is_array($cfg) ? ($cfg['password'] ?? '') : '';
if (!is_string($pass) || strlen($pass) < 8 || $pass === 'ZMIEN-TO-HASLO') out(503, ['error' => 'weak_password']);
$key = $_SERVER['HTTP_X_DELEGACJE_KEY'] ?? '';
if (!is_string($key) || !hash_equals($pass, $key)) { usleep(800000); out(401, ['error' => 'unauthorized']); }

$dir = rtrim((string)($cfg['data_dir'] ?? (__DIR__ . '/data')), '/');
if (!is_dir($dir) && !@mkdir($dir, 0770, true)) out(500, ['error' => 'no_data_dir', 'message' => 'Nie mogę utworzyć folderu na dane: ' . $dir]);
$file = $dir . '/state.php';
$fp = @fopen($file, 'c+');
if (!$fp) out(500, ['error' => 'not_writable', 'message' => 'Brak prawa zapisu w folderze: ' . $dir]);
flock($fp, LOCK_EX);

// The file starts with a PHP guard line so that it is never served as plain text.
const GUARD = "<?php http_response_code(404); exit; ?>\n";
$raw = stream_get_contents($fp);
$store = null;
if (is_string($raw) && $raw !== '') { $nl = strpos($raw, "\n"); $store = json_decode($nl === false ? '' : substr($raw, $nl + 1)); }
if (!is_object($store)) $store = (object)['rev' => 0, 'docs' => new stdClass()];
if (!isset($store->docs) || !is_object($store->docs)) $store->docs = new stdClass();
$store->rev = (int)($store->rev ?? 0);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') {
  flock($fp, LOCK_UN); fclose($fp);
  if (isset($_GET['rev']) && (int)$_GET['rev'] === $store->rev) out(200, ['rev' => $store->rev, 'same' => true]);
  out(200, $store);
}
if ($method !== 'POST') { flock($fp, LOCK_UN); fclose($fp); out(405, ['error' => 'method']); }

$body = file_get_contents('php://input', false, null, 0, 4 * 1024 * 1024 + 1);
if ($body === false || strlen($body) > 4 * 1024 * 1024) { flock($fp, LOCK_UN); fclose($fp); out(413, ['error' => 'too_large']); }
$in = json_decode($body);
if (!is_object($in) || !isset($in->docs) || !is_object($in->docs)) { flock($fp, LOCK_UN); fclose($fp); out(400, ['error' => 'bad_request']); }

$changed = false;
foreach ($in->docs as $k => $d) {
  if (!is_string($k) || !preg_match('/^(settings|prefs|[dt]-[A-Za-z0-9_-]{1,48})$/', $k)) continue;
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
  // a dated copy once a day, kept for 30 days
  $bak = $dir . '/backup-' . date('Y-m-d') . '.php';
  if (!is_file($bak)) { @file_put_contents($bak, GUARD . $json); foreach (glob($dir . '/backup-*.php') ?: [] as $f) if (filemtime($f) < time() - 30 * 86400) @unlink($f); }
}
flock($fp, LOCK_UN); fclose($fp);
out(200, $store);
