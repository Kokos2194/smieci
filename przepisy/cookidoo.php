<?php
/*
 * Przepisy – połączenie z kontem Cookidoo (Thermomix). Vorwerk nie ma publicznego API:
 * adresy i sposób logowania są takie, jakich używa ich aplikacja, opisane w otwartej
 * bibliotece github.com/miaucl/cookidoo-api (MIT). Mogą się zmienić bez zapowiedzi.
 * Program przedstawia się własną nazwą. Hasło służy tylko do logowania i nie jest zapisywane.
 */
declare(strict_types=1);

const CK_UA = 'Mozilla/5.0 (compatible; Przepisy/1.0)';
const CK_CLIENT = 'mobile-android';
const CK_REDIRECT = 'com.vorwerk.cookidoo://code-grant';
// what is needed: service that lists its addresses, name of the address, address known when this was written
const CK_PATHS = [
    'list' => ['shopping', 'pantry:home', '/shopping/{lang}'],
    'new' => ['created-recipes', 'customer-recipes:recipe-create', '/created-recipes/{lang}'],
    'one' => ['created-recipes', 'customer-recipes:recipe-details', '/created-recipes/{lang}/{id}'],
    'search' => ['search', 'search:home', '/search/{lang}'],
    'day' => ['planning', 'planning:api-my-day', '/planning/{lang}/api/my-day'],
    'machines' => ['customer-devices', 'customer-devices:thermomix-versions', '/customer-devices/api/my-devices/versions'],
];

/** One conversation with Cookidoo; the cookies of the login live only as long as this object. */
class Cookidoo
{
    private PDO $db;
    private string $lock;
    private string $base;
    private string $ciam;
    private string $lang;
    /** @var resource|CurlHandle */
    private $ch;

    public function __construct(PDO $db, string $dataDir, array $cfg)
    {
        if (!function_exists('curl_init')) throw new UserError('Do połączenia z Cookidoo potrzebne jest rozszerzenie PHP „curl” (INSTALACJA.md, krok 3).');
        $this->db = $db;
        $this->lock = $dataDir . '/cookidoo.lock';
        $this->base = rtrim((string) ($cfg['cookidoo'] ?? 'https://cookidoo.pl'), '/');
        $this->lang = (string) ($cfg['cookidoo_lang'] ?? 'pl');
        $this->ciam = rtrim((string) ($cfg['cookidoo_login'] ?? 'https://ciam.prod.cookidoo.vorwerk-digital.com'), '/');
        $this->ch = curl_init();
        curl_setopt($this->ch, CURLOPT_COOKIEFILE, '');
    }

    /** @return array{0:int,1:string,2:string} status (0 = no connection), body, address of a redirect */
    private function http(string $method, string $url, array $headers = [], ?string $body = null, bool $follow = false): array
    {
        $to = '';
        $web = strpos($this->base, 'http://') === 0 ? CURLPROTO_HTTP | CURLPROTO_HTTPS : CURLPROTO_HTTPS;
        curl_setopt_array($this->ch, [CURLOPT_URL => $url, CURLOPT_CUSTOMREQUEST => $method, CURLOPT_POSTFIELDS => $body ?? '', CURLOPT_HTTPHEADER => $headers,
            CURLOPT_USERAGENT => CK_UA, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 25, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_ENCODING => '',
            CURLOPT_FOLLOWLOCATION => $follow, CURLOPT_MAXREDIRS => 10, CURLOPT_PROTOCOLS => $web, CURLOPT_REDIR_PROTOCOLS => $web,
            CURLOPT_HEADERFUNCTION => function ($c, $h) use (&$to) {
                if (preg_match('/^location:\s*(\S+)/i', $h, $m)) $to = $m[1];
                return strlen($h);
            }]);
        if ($body === null) curl_setopt($this->ch, CURLOPT_HTTPGET, true);
        if ($body === null && $method !== 'GET') curl_setopt($this->ch, CURLOPT_CUSTOMREQUEST, $method);
        $res = curl_exec($this->ch);
        return is_string($res) ? [(int) curl_getinfo($this->ch, CURLINFO_RESPONSE_CODE), $res, $to] : [0, '', ''];
    }

    private function trouble(int $code, string $what): UserError
    {
        if ($code === 0) return new UserError('Brak połączenia z Cookidoo. Sprawdź internet na NAS-ie i spróbuj za chwilę.');
        if ($code === 403) return new UserError("Cookidoo odmówiło ($what, kod 403). Możliwe, że blokuje połączenia spoza swojej aplikacji. Spróbuj za godzinę.");
        if ($code === 429) return new UserError('Cookidoo prosi o przerwę, było za dużo zapytań. Spróbuj za godzinę.');
        return new UserError("Cookidoo odpowiedziało inaczej niż zwykle ($what, kod $code). Spróbuj później. Jeśli to się powtarza, przyślij mi ten komunikat.");
    }

    /** Address where the app gets its tokens; it must stay on the login server. */
    private function oidc(): array
    {
        [$code, $res] = $this->http('GET', $this->ciam . '/.well-known/openid-configuration', ['Accept: application/json']);
        $j = json_decode($res, true);
        if ($code !== 200) throw $this->trouble($code, 'początek logowania');
        foreach (['authorization_endpoint', 'token_endpoint'] as $k) {
            if (!is_string($j[$k] ?? null) || strpos($j[$k], $this->ciam . '/') !== 0) throw $this->trouble($code, 'adres logowania');
        }
        return $j;
    }

    private function keep(string $res, ?string $refresh): array
    {
        $j = json_decode($res, true);
        $new = $j['refresh_token'] ?? $refresh;
        if (!is_string($j['access_token'] ?? null) || !is_string($new)) throw $this->trouble(200, 'token');
        $t = ['a' => $j['access_token'], 'r' => $new, 'exp' => time() + (int) ($j['expires_in'] ?? 43200)];
        metaSet($this->db, 'ck_token', (string) json_encode($t));
        return $t;
    }

    public function login(string $email, string $pass): void
    {
        $oidc = $this->oidc();
        $b64 = function (string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); };
        $verifier = $b64(random_bytes(48));
        $state = $b64(random_bytes(12));
        [$code, $html] = $this->http('GET', $oidc['authorization_endpoint'] . '?' . http_build_query(['response_type' => 'code', 'client_id' => CK_CLIENT, 'redirect_uri' => CK_REDIRECT,
            'market' => 'pl', 'scope' => 'openid profile email offline offline_access', 'state' => $state, 'code_challenge' => $b64(hash('sha256', $verifier, true)),
            'code_challenge_method' => 'S256', 'ui_locales' => $this->lang]), [], null, true);
        if ($code !== 200) throw $this->trouble($code, 'strona logowania');
        if (!preg_match('/<input\b(?=[^>]*\bname=["\']requestId["\'])[^>]*\bvalue=["\']([^"\']+)["\']/i', $html, $m)) throw $this->trouble($code, 'formularz logowania');
        $url = $this->ciam . '/login-srv/login';
        $form = http_build_query(['requestId' => html_entity_decode($m[1]), 'username' => $email, 'password' => $pass]);
        $got = null;
        for ($i = 0; $i < 10; $i++) {
            [$code, , $to] = $this->http($form !== null ? 'POST' : 'GET', $url, $form !== null ? ['Content-Type: application/x-www-form-urlencoded'] : [], $form);
            $form = null;
            if ($code === 0 || $code === 403 || $code === 429 || $code >= 500) throw $this->trouble($code, 'logowanie');
            if ($code < 300 || $code > 399 || $to === '') break;
            if (strpos($to, CK_REDIRECT) === 0) {
                parse_str((string) parse_url($to, PHP_URL_QUERY), $q);
                if (!hash_equals($state, (string) ($q['state'] ?? ''))) throw $this->trouble($code, 'potwierdzenie logowania');
                $got = is_string($q['code'] ?? null) ? $q['code'] : null;
                break;
            }
            $url = absUrl($url, $to);
            // the cookies of this login go nowhere else
            if (strpos($url, $this->ciam . '/') !== 0) break;
        }
        if ($got === null) throw new UserError('Cookidoo nie przyjęło tego e-maila i hasła. Sprawdź, czy tymi samymi danymi logujesz się w aplikacji Cookidoo.');
        [$code, $res] = $this->http('POST', $oidc['token_endpoint'], ['Content-Type: application/x-www-form-urlencoded'],
            http_build_query(['grant_type' => 'authorization_code', 'code' => $got, 'redirect_uri' => CK_REDIRECT, 'code_verifier' => $verifier, 'client_id' => CK_CLIENT]));
        if ($code !== 200) throw $this->trouble($code, 'token');
        $this->keep($res, null);
        metaSet($this->db, 'ck_mail', $email);
    }

    public static function forget(PDO $db): void
    {
        foreach (['ck_token', 'ck_mail', 'ck_paths', 'ck_tm'] as $k) metaDel($db, $k);
        bump($db);
    }

    /** A valid access token. One phone at a time, because every refresh cancels the previous token. */
    private function token(string $refused = ''): string
    {
        $f = fopen($this->lock, 'c');
        if ($f) flock($f, LOCK_EX);
        try {
            $t = json_decode((string) metaGet($this->db, 'ck_token'), true);
            if (!is_array($t)) throw new UserError('Najpierw połącz Przepisy z Cookidoo w ustawieniach.');
            if ($t['a'] !== $refused && $t['exp'] > time() + 300) return $t['a'];
            [$code, $res] = $this->http('POST', $this->oidc()['token_endpoint'], ['Content-Type: application/x-www-form-urlencoded'],
                http_build_query(['grant_type' => 'refresh_token', 'refresh_token' => $t['r'], 'client_id' => CK_CLIENT]));
            if ($code === 400 || $code === 401) {
                self::forget($this->db);
                throw new UserError('Cookidoo wylogowało Przepisy, np. po zmianie hasła. Połącz je ponownie w ustawieniach.');
            }
            if ($code !== 200) throw $this->trouble($code, 'odświeżenie logowania');
            return $this->keep($res, $t['r'])['a'];
        } finally {
            if ($f) fclose($f);
        }
    }

    /** Cookidoo lists its own addresses; read once a day, the known ones are the reserve. */
    private function url(string $what, string $id = ''): string
    {
        [$service, $rel, $path] = CK_PATHS[$what];
        $all = json_decode((string) metaGet($this->db, 'ck_paths'), true);
        if (!is_array($all) || ($all['at'] ?? 0) < time() - 86400) $all = ['at' => time()];
        if (!isset($all[$service])) {
            [$code, $res] = $this->http('GET', "$this->base/$service/.well-known/home", ['Accept: application/json']);
            $links = $code === 200 ? json_decode($res, true)['_links'] ?? [] : [];
            $all[$service] = [];
            foreach (CK_PATHS as $k => $p) {
                $h = $links[$p[1]]['href'] ?? $links[$p[1]][0]['href'] ?? null;
                if ($p[0] !== $service || !is_string($h)) continue;
                // only the path: the token must not go to another server
                $h = (string) preg_replace(['#^https?://[^/]+#', '/\{[?&].*$/'], '', $h);
                $h = (string) preg_replace_callback('/\{(\/?)(\w+)\}/', function ($m) { return $m[1] . ($m[2] === 'lang' || $m[2] === 'language' ? '{lang}' : '{id}'); }, $h);
                if ($h !== '' && $h[0] === '/' && substr_count($h, '{') === substr_count($p[2], '{')) $all[$service][$k] = $h;
            }
            metaSet($this->db, 'ck_paths', (string) json_encode($all));
        }
        return $this->base . strtr($all[$service][$what] ?? $path, ['{lang}' => $this->lang, '{id}' => rawurlencode($id)]);
    }

    /** @return array{0:int,1:mixed} */
    private function call(string $method, string $what, string $id = '', ?array $data = null): array
    {
        $url = $this->url($what, $id);
        $t = $this->token();
        for ($try = 0; ; $try++) {
            [$code, $res] = $this->http($method, $url, array_merge(['Accept: application/json', 'Authorization: Bearer ' . $t], $data !== null ? ['Content-Type: application/json'] : []),
                $data !== null ? (string) json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE) : null);
            if ($code !== 401 || $try) return [$code, json_decode($res, true)];
            $t = $this->token($t);
        }
    }

    /** Thermomix models on the account, e.g. ["TM6"]; empty when unknown. */
    public function machines(): array
    {
        [$code, $j] = $this->call('GET', 'machines');
        return $code === 200 && is_array($j) ? array_values(array_filter($j, function ($x) { return is_string($x) && preg_match('/^TM\d{1,2}$/D', $x); })) : [];
    }

    /** What is still to buy on the Cookidoo list; nothing changes there. */
    public function shopping(): array
    {
        [$code, $j] = $this->call('GET', 'list');
        if ($code === 204) return [];
        if ($code !== 200 || !is_array($j)) throw $this->trouble($code, 'lista zakupów');
        $out = [];
        $add = function (array $x, string $name, string $from, bool $own) use (&$out) {
            $name = cleanLine($name, 200);
            if ($name === '' || !empty($x['isOwned'])) return;
            $id = is_string($x['id'] ?? null) && $x['id'] !== '' ? $x['id'] : $from . '|' . $name;
            $out[] = ['id' => substr(md5($id), 0, 16), 'name' => $name, 'from' => $from, 'own' => $own];
        };
        foreach (array_merge($j['recipes'] ?? [], $j['customerRecipes'] ?? []) as $r) {
            foreach (is_array($r['recipeIngredientGroups'] ?? null) ? $r['recipeIngredientGroups'] : [] as $x) {
                if (is_array($x)) $add($x, (string) ($x['ingredientNotation'] ?? ''), cleanLine($r['title'] ?? '', 160), false);
            }
        }
        foreach ($j['additionalItems'] ?? [] as $x) if (is_array($x)) $add($x, (string) ($x['name'] ?? ''), '', true);
        return $out;
    }

    /** Puts a recipe into "Utworzone przepisy"; $id = the copy sent before. Returns the id there. */
    public function send(array $r, string $id): string
    {
        $data = $this->recipe($r);
        if ($id !== '') {
            [$code] = $this->call('PATCH', 'one', $id, $data);
            if ($code === 200 || $code === 204) return $id;
            if ($code !== 404 && $code !== 410) throw $this->trouble($code, 'zmiana przepisu');
        }
        [$code, $j] = $this->call('POST', 'new', '', ['recipeName' => $data['name']]);
        if ($code >= 400 && $code < 500 && $code !== 429) throw new UserError("Cookidoo nie przyjęło nowego przepisu (kod $code). Własne przepisy wymagają aktywnego abonamentu i mają limit liczby.");
        $new = $j['recipeId'] ?? null;
        if (!is_string($new) || $new === '') throw $this->trouble($code, 'nowy przepis');
        try {
            [$code] = $this->call('PATCH', 'one', $new, $data);
            if ($code !== 200 && $code !== 204) throw $this->trouble($code, 'treść przepisu');
        } catch (UserError $e) {
            // no empty recipe left behind
            try {
                $this->call('DELETE', 'one', $new);
            } catch (UserError $x) {
            }
            throw $e;
        }
        return $new;
    }

    /** Names and links of Cookidoo recipes; the search is public, no account needed. */
    public function search(string $q): array
    {
        [$code, $res] = $this->http('GET', $this->url('search') . '?query=' . rawurlencode($q), ['Accept: application/json']);
        $j = json_decode($res, true);
        if ($code !== 200 || !is_array($j['data'] ?? null)) throw $this->trouble($code, 'szukanie');
        $l = [];
        foreach ($j['data'] as $x) {
            $id = is_string($x['id'] ?? null) ? $x['id'] : '';
            $t = cleanLine($x['title'] ?? '', 200);
            if ($t === '' || !preg_match('/^r\d+$/D', $id) || count($l) >= 30) continue;
            $l[] = ['url' => "$this->base/recipes/recipe/$this->lang/$id", 'title' => $t, 'ck' => $id, 'min' => (int) round((float) ($x['totalTime'] ?? 0) / 60), 'stars' => round((float) ($x['rating'] ?? 0), 1)];
        }
        return $l;
    }

    /** Puts a Cookidoo recipe into "Mój tydzień", which the Thermomix shows too. */
    public function plan(string $id, string $day): void
    {
        [$code] = $this->call('PUT', 'day', '', ['recipeIds' => [$id], 'dayKey' => $day]);
        if ($code !== 200 && $code !== 204) throw $this->trouble($code, 'Mój tydzień');
    }

    public function page(): string
    {
        return "$this->base/created-recipes/$this->lang/";
    }

    private function recipe(array $r): array
    {
        $rows = function (string $s, string $type): array {
            $o = [];
            foreach (explode("\n", str_replace(' [?]', '', str_replace('[?]', ' [?]', $s))) as $l) {
                $l = cleanLine($l, 3000);
                if ($l !== '') $o[] = ['type' => $type, 'text' => $l];
            }
            return $o;
        };
        $t = strtr($r['time'], [',' => '.']);
        $sec = 0;
        if (preg_match('/(\d+(?:\.\d+)?)\s*(?:h\b|godz)/iu', $t, $m)) $sec += (int) round((float) $m[1] * 3600);
        if (preg_match('/(\d+)\s*min/iu', $t, $m)) $sec += (int) $m[1] * 60;
        $por = preg_match('/(\d{1,2})(?:\s*[-–]\s*\d+)?\s*(?:porc|os[oó]b)/iu', $r['yield'], $m) && (int) $m[1] > 0 ? (int) $m[1] : 0;
        $hints = $r['note'];
        if (!$por && $r['yield'] !== '') $hints = 'Wychodzi: ' . $r['yield'] . "\n" . $hints;
        if (!$sec && $r['time'] !== '') $hints = 'Czas: ' . $r['time'] . "\n" . $hints;
        if ($r['src'] !== '') $hints .= "\nSkąd: " . $r['src'];
        $tm = json_decode((string) metaGet($this->db, 'ck_tm'), true);
        return ['name' => cleanLine(str_replace('[?]', '', $r['title']), 160), 'image' => null, 'isImageOwnedByUser' => false, 'tools' => $tm ?: ['TM6'],
            'yield' => ['value' => $por ?: 1, 'unitText' => 'portion'], 'prepTime' => $sec, 'cookTime' => 0, 'totalTime' => $sec,
            'ingredients' => $rows($r['ing'], 'INGREDIENT'), 'instructions' => $rows($r['steps'], 'STEP'), 'hints' => trim(str_replace(' [?]', '', $hints)),
            'workStatus' => 'PRIVATE', 'recipeMetadata' => ['requiresAnnotationsCheck' => false]];
    }
}
