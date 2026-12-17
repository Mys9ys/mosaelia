<?php

require_once __DIR__ . "/db.php";
require_once __DIR__ . "/ranks-lib.php";

function mosaelia_auth_cors(): void {
    $origin = (string) ($_SERVER["HTTP_ORIGIN"] ?? "");
    $allowed = $origin !== "" && (
        $origin === "http://mosaelia.loc"
        || $origin === "https://mosaelia.loc"
        || $origin === "http://localhost"
        || $origin === "https://mosaelia.ru"
        || $origin === "http://mosaelia.ru"
        || (bool) preg_match("#^https://([a-z0-9-]+\\.)?mosaelia\\.ru$#", $origin)
    );
    if ($allowed) {
        header("Access-Control-Allow-Origin: " . $origin);
        header("Access-Control-Allow-Credentials: true");
        header("Vary: Origin");
    }
    header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type");
}

function mosaelia_auth_provider(string $provider): ?array {
    if ($provider !== "vk" && $provider !== "yandex") {
        return null;
    }
    $auth = mosaelia_config()["auth"][$provider] ?? null;
    if (!is_array($auth)) {
        return null;
    }
    $clientId = trim((string) ($auth["client_id"] ?? ""));
    if ($clientId === "") {
        return null;
    }
    $redirect = trim((string) ($auth["redirect"] ?? ""));
    if ($redirect === "") {
        $https = !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off";
        $host = (string) ($_SERVER["HTTP_HOST"] ?? "mosaelia.ru");
        $path = $provider === "vk" ? "/api/auth/vk/callback" : "/stats/auth-callback.php";
        $redirect = ($https ? "https" : "http") . "://" . $host . $path;
    }
    return [
        "id" => $provider,
        "client_id" => $clientId,
        "client_secret" => (string) ($auth["client_secret"] ?? ""),
        "redirect" => $redirect,
    ];
}

function mosaelia_auth_ready(): bool {
    return mosaelia_db_required() && mosaelia_db() instanceof PDO;
}

function mosaelia_vk_group(): ?array {
    $vk = mosaelia_config()["auth"]["vk"] ?? null;
    if (!is_array($vk)) {
        return null;
    }
    $groupId = substr(preg_replace("/[^0-9]/", "", (string) ($vk["group_id"] ?? "")), 0, 20);
    $token = trim((string) ($vk["service_token"] ?? ""));
    if ($groupId === "" || $token === "" || !mosaelia_auth_ready()) {
        return null;
    }
    return [
        "group_id" => $groupId,
        "service_token" => $token,
        "client_secret" => trim((string) ($vk["client_secret"] ?? "")),
        "client_id" => trim((string) ($vk["client_id"] ?? "")),
    ];
}

function mosaelia_vk_launch_apps(): array {
    $vk = mosaelia_config()["auth"]["vk"] ?? null;
    if (!is_array($vk)) {
        return [];
    }
    $apps = [];
    foreach ([["client_id", "client_secret"], ["game_client_id", "game_client_secret"]] as [$idKey, $secretKey]) {
        $secret = trim((string) ($vk[$secretKey] ?? ""));
        if ($secret === "") {
            continue;
        }
        $apps[] = [
            "id" => trim((string) ($vk[$idKey] ?? "")),
            "secret" => $secret,
        ];
    }
    return $apps;
}

function mosaelia_vk_launch_user_any(string $query): string {
    foreach (mosaelia_vk_launch_apps() as $app) {
        $id = mosaelia_vk_launch_user($query, $app["secret"], $app["id"]);
        if ($id !== "") {
            return $id;
        }
    }
    return "";
}

function mosaelia_vk_launch_user(string $query, string $secret, string $appId): string {
    if ($secret === "") {
        return "";
    }
    $query = ltrim($query, "?");
    $params = [];
    foreach (explode("&", $query) as $part) {
        if ($part === "") {
            continue;
        }
        $bits = explode("=", $part, 2);
        $key = rawurldecode($bits[0]);
        $value = rawurldecode($bits[1] ?? "");
        $params[$key] = $value;
    }
    $sign = (string) ($params["sign"] ?? "");
    $vk = [];
    foreach ($params as $key => $value) {
        if (str_starts_with((string) $key, "vk_")) {
            $vk[$key] = (string) $value;
        }
    }
    if ($sign === "" || !$vk) {
        return "";
    }
    ksort($vk);
    $pairs = [];
    foreach ($vk as $key => $value) {
        $pairs[] = rawurlencode((string) $key) . "=" . str_replace("%20", "+", rawurlencode($value));
    }
    $hash = rtrim(strtr(base64_encode(hash_hmac("sha256", implode("&", $pairs), $secret, true)), "+/", "-_"), "=");
    if (!hash_equals($hash, $sign)) {
        return "";
    }
    if ($appId !== "" && (string) ($vk["vk_app_id"] ?? "") !== $appId) {
        return "";
    }
    $ts = (int) ($vk["vk_ts"] ?? 0);
    if ($ts > 0 && abs(time() - $ts) > 86400) {
        return "";
    }
    return substr(preg_replace("/[^0-9]/", "", (string) ($vk["vk_user_id"] ?? "")), 0, 32);
}

function mosaelia_vk_key_kind(string $token): string {
    return str_starts_with($token, "vk1.") ? "community" : "app";
}

function mosaelia_vk_method(string $method, array $params): array {
    $params["v"] = "5.199";
    return mosaelia_http_get("https://api.vk.com/method/" . $method . "?" . http_build_query($params), []);
}

function mosaelia_vk_is_member(string $groupId, string $userId, string $token): array {
    $json = mosaelia_vk_method("groups.isMember", [
        "group_id" => $groupId,
        "user_id" => $userId,
        "access_token" => $token,
    ]);
    if (!isset($json["error"])) {
        $response = $json["response"] ?? null;
        if (is_array($response) && array_key_exists("member", $response)) {
            return ["member" => !empty($response["member"])];
        }
        if ($response !== null && !is_array($response)) {
            return ["member" => (int) $response === 1];
        }
    }
    $code = (int) ($json["error"]["error_code"] ?? 0);
    $offset = 0;
    while ($offset < 5000) {
        $page = mosaelia_vk_method("groups.getMembers", [
            "group_id" => $groupId,
            "count" => 1000,
            "offset" => $offset,
            "access_token" => $token,
        ]);
        if (isset($page["error"])) {
            return ["member" => null, "vk_code" => (int) ($page["error"]["error_code"] ?? $code)];
        }
        $items = $page["response"]["items"] ?? null;
        if (!is_array($items)) {
            return ["member" => null, "vk_code" => $code];
        }
        foreach ($items as $id) {
            if ((string) $id === $userId) {
                return ["member" => true];
            }
        }
        if (count($items) < 1000) {
            return ["member" => false];
        }
        $offset += 1000;
    }
    return ["member" => false];
}

function mosaelia_vk_token_user(string $token): string {
    $token = trim($token);
    if ($token === "" || strlen($token) > 2048 || preg_match("/\s/", $token)) {
        return "";
    }
    $json = mosaelia_http_get("https://api.vk.com/method/users.get?" . http_build_query([
        "access_token" => $token,
        "v" => "5.199",
    ]), []);
    if (!isset($json["error"])) {
        $id = $json["response"][0]["id"] ?? "";
        $userId = substr(preg_replace("/[^0-9]/", "", (string) $id), 0, 32);
        if ($userId !== "") {
            return $userId;
        }
    }
    $vk = mosaelia_config()["auth"]["vk"] ?? [];
    $clientIds = array_values(array_unique(array_filter([
        trim((string) (is_array($vk) ? ($vk["client_id"] ?? "") : "")),
        trim((string) (is_array($vk) ? ($vk["game_client_id"] ?? "") : "")),
        "54764345",
    ])));
    foreach ($clientIds as $clientId) {
        $info = mosaelia_http_form("https://id.vk.com/oauth2/user_info", [
            "access_token" => $token,
            "client_id" => $clientId,
        ]);
        $user = is_array($info["json"]["user"] ?? null) ? $info["json"]["user"] : [];
        $external = substr(preg_replace("/[^0-9]/", "", (string) ($user["user_id"] ?? "")), 0, 32);
        if ($external !== "") {
            return $external;
        }
    }
    return "";
}

function mosaelia_cookie(string $name, string $value, int $ttl): void {
    $secure = !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off";
    setcookie($name, $value, [
        "expires" => time() + $ttl,
        "path" => "/",
        "secure" => $secure,
        "httponly" => true,
        "samesite" => "Lax",
    ]);
}

function mosaelia_cookie_clear(string $name): void {
    mosaelia_cookie($name, "", -3600);
}

function mosaelia_auth_guest_id(string $raw): string {
    $id = preg_replace("/[^a-zA-Z0-9_-]/", "", $raw);
    if (!is_string($id) || $id === "" || strlen($id) > 80) {
        return bin2hex(random_bytes(16));
    }
    return $id;
}

function mosaelia_http_form(string $url, array $fields, array $headers = []): array {
    $body = http_build_query($fields);
    if (function_exists("curl_init")) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 12,
        ]);
        $raw = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
    } else {
        $context = stream_context_create([
            "http" => [
                "method" => "POST",
                "header" => implode("\r\n", array_merge(["Content-Type: application/x-www-form-urlencoded"], $headers)),
                "content" => $body,
                "timeout" => 12,
            ],
        ]);
        $raw = file_get_contents($url, false, $context);
        $code = 200;
    }
    $json = is_string($raw) ? json_decode($raw, true) : null;
    return ["code" => $code, "json" => is_array($json) ? $json : []];
}

function mosaelia_http_get(string $url, array $headers): array {
    if (function_exists("curl_init")) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 12,
        ]);
        $raw = curl_exec($ch);
        curl_close($ch);
    } else {
        $context = stream_context_create([
            "http" => [
                "method" => "GET",
                "header" => implode("\r\n", $headers),
                "timeout" => 12,
            ],
        ]);
        $raw = file_get_contents($url, false, $context);
    }
    $json = is_string($raw) ? json_decode($raw, true) : null;
    return is_array($json) ? $json : [];
}

function mosaelia_pkce_challenge(string $verifier): string {
    return rtrim(strtr(base64_encode(hash("sha256", $verifier, true)), "+/", "-_"), "=");
}

function mosaelia_merge_saves(?array $local, ?array $remote): array {
    $local = is_array($local) ? $local : [];
    $remote = is_array($remote) ? $remote : [];
    if (!$local) {
        return $remote;
    }
    if (!$remote) {
        return $local;
    }
    $completed = array_values(array_unique(array_merge(
        array_values($local["completed"] ?? []),
        array_values($remote["completed"] ?? [])
    )));
    $frames = array_values(array_unique(array_merge(
        array_values($local["framesOwned"] ?? []),
        array_values($remote["framesOwned"] ?? [])
    )));
    if (!$frames) {
        $frames = ["oak"];
    }
    $frame = (string) ($remote["frame"] ?? "");
    if (!in_array($frame, $frames, true)) {
        $frame = (string) ($local["frame"] ?? "oak");
    }
    $cal = is_array($local["calDays"] ?? null) ? $local["calDays"] : [];
    foreach ((array) ($remote["calDays"] ?? []) as $iso => $rec) {
        if (!is_array($rec)) {
            continue;
        }
        $prev = is_array($cal[$iso] ?? null) ? $cal[$iso] : null;
        $moves = (int) ($rec["moves"] ?? 0);
        if (!$prev || ($moves > 0 && $moves < (int) ($prev["moves"] ?? 0))) {
            $cal[$iso] = $rec;
        } elseif (!empty($rec["clean"]) && empty($prev["clean"])) {
            $cal[$iso] = array_merge($prev, ["clean" => true]);
        }
    }
    $bestMoves = is_array($local["bestMoves"] ?? null) ? $local["bestMoves"] : [];
    foreach ((array) ($remote["bestMoves"] ?? []) as $id => $moves) {
        $n = (int) $moves;
        if ($n > 0 && (!isset($bestMoves[$id]) || $n < (int) $bestMoves[$id])) {
            $bestMoves[$id] = $n;
        }
    }
    $bestStars = is_array($local["bestStars"] ?? null) ? $local["bestStars"] : [];
    foreach ((array) ($remote["bestStars"] ?? []) as $id => $stars) {
        $bestStars[$id] = max((int) ($bestStars[$id] ?? 0), (int) $stars);
    }
    $cleanRuns = array_merge(
        is_array($local["cleanRuns"] ?? null) ? $local["cleanRuns"] : [],
        is_array($remote["cleanRuns"] ?? null) ? $remote["cleanRuns"] : []
    );
    $out = array_merge($local, $remote);
    $out["coins"] = max((int) ($local["coins"] ?? 0), (int) ($remote["coins"] ?? 0));
    $out["unlocked"] = max((int) ($local["unlocked"] ?? 0), (int) ($remote["unlocked"] ?? 0));
    $out["completed"] = $completed;
    $out["framesOwned"] = $frames;
    $out["frame"] = $frame;
    $out["calDays"] = $cal;
    $out["bestMoves"] = $bestMoves;
    $out["bestStars"] = $bestStars;
    $out["cleanRuns"] = $cleanRuns;
    $out["mute"] = !empty($local["mute"]);
    $out["seenHowto"] = !empty($local["seenHowto"]) || !empty($remote["seenHowto"]);
    $advent = is_array($local["advent"] ?? null) ? $local["advent"] : [];
    foreach ((array) ($remote["advent"] ?? []) as $id => $days) {
        if (!is_string($id) || !is_array($days)) {
            continue;
        }
        $prev = is_array($advent[$id] ?? null) ? $advent[$id] : [];
        foreach ($days as $key => $value) {
            if ($value) {
                $prev[(string) $key] = 1;
            }
        }
        $advent[$id] = $prev;
    }
    $out["advent"] = $advent;
    foreach (["shuffles", "undos", "wands", "extraTokens"] as $key) {
        $out[$key] = max((int) ($local[$key] ?? 0), (int) ($remote[$key] ?? 0));
    }
    $out["vkGroup"] = !empty($local["vkGroup"]) || !empty($remote["vkGroup"]);
    return $out;
}

function mosaelia_auth_reassign(PDO $pdo, string $from, string $to): void {
    if ($from === "" || $from === $to) {
        return;
    }
    $pdo->prepare("UPDATE events SET player_id = ? WHERE player_id = ?")->execute([$to, $from]);
    $rows = $pdo->prepare("SELECT level, name, moves, clean, t FROM level_best WHERE player_id = ?");
    $rows->execute([$from]);
    foreach ($rows->fetchAll() as $row) {
        mosaelia_db_upsert_rank(
            $pdo,
            (string) $row["level"],
            $to,
            (int) $row["moves"],
            (int) $row["clean"],
            (string) ($row["name"] ?? ""),
            (int) ($row["t"] ?? 0)
        );
    }
    $pdo->prepare("DELETE FROM level_best WHERE player_id = ?")->execute([$from]);
    $src = $pdo->prepare("SELECT save_json FROM players WHERE id = ?");
    $src->execute([$from]);
    $srcSave = json_decode((string) $src->fetchColumn(), true);
    $dst = $pdo->prepare("SELECT save_json FROM players WHERE id = ?");
    $dst->execute([$to]);
    $dstSave = json_decode((string) $dst->fetchColumn(), true);
    $merged = mosaelia_merge_saves(is_array($srcSave) ? $srcSave : [], is_array($dstSave) ? $dstSave : []);
    if ($merged) {
        $pdo->prepare("UPDATE players SET save_json = ? WHERE id = ?")->execute([
            json_encode($merged, JSON_UNESCAPED_UNICODE),
            $to,
        ]);
    }
    $pdo->prepare("DELETE FROM sessions WHERE player_id = ?")->execute([$from]);
    $pdo->prepare("DELETE FROM players WHERE id = ?")->execute([$from]);
}

function mosaelia_auth_link(PDO $pdo, string $guestId, string $provider, string $externalId, string $name): string {
    if ($provider !== "vk" && $provider !== "yandex") {
        return $guestId;
    }
    $column = $provider === "vk" ? "vk_user_id" : "yandex_user_id";
    $externalId = substr(preg_replace("/[^0-9]/", "", $externalId), 0, 32);
    if ($externalId === "") {
        return $guestId;
    }
    $name = mosaelia_sanitize_name($name);
    $now = (int) round(microtime(true) * 1000);
    mosaelia_db_touch_player($pdo, $guestId, $name, $now);
    $found = $pdo->prepare("SELECT id FROM players WHERE $column = ?");
    $found->execute([$externalId]);
    $existing = (string) ($found->fetchColumn() ?: "");
    $canonical = $guestId;
    if ($existing !== "" && $existing !== $guestId) {
        mosaelia_auth_reassign($pdo, $guestId, $existing);
        $canonical = $existing;
    }
    $pdo->prepare("UPDATE players SET $column = ?, name = IF(? <> '', ?, name) WHERE id = ?")->execute([
        $externalId,
        $name,
        $name,
        $canonical,
    ]);
    return $canonical;
}

function mosaelia_auth_open_session(PDO $pdo, string $playerId): void {
    $token = bin2hex(random_bytes(32));
    $now = time();
    $pdo->prepare("INSERT INTO sessions (token, player_id, created_at, expires_at) VALUES (?, ?, ?, ?)")->execute([
        $token,
        $playerId,
        $now,
        $now + 30 * 86400,
    ]);
    mosaelia_cookie("mosaelia_session", $token, 30 * 86400);
}

function mosaelia_session_player(): ?array {
    $token = (string) ($_COOKIE["mosaelia_session"] ?? "");
    if (!preg_match("/^[a-f0-9]{64}$/", $token)) {
        return null;
    }
    $pdo = mosaelia_db();
    if (!$pdo) {
        return null;
    }
    $stmt = $pdo->prepare(
        "SELECT p.id, p.name, p.save_json, p.vk_user_id, p.yandex_user_id
         FROM sessions s
         JOIN players p ON p.id = s.player_id
         WHERE s.token = ? AND s.expires_at > ?"
    );
    $stmt->execute([$token, time()]);
    $row = $stmt->fetch();
    return is_array($row) ? $row : null;
}

function mosaelia_auth_fail(string $code): void {
    header("Location: /?auth_error=" . rawurlencode($code));
    exit;
}

if (isset($_SERVER["SCRIPT_FILENAME"]) && realpath((string) $_SERVER["SCRIPT_FILENAME"]) === __FILE__) {
    http_response_code(404);
    exit;
}
