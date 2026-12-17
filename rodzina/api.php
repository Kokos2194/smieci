<?php
/*
 * Rodzina – serwer na NAS Synology (Web Station + PHP + SQLite).
 * Sprawy z notatkami i plikami, kalendarz, plany zajęć, przypomnienia i powiadomienia push
 * (Web Push z VAPID, szyfrowanie aes128gcm – bez zewnętrznych bibliotek).
 * Wymaga PHP 7.4+ z rozszerzeniami pdo_sqlite i openssl. Instrukcja: INSTALACJA.md.
 */
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const TOKEN_DAYS = 400;
const MAX_FILE = 25 * 1024 * 1024;
const KEEP_SNAPSHOTS = 14;
const STATUSES = ['new', 'doing', 'done'];
const COLORS = ['#3b7dd8', '#e0607e', '#2f9e6e', '#9b6bd6', '#e08a2c', '#1f9bb0', '#c2453a', '#6d7f2b'];
const DEFAULT_CATS = [
    ['e' => '🩺', 'n' => 'Zdrowie'], ['e' => '🐶', 'n' => 'Prot'], ['e' => '🏠', 'n' => 'Dom'], ['e' => '🚗', 'n' => 'Auto'],
    ['e' => '🎓', 'n' => 'Studia'], ['e' => '📄', 'n' => 'Urzędy'], ['e' => '💰', 'n' => 'Finanse'], ['e' => '✈️', 'n' => 'Wyjazdy'],
    ['e' => '🛒', 'n' => 'Zakupy'], ['e' => '📌', 'n' => 'Inne'],
];
// files the server keeps; anything else is refused. Only images and PDF are shown inline.
const TYPES = [
    'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif',
    'heic' => 'image/heic', 'pdf' => 'application/pdf', 'txt' => 'text/plain', 'csv' => 'text/csv',
    'doc' => 'application/msword', 'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xls' => 'application/vnd.ms-excel', 'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'odt' => 'application/vnd.oasis.opendocument.text', 'ods' => 'application/vnd.oasis.opendocument.spreadsheet',
    'ppt' => 'application/vnd.ms-powerpoint', 'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'zip' => 'application/zip', 'mp4' => 'video/mp4', 'mov' => 'video/quicktime', 'm4a' => 'audio/mp4', 'mp3' => 'audio/mpeg',
];
const INLINE = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf', 'mp4', 'mov', 'm4a', 'mp3'];

$PENDING_PUSH = [];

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
// answer first, then send the queued push messages, so the phone does not wait for Apple/Google
function finish(): void
{
    global $PENDING_PUSH, $db;
    if ($PENDING_PUSH) {
        if (function_exists('fastcgi_finish_request')) {
            fastcgi_finish_request();
        } else {
            @ob_end_flush();
            @flush();
        }
        ignore_user_abort(true);
        $q = $PENDING_PUSH;
        $PENDING_PUSH = [];
        foreach ($q as $p) {
            try {
                sendPush($db, $p[0], $p[1]);
            } catch (Throwable $e) {
                // a failed push must not break anything else
            }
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
function newId(): string
{
    return bin2hex(random_bytes(8));
}
function validId($id): bool
{
    return is_string($id) && preg_match('/^[a-f0-9]{16}$/', $id) === 1;
}
function cleanName($s, int $max = 60): string
{
    return trim(u_cut((string) preg_replace('/\s+/u', ' ', (string) $s), $max));
}
function cleanText($s, int $max = 4000): string
{
    $s = str_replace(["\r\n", "\r"], "\n", (string) $s);
    $s = (string) preg_replace('/[^\P{C}\n\t]/u', '', $s);
    return trim(u_cut($s, $max));
}
function b64u(string $s): string
{
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}
function b64u_dec(string $s): string
{
    return (string) base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4));
}
function ids($v): array
{
    $r = [];
    foreach ((array) $v as $x) {
        if (is_numeric($x) && (int) $x > 0) $r[(int) $x] = true;
    }
    return array_keys($r);
}

/* ---------- storage folder (random name: Nginx on Synology ignores .htaccess) ---------- */
$dir = __DIR__;
$cfgFile = $dir . '/config.local.php';
if (!is_file($cfgFile)) {
    if (!is_writable($dir)) {
        fail('Serwer nie może zapisywać w folderze aplikacji. W File Station nadaj grupie „http” prawo odczytu i zapisu do folderu rodzina (INSTALACJA.md, krok 3).', 500);
    }
    $cfgNew = ['data' => 'data-' . bin2hex(random_bytes(12)), 'cron' => bin2hex(random_bytes(16))];
    file_put_contents($cfgFile, "<?php return " . var_export($cfgNew, true) . ";\n");
}
$cfg = require $cfgFile;
$dataDir = $dir . '/' . $cfg['data'];
if (!is_dir($dataDir . '/files')) {
    @mkdir($dataDir . '/files', 0770, true);
    @mkdir($dataDir . '/backup', 0770, true);
    @file_put_contents($dataDir . '/.htaccess', "Require all denied\n");
    @file_put_contents($dataDir . '/index.html', '');
    if (!is_dir($dataDir . '/files')) {
        fail('Nie udało się utworzyć folderu na dane. Sprawdź uprawnienia grupy „http” do folderu rodzina.', 500);
    }
}

/* ---------- database ---------- */
if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) {
    fail('PHP na NAS-ie nie ma włączonej obsługi SQLite. W Web Station włącz rozszerzenie pdo_sqlite w profilu PHP (INSTALACJA.md, krok 2).', 500);
}
$db = new PDO('sqlite:' . $dataDir . '/rodzina.sqlite');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
$db->exec('PRAGMA busy_timeout = 8000');
foreach ([
    'CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)',
    "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, login TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL, pass TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'parent', admin INTEGER NOT NULL DEFAULT 0, color TEXT, active INTEGER NOT NULL DEFAULT 1, created_at INTEGER)",
    'CREATE TABLE IF NOT EXISTS tokens (hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL, created_at INTEGER)',
    "CREATE TABLE IF NOT EXISTS cases (id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT, cat TEXT, status TEXT NOT NULL DEFAULT 'new', from_uid INTEGER NOT NULL, to_uids TEXT NOT NULL, to_label TEXT, shared INTEGER NOT NULL DEFAULT 0, created_at INTEGER, updated_at INTEGER, last_by INTEGER, done_at INTEGER, deleted INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, uid INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'note', text TEXT, at INTEGER NOT NULL)",
    'CREATE INDEX IF NOT EXISTS notes_case ON notes (case_id)',
    "CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, case_id TEXT, note_id INTEGER, owner_uid INTEGER NOT NULL, purpose TEXT NOT NULL DEFAULT 'case', name TEXT, mime TEXT, size INTEGER, ext TEXT, thumb INTEGER NOT NULL DEFAULT 0, w INTEGER, h INTEGER, sort INTEGER NOT NULL DEFAULT 0, at INTEGER, deleted INTEGER NOT NULL DEFAULT 0)",
    'CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, title TEXT NOT NULL, d1 TEXT NOT NULL, d2 TEXT NOT NULL, t1 TEXT, t2 TEXT, who TEXT, note TEXT, case_id TEXT, private INTEGER NOT NULL DEFAULT 0, created_by INTEGER, created_at INTEGER, updated_at INTEGER, deleted INTEGER NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS reminders (id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT, event_id TEXT, at INTEGER NOT NULL, text TEXT, for_uids TEXT NOT NULL, created_by INTEGER, created_at INTEGER, sent_at INTEGER)',
    'CREATE INDEX IF NOT EXISTS reminders_due ON reminders (sent_at, at)',
    'CREATE TABLE IF NOT EXISTS subs (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, ua TEXT, created_at INTEGER, ok_at INTEGER, fails INTEGER NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS seen (uid INTEGER NOT NULL, case_id TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, case_id))',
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
function bump(PDO $db): void
{
    metaSet($db, 'rev', (string) now_ms());
}

/* ---------- auth ---------- */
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
    setcookie('rd_token', $value, ['expires' => $expires, 'path' => cookiePath(), 'secure' => isHttps(), 'httponly' => true, 'samesite' => 'Lax']);
}
function issueToken(PDO $db, int $uid): void
{
    $t = bin2hex(random_bytes(32));
    $exp = time() + TOKEN_DAYS * 86400;
    $db->prepare('INSERT INTO tokens (hash, user_id, expires, created_at) VALUES (?, ?, ?, ?)')->execute([hash('sha256', $t), $uid, $exp, time()]);
    $db->prepare('DELETE FROM tokens WHERE expires < ?')->execute([time()]);
    setTokenCookie($t, $exp);
}
function currentUser(PDO $db): ?array
{
    $t = $_COOKIE['rd_token'] ?? '';
    if (!is_string($t) || strlen($t) < 32) return null;
    $st = $db->prepare('SELECT u.id, u.login, u.name, u.role, u.admin, u.color FROM tokens t JOIN users u ON u.id = t.user_id WHERE t.hash = ? AND t.expires > ? AND u.active = 1');
    $st->execute([hash('sha256', $t), time()]);
    $u = $st->fetch();
    if (!$u) return null;
    return pubUser($u, true);
}
function pubUser(array $u, bool $withLogin = false): array
{
    $r = ['id' => (int) $u['id'], 'name' => $u['name'], 'role' => $u['role'], 'admin' => (int) $u['admin'] === 1, 'color' => $u['color'] ?: COLORS[0]];
    if ($withLogin) $r['login'] = $u['login'];
    if (isset($u['active'])) $r['active'] = (int) $u['active'] === 1;
    return $r;
}
function users(PDO $db): array
{
    static $cache = null;
    if ($cache === null) {
        $cache = [];
        foreach ($db->query('SELECT id, login, name, role, admin, color, active FROM users ORDER BY id') as $u) {
            $cache[(int) $u['id']] = $u;
        }
    }
    return $cache;
}
function userName(PDO $db, int $uid): string
{
    return users($db)[$uid]['name'] ?? '?';
}
// Polish past tense by first name: Jola dodała, Patryk dodał
function vb(string $name, string $m, string $f): string
{
    $n = function_exists('mb_strtolower') ? mb_strtolower(trim($name), 'UTF-8') : strtolower(trim($name));
    return preg_match('/a$/u', $n) && !in_array($n, ['kuba', 'barnaba', 'kosma'], true) ? $f : $m;
}

/* ---------- visibility ---------- */
function caseRow(PDO $db, $id): ?array
{
    if (!validId($id)) return null;
    $st = $db->prepare('SELECT * FROM cases WHERE id = ? AND deleted = 0');
    $st->execute([$id]);
    $c = $st->fetch();
    return $c ?: null;
}
function caseTo(array $c): array
{
    return ids(json_decode((string) $c['to_uids'], true) ?: []);
}
function canSeeCase(array $c, int $uid): bool
{
    return (int) $c['shared'] === 1 || (int) $c['from_uid'] === $uid || in_array($uid, caseTo($c), true);
}
// everyone who should hear about a change: sender, recipients and anyone who wrote in it
function participants(PDO $db, array $c): array
{
    $p = array_merge([(int) $c['from_uid']], caseTo($c));
    $st = $db->prepare("SELECT DISTINCT uid FROM notes WHERE case_id = ? AND kind = 'note'");
    $st->execute([$c['id']]);
    foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $u) $p[] = (int) $u;
    return array_values(array_unique($p));
}
function eventRow(PDO $db, $id): ?array
{
    if (!validId($id)) return null;
    $st = $db->prepare('SELECT * FROM events WHERE id = ? AND deleted = 0');
    $st->execute([$id]);
    $e = $st->fetch();
    return $e ?: null;
}
function canSeeEvent(PDO $db, array $e, int $uid): bool
{
    if ((int) $e['private'] === 0 || (int) $e['created_by'] === $uid) return true;
    if (in_array($uid, ids(json_decode((string) $e['who'], true) ?: []), true)) return true;
    if ($e['case_id']) {
        $c = caseRow($db, $e['case_id']);
        return $c !== null && canSeeCase($c, $uid);
    }
    return false;
}
function unreadCount(PDO $db, int $uid): int
{
    $st = $db->prepare('SELECT c.*, s.at AS seen_at FROM cases c LEFT JOIN seen s ON s.case_id = c.id AND s.uid = ? WHERE c.deleted = 0 AND c.last_by <> ?');
    $st->execute([$uid, $uid]);
    $n = 0;
    foreach ($st as $c) {
        if (canSeeCase($c, $uid) && ($c['seen_at'] === null || (int) $c['seen_at'] < (int) $c['updated_at'])) $n++;
    }
    return $n;
}
function touchCase(PDO $db, string $id, int $uid): void
{
    $db->prepare('UPDATE cases SET updated_at = ?, last_by = ? WHERE id = ?')->execute([now_ms(), $uid, $id]);
    markSeen($db, $uid, $id);
}
function markSeen(PDO $db, int $uid, string $id): void
{
    $db->prepare('INSERT OR REPLACE INTO seen (uid, case_id, at) VALUES (?, ?, ?)')->execute([$uid, $id, now_ms() + 1]);
}
function addNote(PDO $db, string $caseId, int $uid, string $kind, string $text): int
{
    $db->prepare('INSERT INTO notes (case_id, uid, kind, text, at) VALUES (?, ?, ?, ?, ?)')->execute([$caseId, $uid, $kind, $text, now_ms()]);
    return (int) $db->lastInsertId();
}

/* ---------- Web Push (RFC 8030 / 8291 / 8292) ---------- */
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
function httpPost(string $url, array $headers, string $body): int
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_CONNECTTIMEOUT => 5]);
        curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        return $code;
    }
    $ctx = stream_context_create(['http' => ['method' => 'POST', 'header' => implode("\r\n", $headers), 'content' => $body, 'timeout' => 10, 'ignore_errors' => true]]);
    $http_response_header = [];
    @file_get_contents($url, false, $ctx);
    $code = 0;
    foreach ($http_response_header as $h) {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) $code = (int) $m[1];
    }
    return $code;
}
/** @return array{sent:int, failed:int, codes:array} */
function sendPush(PDO $db, array $uids, array $msg): array
{
    $res = ['sent' => 0, 'failed' => 0, 'codes' => []];
    $v = vapid($db);
    if (!$v || !$uids) return $res;
    $origin = metaGet($db, 'origin') ?: '';
    $sub = preg_match('#^https://#', $origin) ? $origin : 'mailto:rodzina@example.com';
    foreach (array_unique($uids) as $uid) {
        $st = $db->prepare('SELECT * FROM subs WHERE uid = ?');
        $st->execute([$uid]);
        $rows = $st->fetchAll();
        if (!$rows) continue;
        $payload = json_encode($msg + ['badge' => unreadCount($db, (int) $uid)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        foreach ($rows as $s) {
            try {
                $body = wpEncrypt($payload, b64u_dec($s['p256dh']), b64u_dec($s['auth']));
                $code = httpPost($s['endpoint'], [
                    'Authorization: ' . vapidHeader($s['endpoint'], $v, $sub),
                    'Content-Encoding: aes128gcm', 'Content-Type: application/octet-stream',
                    'TTL: 172800', 'Urgency: high', 'Content-Length: ' . strlen($body),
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
    }
    return $res;
}
function queuePush(array $uids, ?int $except, array $msg): void
{
    global $PENDING_PUSH;
    $u = array_values(array_filter(array_unique($uids), fn($x) => $x !== $except));
    if ($u) $PENDING_PUSH[] = [$u, $msg];
}
function short(string $s, int $n = 120): string
{
    $s = trim((string) preg_replace('/\s+/u', ' ', $s));
    return u_len($s) > $n ? u_cut($s, $n - 1) . '…' : $s;
}

/* ---------- reminders that are due (cron every few minutes + on every refresh) ---------- */
function reminderOfDoneCase(PDO $db, array $r): bool
{
    $cid = $r['case_id'];
    if (!$cid && $r['event_id'] && ($e = eventRow($db, $r['event_id']))) $cid = $e['case_id'] ?? null;
    if (!$cid) return false;
    $c = caseRow($db, $cid);
    return $c && $c['status'] === 'done';
}
function runDue(PDO $db): int
{
    $now = now_ms();
    $st = $db->prepare('SELECT * FROM reminders WHERE sent_at IS NULL AND at <= ? ORDER BY at LIMIT 50');
    $st->execute([$now]);
    $n = 0;
    foreach ($st->fetchAll() as $r) {
        $upd = $db->prepare('UPDATE reminders SET sent_at = ? WHERE id = ? AND sent_at IS NULL');
        $upd->execute([$now, $r['id']]);
        if ($upd->rowCount() !== 1) continue; // another request took it
        if (reminderOfDoneCase($db, $r)) continue; // the case is done: nothing to remind about any more
        $what = '';
        $url = './';
        if ($r['case_id'] && ($c = caseRow($db, $r['case_id']))) {
            $what = $c['title'];
            $url = './#s/' . $c['id'];
        } elseif ($r['event_id'] && ($e = eventRow($db, $r['event_id']))) {
            $what = $e['title'] . ' · ' . plDate($e['d1']) . ($e['t1'] ? ' ' . $e['t1'] : '');
            $url = './#e/' . $e['id'];
        }
        $text = (string) $r['text'];
        $by = (int) $r['created_by'];
        $forU = ids(json_decode((string) $r['for_uids'], true) ?: []);
        $who = count($forU) === 1 && $forU[0] === $by ? '' : ' · od: ' . userName($db, $by);
        queuePush($forU, null, ['title' => '⏰ ' . ($text !== '' ? $text : ($what ?: 'Przypomnienie')), 'body' => ($text !== '' && $what ? $what : 'Przypomnienie') . $who, 'url' => $url, 'tag' => 'r' . $r['id']]);
        $n++;
    }
    if ($n) bump($db);
    return $n;
}
function plDate(string $d): string
{
    $p = explode('-', $d);
    return count($p) === 3 ? ((int) $p[2]) . '.' . $p[1] . '.' . $p[0] : $d;
}

/* ---------- daily consistent copy of the database (for Hyper Backup) ---------- */
function snapshot(PDO $db, string $dataDir): void
{
    try {
        $day = date('Y-m-d');
        if (metaGet($db, 'snapshot') === $day) return;
        metaSet($db, 'snapshot', $day);
        $file = $dataDir . '/backup/rodzina-' . $day . '.sqlite';
        if (!is_file($file)) $db->exec('VACUUM INTO ' . $db->quote($file));
        $all = glob($dataDir . '/backup/rodzina-*.sqlite') ?: [];
        sort($all);
        while (count($all) > KEEP_SNAPSHOTS) @unlink(array_shift($all));
    } catch (Throwable $e) {
        // older SQLite without VACUUM INTO: Hyper Backup still copies the live file
    }
}

/* ---------- request ---------- */
$a = (string) ($_GET['a'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'POST' && ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'rd') {
    fail('Nieprawidłowe żądanie.', 400);
}
$body = [];
if ($method === 'POST' && strpos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') === 0) {
    $body = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($body)) $body = [];
}
$usersCount = (int) $db->query('SELECT COUNT(*) FROM users')->fetchColumn();
$me = currentUser($db);

try {
    switch ($a) {
        case 'me':
            $people = [];
            if (!$me) {
                foreach (users($db) as $u) {
                    if ((int) $u['active']) $people[] = ['login' => $u['login'], 'name' => $u['name'], 'color' => $u['color'] ?: COLORS[0]];
                }
            }
            out(['ok' => true, 'app' => 'rodzina', 'setup' => $usersCount === 0, 'user' => $me, 'people' => $people, 'time' => now_ms()]);

        case 'setup':
            if ($method !== 'POST') fail('Użyj POST.');
            if ($usersCount > 0) fail('Konto już istnieje. Zaloguj się.', 403);
            $login = cleanName($body['login'] ?? '', 40);
            $name = cleanName($body['name'] ?? '', 40);
            $pass = (string) ($body['password'] ?? '');
            if ($login === '' || $name === '') fail('Podaj imię i login.');
            if (u_len($pass) < 6) fail('Hasło musi mieć co najmniej 6 znaków.');
            $db->prepare("INSERT INTO users (login, name, pass, role, admin, color, active, created_at) VALUES (?, ?, ?, 'parent', 1, ?, 1, ?)")
                ->execute([$login, $name, password_hash($pass, PASSWORD_DEFAULT), COLORS[0], time()]);
            $uid = (int) $db->lastInsertId();
            issueToken($db, $uid);
            bump($db);
            out(['ok' => true]);

        case 'login':
            if ($method !== 'POST') fail('Użyj POST.');
            $st = $db->prepare('SELECT * FROM users WHERE login = ?');
            $st->execute([cleanName($body['login'] ?? '', 40)]);
            $u = $st->fetch();
            $pass = (string) ($body['password'] ?? '');
            if (!$u || !(int) $u['active'] || !password_verify($pass, $u['pass'])) {
                usleep(900000);
                fail('Nieprawidłowe hasło.', 401);
            }
            if (password_needs_rehash($u['pass'], PASSWORD_DEFAULT)) {
                $db->prepare('UPDATE users SET pass = ? WHERE id = ?')->execute([password_hash($pass, PASSWORD_DEFAULT), $u['id']]);
            }
            issueToken($db, (int) $u['id']);
            out(['ok' => true]);

        case 'logout':
            if ($method !== 'POST') fail('Użyj POST.');
            $t = $_COOKIE['rd_token'] ?? '';
            if (is_string($t) && $t !== '') $db->prepare('DELETE FROM tokens WHERE hash = ?')->execute([hash('sha256', $t)]);
            $ep = (string) ($body['endpoint'] ?? '');
            if ($ep !== '') $db->prepare('DELETE FROM subs WHERE endpoint = ?')->execute([$ep]);
            setTokenCookie('', time() - 3600);
            out(['ok' => true]);

        case 'cron':
            // DSM Task Scheduler: curl -s "http://127.0.0.1:PORT/api.php?a=cron&key=…"
            if (!hash_equals((string) $cfg['cron'], (string) ($_GET['key'] ?? ''))) fail('Zły klucz.', 403);
            snapshot($db, $dataDir);
            $n = runDue($db);
            metaSet($db, 'cron_at', (string) now_ms());
            out(['ok' => true, 'sent' => $n]);
    }

    if (!$me) fail('Zaloguj się ponownie.', 401);
    $uid = $me['id'];
    $all = users($db);
    $active = array_keys(array_filter($all, fn($u) => (int) $u['active'] === 1));

    switch ($a) {
        /* ----- everything this person can see, in one answer ----- */
        case 'state':
            snapshot($db, $dataDir);
            runDue($db);
            $rev = metaGet($db, 'rev') ?: '0';
            if (($_GET['rev'] ?? '') === $rev . ':' . $uid) out(['ok' => true, 'same' => true, 'badge' => unreadCount($db, $uid)]);
            $cases = [];
            $seenSt = $db->prepare('SELECT case_id, at FROM seen WHERE uid = ?');
            $seenSt->execute([$uid]);
            $seen = [];
            foreach ($seenSt as $s) $seen[$s['case_id']] = (int) $s['at'];
            $vis = [];
            $badge = 0;
            foreach ($db->query('SELECT * FROM cases WHERE deleted = 0 ORDER BY updated_at DESC') as $c) {
                if (!canSeeCase($c, $uid)) continue;
                $vis[$c['id']] = true;
                $unread = (int) $c['last_by'] !== $uid && ($seen[$c['id']] ?? 0) < (int) $c['updated_at'];
                if ($unread) $badge++;
                $cases[] = ['id' => $c['id'], 'title' => $c['title'], 'body' => (string) $c['body'], 'cat' => (string) $c['cat'], 'status' => $c['status'],
                    'from' => (int) $c['from_uid'], 'to' => caseTo($c), 'toLabel' => (string) $c['to_label'], 'shared' => (int) $c['shared'] === 1,
                    'created' => (int) $c['created_at'], 'updated' => (int) $c['updated_at'], 'lastBy' => (int) $c['last_by'], 'doneAt' => $c['done_at'] ? (int) $c['done_at'] : null,
                    'unread' => $unread];
            }
            $notes = [];
            foreach ($db->query('SELECT * FROM notes ORDER BY id') as $n) {
                if (!isset($vis[$n['case_id']])) continue;
                $notes[] = ['id' => (int) $n['id'], 'case' => $n['case_id'], 'uid' => (int) $n['uid'], 'kind' => $n['kind'], 'text' => (string) $n['text'], 'at' => (int) $n['at']];
            }
            $files = [];
            foreach ($db->query('SELECT * FROM files WHERE deleted = 0 ORDER BY sort, at') as $f) {
                if ($f['purpose'] === 'case' && !isset($vis[(string) $f['case_id']])) continue;
                $files[] = ['id' => $f['id'], 'case' => $f['case_id'], 'note' => $f['note_id'] ? (int) $f['note_id'] : null, 'owner' => (int) $f['owner_uid'], 'purpose' => $f['purpose'],
                    'name' => $f['name'], 'mime' => $f['mime'], 'size' => (int) $f['size'], 'thumb' => (int) $f['thumb'] === 1, 'w' => (int) $f['w'], 'h' => (int) $f['h'], 'at' => (int) $f['at']];
            }
            $events = [];
            $visE = [];
            foreach ($db->query('SELECT * FROM events WHERE deleted = 0 ORDER BY d1, t1') as $e) {
                if (!canSeeEvent($db, $e, $uid)) continue;
                $visE[$e['id']] = true;
                $events[] = ['id' => $e['id'], 'title' => $e['title'], 'd1' => $e['d1'], 'd2' => $e['d2'], 't1' => (string) $e['t1'], 't2' => (string) $e['t2'],
                    'who' => ids(json_decode((string) $e['who'], true) ?: []), 'note' => (string) $e['note'], 'case' => $e['case_id'] && isset($vis[$e['case_id']]) ? $e['case_id'] : null,
                    'private' => (int) $e['private'] === 1, 'by' => (int) $e['created_by'], 'updated' => (int) $e['updated_at']];
            }
            $rems = [];
            $st = $db->prepare('SELECT * FROM reminders WHERE sent_at IS NULL OR sent_at > ? ORDER BY at');
            $st->execute([now_ms() - 3 * 86400000]);
            foreach ($st as $r) {
                $for = ids(json_decode((string) $r['for_uids'], true) ?: []);
                $ok = (int) $r['created_by'] === $uid || in_array($uid, $for, true) || ($r['case_id'] && isset($vis[$r['case_id']])) || ($r['event_id'] && isset($visE[$r['event_id']]));
                if (!$ok) continue;
                $rems[] = ['id' => (int) $r['id'], 'case' => $r['case_id'], 'event' => $r['event_id'], 'at' => (int) $r['at'], 'text' => (string) $r['text'], 'for' => $for, 'by' => (int) $r['created_by'], 'sent' => $r['sent_at'] !== null];
            }
            $people = [];
            foreach ($all as $u) $people[] = pubUser($u, $me['admin']);
            $cats = json_decode(metaGet($db, 'cats') ?: '', true) ?: DEFAULT_CATS;
            $v = vapid($db);
            $extra = [];
            if ($me['admin']) {
                $extra['cronKey'] = $cfg['cron'];
                $extra['cronAt'] = (int) (metaGet($db, 'cron_at') ?: 0);
            }
            $mySubs = $db->prepare('SELECT COUNT(*) FROM subs WHERE uid = ?');
            $mySubs->execute([$uid]);
            out(['ok' => true, 'rev' => $rev . ':' . $uid, 'me' => $me, 'users' => $people, 'cats' => $cats, 'cases' => $cases, 'notes' => $notes, 'files' => $files,
                'events' => $events, 'reminders' => $rems, 'badge' => $badge, 'vapid' => $v ? $v['pub'] : null, 'subs' => (int) $mySubs->fetchColumn(), 'now' => now_ms()] + $extra);

        /* ----- cases ----- */
        case 'case_save':
            $title = cleanName($body['title'] ?? '', 140);
            if ($title === '') fail('Wpisz, o co chodzi.');
            $to = array_values(array_intersect(ids($body['to'] ?? []), $active));
            if (!$to) fail('Wybierz, do kogo jest sprawa.');
            $txt = cleanText($body['body'] ?? '');
            $cat = cleanName($body['cat'] ?? '', 40);
            $label = cleanName($body['toLabel'] ?? '', 30);
            $shared = !empty($body['shared']) ? 1 : 0;
            $now = now_ms();
            if (!empty($body['id'])) {
                $c = caseRow($db, $body['id']);
                if (!$c || !canSeeCase($c, $uid)) fail('Nie ma takiej sprawy.', 404);
                $before = caseTo($c);
                $db->prepare('UPDATE cases SET title = ?, body = ?, cat = ?, to_uids = ?, to_label = ?, shared = ? WHERE id = ?')
                    ->execute([$title, $txt, $cat, json_encode($to), $label, $shared, $c['id']]);
                $added = array_diff($to, $before, [(int) $c['from_uid']]);
                if ($added) {
                    addNote($db, $c['id'], $uid, 'system', vb($me['name'], 'dodał', 'dodała') . ': ' . implode(', ', array_map(fn($x) => userName($db, $x), $added)));
                    touchCase($db, $c['id'], $uid);
                    queuePush($added, $uid, ['title' => $me['name'] . ': ' . $title, 'body' => $txt !== '' ? short($txt) : 'Nowa sprawa dla Ciebie', 'url' => './#s/' . $c['id'], 'tag' => 's' . $c['id']]);
                }
                bump($db);
                out(['ok' => true, 'id' => $c['id']]);
            }
            $id = newId();
            $db->prepare("INSERT INTO cases (id, title, body, cat, status, from_uid, to_uids, to_label, shared, created_at, updated_at, last_by) VALUES (?, ?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?)")
                ->execute([$id, $title, $txt, $cat, $uid, json_encode($to), $label, $shared, $now, $now, $uid]);
            markSeen($db, $uid, $id);
            queuePush($to, $uid, ['title' => $me['name'] . ($label !== '' ? ' → ' . $label : '') . ': ' . $title, 'body' => $txt !== '' ? short($txt) : 'Nowa sprawa' . ($cat ? ' · ' . $cat : ''), 'url' => './#s/' . $id, 'tag' => 's' . $id]);
            bump($db);
            out(['ok' => true, 'id' => $id]);

        case 'case_status':
            $c = caseRow($db, $body['id'] ?? '');
            if (!$c || !canSeeCase($c, $uid)) fail('Nie ma takiej sprawy.', 404);
            $s = (string) ($body['status'] ?? '');
            if (!in_array($s, STATUSES, true)) fail('Zły status.');
            if ($s === $c['status']) out(['ok' => true]);
            $db->prepare('UPDATE cases SET status = ?, done_at = ? WHERE id = ?')->execute([$s, $s === 'done' ? now_ms() : null, $c['id']]);
            addNote($db, $c['id'], $uid, 'status', $s);
            touchCase($db, $c['id'], $uid);
            $label = ['new' => 'Nowa', 'doing' => 'W toku', 'done' => '✅ Załatwione'][$s];
            queuePush(participants($db, $c), $uid, ['title' => $c['title'], 'body' => $me['name'] . ': ' . $label, 'url' => './#s/' . $c['id'], 'tag' => 's' . $c['id']]);
            bump($db);
            out(['ok' => true]);

        case 'case_delete':
            $c = caseRow($db, $body['id'] ?? '');
            if (!$c) fail('Nie ma takiej sprawy.', 404);
            if ((int) $c['from_uid'] !== $uid && !$me['admin']) fail('Usunąć sprawę może tylko osoba, która ją założyła.', 403);
            $db->prepare('UPDATE cases SET deleted = 1, updated_at = ? WHERE id = ?')->execute([now_ms(), $c['id']]);
            $db->prepare('UPDATE events SET case_id = NULL WHERE case_id = ?')->execute([$c['id']]);
            $db->prepare('DELETE FROM reminders WHERE case_id = ? AND sent_at IS NULL')->execute([$c['id']]);
            bump($db);
            out(['ok' => true]);

        case 'note_add':
            $c = caseRow($db, $body['case'] ?? '');
            if (!$c || !canSeeCase($c, $uid)) fail('Nie ma takiej sprawy.', 404);
            $text = cleanText($body['text'] ?? '');
            $fids = array_values(array_filter((array) ($body['files'] ?? []), 'validId'));
            if ($text === '' && !$fids) fail('Wpisz notatkę albo dodaj plik.');
            $nid = addNote($db, $c['id'], $uid, 'note', $text);
            $nf = 0;
            foreach ($fids as $fid) {
                $u = $db->prepare('UPDATE files SET note_id = ? WHERE id = ? AND case_id = ? AND owner_uid = ? AND note_id IS NULL');
                $u->execute([$nid, $fid, $c['id'], $uid]);
                $nf += $u->rowCount();
            }
            // the person the case is for answered: it is being handled
            if ($c['status'] === 'new' && in_array($uid, caseTo($c), true) && (int) $c['from_uid'] !== $uid) {
                $db->prepare("UPDATE cases SET status = 'doing' WHERE id = ?")->execute([$c['id']]);
                addNote($db, $c['id'], $uid, 'status', 'doing');
            }
            touchCase($db, $c['id'], $uid);
            $what = $text !== '' ? short($text) : vb($me['name'], 'dodał', 'dodała') . ($nf === 1 ? ' plik' : ' pliki: ' . $nf);
            queuePush(participants($db, $c), $uid, ['title' => $c['title'], 'body' => $me['name'] . ': ' . $what, 'url' => './#s/' . $c['id'], 'tag' => 's' . $c['id']]);
            bump($db);
            out(['ok' => true, 'id' => $nid]);

        case 'note_delete':
            $st = $db->prepare('SELECT * FROM notes WHERE id = ?');
            $st->execute([(int) ($body['id'] ?? 0)]);
            $n = $st->fetch();
            if (!$n || (int) $n['uid'] !== $uid || $n['kind'] !== 'note') fail('Możesz usunąć tylko swoją notatkę.', 403);
            $db->prepare('DELETE FROM notes WHERE id = ?')->execute([$n['id']]);
            $db->prepare('UPDATE files SET deleted = 1 WHERE note_id = ?')->execute([$n['id']]);
            bump($db);
            out(['ok' => true]);

        case 'seen':
            $c = caseRow($db, $body['id'] ?? '');
            if ($c && canSeeCase($c, $uid)) markSeen($db, $uid, $c['id']);
            out(['ok' => true, 'badge' => unreadCount($db, $uid)]);

        case 'nudge':
            $c = caseRow($db, $body['case'] ?? '');
            if (!$c || !canSeeCase($c, $uid)) fail('Nie ma takiej sprawy.', 404);
            $to = array_values(array_intersect(ids($body['to'] ?? []), $active));
            $to = array_values(array_diff($to, [$uid]));
            if (!$to) fail('Wybierz, kogo szturchnąć.');
            $st = $db->prepare("SELECT MAX(at) FROM notes WHERE case_id = ? AND uid = ? AND kind = 'nudge'");
            $st->execute([$c['id'], $uid]);
            if (now_ms() - (int) $st->fetchColumn() < 120000) fail('Przed chwilą było szturchnięcie. Spróbuj za 2 minuty.');
            $text = cleanName($body['text'] ?? '', 200);
            addNote($db, $c['id'], $uid, 'nudge', json_encode(['to' => $to, 'text' => $text], JSON_UNESCAPED_UNICODE));
            touchCase($db, $c['id'], $uid);
            queuePush($to, $uid, ['title' => '👉 ' . $me['name'] . ' przypomina', 'body' => $c['title'] . ($text !== '' ? ' – ' . $text : ''), 'url' => './#s/' . $c['id'], 'tag' => 's' . $c['id']]);
            bump($db);
            out(['ok' => true]);

        /* ----- files ----- */
        case 'upload':
            if ($method !== 'POST') fail('Użyj POST.');
            $f = $_FILES['file'] ?? null;
            if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) fail('Plik nie dotarł na serwer (za duży? limit w PHP: upload_max_filesize).');
            if ($f['size'] > MAX_FILE) fail('Plik jest za duży (najwyżej 25 MB).');
            $name = cleanName($_POST['name'] ?? $f['name'], 120);
            $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
            if (!isset(TYPES[$ext])) fail('Tego rodzaju pliku nie można dodać (.' . $ext . ').');
            $purpose = ($_POST['purpose'] ?? 'case') === 'plan' ? 'plan' : 'case';
            $caseId = null;
            $owner = $uid;
            if ($purpose === 'case') {
                $c = caseRow($db, $_POST['case'] ?? '');
                if (!$c || !canSeeCase($c, $uid)) fail('Nie ma takiej sprawy.', 404);
                $caseId = $c['id'];
            } else {
                $for = (int) ($_POST['for'] ?? $uid);
                if ($for !== $uid && $me['role'] !== 'parent') fail('Plan możesz dodać tylko sobie.', 403);
                if (!isset($all[$for])) fail('Nie ma takiej osoby.');
                $owner = $for;
            }
            $id = newId();
            if (!move_uploaded_file($f['tmp_name'], $dataDir . '/files/' . $id . '.' . $ext)) fail('Nie udało się zapisać pliku na NAS-ie.', 500);
            $thumb = 0;
            $t = $_FILES['thumb'] ?? null;
            if ($t && ($t['error'] ?? 1) === UPLOAD_ERR_OK && $t['size'] < 600000) {
                $thumb = move_uploaded_file($t['tmp_name'], $dataDir . '/files/' . $id . '_t.jpg') ? 1 : 0;
            }
            $sort = 0;
            if ($purpose === 'plan') {
                $st = $db->prepare("SELECT COALESCE(MAX(sort), 0) + 1 FROM files WHERE purpose = 'plan' AND owner_uid = ? AND deleted = 0");
                $st->execute([$owner]);
                $sort = (int) $st->fetchColumn();
            }
            $db->prepare('INSERT INTO files (id, case_id, owner_uid, purpose, name, mime, size, ext, thumb, w, h, sort, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([$id, $caseId, $owner, $purpose, $name, TYPES[$ext], (int) $f['size'], $ext, $thumb, (int) ($_POST['w'] ?? 0), (int) ($_POST['h'] ?? 0), $sort, now_ms()]);
            if ($purpose === 'plan') bump($db);
            out(['ok' => true, 'id' => $id]);

        case 'file':
            $st = $db->prepare('SELECT * FROM files WHERE id = ? AND deleted = 0');
            $st->execute([(string) ($_GET['id'] ?? '')]);
            $f = $st->fetch();
            if (!$f) fail('Nie ma takiego pliku.', 404);
            if ($f['purpose'] === 'case') {
                $c = caseRow($db, $f['case_id']);
                if (!$c || !canSeeCase($c, $uid)) fail('Nie ma takiego pliku.', 404);
            }
            $wantThumb = !empty($_GET['t']) && (int) $f['thumb'] === 1;
            $path = $dataDir . '/files/' . $f['id'] . ($wantThumb ? '_t.jpg' : '.' . $f['ext']);
            if (!is_file($path)) fail('Plik zniknął z NAS-a.', 404);
            header_remove('Cache-Control');
            header('Cache-Control: private, max-age=31536000, immutable');
            header('Content-Type: ' . ($wantThumb ? 'image/jpeg' : (TYPES[$f['ext']] ?? 'application/octet-stream')));
            header('Content-Length: ' . filesize($path));
            header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox");
            $inline = in_array($f['ext'], INLINE, true) && empty($_GET['dl']);
            header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . "; filename*=UTF-8''" . rawurlencode((string) $f['name']));
            readfile($path);
            exit;

        case 'file_delete':
            $st = $db->prepare('SELECT * FROM files WHERE id = ? AND deleted = 0');
            $st->execute([(string) ($body['id'] ?? '')]);
            $f = $st->fetch();
            if (!$f) fail('Nie ma takiego pliku.', 404);
            if ((int) $f['owner_uid'] !== $uid && !$me['admin'] && !($f['purpose'] === 'plan' && $me['role'] === 'parent')) fail('Ten plik może usunąć tylko osoba, która go dodała.', 403);
            $db->prepare('UPDATE files SET deleted = 1 WHERE id = ?')->execute([$f['id']]);
            @unlink($dataDir . '/files/' . $f['id'] . '.' . $f['ext']);
            @unlink($dataDir . '/files/' . $f['id'] . '_t.jpg');
            bump($db);
            out(['ok' => true]);

        case 'plan_order':
            $order = array_values(array_filter((array) ($body['ids'] ?? []), 'validId'));
            foreach ($order as $i => $fid) {
                $db->prepare("UPDATE files SET sort = ? WHERE id = ? AND purpose = 'plan'")->execute([$i + 1, $fid]);
            }
            bump($db);
            out(['ok' => true]);

        /* ----- calendar ----- */
        case 'event_save':
            $title = cleanName($body['title'] ?? '', 120);
            if ($title === '') fail('Wpisz nazwę wpisu.');
            $d1 = (string) ($body['d1'] ?? '');
            $d2 = (string) ($body['d2'] ?? '') ?: $d1;
            $re = '/^\d{4}-\d{2}-\d{2}$/';
            if (!preg_match($re, $d1) || !preg_match($re, $d2)) fail('Wybierz datę.');
            if ($d2 < $d1) fail('Koniec jest przed początkiem.');
            $t1 = preg_match('/^\d{2}:\d{2}$/', (string) ($body['t1'] ?? '')) ? $body['t1'] : null;
            $t2 = $t1 && preg_match('/^\d{2}:\d{2}$/', (string) ($body['t2'] ?? '')) ? $body['t2'] : null;
            $who = array_values(array_intersect(ids($body['who'] ?? []), array_keys($all)));
            $note = cleanText($body['note'] ?? '', 2000);
            $private = !empty($body['private']) ? 1 : 0;
            $caseId = null;
            if (!empty($body['case'])) {
                $c = caseRow($db, $body['case']);
                if (!$c || !canSeeCase($c, $uid)) fail('Nie ma takiej sprawy.', 404);
                $caseId = $c['id'];
            }
            $now = now_ms();
            $when = plDate($d1) . ($d2 !== $d1 ? ' – ' . plDate($d2) : '') . ($t1 ? ', ' . $t1 : '');
            if (!empty($body['id'])) {
                $e = eventRow($db, $body['id']);
                if (!$e || !canSeeEvent($db, $e, $uid)) fail('Nie ma takiego wpisu.', 404);
                $db->prepare('UPDATE events SET title = ?, d1 = ?, d2 = ?, t1 = ?, t2 = ?, who = ?, note = ?, private = ?, updated_at = ? WHERE id = ?')
                    ->execute([$title, $d1, $d2, $t1, $t2, json_encode($who), $note, $private, $now, $e['id']]);
                if ($e['d1'] !== $d1 || $e['d2'] !== $d2 || (string) $e['t1'] !== (string) $t1) {
                    $notify = $who;
                    if ($e['case_id'] && ($c = caseRow($db, $e['case_id']))) {
                        addNote($db, $c['id'], $uid, 'event', json_encode(['id' => $e['id'], 'title' => $title, 'when' => $when, 'moved' => true], JSON_UNESCAPED_UNICODE));
                        touchCase($db, $c['id'], $uid);
                        $notify = array_merge($notify, participants($db, $c));
                    }
                    queuePush($notify, $uid, ['title' => '📅 Zmiana terminu: ' . $title, 'body' => $when . ' · ' . $me['name'], 'url' => './#e/' . $e['id'], 'tag' => 'e' . $e['id']]);
                }
                bump($db);
                out(['ok' => true, 'id' => $e['id']]);
            }
            $id = newId();
            $db->prepare('INSERT INTO events (id, title, d1, d2, t1, t2, who, note, case_id, private, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([$id, $title, $d1, $d2, $t1, $t2, json_encode($who), $note, $caseId, $private, $uid, $now, $now]);
            $notify = $who;
            if ($caseId) {
                addNote($db, $caseId, $uid, 'event', json_encode(['id' => $id, 'title' => $title, 'when' => $when], JSON_UNESCAPED_UNICODE));
                touchCase($db, $caseId, $uid);
                $notify = array_merge($notify, participants($db, caseRow($db, $caseId)));
            }
            queuePush($notify, $uid, ['title' => '📅 ' . $title, 'body' => $when . ' · ' . vb($me['name'], 'dodał', 'dodała') . ' ' . $me['name'], 'url' => './#e/' . $id, 'tag' => 'e' . $id]);
            bump($db);
            out(['ok' => true, 'id' => $id]);

        case 'event_delete':
            $e = eventRow($db, $body['id'] ?? '');
            if (!$e || !canSeeEvent($db, $e, $uid)) fail('Nie ma takiego wpisu.', 404);
            $db->prepare('UPDATE events SET deleted = 1, updated_at = ? WHERE id = ?')->execute([now_ms(), $e['id']]);
            $db->prepare('DELETE FROM reminders WHERE event_id = ? AND sent_at IS NULL')->execute([$e['id']]);
            bump($db);
            out(['ok' => true]);

        /* ----- reminders ----- */
        case 'reminder_save':
            $at = (int) ($body['at'] ?? 0);
            if ($at < now_ms() - 60000) fail('Ten czas już minął.');
            $for = array_values(array_intersect(ids($body['for'] ?? []), $active));
            if (!$for) fail('Wybierz, komu przypomnieć.');
            $caseId = null;
            $eventId = null;
            if (!empty($body['case'])) {
                $c = caseRow($db, $body['case']);
                if (!$c || !canSeeCase($c, $uid)) fail('Nie ma takiej sprawy.', 404);
                $caseId = $c['id'];
            } elseif (!empty($body['event'])) {
                $e = eventRow($db, $body['event']);
                if (!$e || !canSeeEvent($db, $e, $uid)) fail('Nie ma takiego wpisu.', 404);
                $eventId = $e['id'];
            }
            $text = cleanName($body['text'] ?? '', 160);
            $db->prepare('INSERT INTO reminders (case_id, event_id, at, text, for_uids, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
                ->execute([$caseId, $eventId, $at, $text, json_encode($for), $uid, now_ms()]);
            $rid = (int) $db->lastInsertId();
            if ($caseId) {
                addNote($db, $caseId, $uid, 'reminder', json_encode(['at' => $at, 'for' => $for, 'text' => $text], JSON_UNESCAPED_UNICODE));
                touchCase($db, $caseId, $uid);
            }
            $whenTxt = (string) ($body['whenText'] ?? '');
            queuePush($for, $uid, ['title' => '⏰ ' . $me['name'] . ' ' . vb($me['name'], 'ustawił', 'ustawiła') . ' Ci przypomnienie', 'body' => cleanName($whenTxt, 40) . ($text !== '' ? ' – ' . $text : ''),
                'url' => $caseId ? './#s/' . $caseId : ($eventId ? './#e/' . $eventId : './'), 'tag' => 'rs' . $rid]);
            bump($db);
            out(['ok' => true, 'id' => $rid]);

        case 'reminder_delete':
            $st = $db->prepare('SELECT * FROM reminders WHERE id = ?');
            $st->execute([(int) ($body['id'] ?? 0)]);
            $r = $st->fetch();
            if (!$r) out(['ok' => true]);
            $for = ids(json_decode((string) $r['for_uids'], true) ?: []);
            if ((int) $r['created_by'] !== $uid && !in_array($uid, $for, true)) fail('To nie Twoje przypomnienie.', 403);
            $db->prepare('DELETE FROM reminders WHERE id = ?')->execute([$r['id']]);
            bump($db);
            out(['ok' => true]);

        /* ----- push subscriptions ----- */
        case 'sub_save':
            $ep = (string) ($body['endpoint'] ?? '');
            $p = (string) ($body['p256dh'] ?? '');
            $au = (string) ($body['auth'] ?? '');
            if (!preg_match('#^https://[^\s]+$#', $ep) || strlen($ep) > 1000 || strlen(b64u_dec($p)) !== 65 || strlen(b64u_dec($au)) !== 16) fail('Nieprawidłowa subskrypcja powiadomień.');
            $db->prepare('DELETE FROM subs WHERE endpoint = ?')->execute([$ep]);
            $db->prepare('INSERT INTO subs (uid, endpoint, p256dh, auth, ua, created_at) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$uid, $ep, $p, $au, u_cut((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 200), now_ms()]);
            $origin = (string) ($body['origin'] ?? '');
            if (preg_match('#^https://[A-Za-z0-9.-]+(:\d+)?$#', $origin)) metaSet($db, 'origin', $origin);
            out(['ok' => true]);

        case 'sub_delete':
            $db->prepare('DELETE FROM subs WHERE endpoint = ? AND uid = ?')->execute([(string) ($body['endpoint'] ?? ''), $uid]);
            out(['ok' => true]);

        case 'push_test':
            if (!vapid($db)) fail('PHP na NAS-ie nie ma rozszerzenia openssl, więc nie wyśle powiadomień (INSTALACJA.md, krok 2).', 500);
            $r = sendPush($db, [$uid], ['title' => '🔔 Działa!', 'body' => 'Powiadomienia z aplikacji Rodzina dochodzą na to urządzenie.', 'url' => './', 'tag' => 'test']);
            if ($r['sent'] === 0) fail($r['codes'] ? 'Serwer powiadomień odrzucił wiadomość (kod ' . implode(', ', $r['codes']) . '). Wyłącz i włącz powiadomienia jeszcze raz.' : 'To konto nie ma jeszcze włączonych powiadomień na żadnym urządzeniu.');
            out(['ok' => true, 'sent' => $r['sent']]);

        /* ----- people and settings ----- */
        case 'pass_change':
            $st = $db->prepare('SELECT pass FROM users WHERE id = ?');
            $st->execute([$uid]);
            if (!password_verify((string) ($body['old'] ?? ''), (string) $st->fetchColumn())) fail('Obecne hasło jest nieprawidłowe.', 403);
            $new = (string) ($body['new'] ?? '');
            if (u_len($new) < 6) fail('Nowe hasło musi mieć co najmniej 6 znaków.');
            $db->prepare('UPDATE users SET pass = ? WHERE id = ?')->execute([password_hash($new, PASSWORD_DEFAULT), $uid]);
            out(['ok' => true]);

        case 'me_save':
            $color = (string) ($body['color'] ?? '');
            if (preg_match('/^#[0-9a-f]{6}$/i', $color)) $db->prepare('UPDATE users SET color = ? WHERE id = ?')->execute([$color, $uid]);
            bump($db);
            out(['ok' => true]);

        case 'user_save':
            if (!$me['admin']) fail('Tylko administrator zarządza kontami.', 403);
            $name = cleanName($body['name'] ?? '', 40);
            $login = cleanName($body['login'] ?? '', 40);
            $role = ($body['role'] ?? '') === 'child' ? 'child' : 'parent';
            $color = preg_match('/^#[0-9a-f]{6}$/i', (string) ($body['color'] ?? '')) ? $body['color'] : COLORS[count($all) % count(COLORS)];
            $pass = (string) ($body['password'] ?? '');
            if ($name === '' || $login === '') fail('Podaj imię i login.');
            if ($pass !== '' && u_len($pass) < 6) fail('Hasło musi mieć co najmniej 6 znaków.');
            $id = (int) ($body['id'] ?? 0);
            try {
                if ($id) {
                    if (!isset($all[$id])) fail('Nie ma takiej osoby.');
                    $adm = $id === $uid ? 1 : (!empty($body['admin']) ? 1 : 0);
                    $act = $id === $uid ? 1 : (!isset($body['active']) || !empty($body['active']) ? 1 : 0);
                    $db->prepare('UPDATE users SET name = ?, login = ?, role = ?, color = ?, admin = ?, active = ? WHERE id = ?')->execute([$name, $login, $role, $color, $adm, $act, $id]);
                    if ($pass !== '') {
                        $db->prepare('UPDATE users SET pass = ? WHERE id = ?')->execute([password_hash($pass, PASSWORD_DEFAULT), $id]);
                        if ($id !== $uid) $db->prepare('DELETE FROM tokens WHERE user_id = ?')->execute([$id]);
                    }
                    if (!$act) {
                        $db->prepare('DELETE FROM tokens WHERE user_id = ?')->execute([$id]);
                        $db->prepare('DELETE FROM subs WHERE uid = ?')->execute([$id]);
                    }
                } else {
                    if ($pass === '') fail('Ustaw hasło.');
                    $db->prepare('INSERT INTO users (login, name, pass, role, admin, color, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)')
                        ->execute([$login, $name, password_hash($pass, PASSWORD_DEFAULT), $role, !empty($body['admin']) ? 1 : 0, $color, time()]);
                    $id = (int) $db->lastInsertId();
                }
            } catch (PDOException $e) {
                fail('Taki login już istnieje.');
            }
            bump($db);
            out(['ok' => true, 'id' => $id]);

        case 'cats_save':
            if (!$me['admin']) fail('Tylko administrator zmienia kategorie.', 403);
            $cats = [];
            foreach ((array) ($body['cats'] ?? []) as $c) {
                $n = cleanName($c['n'] ?? '', 24);
                if ($n !== '') $cats[] = ['e' => cleanName($c['e'] ?? '', 8) ?: '📌', 'n' => $n];
            }
            if (!$cats) fail('Zostaw przynajmniej jedną kategorię.');
            metaSet($db, 'cats', json_encode(array_slice($cats, 0, 30), JSON_UNESCAPED_UNICODE));
            bump($db);
            out(['ok' => true]);
    }
    fail('Nieznane polecenie.', 404);
} catch (Throwable $e) {
    error_log('rodzina: ' . $e->getMessage() . ' @' . $e->getLine());
    fail('Błąd serwera: ' . $e->getMessage(), 500);
}
