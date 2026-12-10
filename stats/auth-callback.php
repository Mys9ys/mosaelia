<?php

require_once __DIR__ . "/auth-lib.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    exit;
}

$state = (string) ($_GET["state"] ?? "");
$cookie = (string) ($_COOKIE["mosaelia_oauth"] ?? "");
if ($state === "" || $cookie === "" || !hash_equals($cookie, $state)) {
    mosaelia_auth_fail("state");
}

$pdo = mosaelia_db();
if (!$pdo) {
    mosaelia_auth_fail("config");
}

$stmt = $pdo->prepare("SELECT provider, guest_id, verifier, created_at FROM oauth_states WHERE state = ?");
$stmt->execute([$state]);
$row = $stmt->fetch();
$pdo->prepare("DELETE FROM oauth_states WHERE state = ?")->execute([$state]);
mosaelia_cookie_clear("mosaelia_oauth");

if (!is_array($row) || (int) $row["created_at"] < time() - 900) {
    mosaelia_auth_fail("state");
}

$providerName = (string) $row["provider"];
$provider = mosaelia_auth_provider($providerName);
$code = (string) ($_GET["code"] ?? "");
if (!$provider || $code === "") {
    mosaelia_auth_fail($providerName === "yandex" ? "yandex" : "vk");
}

if ($providerName === "vk") {
    $token = mosaelia_http_form("https://id.vk.com/oauth2/auth", [
        "grant_type" => "authorization_code",
        "code" => $code,
        "code_verifier" => (string) $row["verifier"],
        "client_id" => $provider["client_id"],
        "device_id" => (string) ($_GET["device_id"] ?? ""),
        "redirect_uri" => $provider["redirect"],
        "state" => $state,
    ]);
    $access = (string) ($token["json"]["access_token"] ?? "");
    if ($access === "") {
        mosaelia_auth_fail("vk");
    }
    $info = mosaelia_http_form("https://id.vk.com/oauth2/user_info", [
        "access_token" => $access,
        "client_id" => $provider["client_id"],
    ]);
    $fromToken = is_array($token["json"]["user"] ?? null) ? $token["json"]["user"] : [];
    $fromInfo = is_array($info["json"]["user"] ?? null) ? $info["json"]["user"] : [];
    $user = !empty($fromToken["user_id"]) ? $fromToken : $fromInfo;
    $externalId = (string) ($user["user_id"] ?? "");
    $name = trim((string) ($user["first_name"] ?? "") . " " . (string) ($user["last_name"] ?? ""));
} else {
    $token = mosaelia_http_form("https://oauth.yandex.ru/token", [
        "grant_type" => "authorization_code",
        "code" => $code,
        "client_id" => $provider["client_id"],
        "client_secret" => $provider["client_secret"],
    ]);
    $access = (string) ($token["json"]["access_token"] ?? "");
    if ($access === "") {
        mosaelia_auth_fail("yandex");
    }
    $info = mosaelia_http_get("https://login.yandex.ru/info?format=json", [
        "Authorization: OAuth " . $access,
    ]);
    $externalId = (string) ($info["id"] ?? "");
    $name = (string) ($info["display_name"] ?? $info["real_name"] ?? $info["first_name"] ?? "");
}

if ($externalId === "") {
    mosaelia_auth_fail($providerName);
}

$playerId = mosaelia_auth_link($pdo, (string) $row["guest_id"], $providerName, $externalId, $name);
mosaelia_auth_open_session($pdo, $playerId);
header("Location: /");
exit;
