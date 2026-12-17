<?php
/*
 * Zakupy w pracy – serwer na NAS Synology (Web Station + PHP + SQLite).
 * Dwa działy: Fimal (zwykła lista do odhaczenia) i Inne (zamówione → dostarczone, linki, notatki).
 * Zmiany na żywo (Server-Sent Events), powiadomienia Web Push (VAPID, szyfrowanie aes128gcm –
 * bez zewnętrznych bibliotek), odczyt kartki przez Claude. Kod oparty na aplikacji Zakupy.
 * Wymaga PHP 7.4+ z rozszerzeniami pdo_sqlite i openssl. Instrukcja: INSTALACJA.md.
 */
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const TOKEN_DAYS = 400;
const KEEP_SNAPSHOTS = 14;
const CATS = ['fimal', 'inne'];
const MAX_LINKS = 8;
const MAX_ITEMS = 500;
// notifications: wait this long for more items from the same person, then send one message
const PUSH_WAIT = 6;
// changes made by one person within this window are listed in the same notification
const PUSH_GROUP_MS = 15 * 60 * 1000;
const CLAUDE_MODEL = 'claude-opus-5-5';
const CLAUDE_VERSION = '2026-10-21';

$PENDING_PUSH = null;

function out(array $data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    finish();
}
function fail(string $msg, int $code = 400): void
{
    out(['ok' => false, 'error' => $msg], $code);
}
// answer first, then send the notification, so the phone does not wait for Google/Apple
function finish(): void
{
    global $PENDING_PUSH, $db;
    if ($PENDING_PUSH) {
        $p = $PENDING_PUSH;
        $PENDING_PUSH = null;
        $canWait = function_exists('fastcgi_finish_request');
        if ($canWait) {
            fastcgi_finish_request();
        } else {
            @ob_end_flush();
            @flush();
        }
        ignore_user_abort(true);
        @set_time_limit(60);
        try {
            if ($canWait) sleep(PUSH_WAIT);
            // a later request from the same person took over: it will send the combined message
            if (!$canWait || metaGet($db, 'push_' . md5($p['name'])) === $p['token']) {
                sendNewsPush($db, $p['name']);
            }
        } catch (Throwable $e) {
            // a failed push must not break anything else
        }
    }
    exit;
}
function u_len(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : (int) preg_match_all('/./us', $s);
}
function u_cut(string $s, int $max): string
{
    if (function_exists('mb_substr')) return mb_substr($s, 0, $max, 'UTF-8');
    preg_match('/^.{0,' . $max . '}/us', $s, $m);
    return $m[0] ?? '';
}
function now_ms(): int
{
    return (int) round(microtime(true) * 1000);
}
function cleanName($s, int $max = 60): string
{
    $s = (string) preg_replace('/[^\P{C}]/u', '', (string) $s);
    return trim(u_cut((string) preg_replace('/\s+/u', ' ', $s), $max));
}
// same idea as norm() in index.html: lower case, Polish letters without accents
function normName(string $s): string
{
    $s = strtr($s, ['Ą' => 'a', 'Ć' => 'c', 'Ę' => 'e', 'Ł' => 'l', 'Ń' => 'n', 'Ó' => 'o', 'Ś' => 's', 'Ź' => 'z', 'Ż' => 'z',
        'ą' => 'a', 'ć' => 'c', 'ę' => 'e', 'ł' => 'l', 'ń' => 'n', 'ó' => 'o', 'ś' => 's', 'ź' => 'z', 'ż' => 'z']);
    $s = function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s);
    return trim((string) preg_replace('/\s+/u', ' ', $s));
}
function validId($id): bool
{
    return is_string($id) && preg_match('/^[a-f0-9]{16}$/', $id) === 1;
}
function b64u(string $s): string
{
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}
function b64u_dec(string $s): string
{
    return (string) base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4));
}
// Polish past tense by first name: Żona dodała, Patryk dodał
function vb(string $name, string $m, string $f): string
{
    $n = normName($name);
    return preg_match('/a$/u', $n) && !in_array($n, ['kuba', 'barnaba', 'kosma'], true) ? $f : $m;
}

/* ---------- storage folder (random name: Nginx on Synology ignores .htaccess) ---------- */
$dir = __DIR__;
$cfgFile = $dir . '/config.local.php';
if (!is_file($cfgFile)) {
    if (!is_writable($dir)) {
        fail('Serwer nie może zapisywać w folderze aplikacji. W File Station nadaj grupie „http” prawo odczytu i zapisu do folderu zakupy-praca (INSTALACJA.md, krok 2).', 500);
    }
    $cfgNew = ['data' => 'data-' . bin2hex(random_bytes(12))];
    file_put_contents($cfgFile, "<?php return " . var_export($cfgNew, true) . ";\n");
}
$cfg = require $cfgFile;
$dataDir = $dir . '/' . $cfg['data'];
if (!is_dir($dataDir . '/backup')) {
    @mkdir($dataDir . '/backup', 0770, true);
    @file_put_contents($dataDir . '/.htaccess', "Require all denied\n");
    @file_put_contents($dataDir . '/index.html', '');
    if (!is_dir($dataDir . '/backup')) {
        fail('Nie udało się utworzyć folderu na dane. Sprawdź uprawnienia grupy „http” do folderu zakupy-praca.', 500);
    }
}

/* ---------- database ---------- */
if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) {
    fail('PHP na NAS-ie nie ma włączonej obsługi SQLite. W Web Station włącz rozszerzenie pdo_sqlite w profilu PHP (INSTALACJA.md, krok 1).', 500);
}
$db = new PDO('sqlite:' . $dataDir . '/praca.sqlite');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
$db->exec('PRAGMA busy_timeout = 8000');
foreach ([
    'CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)',
    'CREATE TABLE IF NOT EXISTS devices (id INTEGER PRIMARY KEY AUTOINCREMENT, hash TEXT NOT NULL UNIQUE, name TEXT NOT NULL, expires INTEGER NOT NULL, created_at INTEGER, seen_at INTEGER, ua TEXT)',
    // done: Fimal = bought, Inne = delivered; ordered only matters in Inne; links = JSON list of addresses
    "CREATE TABLE IF NOT EXISTS items (id TEXT PRIMARY KEY, name TEXT NOT NULL, norm TEXT NOT NULL, cat TEXT NOT NULL DEFAULT 'fimal', done INTEGER NOT NULL DEFAULT 0, ordered INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, by_name TEXT, added_ms INTEGER, done_by TEXT, done_ms INTEGER, ord_by TEXT, ord_ms INTEGER, note TEXT NOT NULL DEFAULT '', links TEXT NOT NULL DEFAULT '[]', updated_at INTEGER)",
    'CREATE TABLE IF NOT EXISTS subs (id INTEGER PRIMARY KEY AUTOINCREMENT, device_id INTEGER NOT NULL, endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at INTEGER, ok_at INTEGER, fails INTEGER NOT NULL DEFAULT 0)',
] as $sql) {
    $db->exec($sql);
}

function metaGet(PDO $db, string $k): ?string
{
    $st = $db->prepare('SELECT v FROM meta WHERE k = ?');
    $st->execute([$k]);
    $v = $st->fetchColumn();
    return $v === false ? null : (string) $v;
}
function metaSet(PDO $db, string $k, string $v): void
{
    $db->prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)')->execute([$k, $v]);
}
function metaDel(PDO $db, string $k): void
{
    $db->prepare('DELETE FROM meta WHERE k = ?')->execute([$k]);
}
function bump(PDO $db): void
{
    metaSet($db, 'rev', (string) now_ms());
}

/* ---------- devices (one shared password, each phone has its person's name) ---------- */
function cookiePath(): string
{
    $p = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
    return $p . '/';
}
function isHttps(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
}
function setTokenCookie(string $value, int $expires): void
{
    setcookie('zp_token', $value, ['expires' => $expires, 'path' => cookiePath(), 'secure' => isHttps(), 'httponly' => true, 'samesite' => 'Lax']);
}
function issueDevice(PDO $db, string $name): void
{
    $t = bin2hex(random_bytes(32));
    $exp = time() + TOKEN_DAYS * 86400;
    $db->prepare('INSERT INTO devices (hash, name, expires, created_at, seen_at, ua) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([hash('sha256', $t), $name, $exp, time(), time(), u_cut((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 200)]);
    $db->prepare('DELETE FROM devices WHERE expires < ?')->execute([time()]);
    setTokenCookie($t, $exp);
}
function currentDevice(PDO $db): ?array
{
    $t = $_COOKIE['zp_token'] ?? '';
    if (!is_string($t) || strlen($t) < 32) return null;
    $st = $db->prepare('SELECT * FROM devices WHERE hash = ? AND expires > ?');
    $st->execute([hash('sha256', $t), time()]);
    $d = $st->fetch();
    if (!$d) return null;
    // keep a phone in use logged in: move the expiry forward now and then
    if ((int) $d['expires'] < time() + (TOKEN_DAYS - 30) * 86400) {
        $exp = time() + TOKEN_DAYS * 86400;
        $db->prepare('UPDATE devices SET expires = ?, seen_at = ? WHERE id = ?')->execute([$exp, time(), $d['id']]);
        setTokenCookie($t, $exp);
    } elseif ((int) $d['seen_at'] < time() - 3600) {
        $db->prepare('UPDATE devices SET seen_at = ? WHERE id = ?')->execute([time(), $d['id']]);
    }
    return ['id' => (int) $d['id'], 'name' => (string) $d['name']];
}
function knownNames(PDO $db): array
{
    $st = $db->prepare('SELECT name FROM devices WHERE expires > ? GROUP BY name ORDER BY MIN(created_at)');
    $st->execute([time()]);
    return array_map('strval', $st->fetchAll(PDO::FETCH_COLUMN));
}
function checkPassword(PDO $db, string $pass): bool
{
    $h = metaGet($db, 'pass');
    if ($h === null || !password_verify($pass, $h)) return false;
    if (password_needs_rehash($h, PASSWORD_DEFAULT)) metaSet($db, 'pass', password_hash($pass, PASSWORD_DEFAULT));
    return true;
}

/* ---------- the list ---------- */
function itemsAll(PDO $db): array
{
    $r = [];
    foreach ($db->query('SELECT * FROM items ORDER BY at') as $i) {
        $links = json_decode((string) $i['links'], true);
        $r[] = ['id' => $i['id'], 'name' => $i['name'], 'cat' => $i['cat'], 'done' => (int) $i['done'] === 1, 'ordered' => (int) $i['ordered'] === 1,
            'at' => (int) $i['at'], 'by' => (string) $i['by_name'], 'note' => (string) $i['note'], 'links' => is_array($links) ? $links : [],
            'doneAt' => (int) $i['done_ms'], 'doneBy' => (string) $i['done_by'], 'ordAt' => (int) $i['ord_ms'], 'ordBy' => (string) $i['ord_by']];
    }
    return $r;
}
// only http(s) addresses, each once, at most MAX_LINKS
function cleanLinks($list): array
{
    $out = [];
    foreach (is_array($list) ? $list : [] as $u) {
        $u = trim((string) $u);
        if (strlen($u) > 1000 || !preg_match('#^https?://[^\s<>"]+$#i', $u) || in_array($u, $out, true)) continue;
        $out[] = $u;
        if (count($out) >= MAX_LINKS) break;
    }
    return $out;
}
function cleanNote($s): string
{
    $s = (string) preg_replace('/[^\P{C}\n]/u', '', str_replace("\r", '', (string) $s));
    return trim(u_cut($s, 500));
}
function statePayload(PDO $db, array $dev): array
{
    $v = vapid($db);
    $subs = $db->prepare('SELECT COUNT(*) FROM subs WHERE device_id = ?');
    $subs->execute([$dev['id']]);
    $key = metaGet($db, 'anthropic_key');
    return ['ok' => true, 'rev' => metaGet($db, 'rev') ?: '0', 'items' => itemsAll($db), 'me' => $dev['name'], 'names' => knownNames($db),
        'vapid' => $v ? $v['pub'] : null, 'subs' => (int) $subs->fetchColumn(), 'scan' => $key !== null, 'scanKey' => $key !== null ? '…' . substr($key, -4) : null];
}
/**
 * Apply changes sent by a phone. Every change can arrive twice (the phone retries after a lost
 * connection), so each one is written so that doing it again changes nothing.
 * The same rules are in applyOp() in index.html.
 * @return bool true when the others should hear about it (added, ordered or delivered)
 */
function applyOps(PDO $db, array $ops, string $who): bool
{
    $news = false;
    $now = now_ms();
    $find = $db->prepare('SELECT id, done, links FROM items WHERE norm = ? AND cat = ? ORDER BY done LIMIT 1');
    $byId = $db->prepare('SELECT * FROM items WHERE id = ?');
    foreach (array_slice($ops, 0, 300) as $op) {
        if (!is_array($op)) continue;
        $kind = (string) ($op['op'] ?? '');
        $id = $op['id'] ?? '';
        if (!validId($id)) continue;
        if ($kind === 'add') {
            $name = cleanName($op['name'] ?? '', 120);
            if ($name === '') continue;
            $byId->execute([$id]);
            if ($byId->fetch()) continue; // already here (sent twice)
            $cat = in_array($op['cat'] ?? '', CATS, true) ? $op['cat'] : 'fimal';
            $links = cleanLinks($op['links'] ?? []);
            $norm = normName($name);
            $find->execute([$norm, $cat]);
            $same = $find->fetch();
            if ($same) {
                $old = json_decode((string) $same['links'], true);
                $all = json_encode(cleanLinks(array_merge(is_array($old) ? $old : [], $links)), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
                if ((int) $same['done'] === 1) {
                    // bought / delivered earlier means "we need it again"
                    $db->prepare('UPDATE items SET done = 0, ordered = 0, done_by = NULL, done_ms = NULL, ord_by = NULL, ord_ms = NULL, by_name = ?, added_ms = ?, links = ?, updated_at = ? WHERE id = ?')
                        ->execute([$who, $now, $all, $now, $same['id']]);
                    $news = true;
                } else {
                    $db->prepare('UPDATE items SET links = ?, updated_at = ? WHERE id = ?')->execute([$all, $now, $same['id']]);
                }
                continue;
            }
            if ((int) $db->query('SELECT COUNT(*) FROM items')->fetchColumn() >= MAX_ITEMS) continue;
            $at = is_numeric($op['at'] ?? null) ? (int) $op['at'] : $now;
            if ($at < $now - 7 * 86400000 || $at > $now + 86400000) $at = $now;
            $db->prepare('INSERT INTO items (id, name, norm, cat, done, ordered, at, by_name, added_ms, note, links, updated_at) VALUES (?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?)')
                ->execute([$id, $name, $norm, $cat, $at, $who, $now, cleanNote($op['note'] ?? ''), json_encode($links, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), $now]);
            $news = true;
        } elseif ($kind === 'set') {
            $byId->execute([$id]);
            $it = $byId->fetch();
            if (!$it) continue;
            if (array_key_exists('ordered', $op)) {
                if (!empty($op['ordered'])) {
                    if ((int) $it['ordered'] !== 1) {
                        $db->prepare('UPDATE items SET ordered = 1, ord_by = ?, ord_ms = ?, updated_at = ? WHERE id = ?')->execute([$who, $now, $now, $id]);
                        if ($it['cat'] === 'inne') $news = true;
                    }
                } else {
                    // not ordered after all: not delivered either
                    $db->prepare('UPDATE items SET ordered = 0, ord_by = NULL, ord_ms = NULL, done = 0, done_by = NULL, done_ms = NULL, updated_at = ? WHERE id = ?')->execute([$now, $id]);
                }
                $byId->execute([$id]);
                $it = $byId->fetch();
            }
            if (array_key_exists('done', $op)) {
                $d = !empty($op['done']) ? 1 : 0;
                if ($d !== (int) $it['done']) {
                    $db->prepare('UPDATE items SET done = ?, done_by = ?, done_ms = ?, updated_at = ? WHERE id = ?')->execute([$d, $d ? $who : null, $d ? $now : null, $now, $id]);
                    if ($d && $it['cat'] === 'inne') {
                        $news = true;
                        // delivered means it was ordered
                        if ((int) $it['ordered'] !== 1) $db->prepare('UPDATE items SET ordered = 1, ord_by = ?, ord_ms = ? WHERE id = ?')->execute([$who, $now, $id]);
                    }
                }
            }
            if (isset($op['cat']) && in_array($op['cat'], CATS, true)) {
                $db->prepare('UPDATE items SET cat = ?, updated_at = ? WHERE id = ?')->execute([$op['cat'], $now, $id]);
            }
            if (isset($op['name'])) {
                $name = cleanName($op['name'], 120);
                if ($name !== '') $db->prepare('UPDATE items SET name = ?, norm = ?, updated_at = ? WHERE id = ?')->execute([$name, normName($name), $now, $id]);
            }
            if (array_key_exists('note', $op)) {
                $db->prepare('UPDATE items SET note = ?, updated_at = ? WHERE id = ?')->execute([cleanNote($op['note']), $now, $id]);
            }
            if (array_key_exists('links', $op)) {
                $db->prepare('UPDATE items SET links = ?, updated_at = ? WHERE id = ?')->execute([json_encode(cleanLinks($op['links']), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), $now, $id]);
            }
        } elseif ($kind === 'del') {
            $db->prepare('DELETE FROM items WHERE id = ?')->execute([$id]);
        }
    }
    return $news;
}

/* ---------- Web Push (RFC 8030 / 8291 / 8292), the same code as in Rodzina ---------- */
function ecRaw(array $details): string
{
    return "\x04" . str_pad($details['ec']['x'], 32, "\0", STR_PAD_LEFT) . str_pad($details['ec']['y'], 32, "\0", STR_PAD_LEFT);
}
function ecNew()
{
    $k = openssl_pkey_new(['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC]);
    if (!$k) throw new RuntimeException('PHP na NAS-ie nie umie tworzyć kluczy (rozszerzenie openssl).');
    return $k;
}
function rawToPem(string $raw): string
{
    $der = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . $raw;
    return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
}
function vapid(PDO $db): ?array
{
    $j = metaGet($db, 'vapid');
    if ($j) return json_decode($j, true);
    if (!function_exists('openssl_pkey_new')) return null;
    try {
        $k = ecNew();
    } catch (Throwable $e) {
        return null;
    }
    openssl_pkey_export($k, $pem);
    $v = ['pem' => $pem, 'pub' => b64u(ecRaw(openssl_pkey_get_details($k)))];
    metaSet($db, 'vapid', json_encode($v));
    return $v;
}
function derToRaw(string $der): string
{
    $o = 2;
    if (ord($der[1]) & 0x80) $o += ord($der[1]) & 0x7f;
    $out = '';
    for ($i = 0; $i < 2; $i++) {
        $o++; // INTEGER tag
        $len = ord($der[$o++]);
        $int = ltrim(substr($der, $o, $len), "\0");
        $o += $len;
        $out .= str_pad($int, 32, "\0", STR_PAD_LEFT);
    }
    return $out;
}
function vapidHeader(string $endpoint, array $v, string $sub): string
{
    $p = parse_url($endpoint);
    $aud = $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : '');
    $h = b64u(json_encode(['typ' => 'JWT', 'alg' => 'ES256']));
    $c = b64u(json_encode(['aud' => $aud, 'exp' => time() + 12 * 3600, 'sub' => $sub], JSON_UNESCAPED_SLASHES));
    openssl_sign($h . '.' . $c, $der, $v['pem'], OPENSSL_ALGO_SHA256);
    return 'vapid t=' . $h . '.' . $c . '.' . b64u(derToRaw($der)) . ', k=' . $v['pub'];
}
function wpEncrypt(string $payload, string $uaPub, string $auth): string
{
    $eph = ecNew();
    $asPub = ecRaw(openssl_pkey_get_details($eph));
    $peer = openssl_pkey_get_public(rawToPem($uaPub));
    if (!$peer) throw new RuntimeException('bad key');
    $secret = openssl_pkey_derive($peer, $eph);
    if ($secret === false) throw new RuntimeException('ecdh');
    $ikm = hash_hkdf('sha256', $secret, 32, "WebPush: info\0" . $uaPub . $asPub, $auth);
    $salt = random_bytes(16);
    $cek = hash_hkdf('sha256', $ikm, 16, "Content-Encoding: aes128gcm\0", $salt);
    $nonce = hash_hkdf('sha256', $ikm, 12, "Content-Encoding: nonce\0", $salt);
    $tag = '';
    $ct = openssl_encrypt($payload . "\x02", 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, $tag, '', 16);
    return $salt . pack('N', 4096) . chr(65) . $asPub . $ct . $tag;
}
/** @return array{0:int,1:string} HTTP status and body (status 0 = no connection) */
function httpRequest(string $method, string $url, array $headers, ?string $body, int $timeout = 10): array
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        $opt = [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $headers, CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 8];
        if ($body !== null) $opt[CURLOPT_POSTFIELDS] = $body;
        curl_setopt_array($ch, $opt);
        $res = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        return [$code, is_string($res) ? $res : ''];
    }
    $http = ['method' => $method, 'header' => implode("\r\n", $headers), 'timeout' => $timeout, 'ignore_errors' => true];
    if ($body !== null) $http['content'] = $body;
    $http_response_header = [];
    $res = @file_get_contents($url, false, stream_context_create(['http' => $http]));
    $code = 0;
    foreach ($http_response_header as $h) {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) $code = (int) $m[1];
    }
    return [$code, is_string($res) ? $res : ''];
}
/** @return array{sent:int, failed:int, codes:array} */
function sendPush(PDO $db, array $subs, array $msg): array
{
    $res = ['sent' => 0, 'failed' => 0, 'codes' => []];
    $v = vapid($db);
    if (!$v || !$subs) return $res;
    $origin = metaGet($db, 'origin') ?: '';
    $sub = preg_match('#^https://#', $origin) ? $origin : 'mailto:zakupy-praca@example.com';
    $payload = json_encode($msg, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    foreach ($subs as $s) {
        try {
            $body = wpEncrypt($payload, b64u_dec($s['p256dh']), b64u_dec($s['auth']));
            [$code] = httpRequest('POST', $s['endpoint'], [
                'Authorization: ' . vapidHeader($s['endpoint'], $v, $sub),
                'Content-Encoding: aes128gcm', 'Content-Type: application/octet-stream',
                'TTL: 86400', 'Urgency: high', 'Content-Length: ' . strlen($body),
            ], $body);
        } catch (Throwable $e) {
            $code = 0;
        }
        $res['codes'][] = $code;
        if ($code >= 200 && $code < 300) {
            $res['sent']++;
            $db->prepare('UPDATE subs SET ok_at = ?, fails = 0 WHERE id = ?')->execute([now_ms(), $s['id']]);
        } else {
            $res['failed']++;
            if ($code === 404 || $code === 410) {
                $db->prepare('DELETE FROM subs WHERE id = ?')->execute([$s['id']]);
            } else {
                $db->prepare('UPDATE subs SET fails = fails + 1 WHERE id = ?')->execute([$s['id']]);
                $db->exec('DELETE FROM subs WHERE fails > 30');
            }
        }
    }
    return $res;
}
function short(string $s, int $n = 150): string
{
    $s = trim((string) preg_replace('/\s+/u', ' ', $s));
    return u_len($s) > $n ? u_cut($s, $n - 1) . '…' : $s;
}
// "Patryk dodał: Pianka, Kołki 8 mm · zamówił: Wkrętarka" to every phone of the other people
function sendNewsPush(PDO $db, string $who): void
{
    $since = now_ms() - PUSH_GROUP_MS;
    $col = function (string $sql) use ($db, $who, $since): array {
        $st = $db->prepare($sql);
        $st->execute([$who, $since]);
        return array_map('strval', $st->fetchAll(PDO::FETCH_COLUMN));
    };
    $added = $col('SELECT name FROM items WHERE by_name = ? AND done = 0 AND ordered = 0 AND added_ms > ? ORDER BY added_ms, at');
    $ordered = $col("SELECT name FROM items WHERE cat = 'inne' AND ord_by = ? AND ordered = 1 AND done = 0 AND ord_ms > ? ORDER BY ord_ms");
    $delivered = $col("SELECT name FROM items WHERE cat = 'inne' AND done_by = ? AND done = 1 AND done_ms > ? ORDER BY done_ms");
    $parts = [];
    if ($added) $parts[] = vb($who, 'dodał', 'dodała') . ': ' . implode(', ', $added);
    if ($ordered) $parts[] = vb($who, 'zamówił', 'zamówiła') . ': ' . implode(', ', $ordered);
    if ($delivered) $parts[] = 'dostarczone: ' . implode(', ', $delivered);
    if (!$parts) return;
    $subs = $db->prepare('SELECT s.* FROM subs s JOIN devices d ON d.id = s.device_id WHERE d.name <> ? AND d.expires > ?');
    $subs->execute([$who, time()]);
    $rows = $subs->fetchAll();
    if (!$rows) return;
    $fimal = (int) $db->query("SELECT COUNT(*) FROM items WHERE cat = 'fimal' AND done = 0")->fetchColumn();
    $todo = (int) $db->query("SELECT COUNT(*) FROM items WHERE cat = 'inne' AND ordered = 0 AND done = 0")->fetchColumn();
    $wait = (int) $db->query("SELECT COUNT(*) FROM items WHERE cat = 'inne' AND ordered = 1 AND done = 0")->fetchColumn();
    sendPush($db, $rows, [
        'title' => short($who . ' ' . implode(' · ', $parts), 150),
        'body' => 'Fimal: ' . $fimal . ' · do zamówienia: ' . $todo . ' · czeka na dostawę: ' . $wait,
        'tag' => 'news-' . substr(md5($who), 0, 8),
        'url' => './',
    ]);
}

/* ---------- reading a shopping list from a photo (Claude, key only on the server) ---------- */
function readList(string $key, string $jpeg): array
{
    $prompt = implode("\n", [
        'Na zdjęciu jest odręcznie (albo drukiem) zapisana lista rzeczy do kupienia lub zamówienia w pracy (materiały budowlane, narzędzia, artykuły biurowe i podobne), po polsku.',
        'Odczytaj każdą pozycję. Pomiń pozycje przekreślone oraz wszystko, co nie jest rzeczą do kupienia (nagłówki, daty, podpisy).',
        'Popraw oczywiste literówki i rozwiń skróty, jeśli są jednoznaczne. Zachowaj ilości, wymiary i oznaczenia, jeśli są zapisane (np. "Kołki 8×60 100 szt.", "Płyta GK 12,5 mm 20 szt.").',
        'Nazwę zacznij wielką literą. Jeśli fragment jest nieczytelny, podaj najlepsze przypuszczenie.',
        'Jeśli na zdjęciu nie ma takiej listy, zwróć pustą listę items.',
    ]);
    $schema = ['type' => 'object', 'additionalProperties' => false, 'required' => ['items'], 'properties' => ['items' => ['type' => 'array', 'items' => [
        'type' => 'object', 'additionalProperties' => false, 'required' => ['name'],
        'properties' => ['name' => ['type' => 'string']],
    ]]]];
    $req = [
        'model' => CLAUDE_MODEL,
        'max_tokens' => 8000,
        'output_config' => ['effort' => 'low', 'format' => ['type' => 'json_schema', 'schema' => $schema]],
        // if Claude declines (very unlikely for a shopping list), the API retries on another model
        'fallbacks' => 'default',
        'messages' => [['role' => 'user', 'content' => [
            ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => 'image/jpeg', 'data' => base64_encode($jpeg)]],
            ['type' => 'text', 'text' => $prompt],
        ]]],
    ];
    $headers = ['Content-Type: application/json', 'x-api-key: ' . $key, 'anthropic-version: ' . CLAUDE_VERSION, 'anthropic-beta: server-side-fallback-2026-07-01'];
    [$code, $res] = httpRequest('POST', 'https://api.anthropic.com/v1/messages', $headers, json_encode($req, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), 120);
    $j = json_decode($res, true);
    if ($code === 400 && stripos((string) ($j['error']['message'] ?? ''), 'fallback') !== false) {
        // the account cannot use fallbacks: ask once more without them
        unset($req['fallbacks']);
        array_pop($headers);
        [$code, $res] = httpRequest('POST', 'https://api.anthropic.com/v1/messages', $headers, json_encode($req, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), 120);
        $j = json_decode($res, true);
    }
    if ($code === 0) throw new RuntimeException('NAS nie połączył się z serwerem Claude. Sprawdź, czy NAS ma dostęp do internetu.');
    if ($code === 401 || $code === 403) throw new RuntimeException('Klucz Claude API jest nieprawidłowy albo wyłączony. Wpisz go ponownie w ustawieniach.');
    if ($code === 429) throw new RuntimeException('Za dużo prób naraz albo wyczerpany limit konta Claude. Spróbuj za chwilę.');
    if ($code === 529 || $code >= 500) throw new RuntimeException('Serwer Claude jest teraz przeciążony. Spróbuj za chwilę.');
    if ($code !== 200 || !is_array($j)) throw new RuntimeException('Claude odrzucił zdjęcie' . (isset($j['error']['message']) ? ': ' . short((string) $j['error']['message'], 200) : ' (kod ' . $code . ').'));
    if (($j['stop_reason'] ?? '') === 'refusal') throw new RuntimeException('Nie udało się odczytać tego zdjęcia.');
    $text = '';
    foreach ((array) ($j['content'] ?? []) as $b) {
        if (($b['type'] ?? '') === 'text') $text .= (string) $b['text'];
    }
    $data = json_decode($text, true);
    if (!is_array($data)) throw new RuntimeException('Nie udało się odczytać listy. Spróbuj ponownie albo zrób wyraźniejsze zdjęcie.');
    $list = isset($data['items']) && is_array($data['items']) ? $data['items'] : (array_is_list($data) ? $data : []);
    $outList = [];
    foreach ($list as $r) {
        $n = cleanName(is_array($r) ? ($r['name'] ?? '') : $r, 120);
        if ($n === '') continue;
        $outList[] = ['name' => $n];
    }
    return $outList;
}
if (!function_exists('array_is_list')) {
    function array_is_list(array $a): bool
    {
        return $a === [] || array_keys($a) === range(0, count($a) - 1);
    }
}

/* ---------- daily consistent copy of the database (for Hyper Backup) ---------- */
function snapshot(PDO $db, string $dataDir): void
{
    try {
        $day = date('Y-m-d');
        if (metaGet($db, 'snapshot') === $day) return;
        metaSet($db, 'snapshot', $day);
        $file = $dataDir . '/backup/praca-' . $day . '.sqlite';
        if (!is_file($file)) $db->exec('VACUUM INTO ' . $db->quote($file));
        $all = glob($dataDir . '/backup/praca-*.sqlite') ?: [];
        sort($all);
        while (count($all) > KEEP_SNAPSHOTS) @unlink(array_shift($all));
    } catch (Throwable $e) {
        // older SQLite without VACUUM INTO: Hyper Backup still copies the live file
    }
}

/* ---------- request ---------- */
$a = (string) ($_GET['a'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'POST' && ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'zp') {
    fail('Nieprawidłowe żądanie.', 400);
}
$body = [];
if ($method === 'POST' && strpos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') === 0) {
    $body = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($body)) $body = [];
}
$hasPass = metaGet($db, 'pass') !== null;
$me = currentDevice($db);

try {
    switch ($a) {
        case 'me':
            out(['ok' => true, 'app' => 'zakupy-praca', 'setup' => !$hasPass, 'me' => $me ? $me['name'] : null, 'names' => $me ? [] : knownNames($db)]);

        case 'setup':
        case 'login':
            if ($method !== 'POST') fail('Użyj POST.');
            $name = cleanName($body['name'] ?? '', 30);
            $pass = (string) ($body['password'] ?? '');
            if ($a === 'setup') {
                if ($hasPass) fail('Hasło listy jest już ustawione. Zaloguj się.', 403);
                if (u_len($pass) < 4) fail('Hasło musi mieć co najmniej 4 znaki.');
                if ($name === '') fail('Wpisz, kto używa tego telefonu.');
                metaSet($db, 'pass', password_hash($pass, PASSWORD_DEFAULT));
            } else {
                if (!$hasPass) fail('Najpierw ustaw hasło listy.', 403);
                if (!checkPassword($db, $pass)) {
                    usleep(900000);
                    fail('Nieprawidłowe hasło.', 401);
                }
                if ($name === '') fail('Wpisz, kto używa tego telefonu.');
            }
            issueDevice($db, $name);
            out(['ok' => true]);
    }

    if (!$me) fail('Zaloguj się ponownie.', 401);

    switch ($a) {
        case 'state':
            snapshot($db, $dataDir);
            $rev = metaGet($db, 'rev') ?: '0';
            if (($_GET['rev'] ?? '') === $rev) out(['ok' => true, 'same' => true, 'rev' => $rev]);
            out(statePayload($db, $me));

        /* ----- live updates: one event per change; the browser reconnects by itself ----- */
        case 'stream':
            header('Content-Type: text/event-stream; charset=utf-8');
            header('X-Accel-Buffering: no'); // Nginx: do not hold the events back
            @ini_set('zlib.output_compression', '0');
            while (ob_get_level() > 0) @ob_end_flush();
            ignore_user_abort(false);
            @set_time_limit(60);
            $last = (string) ($_SERVER['HTTP_LAST_EVENT_ID'] ?? ($_GET['rev'] ?? ''));
            echo ':' . str_repeat(' ', 2048) . "\n"; // pushes the first bytes past any buffer
            echo "retry: 1500\n\nevent: hello\ndata: 1\n\n";
            @flush();
            $end = time() + 25;
            $ping = time();
            while (true) {
                $rev = metaGet($db, 'rev') ?: '0';
                if ($rev !== $last) {
                    echo 'id: ' . $rev . "\nevent: state\ndata: " . json_encode(statePayload($db, $me), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n\n";
                    $last = $rev;
                    $ping = time();
                    @flush();
                } elseif (time() - $ping >= 5) {
                    echo ": ping\n\n";
                    $ping = time();
                    @flush();
                }
                if (connection_aborted() || time() >= $end) break;
                usleep(700000);
            }
            exit;

        case 'ops':
            if ($method !== 'POST') fail('Użyj POST.');
            $ops = (array) ($body['ops'] ?? []);
            if ($ops) {
                $db->beginTransaction();
                $news = applyOps($db, $ops, $me['name']);
                bump($db);
                $db->commit();
                if ($news) {
                    $token = bin2hex(random_bytes(8));
                    metaSet($db, 'push_' . md5($me['name']), $token);
                    $PENDING_PUSH = ['name' => $me['name'], 'token' => $token];
                }
            }
            out(statePayload($db, $me));

        case 'scan':
            if ($method !== 'POST') fail('Użyj POST.');
            $key = metaGet($db, 'anthropic_key');
            if ($key === null) fail('Skanowanie jest wyłączone: w ustawieniach nie ma klucza Claude API.', 403);
            $img = base64_decode((string) ($body['image'] ?? ''), true);
            if ($img === false || strlen($img) < 1000 || substr($img, 0, 3) !== "\xFF\xD8\xFF") fail('Nieprawidłowe zdjęcie.');
            if (strlen($img) > 8 * 1024 * 1024) fail('Zdjęcie jest za duże.');
            @set_time_limit(150);
            try {
                out(['ok' => true, 'items' => readList($key, $img)]);
            } catch (RuntimeException $e) {
                fail($e->getMessage(), 502);
            }

        /* ----- settings ----- */
        case 'name_save':
            $name = cleanName($body['name'] ?? '', 30);
            if ($name === '') fail('Wpisz imię.');
            $db->prepare('UPDATE devices SET name = ? WHERE id = ?')->execute([$name, $me['id']]);
            bump($db);
            out(['ok' => true]);

        case 'key_save':
            $key = trim((string) ($body['key'] ?? ''));
            if ($key === '') {
                metaDel($db, 'anthropic_key');
                bump($db);
                out(['ok' => true]);
            }
            if (!preg_match('/^sk-ant-[A-Za-z0-9_\-]{20,}$/', $key)) fail('To nie wygląda na klucz Claude API (zaczyna się od „sk-ant-”).');
            [$code] = httpRequest('GET', 'https://api.anthropic.com/v1/models?limit=1', ['x-api-key: ' . $key, 'anthropic-version: ' . CLAUDE_VERSION], null, 15);
            if ($code === 401 || $code === 403) fail('Claude nie przyjął tego klucza. Sprawdź, czy jest skopiowany w całości.');
            metaSet($db, 'anthropic_key', $key);
            bump($db);
            out(['ok' => true, 'checked' => $code === 200]);

        case 'pass_change':
            if (!checkPassword($db, (string) ($body['old'] ?? ''))) {
                usleep(900000);
                fail('Obecne hasło jest nieprawidłowe.', 403);
            }
            $new = (string) ($body['new'] ?? '');
            if (u_len($new) < 4) fail('Nowe hasło musi mieć co najmniej 4 znaki.');
            metaSet($db, 'pass', password_hash($new, PASSWORD_DEFAULT));
            out(['ok' => true]);

        case 'logout':
            if ($method !== 'POST') fail('Użyj POST.');
            $db->prepare('DELETE FROM subs WHERE device_id = ?')->execute([$me['id']]);
            $db->prepare('DELETE FROM devices WHERE id = ?')->execute([$me['id']]);
            setTokenCookie('', time() - 3600);
            out(['ok' => true]);

        /* ----- push subscriptions ----- */
        case 'sub_save':
            $ep = (string) ($body['endpoint'] ?? '');
            $p = (string) ($body['p256dh'] ?? '');
            $au = (string) ($body['auth'] ?? '');
            if (!preg_match('#^https://[^\s]+$#', $ep) || strlen($ep) > 1000 || strlen(b64u_dec($p)) !== 65 || strlen(b64u_dec($au)) !== 16) fail('Nieprawidłowa subskrypcja powiadomień.');
            $db->prepare('DELETE FROM subs WHERE endpoint = ?')->execute([$ep]);
            $db->prepare('INSERT INTO subs (device_id, endpoint, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?)')->execute([$me['id'], $ep, $p, $au, now_ms()]);
            $origin = (string) ($body['origin'] ?? '');
            if (preg_match('#^https://[A-Za-z0-9.-]+(:\d+)?$#', $origin)) metaSet($db, 'origin', $origin);
            out(['ok' => true]);

        case 'sub_delete':
            $db->prepare('DELETE FROM subs WHERE endpoint = ? AND device_id = ?')->execute([(string) ($body['endpoint'] ?? ''), $me['id']]);
            out(['ok' => true]);

        case 'push_test':
            if (!vapid($db)) fail('PHP na NAS-ie nie ma rozszerzenia openssl, więc nie wyśle powiadomień (INSTALACJA.md, krok 1).', 500);
            $st = $db->prepare('SELECT * FROM subs WHERE device_id = ?');
            $st->execute([$me['id']]);
            $r = sendPush($db, $st->fetchAll(), ['title' => '🔔 Działa!', 'body' => 'Powiadomienia z Zakupów w pracy dochodzą na ten telefon.', 'tag' => 'test', 'url' => './']);
            if ($r['sent'] === 0) fail($r['codes'] ? 'Serwer powiadomień odrzucił wiadomość (kod ' . implode(', ', $r['codes']) . '). Wyłącz i włącz powiadomienia jeszcze raz.' : 'Ten telefon nie ma jeszcze włączonych powiadomień.');
            out(['ok' => true]);
    }
    fail('Nieznane polecenie.', 404);
} catch (Throwable $e) {
    if ($db->inTransaction()) $db->rollBack();
    error_log('zakupy-praca: ' . $e->getMessage() . ' @' . $e->getLine());
    fail('Błąd serwera: ' . $e->getMessage(), 500);
}
